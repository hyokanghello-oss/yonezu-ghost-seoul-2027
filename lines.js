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
// Keep dictionary parsing and tokenization off the UI thread. This worker
// receives only text for the current song, never a local LRC or other files.
function dictionaryService(){
 const cdn='https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/';
 const init=async()=>{
  importScripts(cdn+'build/kuromoji.js');
  const builder=self.kuromoji.builder({dicPath:cdn+'dict/'});
  if(builder.loader&&typeof builder.loader.loadArrayBuffer==='function'&&self.DecompressionStream){
   builder.loader.loadArrayBuffer=function(file,done){
    const key=file.split('/').pop();
    if(!/^[a-zA-Z0-9_-]+\.dat\.gz$/.test(key)){done(new Error('Dictionary file'));return}
    fetch(cdn+'dict/'+key,{cache:'force-cache',credentials:'omit'}).then(res=>{
     if(!res.ok)throw new Error('Dictionary download');
     return res.arrayBuffer();
    }).then(buffer=>{
     const data=new Uint8Array(buffer);
     return data[0]===31&&data[1]===139?new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():buffer;
    }).then(buf=>{
     if(!buf.byteLength||buf.byteLength>64000000)throw new Error('Dictionary data');
     return buf;
    }).then(buf=>done(null,buf),err=>done(err));
   };
  }
  return new Promise((resolve,reject)=>builder.build((err,dic)=>err?reject(err):resolve(dic)));
 };
 let dict;
 self.onmessage=async({data})=>{
  const {key,lines}=data;
  try{
   if(!dict)dict=await init();
   if(lines==null){postMessage({key,ready:true});return}
   const converted=lines.map(line=>!line||!/[ぁ-ヿ一-龯]/.test(line)?'':spokenHangul(
    dict.tokenize(line.replace(/昏い/g,'くらい').replace(/昏く/g,'くらく'))));
   postMessage({key,converted});
  }catch{postMessage({key,error:true})}
 };
}
let japaneseParser=null;
function getTokenizer(){
 if(japaneseParser)return japaneseParser;
 const pending=new Map();
 let serial=0,worker,src;
 const fail=()=>{
  worker?.terminate();
  if(src)URL.revokeObjectURL(src);
  japaneseParser=null;
  for(const task of pending.values()){clearTimeout(task.timeout);task.reject(new Error('Dictionary unavailable'))}
  pending.clear();
 };
 try{
  src=URL.createObjectURL(new Blob(['"use strict";\n',kanaToHangul.toString(),'\n',spokenHangul.toString(),'\n(',dictionaryService.toString(),')();'],{type:'text/javascript'}));
  worker=new Worker(src);
 }catch{fail();return Promise.reject(new Error('No dictionary worker'))}
 const send=(lines=null)=>new Promise((resolve,reject)=>{
  const key=++serial;
  pending.set(key,{resolve,reject,timeout:setTimeout(fail,lines===null?26000:4500)});
  worker.postMessage({key,lines});
 });
 worker.onerror=fail;
 worker.onmessage=({data})=>{
  const task=pending.get(data.key);
  if(!task)return;
  if(data.error){fail();return}
  clearTimeout(task.timeout);pending.delete(data.key);
  task.resolve(data.ready?{read:send}:data.converted);
 };
 japaneseParser=send();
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
