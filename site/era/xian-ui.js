import {isSoundEnabled,setSoundEnabled,watchSound,onAudioGesture} from '../assets/scene-sound.js?v=1';
// Local light controls and opt-in synthesized sound; the wish is painted on world geometry.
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
const guide=document.createElement('div');
guide.className='xi-ground-guide';guide.hidden=true;guide.setAttribute('aria-hidden','true');
guide.textContent='沿城墙向前，靠近或轻点地上的灯';
main.append(guide);
const lamp = dock.querySelector('#xian-lantern');
const caption = lamp.querySelector('span');
const sound = document.createElement('button');
sound.type = 'button';
sound.id = 'xian-audio';
sound.setAttribute('data-lv-audio','');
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

// Everything seen on the lantern is in Three.js. This separate native
// action is only revealed on keyboard focus, and never intercepts a tap.
const claim = document.createElement('button');
claim.type = 'button';
claim.id = 'xian-claim';
claim.hidden = true;
claim.textContent = '收下灯笼的祝福';
main.append(sound,dock,spark,receipt,claim,live);

// Give the primer a user gesture (including on iOS); the active bus can then
// deliver delayed musical accents and footsteps without asking to play again.
let ac, bus, grain;
let muted = !isSoundEnabled(), lastStep = -Infinity, beat = 0;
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
function releaseAudio() {
  hush();
  if (ac) ac.close().catch(() => {});
  ac = bus = grain = null;
}
watchSound(on=>{
  muted = !on;
  sound.setAttribute('aria-pressed',String(on));
  sound.title = on?'关闭漫游音效':'开启漫游音效';
  if (!on) releaseAudio();
});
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
      ac.resume().catch(() => { if (ac===current && current.state === 'closed') releaseAudio(); });
    }
    bus.gain.setValueAtTime(.24,ac.currentTime);
    return true;
  } catch { releaseAudio(); return false; }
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
  } catch { releaseAudio(); }
}
onAudioGesture(()=>{if(ac?.state!=='running')unlock();});
sound.addEventListener('click',e=>{
  if (!e.isTrusted) return;
  const on=!isSoundEnabled();
  setSoundEnabled(on);
  if(on&&unlock())play('on',undefined,0,true);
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

let near=false, selected=false, phase='idle', sparkTimer;
const blocked = () => document.hidden || Boolean($('dialog[open], #lv-flight:not([hidden])'));
const announce = text => { live.textContent=text; };
function clearLight(restore=false, clearWorld=true) {
  const focused = document.activeElement===claim;
  const reset = phase!=='idle';
  phase='idle';guide.hidden=true;
  clearTimeout(sparkTimer);
  spark.hidden = claim.hidden = true;
  claim.removeAttribute('aria-disabled');
  claim.textContent='收下灯笼的祝福';
  dock.classList.remove('is-lit');
  lamp.setAttribute('aria-label','点灯，点亮城墙上的灯笼');
  lamp.setAttribute('aria-disabled','false');
  caption.textContent = '点灯';
  if (reset && clearWorld) {
    announce('');
    window.dispatchEvent(new Event('lvyou:xian-reset'));
  }
  if (restore && focused && !dock.hidden) lamp.focus({preventScroll:true});
}
function resetLight(restore) { clearLight(restore); clearReceipt(); }

window.addEventListener('lvyou:xian-abort',()=>resetLight(true));
window.addEventListener('lvyou:xian-landed',()=>{
  if (phase!=='lifting' || dock.hidden || document.hidden) return;
  phase='landed';
  claim.textContent='收下灯笼的祝福';claim.hidden=false;
  lamp.setAttribute('aria-disabled','false');
  lamp.setAttribute('aria-label','重新点灯，再迎一盏');
  caption.textContent='再放';
  announce('灯笼停稳了，点它展开祝福');
  if (!blocked()) play('arriveLamp');
});
function sendHome(){
  if (phase==='read' && !blocked()) window.dispatchEvent(new Event('lvyou:xian-dismiss'));
}
claim.addEventListener('click',e=>{
  if (!e.isTrusted || e.detail!==0 || blocked()) return;
  if (phase==='seeking') window.dispatchEvent(new Event('lvyou:xian-ground-key'));
  else if (phase==='landed') window.dispatchEvent(new Event('lvyou:xian-claim-key'));
  else sendHome();
});
window.addEventListener('lvyou:xian-claim',()=>{
  if (phase!=='landed' || blocked() || dock.hidden) return;
  phase='unfold';
  clearReceipt();
  lamp.setAttribute('aria-disabled','true');
  lamp.setAttribute('aria-label','祝福正在灯笼下展开');
  caption.textContent='展笺';
  claim.textContent='祝福正在展开';
  claim.setAttribute('aria-disabled','true');
  if (!reduce.matches) play('paper');
  window.dispatchEvent(new Event('lvyou:xian-received'));
});
window.addEventListener('lvyou:xian-ribbon-readable',()=>{
  if (phase!=='unfold') return;
  phase='read';
  lamp.setAttribute('aria-label','灯笼下的祝福已展开');
  caption.textContent='已展';
  claim.textContent='岁岁平安 · 送灯归群';
  claim.setAttribute('aria-disabled','false');
  announce('祝福：岁岁平安。灯笼稍后会带着祝福归入灯群。');
  play('seal');
});
window.addEventListener('lvyou:xian-depart',()=>{
  if (phase!=='read' && phase!=='unfold') return;
  phase='depart';
  lamp.setAttribute('aria-label','灯笼正在飞回灯群');
  caption.textContent='归灯';
  claim.textContent='灯笼正在归入灯群';
  claim.setAttribute('aria-disabled','true');
  play('close');
});
window.addEventListener('lvyou:xian-rejoined',()=>{
  if (phase!=='depart') return;
  clearLight(true,false);
});
window.addEventListener('keydown',e=>{
  if (e.key!=='Escape' || blocked() || phase==='idle') return;
  if (phase==='read') sendHome();
  else if (['routing','seeking','rising','landed','lifting'].includes(phase)) clearLight(true);
});

function refresh() {
  const ready = body.classList.contains('ready');
  const hidden = !ready || body.classList.contains('lv-xian-climb') || body.classList.contains('xi-above');
  sound.hidden = !audio || !ready;
  if (dock.hidden===hidden) return;
  dock.hidden = hidden;
  if (hidden && !(ready && (phase==='routing'||phase==='unfold'||phase==='read'||phase==='depart'))) resetLight(false);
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
function beginSearch() {
  if(blocked()||dock.hidden||phase!=='idle')return;
  clearReceipt();phase='routing';caption.textContent='寻灯';
  lamp.setAttribute('aria-disabled','true');announce('去城墙上找一盏灯');
  window.dispatchEvent(new Event('lvyou:xian-guide-wall'));
}
function arriveSearch(){
  clearReceipt();phase='seeking';$('#detail').hidden=true;
  lamp.setAttribute('aria-disabled','false');
  lamp.setAttribute('aria-label','取消寻灯');caption.textContent='取消';
  guide.hidden=false;guide.textContent='沿城墙向前，靠近或轻点地上的灯';
  announce(guide.textContent);claim.hidden=false;claim.textContent='点亮城墙地上的灯';
  window.dispatchEvent(new Event('lvyou:xian-ground-seek'));
}
window.addEventListener('lvyou:xian-ground-kindled',()=>{
  if(phase!=='seeking')return;
  phase='rising';guide.hidden=true;claim.hidden=true;
  lamp.setAttribute('aria-disabled','true');
  lamp.setAttribute('aria-label','灯火正在升起');caption.textContent='升灯';
  announce('灯火亮了，正从脚边升起');play('light');
});
window.addEventListener('lvyou:xian-ground-released',e=>{
  if(phase!=='rising')return;
  phase='lifting';
  dock.classList.add('is-lit');
  lamp.setAttribute('aria-disabled','true');
  caption.textContent = '已亮';
  $('#detail').hidden = true;
  clearReceipt();
  live.textContent = '抬头看，有一盏灯飞回来了';
  window.dispatchEvent(new CustomEvent('lvyou:xian-light',{detail:{reduced:reduce.matches}}));
});
lamp.addEventListener('click',e=>{
  if (blocked()) return;
  if (phase==='seeking'){clearLight(true);return;}
  if (phase==='landed') clearLight();
  beginSearch();
});
window.addEventListener('lvyou:xian-tap',beginSearch);
window.addEventListener('lvyou:xian-stop',e => {
  selected = e.detail?.index===2;
  if (!selected) near = false;
  if (e.detail?.index===-1) lastArrival=-Infinity;
  if(phase==='routing'&&selected)arriveSearch();
  else if (phase!=='idle') resetLight(false);
  refresh();
});
window.addEventListener('lvyou:xian-near',e => {
  near = !!e.detail?.near;
  if(!near&&phase==='seeking')resetLight(false);
  refresh();
});
const observer = new MutationObserver(() => {
  selected = stops.children[2]?.getAttribute('aria-pressed')==='true';
  refresh();
});
observer.observe(stops,{childList:true,subtree:true,attributeFilter:['aria-pressed']});
observer.observe(body,{attributeFilter:['class']});
refresh();
window.addEventListener('pagehide',() => { resetLight(false); releaseAudio(); });
document.addEventListener('visibilitychange',() => {
  if (!document.hidden) return;
  resetLight(false);
  hush();
  if (ac?.state==='running') ac.suspend().catch(() => {});
});
