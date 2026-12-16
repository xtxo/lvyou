// 西安 · A silk lamp, a hand-cut seal, and an optional bronze chime.
// The architecture handles the in-world light wave. This module never starts
// sound until the visitor explicitly enables it, and never stores that choice.
const $ = selector => document.querySelector(selector);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const stops = $('#stops');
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
</button>
<button id="xian-audio" type="button" aria-label="钟声" aria-pressed="false" title="开启钟声">
  <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 9h3l5-4v14l-5-4H4Z"/>
    <path class="xi-off" d="m16 10 5 5m-5 0 5-5"/>
    <path class="xi-on" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
  </svg>
</button>`;
const lamp = dock.querySelector('#xian-lantern');
const caption = lamp.querySelector('span');
const sound = dock.querySelector('#xian-audio');
sound.hidden = !audio;
const verse = document.createElement('div');
verse.className = 'xi-blessing';
verse.setAttribute('role','status');
verse.setAttribute('aria-live','polite');
verse.setAttribute('aria-atomic','true');
verse.innerHTML = `<span></span><svg viewBox="0 0 28 28" aria-hidden="true">
 <path fill="#aa3626" stroke="#f3b388" stroke-width=".8" d="M2 2 25 1l2 2-1 23-24 1-1-5Z"/>
 <path stroke="#ffdfb5" stroke-width="1.35" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M4 5l20-1v19L4 24ZM14 6v2M7 12V9h14v3m-8-1-3 6 10 4M6 14h16m-4 0q-1 6-10 7"/>
</svg>`;
$('#subtitle').after(verse);
document.querySelector('main').append(dock);

// Each independently fading mode is synthesized locally. A slightly detuned
// doublet gives the long tail a soft beat. No file, stream or third-party SDK.
let ctx, output, releaseTimer;
function silence() {
  clearTimeout(releaseTimer);
  if (!ctx) return;
  const old = ctx, gain = output?.gain;
  ctx = output = null;
  if (gain) gain.setTargetAtTime(0,old.currentTime,.017);
  setTimeout(() => old.close().catch(() => {}),100);
}
function chime() {
  if (sound.getAttribute('aria-pressed') !== 'true' || ctx) return;
  try {
    ctx = new audio();
    const current = ctx;
    ctx.resume().catch(() => { if (ctx===current) mute(); });
    const now = ctx.currentTime + .008;
    output = ctx.createGain();
    output.gain.value = .19;
    output.connect(ctx.destination);
    for (const [ratio,peak,tail] of [
      [.505,.15,3.8],[1,.38,4.5],[1.0038,.15,4.1],[1.496,.10,3.1],
      [2.01,.105,2.4],[2.731,.066,1.6],[4.18,.039,.8],[6.35,.023,.32]
    ]) {
      const partial = ctx.createOscillator(), env = ctx.createGain();
      partial.frequency.value = 277.18*ratio;
      env.gain.setValueAtTime(0,now);
      env.gain.linearRampToValueAtTime(peak,now+.008+.008/ratio);
      env.gain.exponentialRampToValueAtTime(.0001,now+tail);
      partial.connect(env).connect(output);
      partial.start(now);
      partial.stop(now+tail+.03);
    }
    releaseTimer = setTimeout(silence,4700);
  } catch { mute(); }
}
function mute() {
  sound.setAttribute('aria-pressed','false');
  sound.title = '开启钟声';
  silence();
}
sound.addEventListener('click',() => {
  if (sound.getAttribute('aria-pressed')==='true') { mute(); return; }
  sound.setAttribute('aria-pressed','true');
  sound.title = '关闭钟声';
  // Enabling sound after the first, silent reveal is also a deliberate gesture.
  if (dock.classList.contains('is-lit')) chime();
});

let near = false, selected = false, timer;
function clearLight() {
  clearTimeout(timer);
  dock.classList.remove('is-lit');
  verse.classList.remove('is-lit');
  verse.firstElementChild.textContent = '';
  lamp.setAttribute('aria-disabled','false');
  caption.textContent = '点灯';
}
function update() {
  const hidden = !(near || selected) || !document.body.classList.contains('ready');
  if (dock.hidden === hidden) return;
  dock.hidden = hidden;
  if (hidden) { clearLight(); silence(); }
}
function light() {
  if (document.hidden || dock.hidden || dock.classList.contains('is-lit')) return;
  dock.classList.add('is-lit');
  lamp.setAttribute('aria-disabled','true');
  caption.textContent = '长安';
  $('#detail').hidden = true;
  verse.firstElementChild.textContent = '愿你岁岁长安';
  verse.classList.add('is-lit');
  window.dispatchEvent(new CustomEvent('lvyou:xian-light',{detail:{reduced:reduce.matches}}));
  chime();
  timer = setTimeout(clearLight,9400);
}
lamp.addEventListener('click',light);
window.addEventListener('lvyou:xian-tap',light);
window.addEventListener('lvyou:xian-stop',e => {
  selected = e.detail.index === 2;
  if (!selected) near = false;
  update();
});
window.addEventListener('lvyou:xian-near',e => {
  near = !!e.detail.near;
  update();
});
// A walk away can deselect a stop without a navigation event. The menu also
// recovers state if this module finishes loading after the visitor has moved.
function sync() {
  selected = stops.children[2]?.getAttribute('aria-pressed')==='true';
  update();
}
const observer = new MutationObserver(sync);
observer.observe(stops,{childList:true,subtree:true,attributeFilter:['aria-pressed']});
observer.observe(document.body,{attributeFilter:['class']});
sync();
window.addEventListener('pagehide',() => { clearLight(); mute(); });
document.addEventListener('visibilitychange',() => { if(document.hidden) silence(); });
