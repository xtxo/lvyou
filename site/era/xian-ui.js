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
<button type="button" id="xian-lantern" aria-label="点灯，点亮城墙上的灯笼" aria-haspopup="dialog" aria-controls="xian-blessing" aria-disabled="false">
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

const card = document.createElement('dialog');
card.id = 'xian-blessing';
card.setAttribute('aria-labelledby','xian-blessing-title');
card.innerHTML = `
  <article class="xi-slip">
    <div class="xi-slip-head">
      <span>永宁门 <b>·</b> 长安灯笺</span>
      <button class="xi-slip-close" type="button" aria-label="关闭祝福">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>
      </button>
    </div>
    <div class="xi-slip-paper">
      <svg class="xi-gate-mark" viewBox="0 0 192 92" fill="none" stroke="currentColor" aria-hidden="true">
        <path opacity=".45" d="M109 31a15 15 0 1 1 25 7M20 69h18m-11 5h9m119-14h18m-12 5h12M58 22h6m-3-3v6m91 4h8m-4-4v8"/>
        <path stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"
          d="M96 11v11m-3-5h6M63 39q18-1 33-17 15 16 33 17M61 36q1 6 6 7h58q5-1 6-7m-12 7v12m-46-12v12m7-10v11m10-11v11m12-11v11m10-11v11M47 63q18 0 31-9h36q13 9 31 9M46 60q2 7 7 7h86q5 0 7-7m-89 7v9m78-9v9M36 77h120v8H36zm-12 8h144M90 77v-6h12v6m-32-1v-6m8 6v-6m36 6v-6m8 6v-6"/>
        <path opacity=".55" d="M40 80v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5m10-5v5"/>
        <g fill="#ad4e35" stroke="none"><circle cx="60" cy="68" r="1.8"/><circle cx="132" cy="68" r="1.8"/><circle cx="81" cy="43" r="1.7"/><circle cx="111" cy="43" r="1.7"/></g>
      </svg>
      <h2 id="xian-blessing-title">愿你岁岁长安</h2>
      <div class="xi-slip-foot">
        <svg class="xi-seal" viewBox="0 0 32 32" aria-hidden="true">
          <path fill="#963827" d="M3 2 29 1l2 2v25l-2 2-26 1-2-2V5z"/>
          <path fill="none" stroke="#f7dcb3" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"
            d="m4 5 23-1v23L5 28ZM16 7v3M9 14v-3h14v3m-8-1-3 6 9 4M8 16h16m-4 0q-2 6-10 8"/>
        </svg>
      </div>
    </div>
    <button class="xi-forward" type="button" autofocus>继续游览 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button>
  </article>`;
const forward = card.querySelector('.xi-forward');
main.append(sound,dock,spark,receipt,live);
body.append(card);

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
  live.textContent = label;
}
window.addEventListener('lvyou:xian-journey',e => {
  const {kind,surface} = e.detail || {};
  if (document.hidden || !body.classList.contains('ready') || card.hasAttribute('open')) return;
  if (kind==='step'||kind==='select') play(kind,surface);
  else arrival(kind,surface);
});

let near = false, selected = false, lit = false, cardTimer, lightTimer, sparkTimer;
let restoreFocus;
const blocked = () => document.hidden || Boolean($('dialog[open], #lv-flight:not([hidden])'));
function showCard() {
  if (!lit || dock.hidden || blocked()) return;
  clearReceipt();
  window.dispatchEvent(new Event('lvyou:xian-card-open'));
  try { card.showModal(); } catch { card.setAttribute('open',''); }
  forward.focus({preventScroll:true});
  play('seal',undefined,reduce.matches ? 0 : .325);
}
function closeCard(restore = true) {
  clearTimeout(cardTimer);
  if (!card.hasAttribute('open')) return;
  if (typeof card.close==='function') card.close();
  else card.removeAttribute('open');
  if (restore && restoreFocus?.isConnected && restoreFocus.getClientRects().length) {
    restoreFocus.focus({preventScroll:true});
  }
}
function finishCard() { closeCard(); play('close'); }
card.addEventListener('cancel',e => { e.preventDefault(); finishCard(); });
card.querySelector('.xi-slip-close').addEventListener('click',finishCard);
forward.addEventListener('click',finishCard);
card.addEventListener('click',e => { if (e.target===card) finishCard(); });
card.addEventListener('keydown',e => {
  if (e.key==='Escape') {
    e.stopPropagation(); e.preventDefault(); finishCard();
  }
});
function clearLight() {
  clearTimeout(lightTimer);
  clearTimeout(sparkTimer);
  spark.hidden = true;
  lit = false;
  dock.classList.remove('is-lit');
  lamp.setAttribute('aria-disabled','false');
  caption.textContent = '点灯';
}
function resetLight(restore) { closeCard(restore); clearLight(); clearReceipt(); }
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
  if (blocked() || dock.hidden || lit) return;
  // The ring and the reflected light acknowledge the tap without waiting
  // for the card. Keep the city visible for a beat before the paper opens.
  lit = true;
  restoreFocus = document.activeElement===lamp ? lamp : document.activeElement;
  dock.classList.add('is-lit');
  lamp.setAttribute('aria-disabled','true');
  caption.textContent = '长安';
  $('#detail').hidden = true;
  clearReceipt();
  glintAt(e);
  live.textContent = '灯已亮起';
  play('light');
  window.dispatchEvent(new CustomEvent('lvyou:xian-light',{detail:{reduced:reduce.matches}}));
  if (reduce.matches) showCard();
  else cardTimer = setTimeout(showCard,1040);
  lightTimer = setTimeout(clearLight,9500);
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
