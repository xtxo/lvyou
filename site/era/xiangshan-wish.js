const css=document.createElement('link');
css.rel='stylesheet';css.href=new URL('./xiangshan-wish.css',import.meta.url);
document.head.append(css);
const root=document.createElement('div');
root.className='wish-root';
root.innerHTML=`
<div class="wish-dock">
  <button type="button" id="wish-open"><span class="wish-seal" aria-hidden="true">愿</span><span><strong>挂一张红签</strong><small id="wish-dock-counter">香山 · 许愿树</small></span><span aria-hidden="true">↗</span></button>
</div>
<dialog class="wish-dialog" id="wish-dialog" aria-labelledby="wish-title">
  <div class="wish-sheet">
    <button class="wish-close" type="button" aria-label="关闭许愿">×</button>
    <p class="wish-kicker">京西 · 香山　／　LVYOU.APP</p>
    <h2 id="wish-title">把愿望交给秋风</h2>
    <p class="wish-intro">选一句祝福，或写下自己的心愿。不用登录，也不用留下姓名。</p>
    <form class="wish-form">
      <fieldset><legend>挑一张红签</legend><div class="wish-picks"></div></fieldset>
      <label class="wish-own" for="wish-text">或者写下你的心愿 <small>2–40 字</small></label>
      <textarea id="wish-text" rows="2" placeholder="愿……" maxlength="80" autocomplete="off" aria-describedby="wish-rules"></textarea>
      <p id="wish-rules">这里只收个人祝福。请勿填写真实姓名、电话、链接、广告或攻击性内容；自写红签先审核。</p>
      <button class="wish-submit" type="submit">系上红签 <span aria-hidden="true">↗</span></button>
      <p class="wish-status" role="status" aria-live="polite"></p>
    </form>
    <div class="wish-public"><p><strong>风里有信</strong> <span class="wish-total"></span></p><ul></ul></div>
    <details class="wish-about"><summary>关于北京香山</summary><p>香山是北京西山的皇家园林，黄栌是代表性的红叶树种，香炉峰俗称“鬼见愁”。本场景是原创演绎，许愿树是虚拟互动，非实体景点。<a href="https://gygl.beijing.gov.cn/dwjj/dwjj_zsdw/201911/t20191129_728909.html" target="_blank" rel="noopener noreferrer">北京市公园管理中心资料 ↗</a></p></details>
  </div>
</dialog>
<div class="wish-toast" aria-live="polite" role="status" hidden></div>`;
document.body.append(root);
const q=s=>root.querySelector(s);
const dialog=q('dialog'),form=q('form'),ta=q('textarea'),picks=q('.wish-picks'),submit=q('.wish-submit');
const endpoint='/api/xiangshan-wishes';
let active='',lastBody='',requestId='',submitting=false,noticeTimer,statsVersion=0;
function deadline(ms){if(typeof AbortSignal.timeout==='function')return AbortSignal.timeout(ms);const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal;}
const defaults=[
 ['peace','愿家人平安喜乐'],['health','愿岁岁健康，日日心安'],['study','愿所学有成，所行有光'],
 ['love','愿相爱的人常相伴'],['journey','愿山海皆可赴，归来有灯火'],['dream','愿心中所念，来日可期']
].map(([id,text])=>({id,text}));
function renderPicks(list){
 picks.replaceChildren();
 for(const {id,text} of list){
  const b=document.createElement('button');
  b.type='button';b.textContent=text;b.setAttribute('aria-pressed',String(active===id));
  b.addEventListener('click',()=>{active=active===id?'':id;ta.value='';for(const item of picks.children)item.setAttribute('aria-pressed',String(item===b&&!!active));q('.wish-status').textContent='';});
  picks.append(b);
 }
}
function event(name,detail){window.dispatchEvent(new CustomEvent(name,{detail}));}
function state(data){
 if(Number.isSafeInteger(data.count)&&data.count>=0){
  q('.wish-total').textContent=data.count+' 张红签已挂上';
  q('#wish-dock-counter').textContent=data.count?data.count+' 张红签已挂上':'香山 · 许愿树';
  event('lvyou:wish-count',{count:data.count});
  window.lvXiangshanWishCount=data.count;
 }
 if(Array.isArray(data.wishes)){
  const ul=q('.wish-public ul');ul.replaceChildren();
  for(const item of data.wishes.slice(0,6)){
   const li=document.createElement('li');li.textContent=item.text;ul.append(li);
  }
 }
}
async function refresh(){
 const version=++statsVersion;
 try{
  const r=await fetch(endpoint,{cache:'no-store',signal:deadline(7000)});
  if(!r.ok)return;
  const body=await r.json();if(version!==statsVersion)return;
  if(Array.isArray(body.presets)&&body.presets.length&&picks.childElementCount===0)renderPicks(body.presets);
  state(body);
 }catch{}
}
function open(){
 if(dialog.open)return;
 if(typeof dialog.showModal!=='function')return;
 dialog.showModal();q('.wish-close').focus({preventScroll:true});refresh();
}
q('#wish-open').addEventListener('click',()=>event('lvyou:wish-open'));
window.addEventListener('lvyou:wish-open',open);
q('.wish-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
ta.addEventListener('input',()=>{active='';for(const b of picks.children)b.setAttribute('aria-pressed','false');q('.wish-status').textContent='';});
function message(text){q('.wish-status').textContent=text;}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(submitting)return;
 const text=ta.value.normalize('NFC').trim();
 const payload=text?{text}:{presetId:active};
 if(!text&&!active){message('请先选一句祝福，或写一个心愿。');return;}
 if(text&&([...text].length<2||[...text].length>40||/[\r\n]/.test(text))){message('请写 2–40 个字，不要换行。');return;}
 const body=JSON.stringify(payload);
 if(body!==lastBody||!requestId){lastBody=body;requestId=crypto.randomUUID();}
 submitting=true;submit.disabled=true;q('.wish-form').setAttribute('aria-busy','true');message('正在送出红签…');
 try{
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId}),signal:deadline(10000)});
  const result=await r.json();
  if(!r.ok){message(typeof result.error==='string'?result.error:'没能送出，请稍后再试。');return;}
  if(!['approved','pending'].includes(result.status))throw Error('Unexpected status');
  ++statsVersion;
  state(result);ta.value='';active='';lastBody=requestId='';renderPicks(defaults);
  if(result.status==='approved'){
   message('红签已挂好。');dialog.close();
   event('lvyou:wish-hung');
   const t=q('.wish-toast');t.hidden=false;t.textContent='红签挂好了。愿所念有回响。';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{t.hidden=true;t.textContent=''},4300);
  }else message('心愿已收到，审核通过后才会公开。');
  refresh();
 }catch{message('暂时没收到确认，请原样重试，不会重复提交。');}
 finally{submitting=false;submit.disabled=false;q('.wish-form').removeAttribute('aria-busy');}
});
renderPicks(defaults);
refresh();
