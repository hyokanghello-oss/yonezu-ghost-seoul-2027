'use strict';
if(window.GHOST_DESKTOP)setInterval(()=>fetch('/ping',{cache:'no-store'}).catch(()=>{}),25000);
let apiResolver;
const youtubeApi=new Promise(r=>apiResolver=r);
window.onYouTubeIframeAPIReady=()=>apiResolver(window.YT);
if(/^https?:$/.test(location.protocol)){
 const api=document.createElement('script');
 api.src='https://www.youtube.com/iframe_api';api.async=true;document.head.append(api);
}
let rehearsal=null;
const playbackCache=new Map();
function stopPractice(){
 if(!rehearsal)return;
 const old=rehearsal;
 rehearsal=null;
 old.off.abort();clearInterval(old.ticker);clearTimeout(old.watch);clearTimeout(old.scroller);
 try{old.player?.destroy()}catch{}
 panel.classList.remove('practice','expanded');
}
function openTrack(id,play=true){
 const song=get(id);if(!song)return;
 stopPractice();
 if(!queue.some(t=>t.id===id))queue=song.alt?catalogue.filter(t=>t.alt):catalogue.filter(t=>!t.alt);
 current=song;auto=true;
 const media=matchedMedia.get(id),c=cheers[id];
 const pair=['11','17'].includes(id.slice(0,2))?get(song.alt?id.slice(0,2):id+'b'):null;
 const kinds=media?[['audio',media.audio||song.video,'공식 음원']]:[['official',song.video,'공식 예고편']];
 if(media?.audio&&media.audio!==song.video)kinds.unshift(['official',song.video,id==='11b'?'공식 듀엣':id==='08'?'공식 MV · 단축판':'공식 MV']);
 const clip=clips[id];
 if(clip)kinds.push(['clip',clip.video,(id==='24'?'공식 실황':'공식 미리듣기')+' '+(clip.end-clip.start)+'초']);
 const original='https://www.youtube.com/watch?v='+(id==='08'?media.audio:song.video);
 const P=rehearsal={song,media,original,off:new AbortController(),player:null,rows:[],line:-1,follow:true,playing:false,position:0,duration:media?.duration||0,seek:false,
  seq:0,delay:0,mode:kinds[0][0],id:kinds[0][1],options:kinds,pron:read('pron',true),meaning:read('meaning',true),numbers:read('numbers',false)};
 // A device language pack download needs its own explicit button. Avoid
 // starting one in the click handler that opens a YouTube player.

 const side=(step,label)=>queue.length>1?'<button class="navSong" aria-label="'+label+'" data-step="'+step+'">'+icon('next',step===-1?'flip':'')+'</button>':'';
 const button=(name,label,active)=>'<button id="'+name+'" class="mode" aria-pressed="'+active+'">'+label+'</button>';
 let html='<header class="songBar"><button data-close aria-label="셋리스트로 돌아가기">'+icon('list')+'<span>셋리스트</span></button>'+
 '<div class="now"><span class="trackno">'+id.slice(0,2)+'</span><h2 id="panelTitle" lang="ja">'+song.title+'</h2></div><div class="jump">'+side(-1,'이전 곡')+side(1,'다음 곡')+'<button class="exit" aria-label="닫기" data-close>'+icon('close')+'</button></div></header>';
 html+='<div class="deck"><section class="visual"><div id="screen"></div><div class="versions">'+kinds.map(([mode,vid,name],i)=>'<button data-mode="'+mode+'" aria-pressed="'+(!i)+'">'+name+'</button>').join('')+(id==='08'?direct('https://www.youtube.com/watch?v='+song.video,'공식 MV ↗','externalMV'):'')+direct(original,media?'YouTube 원곡 ↗':'YouTube ↗','openOriginal')+'<button id="extra" aria-label="곡 정보와 응원법" aria-expanded="false">'+icon('info')+'</button></div>'+
 '<div id="errorNote" hidden></div><div class="context" id="extraBody"><div class="lineTitle"><div><h3>'+song.title+'</h3><p>'+song.ko+(song.ko===song.meaning?'':' · '+song.meaning)+'</p></div>'+likeButton(song)+'</div>'+
 (c?'<div class="cheer"><h3>응원법 · '+c[0]+'</h3><p>'+c[1]+'</p>'+direct(reports[c[3]],c[2]+' 공연 관객 후기','inline')+'</div>':'')+
 '<p class="comment">'+song.note+'</p>'+(pair?'<button class="switcher" data-pair="'+pair.id+'">'+(pair.alt?'교체 후보':'기준곡')+' · '+pair.title+'</button>':'')+
 '<div class="sources"><a target="_blank" rel="noopener" id="videoLink">YouTube에서 열기</a>'+
 (media?direct('https://www.youtube.com/watch?v='+song.video,'공식 영상')+direct('https://www.uta-net.com/song/'+song.lyrics+'/','일본어 가사')+direct('https://lrclib.net/','LRCLIB'):'')+'</div><p class="credit" id="credit"></p></div></section>';
 html+='<section class="lyricsPane"><div class="options">'+(media?
 button('pron','발음',P.pron)+button('meaning','뜻',P.meaning)+button('numbers','번호',P.numbers)+
 '<button class="timing" id="timing" aria-expanded="false">싱크&nbsp;<span id="shift"></span></button>':'<strong>영화 예고편 · 곡 일부</strong>')+'</div>'+
 '<div id="adjust" hidden><div class="slip"><button data-offset="-0.25">− 0.25초</button><button data-offset="reset">초기화</button><button data-offset="0.25">+ 0.25초</button></div>'+
 '<label>가사를 일찍 보려면 −, 늦게 보려면 +를 누르세요.</label><button id="align" aria-pressed="false">지금 들리는 가사에 맞추기</button><div class="localLrc"><label for="import">내 한글 LRC 불러오기</label><input id="import" type="file" accept=".lrc,text/plain"><button id="clearLrc" hidden>원래 가사</button></div></div>'+
 '<div id="lineInfo" hidden></div><div class="verse" id="verse" tabindex="0" aria-label="시간에 맞춰 표시되는 가사"><div class="intro">'+(media?'가사를 불러오는 중…':'공식 예고편에 담긴 구간만 들어볼 수 있어요. 이 영상에는 한글 싱크 가사가 없습니다.')+'</div></div></section></div>'+
 '<div class="transport"><button id="togglePlay" class="round" aria-label="재생">'+icon('play')+'</button><button id="repeat" aria-pressed="'+repeat+'" aria-label="한 곡 반복">'+icon('repeat')+'</button><div class="seek"><span id="elapsed">0:00</span><input type="range" aria-label="재생 위치" id="position" min="0" max="'+P.duration+'" step=".1" value="0"><span id="total">'+clockValue(P.duration)+'</span></div>'+
 (media?'<button id="follow" aria-pressed="true">자동 스크롤<span></span></button>':'')+'</div>';
 panel.classList.add('practice');
 openPanel(html);
 const signal=P.off.signal;
 const on=(id,event,fn)=>$(id)?.addEventListener(event,fn,{signal});
 on('extra','click',()=>{
  const active=panel.classList.toggle('expanded');$('extra').setAttribute('aria-expanded',String(active));
 });
 on('togglePlay','click',()=>{
  if(P.failed){window.open(P.original,'_blank','noopener');return}
  if(!P.ready){mount(P,P.mode,true,P.position);return}
  if(P.playing)P.player.pauseVideo();
  else if(P.ended)goTo(P,0,true);
  else P.player.playVideo();
 });
 panel.querySelector('.versions').addEventListener('click',e=>{
  if(e.target.closest('a')&&P.playing&&!P.timerOnly)P.player.pauseVideo();
 },{signal});
 on('repeat','click',()=>{repeat=!repeat;$('repeat').setAttribute('aria-pressed',String(repeat))});
 on('position','input',()=>{P.seek=true;$('elapsed').textContent=clockValue(+$('position').value)});
 on('position','change',()=>{P.seek=false;goTo(P,+$('position').value,P.playing)});
 on('follow','click',()=>setFollow(P,!P.follow));
 for(const event of ['wheel','touchmove'])on('verse',event,()=>{if(P.follow)setFollow(P,false)});
 on('verse','click',e=>{const b=e.target.closest('[data-row]');if(!b)return;
  if(P.align){
   const delay=Math.round((P.position+songOffset(P)-P.rows[+b.dataset.row].time)*4)/4;
   if(Math.abs(delay)>60){info(P,'지금 들리는 부분과 1분 이내로 가까운 줄을 골라주세요.');return}
   P.delay=delay;save(P.delayKey,P.delay);displayDelay(P);toggleAlign(P,false);setFollow(P,true);sync(P);return;
  }
  const requested=P.rows[+b.dataset.row].time+P.delay;
  const t=requested-songOffset(P);
  const shortMV=P.song.id==='08'&&P.mode==='official'&&P.ready&&!P.timerOnly;
  if(P.failed||P.clip&&(t<-.2||t>=P.duration)||shortMV&&t>=P.duration){
   if(P.playing)P.player.pauseVideo();
   const when=Math.floor(Math.max(0,requested));
   errorNote(P,P.clip||shortMV?'영상에 없는 구간입니다. ':'공식 원곡에서 이 부분을 들을 수 있어요. ',direct(P.original+'&t='+when+'s',clockValue(when)+'부터 듣기 ↗'));
   return;
  }
  setFollow(P,true);goTo(P,t,true);
 });
 on('align','click',()=>toggleAlign(P,!P.align));
 on('timing','click',()=>{if(P.align){toggleAlign(P,false);return}$('adjust').hidden=!$('adjust').hidden;$('timing').setAttribute('aria-expanded',String(!$('adjust').hidden));centerLine(P,false)});
 on('import','change',async e=>{
  const file=e.target.files[0];if(!file)return;
  if(file.size>500000)return info(P,'500KB 이하의 LRC 파일을 선택해 주세요.');
  const parsed=parseLyrics(await file.text());
  if(rehearsal!==P)return;
  if(!parsed.length)return info(P,'시간 표시가 들어간 LRC 파일을 선택해 주세요.');
  P.local=true;$('clearLrc').hidden=false;P.rows=parsed;P.line=-1;drawRows(P);info(P,'이 곡을 닫을 때까지 선택한 파일을 표시합니다.');
 });
 on('clearLrc','click',()=>{P.local=false;$('clearLrc').hidden=true;$('import').value='';P.rows=[];populate(P)});
 for(const option of ['pron','meaning','numbers'])on(option,'click',()=>{
  P[option]=!P[option];save(option,P[option]);setOptions(P);
  if(option==='meaning'&&P.meaning)translateRows(P,true);
  if(option==='pron'&&P.pron)pronounce(P);
  if(option==='meaning'&&!P.meaning)info(P,'');
 });
 panel.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  const data=b.dataset;
  if(data.mode&&(data.mode!==P.mode||P.failed||P.timerOnly)){
   const dest=P.options.find(o=>o[0]===data.mode)[1];
   const at=P.position===0||P.clip||data.mode==='clip'||P.failed||P.timerOnly?0:Math.max(0,P.position-P.delay+Number(read('offset:'+dest,videoIntro[dest]||0)));
   mount(P,data.mode,true,at);
  }
  if(data.offset){
   P.delay=data.offset==='reset'?(videoIntro[P.id]||0):Math.max(-60,Math.min(60,P.delay+Number(data.offset)));
   save(P.delayKey,P.delay);displayDelay(P);sync(P);
  }
  if(data.action==='unalign')toggleAlign(P,false);
  if(data.action==='translate')translateRows(P,true);
  if(data.action==='retry')populate(P);
  if(data.action==='timer'){
   if(P.clip)externalOnly(P);
   lyricsClock(P);
  }
  if(data.action==='restart')mount(P,P.mode,true,P.position);
 },{signal});
 const cached=playbackCache.get(id);
 if(cached)mount(P,cached.mode,play,0,new Set(cached.failed),cached.video);
 else mount(P,P.mode,play,0);
 P.ticker=setInterval(()=>sync(P),110);
 if(media){setOptions(P);populate(P)}
}
function songOffset(P){return P.clip?.songTime||0}
function credit(P){
 $('credit').textContent=P.clip?'공식 영상의 일부입니다. 전곡은 YouTube 원곡에서 들을 수 있어요.':P.media?'공식 채널 · 영상 도입부가 다르면 싱크를 조절하세요.':'공식 영화 예고편';
 $('videoLink').href='https://www.youtube.com/watch?v='+P.id+(P.clip?'&t='+P.clip.start+'s':'');
}
function toggleAlign(P,on){
 P.align=on;
 $('adjust').hidden=true;$('timing').setAttribute('aria-expanded','false');
 $('align').setAttribute('aria-pressed',String(on));
 info(P,on?'지금 들리는 가사 한 줄을 누르면 시간이 맞춰집니다. ':'',on?'<button data-action="unalign">취소</button>':'');
 setFollow(P,!on);
}
function displayDelay(P){
 if(P.cells)P.cells.forEach((c,i)=>{if(P.rows[i])c.querySelector('time').textContent=clockValue(P.rows[i].time+P.delay)});
 if($('shift'))$('shift').textContent=(P.delay>0?'+':'')+P.delay.toFixed(2)+'초'}
function errorNote(P,msg,action=''){
 if(rehearsal!==P)return;
 const area=$('errorNote');area.hidden=!msg;area.textContent=msg;
 if(action)area.insertAdjacentHTML('beforeend',action);
}
function mount(P,mode,play,time,attempts=new Set(),release=''){
 const video=release||P.options.find(o=>o[0]===mode)[1];
 attempts.add(video);P.failed=false;P.ended=false;P.timerOnly=false;P.started=false;
 const seq=++P.seq;
 const active=()=>P===rehearsal&&seq===P.seq;
 clearTimeout(P.watch);P.ready=false;
 try{P.player?.destroy()}catch{}
 P.clip=mode==='clip'?clips[P.song.id]:null;
 const start=P.clip?.start||0;
 P.player=null;P.mode=mode;P.id=video;P.position=time;P.pending=null;
 P.delayKey='offset:'+P.id+(P.clip?':'+P.song.id:'');
 P.delay=Number(read(P.delayKey,videoIntro[P.id]||0))||0;
 P.duration=P.clip?P.clip.end-start:P.media?.duration||0;
 $('position').max=P.duration;$('total').textContent=clockValue(P.duration);
 $('position').value=time;$('elapsed').textContent=clockValue(time);
 $('position').style.setProperty('--percent',100*time/(P.duration||1)+'%');
 panel.querySelector('.transport').hidden=false;
 if(P.line>=0)P.cells?.[P.line]?.removeAttribute('aria-current');
 P.line=-1;
 selectDuetLyrics(P,mode);
 displayDelay(P);errorNote(P,'');showPlay(P,false);credit(P);
 panel.querySelectorAll('[data-mode]').forEach(b=>{
  b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  b.hidden=!!P.clip&&b.dataset.mode!=='clip'&&attempts.has(P.options.find(o=>o[0]===b.dataset.mode)[1]);
 });
 if(P.song.id==='08')panel.querySelector('.externalMV').hidden=!panel.querySelector('[data-mode="official"]').hidden;
 if(P.clip)$('credit').insertAdjacentHTML('beforeend',' <button data-action="timer">전곡 가사만 연습</button>');
 const url='https://www.youtube.com/watch?v='+video+(P.clip?'&t='+start+'s':'');
 if(offline){
  $('screen').innerHTML='<img src="https://i.ytimg.com/vi/'+video+'/hqdefault.jpg" alt="">'+direct(url,icon('play')+'YouTube에서 재생','primary');
  errorNote(P,'파일로 열면 영상이 별도 창에서 재생됩니다. 가사를 연동하려면 Windows 실행본을 사용하세요.');
  if(play)window.open(url,'_blank','noopener');
  return;
 }
 const frame=document.createElement('iframe');
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; web-share; accelerometer; gyroscope';
 frame.title=P.song.title+' YouTube';frame.allowFullscreen=true;frame.id='ytFrame';frame.referrerPolicy='strict-origin-when-cross-origin';
 const settings=new URLSearchParams({enablejsapi:1,playsinline:1,autoplay:play?1:0,hl:'ko',rel:0,origin:location.origin,start:start+Math.max(0,Math.floor(time))});
 if(P.clip)settings.set('end',P.clip.end);
 settings.set('cc_lang_pref','ko');settings.set('cc_load_policy','1');
 if(new URLSearchParams(location.search).has('quiet'))settings.set('mute','1');
 frame.src='https://www.youtube.com/embed/'+video+'?'+settings;
 $('screen').replaceChildren(frame);
 P.watch=setTimeout(()=>{if(active()&&!P.ready)errorNote(P,'플레이어 연결이 지연되고 있어요. ','<button data-action="restart">다시 시도</button>')},12000);
 youtubeApi.then(YT=>{
  if(!active())return;
  P.player=new YT.Player(frame,{events:{
   onReady:event=>{
    if(!active())return;
    clearTimeout(P.watch);P.ready=true;errorNote(P,'');
    if(P.pending!=null)event.target.seekTo(start+P.pending,true);
    if(play||P.pending!=null)event.target.playVideo();
    sync(P);
   },
   onStateChange:event=>{
    if(!active())return;
    showPlay(P,event.data===1);
    if(event.data===1){
     P.started=true;
     errorNote(P,'');
     if(P.ended&&P.clip)event.target.seekTo(start,true);
     P.ended=false;
     const cached=playbackCache.get(P.song.id);
     // A manually selected sample must never displace a playable full song.
     if((!cached&&(mode!=='clip'||attempts.size>1))||cached?.mode==='clip'&&mode!=='clip'||mode===P.options[0][0]){
      playbackCache.set(P.song.id,{mode,video,failed:[...attempts].filter(v=>v!==video)});
     }
    }
    if(event.data===0){
     P.ended=true;
     if(repeat){goTo(P,0,true);return}
    }
    sync(P)
   },
   onAutoplayBlocked:()=>{if(active()&&!P.playing)errorNote(P,'자동 재생이 제한됐어요. 아래 재생 버튼을 눌러 주세요.')},
   onError:e=>{
    if(!active())return;
    clearTimeout(P.watch);
    if(playbackCache.get(P.song.id)?.video===video)playbackCache.delete(P.song.id);
    if(e.data!==153){
     const record=releases[P.song.id];
     if(mode==='audio'&&record&&!attempts.has(record)){
      mount(P,mode,play,P.pending??time,attempts,record);return;
     }
     const next=P.options.find(o=>!attempts.has(o[1]));
     if(next){
      mount(P,next[0],play,next[0]==='clip'||P.clip?0:P.pending??time,attempts);
      return;
     }
    }
    externalOnly(P);
   }
  }});
 });
}
function showPlay(P,isPlaying){
 if(rehearsal!==P)return;
 P.playing=isPlaying;
 const b=$('togglePlay');
 b.setAttribute('aria-label',isPlaying?'일시정지':'재생');
 b.innerHTML=isPlaying?'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="5" d="M7 5v14M17 5v14"/></svg>':icon('play')
}
function selectDuetLyrics(P,mode){
 if(P.song.id!=='11b')return;
 const lrc=mode==='official'?8998251:17761000;
 if(P.media.lrc===lrc)return;
 P.media={...P.media,lrc};
 if(P.local)return;
 P.rows=[];P.cells=[];P.line=-1;$('verse').textContent='';populate(P);
}
// When every official embed is blocked the user can run a separate lyrics
// clock while listening on YouTube. Never substitute a different artist.
function externalOnly(P){
 ++P.seq;
 try{P.player?.destroy()}catch{}
 P.clip=null;P.failed=true;P.ready=false;P.ended=false;P.position=0;P.delay=0;
 P.cells?.[P.line]?.removeAttribute('aria-current');P.line=-1;
 selectDuetLyrics(P,'official');
 P.delayKey='offset:timer:'+P.song.id;
 showPlay(P,false);displayDelay(P);
 $('screen').innerHTML='<img src="https://i.ytimg.com/vi/'+P.song.video+'/hqdefault.jpg" alt="">'+direct(P.original,icon('play')+(P.media?'YouTube 원곡 재생':'공식 예고편 재생'),'primary');
 $('videoLink').href=P.original;
 $('credit').textContent='이 환경에서는 공식 영상이 YouTube에서만 재생됩니다.';
 panel.querySelectorAll('[data-mode]').forEach(b=>{b.hidden=b.dataset.mode==='clip';b.setAttribute('aria-pressed','false')});
 if(P.song.id==='08')panel.querySelector('.externalMV').hidden=false;
 panel.querySelector('.transport').hidden=true;
 errorNote(P,'사이트 내 재생이 제한된 곡입니다. ',P.media?'<button data-action="timer">가사만 연습</button>':'');
}
function lyricsClock(P){
 if(P!==rehearsal||!P.media||!P.failed)return;
 P.failed=false;P.ready=true;P.timerOnly=true;P.duration=P.media.duration;
 $('credit').textContent='가사 연습 모드 · 외부 YouTube의 재생 위치는 자동으로 연결되지 않습니다.';
 if(clips[P.song.id])panel.querySelector('[data-mode="clip"]').hidden=false;
 P.delay=Number(read(P.delayKey,0))||0;displayDelay(P);
 let origin=performance.now(),at=0;
 P.player={
  getCurrentTime:()=>Math.min(P.duration,at+(P.playing?(performance.now()-origin)/1000:0)),
  getDuration:()=>P.duration,
  playVideo(){if(!P.playing){origin=performance.now();showPlay(P,true)}},
  pauseVideo(){at=this.getCurrentTime();showPlay(P,false)},
  seekTo(t){at=t;origin=performance.now()},
  destroy(){}
 };
 panel.querySelector('.transport').hidden=false;
 $('position').max=P.duration;$('total').textContent=clockValue(P.duration);
 errorNote(P,'가사만 연습 중 · 원곡을 따로 틀고 들리는 줄을 눌러 맞춰 주세요.');
 sync(P);
}
function goTo(P,t,play){
 P.ended=false;
 P.position=Math.max(0,Math.min(t,P.duration?P.duration-.1:Infinity));
 if(offline){window.open(P.original+'&t='+Math.floor(P.position),'_blank','noopener');return}
 if(!P.ready){P.pending=P.position;return}
 P.player.seekTo((P.clip?.start||0)+P.position,true);if(play)P.player.playVideo();
}
function sync(P){
 if(P!==rehearsal||!P.ready||!P.player?.getCurrentTime)return;
 // YouTube may report a pre-roll time before the chosen video starts.
 // The manual practice clock works independently of YouTube.
 if(!P.timerOnly&&!P.started)return;
 const actual=Number(P.player.getCurrentTime());
 if(!Number.isFinite(actual))return;
 const start=P.clip?.start||0;
 const dur=P.clip?P.clip.end-start:Number(P.player.getDuration());
 if(dur>0&&dur!==P.duration){P.duration=dur;$('position').max=dur;$('total').textContent=clockValue(dur)}
 if(P.clip&&P.playing&&actual<start-.25){P.player.seekTo(start,true);return}
 if((P.clip||P.timerOnly)&&P.playing&&actual>=start+dur-.08){
  if(repeat){goTo(P,0,true);return}
  P.ended=true;P.player.pauseVideo();
 }
 const t=P.ended&&(P.clip||P.timerOnly)?dur:Math.max(0,actual-start);
 P.position=t;
 if(!P.seek){
  $('elapsed').textContent=clockValue(t);$('position').value=t;
  $('position').style.setProperty('--percent',Math.min(100,100*t/(P.duration||1))+'%');
 }
 if(!P.rows.length)return;
 const idx=lineIndex(P.rows,t+songOffset(P)-P.delay+0.045);
 if(idx===P.line)return;
 const el=i=>$('verse').querySelector('[data-row="'+i+'"]');
 el(P.line)?.removeAttribute('aria-current');
 const smooth=Math.abs(idx-P.line)===1;
 P.line=idx;el(idx)?.setAttribute('aria-current','true');
 centerLine(P,smooth);
}
function centerLine(P,smooth){
 if(P!==rehearsal||!P.follow||!P.rows.length)return;
 const box=$('verse'),line=box.querySelector('[data-row="'+P.line+'"]');
 if(!line)return;
 const y=line.offsetTop+Math.min(line.offsetHeight/2,box.clientHeight*.32)-box.clientHeight*.4;
 box.scrollTo({top:Math.max(y,0),behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
}
function setFollow(P,on){
 P.follow=on;$('follow')?.setAttribute('aria-pressed',String(on));if(on)centerLine(P,false);
}
function setOptions(P){
 for(const k of ['pron','meaning','numbers']){
  $(k)?.setAttribute('aria-pressed',String(P[k]));$('verse').classList.toggle('with-'+k,P[k]);
 }
 centerLine(P,false)
}
function info(P,message,markup=''){
 if(rehearsal!==P)return;
 const el=$('lineInfo');el.hidden=!message;el.textContent=message;
 if(markup)el.insertAdjacentHTML('beforeend',markup);
}
async function populate(P){
 const record=P.media.lrc;
 const controller=new AbortController();
 const abort=()=>controller.abort();
 const timer=setTimeout(abort,12500);
 P.off.signal.addEventListener('abort',abort,{once:true});
 const signal=controller.signal;
 try{
  const rows=await lookupLyrics(record,signal);
  if(rehearsal!==P||P.local||record!==P.media.lrc)return;
  P.rows=rows;P.line=-1;drawRows(P);info(P,'');
  if(P.pron)pronounce(P);
  if(P.meaning)translateRows(P,false);
 }catch{
  if(P!==rehearsal||P.local||record!==P.media.lrc)return;
  $('verse').textContent='';
  const note=document.createElement('div');note.className='intro';note.textContent='시간별 가사를 불러오지 못했습니다. 싱크 메뉴에서 내 한글 LRC 파일을 불러올 수 있어요.';
  $('verse').append(note);
  info(P,'가사 서버에 연결하지 못했어요. ','<button data-action="retry">다시 시도</button>');
 }finally{clearTimeout(timer);P.off.signal.removeEventListener('abort',abort)}
}
function drawRows(P){
 const frag=document.createDocumentFragment();
 const box=$('verse');
 box.replaceChildren();
 const intro=document.createElement('div');intro.className='instrument';intro.textContent='♪   '+P.song.ko;frag.append(intro);
 P.cells=P.rows.map((r,i)=>{
  const b=document.createElement('button');b.dataset.row=i;b.type='button';b.className='line'+(!r.source?' quiet':'');
  b.innerHTML='<span class="no"><b></b><time></time></span><span class="parts"><span class="jp"></span><span class="hangul"></span><span class="ko"></span></span>';
  b.querySelector('b').textContent='#'+(i+1);b.querySelector('time').textContent=clockValue(r.time+P.delay);
  b.querySelector('.jp').textContent=r.source||'♪  간주';b.querySelector('.hangul').textContent=r.hangul;
  b.querySelector('.ko').textContent=r.translation;
  frag.append(b);return b;
 });
 box.append(frag);
 P.line=-1;sync(P);
}
async function pronounce(P){
 const rows=P.rows;
 if(!rows.length||P.local||P.reading===rows||rows.some(r=>r.hangul))return;
 P.reading=rows;
 try{
  const dic=await getTokenizer();
  if(P!==rehearsal||P.local||rows!==P.rows)return;
  const readings=await dic.read(rows.map(r=>r.source));
  if(P!==rehearsal||P.local||rows!==P.rows)return;
  rows.forEach((r,i)=>{
   r.hangul=readings[i]||'';
   P.cells[i].querySelector('.hangul').textContent=r.hangul;
  });
  centerLine(P,false);
 }catch{if(P===rehearsal&&!P.local&&P.rows===rows)info(P,'발음 사전을 열 수 없어요. 발음 버튼을 껐다 켜서 다시 시도해 주세요.')}
 finally{if(P.reading===rows)P.reading=null}
}
async function translateRows(P,clicked){
 if(P!==rehearsal||!P.meaning||P.local)return;
 if(!P.rows.length&&clicked){
  if(window.Translator)translator(()=>{}).catch(()=>{});return;
 }
 if(P.translating===P.rows||P.rows.every(r=>!r.source||r.translation))return;
 const rows=P.rows, avail=await translateAvailability();
 if(P!==rehearsal||!P.meaning||P.local||P.rows!==rows)return;
 if(avail==='unavailable'){
  info(P,'이 브라우저는 뜻 자동 번역을 지원하지 않습니다. ');
  return;
 }
 if(!clicked&&!translatorReady&&avail!=='available'){
  info(P,'가사 아래에 한국어 번역도 표시할까요? ','<button data-action="translate">기기 번역 켜기</button>');return;
 }
 P.translating=rows;
 try{
  const t=await translator(n=>info(P,'번역 언어팩 준비 중 '+n+'%'));
  if(P!==rehearsal||P.local||P.rows!==rows)return;
  if(!P.align)info(P,'');let cache=new Map();
  for(let i=0;i<P.rows.length;i++){
   if(P!==rehearsal||P.local||!P.meaning||P.rows!==rows)return;
   const row=P.rows[i];
   if(!row.source||row.translation||!/[ぁ-ヿ一-龯]/.test(row.source))continue;
   const ko=cache.get(row.source)||await t.translate(row.source);
   if(P!==rehearsal||P.local||P.rows!==rows)return;
   cache.set(row.source,ko);row.translation=ko;P.cells[i].querySelector('.ko').textContent=ko;
   if(i<=P.line)centerLine(P,false);
  }
  centerLine(P,false);
 }catch{if(P===rehearsal&&!P.local)info(P,'이 기기에서 자동 번역을 불러오지 못했어요. ')}
 finally{if(P.translating===rows)P.translating=null}
}
