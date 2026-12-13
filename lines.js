'use strict';
// LRC records are requested for the selected track. No lyric text is shipped with this guide.
function parseLyrics(lrc){
 const text=String(lrc??'').replace(/^\ufeff/,'');
 const correction=Number(text.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000;
 const bag=new Map();
 for(const row of text.split(/\r?\n/)){
  const tags=[...row.matchAll(/\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)];
  if(!tags.length)continue;
  const label=row.replace(/\[\d+:\d{1,2}(?:[.:]\d{1,3})?\]/g,'').replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim();
  for(const tag of tags){
   const sec=Math.max(0,+tag[1]*60+Number(tag[2]+'.'+(tag[3]||'0'))-correction);
   if(!bag.has(sec))bag.set(sec,[]);
   if(label&&!bag.get(sec).includes(label))bag.get(sec).push(label);
  }
 }
 const lines=[...bag.entries()].sort((a,b)=>a[0]-b[0]).map(([time,words])=>{
  const ko=words.find(s=>/[가-힣]/.test(s));
  const jp=words.find(s=>/[ぁ-ヿ一-龯]/.test(s));
  const source=jp||words[0]||'';
  return {time,source,hangul:'',translation:ko&&ko!==source?ko:''};
 });
 return lines.filter((row,i)=>row.source||(i>0&&lines[i-1].source&&(!lines[i+1]||lines[i+1].time-row.time>2)));
}
function lineIndex(rows,time){
 let lo=0,hi=rows.length;
 while(lo<hi){
  const mid=(lo+hi)>>>1;
  if(rows[mid].time<=time)lo=mid+1;else hi=mid;
 }
 return lo-1;
}
const lineMemory=new Map();
async function lookupLyrics(id,signal){
 if(lineMemory.has(id))return lineMemory.get(id);
 const endpoint='https://lrclib.net/api/get/'+id;
 const locationTag=location.protocol.startsWith('http')?location.origin:'http://127.0.0.1:52789';
 const r=await fetch(endpoint,{signal,headers:{'Lrclib-Client':'GhostSeoul/2.0 ('+locationTag+')'},credentials:'omit'});
 if(!r.ok)throw Error('HTTP '+r.status);
 const data=await r.json();
 if(Number(data.id)!==id||!data.syncedLyrics)throw Error('NO_LRC');
 const lines=parseLyrics(data.syncedLyrics);
 if(lines.length<4)throw Error('EMPTY_LRC');
 lineMemory.set(id,lines);return lines;
}
let japaneseParser=null;
function getTokenizer(){
 if(japaneseParser)return japaneseParser;
 japaneseParser=new Promise((resolve,reject)=>{
  const cdn='https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/';
  const load=()=>{
   try{
    const builder=window.kuromoji.builder({dicPath:cdn+'dict/'});
    // Resolve each filename independently of how path.join treats URL schemes.
    if(builder.loader&&typeof builder.loader.loadArrayBuffer==='function'&&window.DecompressionStream){
     builder.loader.loadArrayBuffer=function(file,done){
      const key=file.split('/').pop();
      if(!/^[a-zA-Z0-9_-]+\.dat\.gz$/.test(key)){done(new Error('Dictionary file'));return}
      fetch(cdn+'dict/'+key,{cache:'force-cache'}).then(res=>{
       if(!res.ok)throw new Error(res.status);
       return res.arrayBuffer()
      }).then(b=>{
       const head=new Uint8Array(b);
       return head[0]===31&&head[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b;
      }).then(b=>done(null,b),e=>done(e));
     };
    }
    builder.build((err,dic)=>err?reject(err):resolve(dic));
   }catch(e){reject(e)}
  };
  if(window.kuromoji)return load();
  const script=document.createElement('script');
  script.src=cdn+'build/kuromoji.js';script.crossOrigin='anonymous';script.async=true;
  script.onload=load;script.onerror=()=>reject(Error('no dictionary'));document.head.append(script);
 }).catch(e=>{japaneseParser=null;throw e});
 return japaneseParser;
}
const translationConfig={sourceLanguage:'ja',targetLanguage:'ko'};
let translateTool,translatorReady;
async function translateAvailability(){
 try{
  if(translateTool)return 'available';
  if(!window.Translator)return 'unavailable';
  return await Translator.availability(translationConfig);
 }catch{return 'unavailable'}
}
async function translator(onProgress){
 if(translateTool)return translateTool;
 if(!translatorReady)translatorReady=Translator.create({...translationConfig,monitor(m){
  m.addEventListener('downloadprogress',e=>onProgress(Math.round(e.loaded*100)))
 }}).catch(e=>{translatorReady=null;throw e});
 translateTool=await translatorReady;return translateTool;
}
function clockValue(t){
 const s=Math.max(0,Math.floor(t||0));
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
