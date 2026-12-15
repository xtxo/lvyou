const style=document.createElement('link');
style.rel='stylesheet';style.href=new URL('./xiangshan-wish.css?v=ritual1',import.meta.url);
document.head.append(style);
const root=document.createElement('div');
root.className='wish-root';
root.innerHTML=`
<svg class="rit-defs" aria-hidden="true"><defs>
<symbol id="rit-burner" viewBox="0 0 36 36"><path d="M8 17h20M10 18c0 6 3 10 8 10s8-4 8-10M13 27l-2 5m12-5 2 5M10 21c-5 0-7-3-5-6 1-2 3-2 4 0m18 6c5 0 7-3 5-6-1-2-3-2-4 0M15 15l-1-8m4 8V4m3 11 1-8" /></symbol>
<symbol id="rit-tag" viewBox="0 0 36 36"><path d="m18 11-7 6v13l7 3 7-3V17l-7-6Zm0 0V8c0-5 6-5 6-1 0 2-3 3-6 4Zm-3 10h6m-6 4h6"/></symbol>

</defs></svg>
<div class="rit-dock" aria-label="香山祈愿">
<button type="button" id="rit-read" aria-label="读红签"><svg aria-hidden="true"><use href="#rit-tag"/></svg><span>读签</span></button>
<button type="button" id="rit-open" aria-label="在香炉前许愿"><svg aria-hidden="true"><use href="#rit-burner"/></svg><span>许愿</span></button>
</div>
<section class="rit-reader" hidden aria-label="红签">
<div class="rit-reader-paper">
<button class="rit-x rit-read-close" type="button" aria-label="收起红签">×</button>
<div class="rit-thread" aria-hidden="true"><i></i></div>
<div class="rit-stamp" aria-hidden="true">愿</div>
<p class="rit-source">香山 · 红叶有信</p>
<blockquote aria-live="polite"></blockquote>
<div class="rit-read-base"><small class="rit-kind"></small><button class="rit-next" type="button" aria-label="下一张红签">下一签 <span aria-hidden="true">↻</span></button></div>
</div>
</section>
<dialog class="rit-dialog" id="wish-dialog" aria-labelledby="rit-title">
<form class="rit-form">
<button type="button" class="rit-x rit-close" aria-label="收起香炉">×</button>
<h2 id="rit-title">点一炷香</h2>
<div class="rit-trio" aria-label="选择一份心愿"></div>
<div class="rit-draft" hidden>
 <p class="rit-preview"></p>
 <textarea id="rit-text" rows="2" maxlength="80" spellcheck="false" placeholder="愿……" aria-label="写下心愿，不超过四十字" hidden></textarea>
 <button type="submit" class="rit-submit">系上红签 <span aria-hidden="true">↗</span></button>
</div>
<p class="rit-status" role="status" aria-live="polite"></p>
</form>
</dialog>
<div class="rit-toast" role="status" hidden>红签挂好了</div>`;
document.body.append(root);
const sceneSubtitle=document.querySelector('#subtitle');
if(sceneSubtitle)sceneSubtitle.textContent='点红签读愿 · 到香炉许愿';
const q=s=>root.querySelector(s);
const reader=q('.rit-reader'),dialog=q('dialog'),form=q('form'),trio=q('.rit-trio'),textBox=q('textarea'),toast=q('.rit-toast');
const endpoint='/api/xiangshan-wishes';
function protectPointerClick(surface){
 let pressed=false;
 surface.addEventListener('pointerdown',()=>{pressed=true;});
 surface.addEventListener('pointercancel',()=>{pressed=false;});
 surface.addEventListener('click',e=>{
  const ownPress=pressed;pressed=false;
  if(e.detail>0&&!ownPress){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 return ()=>{pressed=false;};
}
// A native click synthesized after a scene tap may be retargeted to an
// overlay that appeared during pointerup. This does not affect keyboard clicks.
const resetDialogPress=protectPointerClick(dialog),resetReaderPress=protectPointerClick(reader);
const starters=[
 ['peace','愿家人平安喜乐'],['journey','愿山海皆可赴，归来有灯火'],
 ['health','愿岁岁健康，日日心安'],['study','愿所学有成，所行有光'],
 ['love','愿相爱的人常相伴'],['dream','愿心中所念，来日可期']
];
const presetById=new Map(starters);
const svg='<svg aria-hidden="true" viewBox="0 0 54 96"><path class="rit-smoke" d="M29 27c-12-8 10-13-1-23m-4 25c-6-5 0-9 1-13"/><path class="rit-stick" d="M27 81V33"/><circle class="rit-ember" cx="27" cy="33" r="3"/><path class="rit-sand" d="M15 83q12-10 24 0m-28 4h32"/></svg>';
let feed=[],shown=0,isSample=true,selected='',inFlight=false,lastPayload='',requestId='',poll=0,noticeTimer,readerFrom;
const signal=ms=>{if(typeof AbortSignal.timeout==='function')return AbortSignal.timeout(ms);const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;};
function event(name,detail){window.dispatchEvent(new CustomEvent(name,{detail}));}
function reflect(body){
 if(Number.isSafeInteger(body.count)&&body.count>=0){window.lvXiangshanWishCount=body.count;event('lvyou:wish-count',{count:body.count});}
 if(Array.isArray(body.wishes)){
  feed=body.wishes.flatMap(x=>typeof x?.text==='string'&&x.text.trim()&&[...x.text].length<=40?[x.text]:[]).slice(0,24);
  window.lvXiangshanWishFeedLength=feed.length;
  event('lvyou:wish-feed',{length:feed.length});
 }
}
async function refresh(){
 const order=++poll;
 try{
  const r=await fetch(endpoint,{cache:'no-store',signal:signal(7000)});
  if(!r.ok)return;
  const j=await r.json();if(order===poll)reflect(j);
 }catch{}
}
function hideReader(focus=false){reader.hidden=true;if(focus)readerFrom?.focus?.({preventScroll:true});}
function read(detail,focus=false){
 if(dialog.open||document.querySelector('#lv-flight.lv-in:not(.lv-reveal)'))return;
 if(reader.hidden&&focus)readerFrom=document.activeElement;
 const sample=Number.isSafeInteger(detail?.sample)?detail.sample:null;
 const posted=Number.isSafeInteger(detail?.index)&&typeof feed[detail.index]==='string'?detail.index:null;
 isSample=posted===null&&(sample!==null||!feed.length);
 const choices=isSample?starters:feed;
 if(!choices.length)return;
 shown=((posted??sample??0)%choices.length+choices.length)%choices.length;
 const text=isSample?choices[shown][1]:choices[shown];
 q('.rit-kind').textContent=isSample?'站内祝福':'旅人红签';
 q('blockquote').textContent=text;
 q('.rit-next').hidden=!feed.length&&starters.length<2;
 const paper=q('.rit-reader-paper');
 const ox=Number.isFinite(detail?.x)?detail.x:innerWidth*.48;
 const oy=Number.isFinite(detail?.y)?detail.y:innerHeight*.3;
 paper.style.setProperty('--rit-from-x',Math.max(-180,Math.min(180,(ox-innerWidth*.5)*.68))+'px');
 paper.style.setProperty('--rit-from-y',Math.max(-200,Math.min(170,(oy-innerHeight*.47)*.68))+'px');
 resetReaderPress();reader.hidden=false;paper.classList.remove('rit-arrival');void paper.offsetWidth;paper.classList.add('rit-arrival');
 if(focus)q('.rit-read-close').focus({preventScroll:true});
}
function next(){
 if(feed.length){read({index:isSample?0:(shown+1)%feed.length});return;}
 read({sample:(shown+1)%starters.length});
}
q('#rit-read').onclick=()=>{read({},true);if(!feed.length)refresh();};
q('.rit-read-close').onclick=()=>hideReader(true);
q('.rit-next').onclick=next;
window.addEventListener('lvyou:wish-read',e=>read(e.detail));
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!reader.hidden)hideReader(true);});
function select(id){
 if(inFlight)return;
 selected=id;
 trio.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rit===id)));
 q('.rit-draft').hidden=false;
 const hand=id==='write';
 textBox.hidden=!hand;
 q('.rit-preview').textContent=hand?'':presetById.get(id);
 q('.rit-preview').hidden=hand;
 q('.rit-status').textContent=hand?'自写红签先审核。':'';
 if(hand)textBox.focus({preventScroll:true});
}
for(const [id,label] of [['peace','家人'],['journey','前路'],['write','自写']]){
 const b=document.createElement('button');b.dataset.rit=id;b.type='button';b.setAttribute('aria-pressed','false');
 b.innerHTML=svg;
 const s=document.createElement('span');s.textContent=label;b.append(s);b.onclick=()=>select(id);trio.append(b);
}
function reset(){
 selected='';textBox.value='';q('.rit-draft').hidden=true;q('.rit-status').textContent='';
 trio.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
}
function open(){
 if(dialog.open||typeof dialog.showModal!=='function'||document.querySelector('#lv-flight.lv-in:not(.lv-reveal)'))return;
 hideReader();backdropPress=false;resetDialogPress();dialog.showModal();
 q('.rit-close').focus({preventScroll:true});
}
q('#rit-open').onclick=()=>event('lvyou:wish-open');
window.addEventListener('lvyou:wish-open',open);
q('.rit-close').onclick=()=>dialog.close();
// A touch that opens the scene dialog can synthesize its click on the new
// backdrop. Only close for a new press that actually starts on the backdrop.
let backdropPress=false;
dialog.addEventListener('pointerdown',e=>{backdropPress=e.target===dialog;});
dialog.addEventListener('pointercancel',()=>{backdropPress=false;});
dialog.onclick=e=>{if(e.target===dialog&&backdropPress)dialog.close();backdropPress=false;};
textBox.addEventListener('input',()=>{q('.rit-status').textContent='自写红签先审核。';});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(inFlight||!selected)return;
 const text=textBox.value.normalize('NFC').trim();
 const hand=selected==='write';
 const status=q('.rit-status'),submit=q('.rit-submit');
 if(hand&&([...text].length<2||[...text].length>40||/[\r\n]/.test(text))){
  status.textContent='写 2–40 字，不换行。';textBox.focus();return;
 }
 const data=hand?{text}:{presetId:selected};
 const payload=JSON.stringify(data);
 if(payload!==lastPayload||!requestId){lastPayload=payload;requestId=crypto.randomUUID();}
 inFlight=true;submit.disabled=true;form.setAttribute('aria-busy','true');status.textContent='正在系红签…';
 try{
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,requestId}),signal:signal(10000)});
  const body=await r.json();
  if(!r.ok){status.textContent=typeof body.error==='string'?body.error:'暂时没系上，请再试。';return;}
  if(!['approved','pending'].includes(body.status))throw Error('unexpected');
  ++poll;reflect(body);reset();lastPayload=requestId='';
  if(body.status==='approved'){
   dialog.close();event('lvyou:wish-hung');
   toast.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{toast.hidden=true;},3400);
  }else{status.textContent='已送审，通过后挂上。';}
  refresh();
 }catch{status.textContent='没收到确认，原样重试即可。';}
 finally{inFlight=false;submit.disabled=false;form.removeAttribute('aria-busy');}
});
refresh();
