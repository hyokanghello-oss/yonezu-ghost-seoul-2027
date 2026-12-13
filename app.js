'use strict';
const $=id=>document.getElementById(id);
const icon=(name,extra='')=>'<svg class="icon '+extra+'" aria-hidden="true"><use href="#'+name+'"/></svg>';
const officialTour='https://reissuerecords.net/2026/10/22/kenshi-yonezu-2026-2027-world-tour-ghost/';
const nagoya='https://www.yawarakai.com/22396';
const reports=['https://note.com/witty_marten6489/n/n2f59c0bea5cd','https://note.com/cmr_0812/n/nab531f63a04f','https://note.com/moanayone/n/nb65daec2615e','https://note.com/urutimai/n/n2a022ad531f3'];
const cheers={
  '08':['박수','무대에서 손뼉을 치는 동작이 보이면 그 박자에 맞춰 두 번, 짝짝!','후쿠오카',0],
  '15':['박수와 함성','요네즈가 손뼉을 유도하면 박자를 맞춰 보세요. 관객들이 짧게 환호하는 순간도 있어요.','요코하마',1],
  '18':['손동작과 합창','인트로의 드럼에 맞춰 손가락으로 V를 그려 보세요. 이어지는 코러스는 선율을 따라 함께 불러요.','후쿠오카',0],
  '19':['떼창','도입부의 짧은 구호가 세 마디로 나뉘어 반복돼요. 한 번 듣고 두 번째부터 객석과 함께 외쳐 보세요.','나고야',2],
  '20':['박수','마지막에 템포가 빨라지면 객석과 함께 박수도 조금씩 빠르게 쳐 보세요.','후쿠오카',0],
  '17b':['합창','짧은 소리가 네 번 이어지는 구간이 있어요. 같은 박자로 객석의 합창에 목소리를 보태 보세요.','나가노',3]
};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ghost27:'+key))??fallback}catch{return fallback}};
const save=(key,v)=>{try{localStorage.setItem('ghost27:'+key,JSON.stringify(v));return true}catch{return false}};
const saved=new Set(catalogue.filter(s=>[].concat(read('likes',[])).includes(s.id)).map(s=>s.id));
const get=id=>catalogue.find(s=>s.id===id);
const n2=n=>String(n).padStart(2,'0');
const flat=v=>v.toLowerCase().normalize('NFKC').replace(/[\s!·'‘’._~\-]/g,'');
const direct=(url,txt,cls='')=>'<a class="'+cls+'" href="'+url+'" target="_blank" rel="noopener">'+txt+'</a>';
const offline=!/^https?:$/.test(location.protocol);
let filter='all',list=[],timerID,queue=[],current=null,repeat=false,auto=false,navInApp=false;
const panel=$('panel');
let show=gigs.findIndex(g=>g.day===read('show',null));
if(show<0)show=gigs.findIndex(g=>g.ms>Date.now());
if(show<0)show=gigs.length-1;
function tick(){
 const g=gigs[show],delta=Math.max(0,Math.floor((g.ms-Date.now())/1000));
 const values=[Math.floor(delta/86400),Math.floor(delta/3600)%24,Math.floor(delta/60)%60,delta%60];
 $('timerLabel').textContent='1월 '+g.day+'일 '+(delta?'공연까지':'공연 시작 시각 경과');
 $('clock').innerHTML=delta?values.map((n,i)=>'<span>'+n2(n)+'<em>'+['DAYS','HRS','MIN','SEC'][i]+'</em></span>').join('<i>:</i>'):'';
 $('clock').setAttribute('aria-label',values.map((n,i)=>n+['일','시간','분','초'][i]).join(' '));
}
function drawDates(){
 $('dates').innerHTML=gigs.map((g,i)=>'<button aria-pressed="'+(show===i)+'" data-date="'+i+'"><b>1. '+g.day+' ('+g.week+')</b>'+g.time+'</button>').join('');
 $('chosen').textContent='선택한 공연  ·  2027년 1월 '+gigs[show].day+'일 '+gigs[show].time+' (한국 시간)';
 tick();
}
function notify(msg){
 let n=$('notice');clearTimeout(timerID);n.textContent=msg;n.classList.add('on');timerID=setTimeout(()=>n.classList.remove('on'),2100);
}
$('dates').onclick=e=>{
 const b=e.target.closest('[data-date]');if(!b)return;
 show=Number(b.dataset.date);save('show',gigs[show].day);drawDates();$('dates').children[show].focus({preventScroll:true});
 notify('1월 '+gigs[show].day+'일 공연으로 설정했어요.');
};
drawDates();setInterval(tick,1000);
const descriptions={
 all:'제목을 누르면 영상과 가사가 열려요. 12월 9일 나고야 공연을 기준으로 했습니다.',
 cheer:'일본 GHOST 투어 관객 후기를 모았어요. 한국 공연에서는 현장 분위기에 맞춰 즐겨 주세요.',
 alt:'일본 투어에서 〈1991〉과 〈BOW AND ARROW〉 대신 연주된 곡이에요.',
 saved:'하트를 누른 곡을 이 브라우저에 보관합니다.'
};
const flag=(s,dim=false)=>'<span class="flag'+(dim?' dim':'')+'">'+s+'</span>';
function likeButton(s){
 return '<button data-like="'+s.id+'" class="favBtn '+(saved.has(s.id)?'active':'')+'" aria-label="'+s.title+' 저장" aria-pressed="'+saved.has(s.id)+'">'+icon('heart')+'</button>';
}
function row(s){
 let num=s.id.slice(0,2);
 let badges=s.alt?flag('교체 후보',true):['11','17'].includes(s.id)?flag('교체 가능',true):'';
 if(cheers[s.id])badges+=flag('응원법');
 if(s.trailer)badges+=flag('예고편',true);
 let label=s.ko+(s.ko!==s.meaning&&/[^\x00-\x7F]/.test(s.title)?' · '+s.meaning:'');
 return '<div class="row"><a href="#song/'+s.id+'" class="track" data-track="'+s.id+'">'+
 '<span class="num">'+num+'</span><span class="art" style="--tone:hsl('+((parseInt(num)*137+268)%360)+' 65% 39%)"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/'+s.video+'/mqdefault.jpg"></span>'+
 '<span class="names"><span class="title" lang="ja">'+s.title+'</span>'+badges+'<span class="sub">'+label+'</span></span></a>'+
 '<div class="btns">'+likeButton(s)+'<button class="playBtn" data-play="'+s.id+'" aria-label="'+s.title+(s.trailer?' 예고편':'')+' 듣기">'+icon('play')+'</button></div></div>';
}
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement && !e.target.classList.contains('stage'))e.target.hidden=true},true);
function render(){
 const q=flat($('query').value);
 const showAll=filter==='all';
 list=catalogue.filter(s=>{
  const subset=(showAll?(!s.alt||q):filter==='alt'?s.alt:filter==='cheer'?cheers[s.id]:saved.has(s.id));
  return subset&&(!q||[s.id,s.title,s.ko,s.meaning,s.alias].some(v=>flat(v).includes(q)));
 });
 $('count').textContent=list.length;
 $('mineCount').textContent=saved.size;
 $('mine').classList.toggle('active',saved.size>0);
 $('basis').textContent=q?'검색 결과 '+list.length+'곡'+(showAll?' · 교체 후보 포함':''):descriptions[filter];
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',b.dataset.filter===filter);
 $('showMore').textContent=showAll&&!q?'교체 후보 2곡 보기':'전체 셋리스트 보기';
 if(!list.length){$('tracks').innerHTML='<div class="empty">'+(q?'<strong>일치하는 곡이 없어요.</strong>다른 제목이나 한글 발음으로 찾아보세요.':'<strong>저장한 곡이 없어요.</strong>곡 옆의 하트를 누르면 여기에 모입니다.')+'</div>';return}
 let prev='';
 $('tracks').innerHTML=list.map(s=>{
  const part=s.alt?'ALTERNATE':s.encore?'ENCORE':'MAIN';
  const heading=prev&&part!==prev?'<h3 class="part">'+part+'</h3>':'';
  prev=part;return heading+row(s);
 }).join('');
}
function toggleLike(id){
 const was=saved.has(id);
 if(was)saved.delete(id);else saved.add(id);
 const ok=save('likes',[...saved]);
 const focused=document.activeElement;
 const keep=focused?.dataset.like===id;
 if(filter==='saved')render();
 else{$('mineCount').textContent=saved.size;$('mine').classList.toggle('active',saved.size>0)}
 document.querySelectorAll('[data-like="'+id+'"]').forEach(b=>{
  b.classList.toggle('active',!was);b.setAttribute('aria-pressed',String(!was));
 });
 if(keep&&!panel.open&&!focused.isConnected)document.querySelector('[data-filter="saved"]').focus({preventScroll:true});
 if(!panel.open)notify(!ok?'이 창에서만 저장 상태가 유지됩니다.':was?'저장한 곡에서 뺐어요.':'저장한 곡에 담았어요.');
}
function search(on){
 $('finder').hidden=!on;$('find').setAttribute('aria-expanded',String(on));
 if(on)$('query').focus();else $('query').value='';
 render();
}
function switchList(key,jump=false){
 filter=key;search(false);
 if(jump)$('setlist').scrollIntoView();
}
$('find').onclick=()=>search($('finder').hidden);
$('endFind').onclick=()=>{search(false);$('find').focus()};
$('query').oninput=render;
$('query').onkeydown=e=>{if(e.key==='Escape')$('endFind').click()};
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>switchList(b.dataset.filter));
$('mine').onclick=()=>switchList('saved',true);
$('showMore').onclick=()=>switchList(filter==='all'&&!$('query').value?'alt':'all',true);
document.querySelectorAll('a[href="#setlist"]').forEach(a=>a.onclick=()=>switchList('all'));
render();
const head=txt=>'<div class="panelTop"><span class="mini">'+txt+'</span><button class="close" data-close aria-label="닫기">'+icon('close')+'</button></div>';
function openPanel(html){
 panel.innerHTML=html;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;panel.querySelector('.close,[data-close]').focus({preventScroll:true});
}
function start(id,play=true,all=false){
 queue=all?catalogue.filter(s=>!s.alt):list.slice();
 navInApp=true;
 try{history.pushState({guide:id},'','#song/'+id)}catch{navInApp=false}openTrack(id,play);
}
function swap(id){
 try{history.replaceState({guide:id},'','#song/'+id)}catch{}
 openTrack(id,auto);
}
function dismiss(){
 if(!panel.open)return;
 stopPractice();panel.close();panel.innerHTML='';
 if(current){
  current=null;
  if(navInApp){navInApp=false;history.back()}
  else if(location.hash.startsWith('#song/')){try{history.replaceState(null,'','#setlist')}catch{}$('setlist').scrollIntoView()}
 }
}
function route(){
 const s=get(location.hash.split('#song/')[1]);
 if(s){navInApp=!!history.state?.guide;openTrack(s.id)}
 else if(panel.open){stopPractice();panel.close();panel.innerHTML='';current=null;navInApp=false}
}
window.addEventListener('popstate',route);
window.addEventListener('hashchange',()=>{if(location.hash!==('#song/'+current?.id))route()});
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
panel.addEventListener('click',e=>{
 if(e.target===panel){
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
 }
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 let d=b.dataset;
 if(d.like){toggleLike(d.like);return}
 if(d.track&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();start(d.track)}
 if(d.play)start(d.play,true);
 if(d.step&&current){const pos=queue.findIndex(s=>s.id===current.id);swap(queue[(pos+Number(d.step)+queue.length)%queue.length].id)}
 if(d.pair){queue=catalogue.filter(t=>!t.alt).map(t=>t.id===d.pair.slice(0,2)?get(d.pair):t);swap(d.pair)}
 if(b.hasAttribute('data-close'))dismiss();
});
$('first').onclick=()=>start('01',true,true);
if($('copyLink'))$('copyLink').onclick=async()=>{
 const url=document.querySelector('link[rel="canonical"]').href;
 try{
  await navigator.clipboard.writeText(url);
  notify('공유 링크를 복사했어요.');
 }catch{
  window.prompt('아래 주소를 복사해 공유하세요.',url);
 }
};
$('credits').onclick=$('about').onclick=()=>{
 openPanel(head('GHOST &nbsp;/&nbsp; FAN GUIDE')+'<div class="panelBody sourceContent"><h2 id="panelTitle">셋리스트를 고른 기준</h2>'+
 '<p>2026년 12월 9일 나고야 공연의 본편 20곡과 앙코르 4곡을 순서대로 담았습니다. 내한 공연의 실제 곡순은 아직 공개되지 않았습니다.</p>'+
 '<h3>교체 후보 2곡</h3><p>일본 공연에서는 중반의 〈1991〉과 〈打上花火〉, 후반의 〈BOW AND ARROW〉와 〈ゴーゴー幽霊船〉이 회차에 따라 바뀌었습니다. 비교하기 쉽도록 나고야 둘째 날의 순번을 붙였습니다.</p>'+
 direct(nagoya,'일본 회차별 기록','source')+direct('https://makeitmetal.jp/live/yonezu-kenshi-setlist-20261209/','나고야 공연 기록','source')+
 '<h3>응원법과 영상</h3><p>응원 동작은 일본 공연을 관람한 팬들의 경험입니다. 한국 공연에서는 현장 안내를 따르고 주변 관객을 배려해 주세요. 공식 뮤직비디오가 있는 곡은 뮤직비디오를 먼저 재생합니다. 사이트 안에서 원곡 재생이 제한되면 공식 미리듣기나 YouTube 원곡 링크를 표시합니다. 아래 가사는 LRCLIB의 음원 시간을 따라가며, 발음은 Kuromoji 사전으로 변환합니다. 뜻은 지원되는 기기의 자동 번역으로, 영상 자막과 표현이 다를 수 있습니다. 21·22번은 공식 영화 예고편입니다.</p>'+
 '<h3>비공식 팬 가이드</h3><p>아티스트 및 주최 측과 무관한 팬 제작 페이지입니다. 표지에는 실제 공연 사진 대신 AI로 만든 이미지를 썼습니다. 관람일과 저장한 곡은 현재 브라우저에만 남습니다.</p>'+
 direct(officialTour,'공식 투어 일정','source')+direct('https://nol.yanolja.com/ticket/products/26015024','예매처 공지','source')+'</div>');
};
route();
