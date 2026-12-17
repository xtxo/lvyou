/**
 * 旅人手札 is a view, never another save slot. Only the existing passport
 * decides if a destination was reached or an island keepsake was collected.
 * In particular: no arrival on open, hover, route selection or link click.
 */
const keepsakes = [
  ['post', '纸船', '往返邮局', '#a4452d'],
  ['tide', '海玻璃', '收潮亭', '#11776c'],
  ['echo', '小铜铃', '回声塔', '#98621d'],
];

function validTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const instant = new Date(value);
  return Number.isFinite(instant.valueOf()) ? instant : null;
}

// Ordered for the stamp sheet. Only hosted routes belong on this page.
// External entrance records stay in the original passport, not in this count.
export function journalSnapshot(passport, sites) {
  const record = passport?.version === 1 ? passport : null;
  // Keep this edition's original stamps visible even if time-stops failed
  // to load. New registered era destinations get a neutral seal by default.
  const hosted = new Set(Object.keys(engravings));
  for (const site of sites || []) {
    const id = site?.id;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id)) continue;
    if (id === 'nanning' || id === 'yuanmingyuan' || id in Object.prototype) continue;
    hosted.add(id);
  }
  const stops = [...hosted]
    .map(id => ({id, date:validTime(record?.places?.[id]?.at)}));
  const items = keepsakes.map(([id, name, place, color]) => {
    const mark = record?.landmarks?.[id];
    const date = validTime(mark);
    return {id, name, place, color, date, found: !!date || mark === true};
  });
  return {
    stops, items,
    visited: stops.filter(stop => stop.date).length,
    collected: items.filter(item => item.found).length
  };
}

// Original single-ink engravings. All icon markup is authored here; no
// passport or saved data is interpreted as HTML.
const engravings = {
  base:['旅行基地', '#176964', 'M8 46h42M12 39h34l-6 5H19ZM27 8v31m0-28L12 34h15Zm4 5 12 18H31ZM8 51q5-4 10 0t10 0 10 0 10 0'],
  xiangshan:['香山', '#aa4130', 'M27 50l4-16M27 43l-9-7h4L6 25l9-1-2-9 10 7 6-15 4 16 14-7-3 11 8 3-18 8 4 6ZM31 33l-1-11m1 11-11-6m11 6 9-5'],
  xian:['西安', '#96402e', 'M7 45h15V34q6-8 12 0v11h15M10 44l3-17h30l3 17M8 27q13-3 20-9 9 7 20 9M17 23v-7m22 7v-7M12 16q9-1 16-8 6 6 16 8ZM24 23v-6m8 6v-6M16 32h2m20 0h2'],
  song:['清明上河图', '#386f76', 'M6 37Q28 8 50 37M7 43Q28 15 49 43M10 31l-3-4m11-3-2-5m12 3v-6m10 8 2-5m6 13 3-4M15 41h26l-3 4H19ZM10 49q6-3 12 0t12 0 12 0'],
  tianmen:['云上天门', '#326683', 'M6 43 17 16l6 3L30 7l9 11 1 9 10 16H35q-2-17-7-17t-7 17ZM8 32h11m21 4h11M23 48h13m-24 0h4'],
  garden:['大观园', '#617139', 'M7 47h42M15 40V24h26v16M7 24q12-2 21-13 10 11 21 13ZM28 11V6M22 39V24m12 15V24M10 39h36m-34 4h32M16 33h6m12 0h6'],
  spring:['2000 年春节', '#ad4b26', 'M20 13h16v-3H20ZM18 14q-16 11 0 23h20q16-12 0-23ZM23 14q-10 11 0 23m10-23q10 11 0 23M28 14v23m-8 1v3h16v-3m-8 3v10m-4-7v5m8-5v5M28 10V5'],
  future:['云海天港', '#674f80', 'M7 28q18-15 42-4l-6 6-26 5ZM25 19l3-8 5 8M15 34q11 12 26-3M10 46h15m4-5h6m0 6h9M11 14h7m-3-4v7m28-6v6m-3-3h6'],
  eiffel:['埃菲尔铁塔', '#375779', 'M28 5v7m-2 0q-1 20-15 34h8q9-14 18 0h8Q31 32 30 12ZM21 28h14M16 36h24M9 46h38M25 21l6 7m0-7-6 7M23 29l10 6m0-6-10 6'],
};
const seal = (id) => {
  const mark = engravings[id] || engravings.base;
  return `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="32" cy="32" r="30" stroke-width="1.3" stroke-dasharray="2.4 2.82"/>
    <circle cx="32" cy="32" r="27" stroke-width="1.9"/>
    <path transform="translate(4 4) scale(1 .96)" d="${mark[2]}"/>
  </svg>`;
};
const objects = {
  post: `<path fill="#eb9569" d="M9 30 37 9l25 21-26 18Z"/>
    <path fill="#ffe8bc" d="M20 30 37 9l8 19-10 7Z"/>
    <path fill="#fffbde" d="M5 22 34 34l33-12-12 25H18Z"/>
    <path fill="#c95739" d="M5 22 34 34l-9 13h-7Z"/>
    <path fill="#f0bf82" d="M34 34 54 47H25Z"/>
    <path fill="none" d="M9 52q6-3 13 0t14 0 14 0 13 0"/>`,
  tide: `<path fill="#59baa5" d="m12 30 16-19 20 5 10 18-9 17-21 2-14-9Z"/>
    <path fill="#a1dfc6" d="m12 30 16-19 20 5-12 11Z"/>
    <path fill="#4ea292" d="M14 44l22-17 13 24-21 2Z"/>
    <path fill="#a7f0d6" d="m48 16-12 11 22 7Z"/>
    <path fill="none" stroke="#f5ffda" stroke-width="3" d="m22 29 12-3m18-18v12m-6-6h12"/>`,
  echo: `<path fill="none" stroke-width="3" d="M33 11q-4-11 6-8 4 2 2 9"/>
    <path fill="#cb833a" d="M30 42q0 12-8 13m7-13q-4 6-8 2-7-6 1-11Z"/>
    <path fill="#f4c260" d="M12 32Q23 32 24 18q4-14 20-8 14 5 8 19-5 10 1 17Z"/>
    <path fill="none" stroke="#fff0a4" stroke-width="4" d="M28 24q2-12 12-10"/>
    <ellipse fill="#f7d37c" cx="32" cy="39" rx="23" ry="6" transform="rotate(18 32 39)"/>
    <path fill="none" d="m60 15 5-3m-6 10h7M14 9l4 4m-9 2 6 3"/>`
};
function keepsake(id) {
  return `<svg aria-hidden="true" viewBox="0 0 72 60" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${objects[id]}</svg>`;
}

// A little hand-drawn dusk in the port. Does not request a scene texture
// or load another WebGL context when opening the book.
const harbor = `<svg aria-hidden="true" viewBox="0 0 420 128" preserveAspectRatio="xMidYMax slice" stroke="none">
  <defs><linearGradient id="lj-sun" x2="0" y2="1"><stop stop-color="#e88a48"/><stop offset="1" stop-color="#ffce88"/></linearGradient></defs>
  <circle cx="292" cy="57" r="39" fill="url(#lj-sun)"/>
  <path fill="#fff1ca" d="M196 44q13-4 28-3 6-9 23-6 11 0 10 4l21 2ZM302 51l18-3q15-7 24-1l26 1Z"/>
  <path fill="#8fb4ab" d="M0 47 30 38l23 12 39 5 49 12 36-2 30-11 11 6 11-2 45 14 40-14 15 3 22-9 28-12 41-8v62H0Z"/>
  <path fill="#508984" d="M0 28 29 50l17-5 19 12 12-3 14 11 34 5 32 8 48-2 20-9 45 11 66-4 84-31v42H0Z"/>
  <path fill="#2d7375" d="M0 74H420V128H0Z"/>
  <path fill="#75b0a4" d="m160 78 83-1 59 2-58 6-46-2 24-1Zm-41 16 56-3 29 2 57-6-8 6-54 4-20-2-39 3Zm6 18 111-9 83-5-19 6ZM0 88l138-9-63 10 36 1-69 6Zm207 39 140-20-1 11Z"/>
  <path fill="#efc784" d="M271 75h45l-28 4 22 3-29 2 20 2-23 2 12 4-31 3 35-1-7 5 31-5-17-1 18-5h-15l24-9h-21Z"/>
  <path fill="#19565c" d="M298 99q38-9 49-24l12 1 15-13 37-6 9-11v82h-19l-19-11-37-3Z"/>
  <path fill="#174b51" d="m0 75 22-8 44 11 10 16 27 6 2 5 38 9 37 5 11 11H0Z"/>
  <g transform="translate(347 4)" stroke="#174955" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">
    <path fill="#f6dcaf" d="M6 72 13 18h14l7 54Z"/>
    <path fill="#d8643c" d="m8 55 2-14 21-4 2 13Z"/>
    <path fill="#fbc873" d="M13 10h14v11H13Z"/>
    <path fill="#ce5d3c" d="M8 11 20 3l12 8Zm12-8V0M9 19h22v4H9Z"/>
    <path fill="#174955" d="M18 27h4v6h-4ZM17 63q3-6 6 0v8h-6Z"/>
    <path fill="#e9d6ab" d="M32 53h19v12H32Z"/>
    <path fill="#bd5938" d="M29 54 40 45l14 9Z"/>
  </g>
  <path fill="#12484d" d="M331 85q35-22 57-20l32-7v33L352 106Z"/>
  <g transform="translate(124 40)" stroke="#124954" stroke-width="1.7" stroke-linejoin="round"><path fill="#fff4cf" d="M20 40V6L3 39Zm4-28 14 25H24Z"/><path fill="#d7693d" d="M0 43h45l-6 7H9Z"/></g>
  <path d="M178 32q7-3 13 4 2-7 10-7m9-10q6-2 11 4 2-6 10-6m-19 24q5-2 8 2 2-5 8-5" fill="none" stroke="#386161" stroke-width="1.9" stroke-linecap="round"/>
  <path d="m116 96 56-5m-22 7 34-1m-12 13 25-2m80 2 24-3m-83 10 36-4m-34-33 18-1" fill="none" stroke="#eed9ab" stroke-width="1.1"/>
</svg>`;

const element = (tag, cls, text) => {
  const el = document.createElement(tag);
  el.className = 'lj-' + cls;
  if (text) el.textContent = text;
  if (tag === 'button') el.type = 'button';
  return el;
};
const dateText = date => new Intl.DateTimeFormat('zh-CN', {year:'numeric', month:'long', day:'numeric'}).format(date);
const shortDate = date => [date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('.');

function localOnly(snapshot) {
  try {
    const stored = localStorage.getItem('lvyou.passport.v1');
    return !stored && (snapshot.visited > 0 || snapshot.collected > 0);
  } catch { return true; }
}

let ui;
async function drawPortrait() {
  try {
    const {portrait} = await import('./traveler-model.js?v=looks3');
    const img = element('img','face');
    img.alt = '';
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portrait());
    await img.decode();
    ui.avatar.replaceChildren(img);
  } catch { /* A compass is already printed under the portrait. */ }
}

function mount() {
  const dialog = document.createElement('dialog');
  dialog.id = 'lv-journal';
  dialog.setAttribute('aria-labelledby', 'lj-title');
  const book = element('div', 'book');
  const close = element('button','close','×');
  close.setAttribute('aria-label','合上旅行手札');
  close.autofocus = true;
  close.onclick = () => dialog.close();
  const left = element('div','left'), right = element('div','right');
  const bio = element('div','bio');
  const avatar = element('div','avatar');
  avatar.setAttribute('aria-hidden','true');
  avatar.innerHTML = seal('base');
  const heading = element('div','heading');
  const title = element('h2','title','旅行手札');
  title.id = 'lj-title';
  const summary = element('p','summary');
  summary.setAttribute('aria-live','polite');
  heading.append(element('span','plate','LVYOU.APP'),title,summary);
  bio.append(avatar,heading);
  const shore = element('div','shore');
  shore.innerHTML = harbor;
  const caption = element('h3','heading-line','驿港藏品');
  const tray = element('div','tray');
  const reward = element('button','print','印一张环港明信片');
  reward.onclick = async () => {
    if (reward.disabled || reward.hidden) return;
    reward.disabled = true;
    try {
      const {downloadPostcard} = await import('./harbor-postcard.js?v=1');
      if (dialog.open && !reward.hidden) await downloadPostcard();
    } catch { reward.textContent = '暂时印不了，点此重试'; }
    finally { reward.disabled = false; }
  };
  const hint = element('p','hint');
  const titleRow = element('h3','dest-title','沿途印记');
  const prompt = element('p','prompt','点一枚印记，即刻启程');
  const grid = element('div','grid');
  const ribbon = element('div','foot');
  const privacy = element('span','privacy');
  const passport = element('button','passport','护照与编号 ›');
  passport.onclick = () => { dialog.close(); window.lvPassport?.open(); };
  ribbon.append(privacy, passport);
  const backup = element('div','backup');
  backup.innerHTML = `
    <div>
      <button type="button" data-lv-export disabled><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>导出备份</button>
      <button type="button" data-lv-import disabled><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 15V3M7 8l5-5 5 5M4 16v4h16v-4"/></svg>导入备份</button>
    </div>
    <input type="file" data-lv-file accept=".json,application/json" hidden>
    <p role="status">正在准备本地备份…</p>`;
  // Don't delay the scene or the journal when backup support is offline.
  import('./traveler-backup.js?v=looks3').then(({installBackup}) => installBackup(dialog, backup))
    .catch(() => { backup.querySelector('p').textContent = '备份工具暂不可用，请刷新后重试。'; });
  left.append(bio,backup,shore,caption,tray,hint,reward);
  right.append(titleRow,prompt,grid,ribbon);
  book.append(left,right);
  dialog.append(close,book);
  document.body.append(dialog);

  ui = {dialog,book,avatar,summary,tray,hint,reward,grid,privacy,passport};
  dialog.addEventListener('click',event=>{
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('close',()=>{
    if (!dialog.open) document.body.classList.remove('lvyou-dialog-open');
  });
  window.addEventListener('lvyou:passport-updated',event=>{
    if (dialog.open && ['visit','landmark','clear','restore'].includes(event.detail?.kind)) refresh();
  });
  window.addEventListener('lvyou:avatar',()=>{if (dialog.open) drawPortrait();});
  window.addEventListener('storage',event=>{
    if (!dialog.open) return;
    if (event.key === 'lvyou.passport.v1' || event.key === null) refresh();
    if (event.key === 'lvyou.avatar.v1' || event.key === null) drawPortrait();
  });
  window.addEventListener('pageshow',()=>{if (dialog.open) { refresh(); drawPortrait(); }});
}

function stopButton({id,date}, sites) {
  const [name, ink] = engravings[id] || [sites.find(s=>s.id === id)?.label, '#176964'];
  const isBase = id === 'base';
  const button = element(isBase ? 'button' : 'a','stop');
  button.dataset.stop = id;
  button.classList.toggle('lj-imprinted', !!date);
  button.style.setProperty('--lj-ink', ink);
  button.innerHTML = seal(id);
  button.append(element('span','name',name));
  if (date) {
    const label = element('time','date','初访 '+shortDate(date));
    label.dateTime = date.toISOString();
    button.append(label);
  }
  const action = isBase ? '合上手札，回到基地' : (date ? '再去一次' : '前往此处');
  button.title = [name, date ? dateText(date)+' 初访' : '尚无印记',action].join('，');
  button.setAttribute('aria-label', button.title);
  if (!isBase) button.href = id === 'song' ? '/song/?flight=cloud' : '/era/?site='+id+'&flight=cloud';
  button.onclick = event => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) ui.dialog.close();
  };
  return button;
}

function itemButton(item, canWalk) {
  const {id,name,place,color,found,date} = item;
  const button = element('button','item');
  button.dataset.keepsake = id;
  button.classList.toggle('lj-found', found);
  button.style.setProperty('--lj-ink', color);
  const badge = element('span','token');
  badge.innerHTML = keepsake(id);
  button.append(badge,element('b','item-name',name),element('span','where',place+(canWalk?' ›':'')));
  button.title = [name, found ? (date ? dateText(date)+' 已收藏' : '已收藏') : '待收集', (canWalk?'前往':'')+place].join('，');
  button.setAttribute('aria-label',button.title);
  button.disabled = !canWalk;
  button.onclick = () => {
    const target = document.querySelector('#harbor-shortcuts [data-harbor="'+id+'"]');
    if (!target || target.disabled || !document.body.classList.contains('ready')) return;
    ui.dialog.close();
    target.click(); // same guided walk as the harbor map; no direct discovery
  };
  return button;
}

function refresh() {
  const {summary,grid,tray,reward,hint,privacy,passport} = ui;
  const sites = window.lvTime?.sites || [];
  const active = document.activeElement;
  let saved;
  try { saved = window.lvPassport?.state(); } catch { /* no available save */ }
  const snapshot = journalSnapshot(saved, sites);
  const {stops,items,visited,collected} = snapshot;
  const canWalk = document.body.classList.contains('ready');
  grid.replaceChildren(...stops.map(place=>stopButton(place,sites)));
  tray.replaceChildren(...items.map(item=>itemButton(item,canWalk)));
  summary.textContent = saved ? `走过 ${visited} 站 · 收藏 ${collected} 件` : '暂时读不到足迹';
  reward.hidden = collected !== keepsakes.length;
  hint.hidden = !reward.hidden;
  hint.textContent = canWalk ? '点藏品带路，集齐三件可印明信片' : '在驿港集齐三件，可印明信片';
  passport.hidden = !window.lvPassport?.open;
  privacy.textContent = localOnly(snapshot) ? '仅本页暂存' : '足迹仅存此浏览器';
  if (active === reward && reward.hidden) passport.focus({preventScroll:true});
  else if (active?.dataset?.stop || active?.dataset?.keepsake) {
    const {stop, keepsake} = active.dataset;
    const control = [...(stop ? grid : tray).children].find(el => stop ? el.dataset.stop === stop : el.dataset.keepsake === keepsake);
    control?.focus({preventScroll:true});
  }
}

let stylePromise;
function stylesheet() {
  if (!stylePromise) stylePromise = new Promise((resolve,reject)=>{
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./traveler-journal.css?v=looks3',import.meta.url).href;
    link.onload = resolve;
    link.onerror = () => { stylePromise = null; link.remove(); reject(new Error('旅行手札样式不可用')); };
    document.head.append(link);
  });
  return stylePromise;
}

export async function openJournal() {
  // Allow Escape, a scene change or a competing modal to cancel a slow
  // stylesheet load, just like a pending import in the harbor shell.
  let cancelled = false;
  const cancel = e=>{ if (e.type !== 'keydown' || e.key === 'Escape') cancelled = true; };
  window.addEventListener('keydown',cancel);
  window.addEventListener('pagehide',cancel);
  try { await stylesheet(); }
  finally {
    window.removeEventListener('keydown',cancel);
    window.removeEventListener('pagehide',cancel);
  }
  if (cancelled || document.hidden || document.querySelector('dialog[open]') ||
      document.documentElement.classList.contains('lv-fly-out')) return;
  if (!ui) mount();
  ui.reward.textContent = '印一张环港明信片';
  refresh();
  ui.dialog.showModal();
  ui.book.scrollTop = 0;
  document.body.classList.add('lvyou-dialog-open');
  drawPortrait();
}
