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

// One lantern becomes the reward target. It is only interactive after landing.
const courier = document.createElement('div');
courier.className = 'xi-courier';
courier.hidden = true;
const claim = document.createElement('button');
claim.type = 'button';
claim.id = 'xian-claim';
claim.setAttribute('aria-label','点飞来的灯笼，收下祝福');
claim.setAttribute('aria-controls','xian-blessing');
claim.setAttribute('aria-disabled','true');
const silk = lamp.querySelector('svg').outerHTML.replaceAll('xi-silk','xi-flying-silk').replaceAll('xi-brass','xi-flying-brass');
claim.innerHTML = silk + '<span>点灯笼看祝福</span>';
courier.append(claim);

const blessing = document.createElement('div');
blessing.id = 'xian-blessing';
blessing.hidden = true;
blessing.innerHTML = '<i aria-hidden="true">安</i><strong>愿你岁岁长安</strong><button type="button" aria-label="收起祝福">×</button>';
const dismiss = blessing.querySelector('button');
main.append(sound,dock,spark,receipt,courier,blessing,live);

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

let near=false, selected=false, phase='idle', launchTimer, sparkTimer, flight;
let returnFocus;
const blocked = () => document.hidden || Boolean($('dialog[open], #lv-flight:not([hidden])'));
function clearLight(restore=false) {
  const focused = courier.contains(document.activeElement) || blessing.contains(document.activeElement);
  clearTimeout(launchTimer);
  clearTimeout(sparkTimer);
  flight?.cancel(); flight=undefined;
  spark.hidden = courier.hidden = blessing.hidden = true;
  courier.classList.remove('is-landed');
  claim.tabIndex = -1;
  claim.setAttribute('aria-disabled','true');
  phase = 'idle';
  dock.classList.remove('is-lit');
  lamp.setAttribute('aria-disabled','false');
  caption.textContent = '点灯';
  if (restore && focused && !dock.hidden && returnFocus) lamp.focus({preventScroll:true});
}
function resetLight(restore) { clearLight(restore); clearReceipt(); }
function land() {
  if (phase!=='flying' || dock.hidden || document.hidden) return;
  flight?.cancel(); flight=undefined;
  phase = 'landed';
  courier.classList.add('is-landed');
  claim.tabIndex = 0;
  claim.setAttribute('aria-disabled','false');
  live.textContent = '灯笼飞到了，点灯笼看祝福';
  if (!blocked()) play('arriveLamp');
}
function sendLantern() {
  if (phase!=='lifting' || dock.hidden || document.hidden) return;
  phase = 'flying';
  courier.hidden = false;
  if (reduce.matches || !courier.animate) { land(); return; }
  // Rise and arc across the view before growing into a nearby lantern.
  flight = courier.animate([
    {offset:0,opacity:0,transform:'translate(calc(-50% + min(24vw, 188px)), calc(-50% + min(16vh, 92px))) scale(.12) rotate(13deg)'},
    {offset:.23,opacity:.9,transform:'translate(calc(-50% + min(17vw, 135px)), calc(-50% - min(11vh, 64px))) scale(.24) rotate(-14deg)'},
    {offset:.53,opacity:1,transform:'translate(calc(-50% - min(9vw, 78px)), calc(-50% - min(15vh, 106px))) scale(.54) rotate(-10deg)'},
    {offset:.85,opacity:1,transform:'translate(calc(-50% - 8px), calc(-50% - 12px)) scale(1.06) rotate(5deg)'},
    {offset:1,opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(0deg)'}
  ],{duration:1440,easing:'cubic-bezier(.39,.1,.23,1)',fill:'both'});
  flight.finished.then(land,()=>{});
}
claim.addEventListener('click',e=>{
  if (!e.isTrusted || phase!=='landed' || blocked()) return;
  phase='read';
  const fromKeyboard=e.detail===0;
  courier.hidden=true;
  blessing.hidden=false;
  if (fromKeyboard) dismiss.focus({preventScroll:true});
  live.textContent='愿你岁岁长安';
  play('seal');
});
dismiss.addEventListener('click',()=>{ clearLight(true); live.textContent=''; play('close'); });
window.addEventListener('keydown',e=>{
  if (e.key!=='Escape' || blocked() || (phase!=='landed' && phase!=='read')) return;
  clearLight(true);
  live.textContent='';
});
reduce.addEventListener('change',()=>{
  if (!reduce.matches) return;
  if (phase==='lifting') { clearTimeout(launchTimer); sendLantern(); }
  else if (phase==='flying') land();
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
  launchTimer = setTimeout(sendLantern,reduce.matches ? 180 : 1050);
}
lamp.addEventListener('click',light);
window.addEventListener('lvyou:xian-tap',light);
window.addEventListener('lvyou:xian-stop',e => {
  selected = e.detail?.index===2;
  if (!selected) near = false;
  if (e.detail?.index===-1) { resetLight(false); lastArrival=-Infinity; }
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
