// Original lamp, painted note and procedural sound. No external files or stored settings.
const $ = selector => document.querySelector(selector);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const stops = $('#stops');
const main = document.querySelector('main');
const body = document.body;
const audio = window.AudioContext || window.webkitAudioContext;
const dock = document.createElement('div');
dock.className = 'xi-lights';
dock.hidden = true;
dock.innerHTML = `
<button type="button" id="xian-lantern" aria-label="点灯，点亮城墙上的灯笼" aria-disabled="false">
  <svg viewBox="0 0 64 80" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="xi-silk" cx="48%" cy="43%" r="58%">
        <stop stop-color="#ffeca6"/><stop offset=".39" stop-color="#ffa347"/>
        <stop offset=".75" stop-color="#d8461a"/><stop offset="1" stop-color="#891e15"/>
      </radialGradient>
      <linearGradient id="xi-brass">
        <stop stop-color="#bd7130"/><stop offset=".45" stop-color="#ffebaf"/><stop offset="1" stop-color="#c77936"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path stroke="#f8cb7f" stroke-width="1.2" d="M32 1v5m0 7-4-4 4-4 4 4-4 4"/>
      <path d="M23 14Q8 17 8 33T23 52h18q15-3 15-19T41 14Z" stroke="#ffc565" fill="url(#xi-silk)"/>
      <g stroke="#8b2810" stroke-width=".9" opacity=".79">
        <path d="M25 14C10 18 10 48 25 52M28 14C20 19 20 47 28 52M39 14c15 4 15 34 0 38M36 14c8 5 8 33 0 38"/>
      </g>
      <path stroke="#eeb458" stroke-width=".8" d="M10 23q22-6 44 0m0 20q-22 6-44 0M9 25q23-6 46 0m0 16q-23 6-46 0"/>
      <path stroke="#7b3619" fill="url(#xi-brass)" d="M20 15v-3h24v3l-12 2ZM20 51v3h24v-3l-12-2Z"/>
      <path fill="#b33c1a" stroke="#ffdd7a" d="m32 23 9 10-9 10-9-10Z"/>
      <path stroke="#ffe19a" stroke-width="1.2" d="M32 27v1m-4 3v-2h8v2m-5-1-2 4 6 3m-8-5h10m-3 0c0 3-2 4-5 5"/>
      <path stroke="#ffd28c" stroke-width="1.2" d="M32 54v9m-3-5 3 3 3-3-3-3Z"/>
      <path fill="#b42a1a" stroke="#e89953" d="M30 63q0-3 2-3t2 3l2 13-4-1-4 1Z"/>
      <path stroke="#ffb86a" d="M29 65h6m-4 1-.4 8m2.4-8 .4 8"/>
      <path class="xi-glint" fill="#fff3c9" d="M51 7q.5 6 5 6-4.5 0-5 6-.5-6-5-6 4.5 0 5-6ZM9 43q.5 4 4 4-3.5 0-4 4-.5-4-4-4 3.5 0 4-4Z"/>
    </g>
  </svg>
  <span>点灯</span>
</button>`;
const lamp = dock.querySelector('#xian-lantern');
const caption = lamp.querySelector('span');
const sound = document.createElement('button');
sound.type = 'button';
sound.id = 'xian-audio';
sound.setAttribute('aria-label','漫游音效');
sound.setAttribute('aria-pressed','false');
sound.title = '开启漫游音效';
sound.hidden = !audio;
sound.innerHTML = `
<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 9h3l5-4v14l-5-4H4Z"/>
  <path class="xi-off" d="m16 10 5 5m-5 0 5-5"/>
  <path class="xi-on" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
</svg><span>音效</span>`;

const spark = document.createElement('i');
spark.className = 'xi-spark'; spark.hidden = true;
spark.setAttribute('aria-hidden','true');
const receipt = document.createElement('div');
receipt.className = 'xi-receipt';
receipt.hidden = true;
receipt.setAttribute('aria-hidden','true');
receipt.innerHTML = '<i>◆</i><span></span>';
const live = document.createElement('div');
live.className = 'xi-visually-hidden'; live.setAttribute('role','status');
live.setAttribute('aria-atomic','true');

// Flight and picking happen in Three.js. A real focus target is still
// available for keyboard and assistive technology, not a 2D click target.
const claim = document.createElement('button');
claim.type = 'button';
claim.id = 'xian-claim';
claim.hidden = true;
claim.textContent = '收下灯笼的祝福';
claim.setAttribute('aria-controls','xian-blessing');

const blessing = document.createElement('div');
blessing.id = 'xian-blessing';
blessing.hidden = true;
blessing.innerHTML = '<button type="button" aria-label="收起祝福"><canvas aria-hidden="true"></canvas><strong>愿你岁岁长安</strong></button>';
const dismiss = blessing.querySelector('button');
const paper = blessing.querySelector('canvas');
main.append(sound,dock,spark,receipt,claim,blessing,live);

// Give the primer a user gesture (including on iOS); the active bus can then
// deliver delayed musical accents and footsteps without asking to play again.
let ac, bus, grain;
let muted = true, lastStep = -Infinity, beat = 0;
const playing = new Set();
function hush() {
  if (!ac || !bus) return;
  bus.gain.cancelScheduledValues(ac.currentTime);
  bus.gain.setValueAtTime(0,ac.currentTime);
  for (const source of playing) {
    try { source.stop(ac.currentTime); } catch {}
  }
  playing.clear();
}
function mute() {
  muted = true;
  sound.setAttribute('aria-pressed','false');
  sound.title = '开启漫游音效';
  hush();
  if (ac) ac.close().catch(() => {});
  ac = bus = grain = null;
}
function unlock() {
  if (!audio || muted || document.hidden) return false;
  try {
    if (!ac) {
      ac = new audio();
      bus = ac.createGain();
      bus.connect(ac.destination);
      grain = ac.createBuffer(1,Math.ceil(.13*ac.sampleRate),ac.sampleRate);
      const wave = grain.getChannelData(0);
      let seed = 62;
      for (let i=0; i<wave.length; i++) {
        seed = (Math.imul(seed,1664525)+1013904223)>>>0;
        wave[i]=(seed/2147483648-1)*Math.min(1,i/64)*(1-i/wave.length)**2;
      }
    }
    if (ac.state !== 'running') {
      const current = ac;
      ac.resume().catch(() => { if (ac===current) mute(); });
    }
    bus.gain.setValueAtTime(.24,ac.currentTime);
    return true;
  } catch { mute(); return false; }
}
function voice(source,t,peak,tail,attack=.008,filter=null) {
  const env = ac.createGain();
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(peak,t+attack);
  env.gain.exponentialRampToValueAtTime(.0001,t+tail);
  if (filter) source.connect(filter).connect(env);
  else source.connect(env);
  env.connect(bus);
  playing.add(source);
  source.onended = () => {
    playing.delete(source);
    source.disconnect();
    filter?.disconnect();
    env.disconnect();
  };
  source.start(t);
  source.stop(t+tail+.008);
}
function tone(t,hz,peak,tail,end=hz) {
  const source = ac.createOscillator();
  source.frequency.setValueAtTime(hz,t);
  source.frequency.exponentialRampToValueAtTime(end,t+tail);
  voice(source,t,peak,tail);
}
function grit(t,hz,peak,tail) {
  const source = ac.createBufferSource(), filter = ac.createBiquadFilter();
  source.buffer = grain;
  filter.type = 'bandpass'; filter.frequency.value = hz; filter.Q.value = .75;
  voice(source,t,peak,tail,.006,filter);
}
const patterns = {
  on:[[438,.19,.11,0],[681,.11,.18,.052]],
  select:[[423,.17,.075,0,346],[581,.09,.115,.045]],
  bridge:[[201,.25,.087,0,155],[428,.16,.19,.065],[573,.095,.21,.117]],
  court:[[381,.24,.16,0],[512,.12,.22,.091]],
  climb:[[352,.21,.115,0],[453,.19,.15,.066],[613,.13,.21,.137]],
  rampart:[[428,.19,.19,0],[573,.17,.27,.07],[854,.12,.26,.173]],
  light:[[312,.26,.11,0,204],[547,.28,.85,.048],[819,.19,.47,.049],[1227,.075,.26,.05],[548.7,.12,1.22,.052]],
  arriveLamp:[[672,.11,.22,0],[894,.072,.29,.074]],
  seal:[[177,.21,.12,0,111],[452,.12,.3,.014],[675,.11,.38,.059]],
  close:[[351,.13,.085,0,318]],
};
function play(kind,surface,startDelay=0,primed=false) {
  if (muted || !ac || !bus || document.hidden || (!primed&&ac.state!=='running')) return;
  const now = ac.currentTime+.012+startDelay;
  try {
    if (kind==='step') {
      const at = performance.now(), wood = surface==='wood';
      if (at-lastStep<212) return;
      lastStep = at;
      const foot = (++beat%2===0) ? .94 : 1.06;
      grit(now,(wood?665:1210)*foot,wood?.21:.29,wood?.085:.062);
      tone(now,(wood?181:134)*foot,wood?.17:.145,.082,wood?110:76);
      return;
    }
    if (kind==='paper') {
      grit(now,2140,.19,.092);
      for(let i=1;i<=6;i++) grit(now+.083*i,830+174*i,.115-.01*i,.12);
      return;
    }
    if (kind==='light') grit(now,1692,.17,.094);
    if (kind==='seal') grit(now,1445,.23,.083);
    for (const [hz,peak,sec,offset,end] of patterns[kind]||[]) tone(now+offset,hz,peak,sec,end);
  } catch { mute(); }
}
function warmByGesture(event) {
  if (event.isTrusted && !muted && ac?.state !== 'running') unlock();
}
window.addEventListener('pointerdown',warmByGesture,{capture:true,passive:true});
window.addEventListener('keydown',warmByGesture,{capture:true,passive:true});
sound.addEventListener('click',e => {
  if (!e.isTrusted) return;
  if (!muted) { mute(); return; }
  muted = false;
  if (!unlock()) return;
  sound.setAttribute('aria-pressed','true');
  sound.title = '关闭漫游音效';
  play('on',undefined,0,true);
});

const landmarks = {bridge:'踏上吊桥',court:'抵达瓮城',climb:'沿阶登城',rampart:'登上城墙'};
let receiptTimer, lastArrival=-Infinity;
function clearReceipt() { clearTimeout(receiptTimer); receipt.hidden=true; }
function arrival(kind,surface) {
  const label = landmarks[kind];
  if (!label || performance.now()-lastArrival<470) return;
  lastArrival = performance.now();
  play(kind,surface);
  if (kind!=='climb' || !body.classList.contains('lv-xian-climb')) {
    receipt.querySelector('span').textContent = label;
    receipt.hidden = false;
    clearTimeout(receiptTimer);
    receiptTimer = setTimeout(clearReceipt,1380);
  }
  // Don't interrupt the announcement for the available reward.
  if (phase==='idle') live.textContent = label;
}
window.addEventListener('lvyou:xian-journey',e => {
  const {kind,surface} = e.detail || {};
  if (document.hidden || !body.classList.contains('ready')) return;
  if (kind==='step'||kind==='select') play(kind,surface);
  else arrival(kind,surface);
});

// A small illuminated handscroll. The two rolls wind down at different rates,
// exposing full-size ink (never scaled lettering). The loose end catches the wind
// after the rolls part; the reader's left edge is heavier and almost still.
const ctx=paper.getContext('2d');
const W=196,H=46;
const dpi=Math.min(3,Math.max(2,Math.ceil(window.devicePixelRatio||1)));
paper.width=(W+24)*dpi;
paper.height=(H+28)*dpi;
const glyphs=Array.from(blessing.querySelector('strong').textContent);
const serif='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif';
if(ctx)blessing.classList.add('is-paper');
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const {sin,cos,PI}=Math;
let grainMap;
function fibers(){
  // A tiny, deterministic tile, made only after the visitor touches the lantern.
  const tile=document.createElement('canvas');
  tile.width=144;tile.height=96;
  const g=tile.getContext('2d');
  if(!g)return null;
  let seed=723;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<950;i++){
    g.fillStyle=i%3?'#8b4c2116':'#fff9c46b';
    g.fillRect(random()*144,random()*96,1+random()*5,.6+random());
  }
  return ctx.createPattern(tile,'repeat');
}

function paintPaper(seconds,staticPaper){
  const f=staticPaper?1:clamp(seconds/1.08);
  const opened=ease((f-.095)/.905);
  const dusk=staticPaper?0:Math.max(seconds-1,0);
  const sway=ease(dusk/.65);
  const pulse=sin(dusk*1.83+.5)+.38*sin(dusk*3.2-.7)+.2*cos(dusk*5.4);
  const gust=sway*(.8+.48*sin(dusk*.95)+.44*cos(dusk*1.39));
  const l=90-84*opened, r=107+82*opened;
  const shade=(x,a,b)=>{
    const g=ctx.createLinearGradient(x,0,x+a,0);
    for(const [k,v] of b)g.addColorStop(k,v);
    return g;
  };
  // Differential lift and twist along the paper's length, not rotation of a flat card.
  function bend(x,side=0) {
    const u=clamp((x-l)/(r-l));
    const curl=u**3;
    const ripple=sin(6.7*u-2.93*dusk)*.66+cos(4.6*u-1.36*dusk)*.34;
    return H*.5+side*19.5
      +(.78+.56*side)*sin(PI*u)*opened
      +sway*(.37*pulse+u*ripple*1.7)
      +curl*(-.65*opened-.8*side*gust+gust*(3.5*ripple-1.8))
      -sin(f*PI)*(.9+1.4*u);
  }
  ctx.setTransform(dpi,0,0,dpi,12*dpi,14*dpi);
  ctx.clearRect(-12,-14,W+24,H+28);
  ctx.save();
  ctx.globalAlpha=staticPaper?1:.55+.45*ease(f/.10);
  const edge=(side,offset,direction,begin=false)=>{
    const x0=direction>0?l:r;
    for(let n=0;n<=26;n++){
      const x=x0+direction*(r-l)*n/26;
      const y=bend(x,side)+offset;
      if(begin&&!n)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
  };
  ctx.beginPath();edge(-1,0,1,true);edge(1,0,-1);ctx.closePath();
  ctx.fillStyle=shade(l,r-l,[[0,'#ba7843'],[.10,'#f5cf96'],[.44,'#fff1cb'],[.8,'#ffdfaa'],[1,'#c98545']]);
  ctx.fill();
  ctx.save();ctx.clip();
  if(grainMap){ctx.fillStyle=grainMap;ctx.fill();}
  for(const side of [-1,1]){
    for(const [inset,tint] of [[2.4,'#91401f92'],[3.9,'#ba813952']]){
      ctx.beginPath();edge(side,-side*inset,1,true);
      ctx.strokeStyle=tint;ctx.lineWidth=.65;ctx.stroke();
    }
  }
  // Cinnabar seal with an uninked outer rule, then six dark brush characters.
  const sealX=l+20;
  ctx.save();ctx.translate(sealX,bend(sealX));ctx.rotate(-.06);
  ctx.fillStyle='#a93b28';ctx.fillRect(-9,-9,18,18);
  ctx.strokeStyle='#ffe6b6';ctx.lineWidth=.68;ctx.strokeRect(-7.45,-7.45,14.9,14.9);
  ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(0,-4);ctx.moveTo(-5,-2);
  ctx.lineTo(-5,-4);ctx.lineTo(5,-4);ctx.lineTo(5,-2);ctx.moveTo(-5,0);
  ctx.lineTo(5,0);ctx.moveTo(-.3,-3);ctx.lineTo(-3,2);ctx.lineTo(4,5);
  ctx.moveTo(3,-1);ctx.quadraticCurveTo(2,4,-5,5);ctx.lineWidth=1.15;ctx.stroke();ctx.restore();
  ctx.fillStyle='#63271b';ctx.font='650 17px "Kaiti SC","STKaiti",'+serif;
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(let j=0;j<glyphs.length;j++){
    const x=l+42+j*19.85;
    ctx.fillText(glyphs[j],x,H*.5+.62*(bend(x)-H*.5));
  }
  if(opened>.89){
    ctx.save();ctx.translate(r-15,bend(r-15));ctx.strokeStyle='#812b20';ctx.lineWidth=1.13;
    ctx.beginPath();ctx.moveTo(-3.5,-3.5);ctx.lineTo(3.5,3.5);
    ctx.moveTo(-3.5,3.5);ctx.lineTo(3.5,-3.5);ctx.stroke();ctx.restore();
  }
  // Glints roll across the paper as the changing normal catches the lantern.
  const glint=r-24+7*pulse;
  ctx.fillStyle=shade(glint-36,72,[[0,'#ffffff00'],[.40,'#fff4cd26'],[.80,'#9c592022'],[1,'#80502300']]);
  ctx.fillRect(l,-10,r-l,H+20);ctx.restore();

  for(const [x,dir] of [[l,-1],[r,1]]){
    const radius=Math.sqrt((1-opened)*(dir>0?50:32)+6.5);
    const top=bend(x,-1)-1,bottom=bend(x,1)+1;
    ctx.save();ctx.translate(x,top);
    const len=bottom-top;
    ctx.fillStyle=shade(-radius,2*radius,[[0,'#743419'],[.11,'#cc864a'],[.39,'#fff1c5'],[.62,'#fad796'],[.83,'#c17d36'],[1,'#8b4521']]);
    ctx.fillRect(-radius,0,2*radius,len);
    ctx.fillStyle='#8d341c90';ctx.fillRect(-radius,2,radius*2,1);ctx.fillRect(-radius,len-3,radius*2,1);
    const seam=radius*cos(13*f*dir+.5);
    if(f<1){
      ctx.fillStyle='#ffeca078';
      ctx.fillRect(seam,1,.8,len-2);
    }
    for(const y of [0,len]){
      ctx.fillStyle='#953c23';ctx.beginPath();ctx.ellipse(0,y,radius+.46,1.47,0,0,2*PI);ctx.fill();
      ctx.fillStyle='#fcce72';ctx.fillRect(-radius+.45,y-.62,radius*1.45,1);
    }
    ctx.restore();
  }
  ctx.restore();
}

function unroll({x,y},resume=false){
  cancelAnimationFrame(rollFrame);
  if (!ctx) { blessing.dataset.paper='static';return; }
  grainMap??=fibers();
  const still=reduce.matches;
  if (!resume){
    if(still)play('seal');
    else play('paper');
  }
  const b=blessing.getBoundingClientRect();
  const dx=Number.isFinite(x)?x-b.left-b.width/2:0;
  const dy=Number.isFinite(y)?y-b.top-b.height/2:0;
  const start=performance.now();
  let last=-Infinity,previous=start,seconds=resume?1.08:0;
  function frame(now){
    if (phase!=='read')return;
    // Don't skip the entire roll on a late WebGL frame. No catch-up burst
    // on the following frames, and a hard ceiling for very slow renderers.
    seconds+=Math.min(.125,Math.max(0,(now-previous)/1000));
    previous=Math.max(previous,now);
    if(now-start>=3200)seconds=Math.max(seconds,1.08);
    const settled=still||seconds>=1.08;
    if (!settled || blessing.dataset.paper==='roll' || now-last>32){
      const progress=settled?1:ease(seconds/.91);
      // Begin at the 3D pick, then settle in the clear space just below it.
      paper.style.transform=progress===1?'':('translate('+(dx*(1-progress))+'px,'+(dy*(1-progress))+'px)');
      const state=still?'static':settled?'wind':'roll';
      if (blessing.dataset.paper!==state){
        if (state==='wind' && !resume) play('seal');
        blessing.dataset.paper=state;
      }
      paintPaper(seconds,still);
      last=now;
    }
    if(!still)rollFrame=requestAnimationFrame(frame);
  }
  frame(performance.now());
}

let near=false, selected=false, phase='idle', sparkTimer, rollFrame=0, returnFocus=false;
const blocked = () => document.hidden || Boolean($('dialog[open], #lv-flight:not([hidden])'));

function clearLight(restore=false) {
  const focused = document.activeElement===claim || blessing.contains(document.activeElement);
  const reset = phase!=='idle';
  phase='idle';
  clearTimeout(sparkTimer);
  cancelAnimationFrame(rollFrame);
  spark.hidden = claim.hidden = blessing.hidden = true;
  delete blessing.dataset.paper;
  dock.classList.remove('is-lit');
  lamp.setAttribute('aria-label','点灯，点亮城墙上的灯笼');
  lamp.setAttribute('aria-disabled','false');
  caption.textContent = '点灯';
  if (reset) {
    live.textContent='';
    window.dispatchEvent(new Event('lvyou:xian-reset'));
  }
  if (restore && focused && !dock.hidden && returnFocus) lamp.focus({preventScroll:true});
}
function resetLight(restore) { clearLight(restore); clearReceipt(); }

window.addEventListener('lvyou:xian-abort',()=>resetLight(false));
window.addEventListener('lvyou:xian-landed',()=>{
  if (phase!=='lifting' || dock.hidden || document.hidden) return;
  phase='landed';
  claim.hidden=false;
  lamp.setAttribute('aria-disabled','false');
  lamp.setAttribute('aria-label','重新点灯，再迎一盏');
  caption.textContent='再放';
  live.textContent='灯笼停稳了，点它收下祝福';
  if (!blocked()) play('arriveLamp');
});
claim.addEventListener('click',e=>{
  // The world decides whether the lantern is really there and reachable.
  if (!e.isTrusted || e.detail!==0 || phase!=='landed' || blocked()) return;
  window.dispatchEvent(new Event('lvyou:xian-claim-key'));
});
window.addEventListener('lvyou:xian-claim',e=>{
  if (phase!=='landed' || blocked() || dock.hidden) return;
  const key=document.activeElement===claim;
  phase='read';
  window.dispatchEvent(new Event('lvyou:xian-received'));
  clearReceipt();
  lamp.setAttribute('aria-disabled','true');
  lamp.setAttribute('aria-label','祝福已收下');
  caption.textContent='已收';
  claim.hidden=true;
  blessing.hidden=false;
  returnFocus ||= key;
  if (key) dismiss.focus({preventScroll:true});
  live.textContent='愿你岁岁长安';
  unroll(e.detail||{});
});
dismiss.addEventListener('click',()=>{clearLight(true);play('close');});
window.addEventListener('keydown',e=>{
  if (e.key==='Escape' && !blocked() && phase!=='idle') clearLight(true);
});
reduce.addEventListener('change',()=>{
  if (phase==='read') unroll({},true);
});

function refresh() {
  const ready = body.classList.contains('ready');
  const hidden = !ready || !(near||selected) || body.classList.contains('lv-xian-climb');
  sound.hidden = !audio || !ready;
  if (dock.hidden===hidden) return;
  dock.hidden = hidden;
  if (hidden) resetLight(false);
}
function glintAt(e) {
  if (reduce.matches) return;
  const rect = lamp.getBoundingClientRect();
  const {x,y} = e.detail || {};
  const mouse = e.type==='click' && e.detail>0;
  const p = Number.isFinite(x) && Number.isFinite(y) ? [x,y] : mouse ? [e.clientX,e.clientY] : [rect.left+rect.width/2,rect.top+31];
  spark.style.left = p[0]+'px';
  spark.style.top = p[1]+'px';
  spark.hidden = false;
  sparkTimer = setTimeout(() => spark.hidden = true,610);
}
function light(e) {
  if (blocked() || dock.hidden || phase!=='idle') return;
  phase='lifting';
  returnFocus = document.activeElement===lamp || e.detail===0;
  dock.classList.add('is-lit');
  lamp.setAttribute('aria-disabled','true');
  caption.textContent = '已亮';
  $('#detail').hidden = true;
  clearReceipt();
  glintAt(e);
  live.textContent = '灯已点亮，正飘向夜空';
  play('light');
  window.dispatchEvent(new CustomEvent('lvyou:xian-light',{detail:{reduced:reduce.matches}}));
}
lamp.addEventListener('click',e=>{
  if (blocked()) return;
  if (phase==='landed') clearLight();
  light(e);
});
window.addEventListener('lvyou:xian-tap',light);
window.addEventListener('lvyou:xian-stop',e => {
  selected = e.detail?.index===2;
  if (!selected) near = false;
  if (e.detail?.index===-1) lastArrival=-Infinity;
  if (phase!=='idle') resetLight(false);
  refresh();
});
window.addEventListener('lvyou:xian-near',e => {
  near = !!e.detail?.near;
  refresh();
});
const observer = new MutationObserver(() => {
  selected = stops.children[2]?.getAttribute('aria-pressed')==='true';
  refresh();
});
observer.observe(stops,{childList:true,subtree:true,attributeFilter:['aria-pressed']});
observer.observe(body,{attributeFilter:['class']});
refresh();
window.addEventListener('pagehide',() => { resetLight(false); mute(); });
document.addEventListener('visibilitychange',() => {
  if (!document.hidden) return;
  resetLight(false);
  hush();
  if (ac?.state==='running') ac.suspend().catch(() => {});
});
