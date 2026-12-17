// Only local, displayable trip data may cross the file boundary. Never copy
// the browser's storage wholesale: in particular, no visitor IDs or ordinals.
import {sanitizeLook, loadLook, restoreLook, portrait, tuningDefaults} from './traveler-model.js?v=looks5';

const key = 'lvyou.passport.v1';
const lookKey = 'lvyou.avatar.v1';
const maxBytes = 32 * 1024;
const format = 'lvyou.app/traveler';
const fields = ['format', 'version', 'savedAt', 'avatar', 'visits', 'keepsakes'];
const axes = Object.keys(tuningDefaults);
const lookFields = Object.keys(sanitizeLook());
const legacyFields = lookFields.filter(k => !axes.includes(k));
const pickFields = (look, keys) => Object.fromEntries(keys.map(k => [k, look[k]]));
const isPortal = id => id === 'nanning' || id === 'yuanmingyuan';
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const sameLook = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
const exact = (obj, keys) => isRecord(obj) && Object.keys(obj).length === keys.length &&
  keys.every(k => Object.hasOwn(obj, k));

class BackupError extends Error {}
function requireValid(test, message = '这不是有效的旅行备份，请重新选择。') {
  if (!test) throw new BackupError(message);
}
function validDate(value) {
  if (typeof value !== 'string' || value.length !== 24) return false;
  const d = new Date(value);
  return Number.isFinite(+d) && d.toISOString() === value;
}

// Both hosted arrivals and local portal stops carry dates. An entrance is
// always a separate passport record, never another visited world.
export function pack(passport, avatar) {
  const data = passport.state();
  const visits = {}, keepsakes = {};
  for (const id of Object.keys(passport.labels)) {
    const at = data.places[id]?.at;
    if (validDate(at)) visits[id] = at;
  }
  for (const id of Object.keys(passport.landmarkLabels)) {
    const at = data.landmarks[id];
    if (at === true || validDate(at)) keepsakes[id] = at;
  }
  // Neutral adjustments still export a v1 file readable by older previews.
  // Non-neutral adjustments need every v2 field, never a lossy downgrade.
  const look = sanitizeLook(avatar);
  const tuned = axes.some(k => look[k] !== tuningDefaults[k]);
  return {format, version:tuned ? 2 : 1, savedAt:new Date().toISOString(),
    avatar:tuned ? look : pickFields(look, legacyFields), visits, keepsakes};
}

export async function unpack(file, passport) {
  requireValid(file.size > 0 && file.size <= maxBytes, '请选择不超过 32 KB 的旅行备份文件。');
  let obj;
  try {
    const bytes = await file.arrayBuffer();
    obj = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
  } catch { throw new BackupError('文件读不出来，请选择原来的 JSON 备份。'); }
  requireValid(isRecord(obj) && obj.format === format);
  requireValid(obj.version === 1 || obj.version === 2, '这个备份版本暂不支持，请检查网站版本。');
  requireValid(exact(obj, fields) && validDate(obj.savedAt));
  const allowed = obj.version === 1 ? legacyFields : lookFields;
  requireValid(exact(obj.avatar, allowed));
  const checked = sanitizeLook(obj.avatar);
  requireValid(sameLook(pickFields(checked, allowed), obj.avatar));
  function checkMap(map, labels, legacyMarks) {
    requireValid(isRecord(map) && Object.keys(map).length <= Object.keys(labels).length);
    for (const [id, value] of Object.entries(map)) {
      requireValid(Object.hasOwn(labels, id) && (validDate(value) || (legacyMarks && value === true)));
    }
  }
  checkMap(obj.visits, passport.labels, false);
  checkMap(obj.keepsakes, passport.landmarkLabels, true);
  return {...obj, avatar:checked};
}

function oldest(local, incoming) {
  if (!validDate(local)) return incoming;
  return incoming === true || local <= incoming ? local : incoming;
}

// Mutate only this private copy of the *destination* record. Anonymous visit
// statistics, opt-out preferences and unrecognised local fields are retained.
export function mergeTrips(destination, file) {
  const next = structuredClone(destination);
  for (const [id, date] of Object.entries(file.visits)) {
    const entry = next.places[id] || {};
    next.places[id] = {...entry, at:oldest(entry.at, date)};
  }
  for (const [id, date] of Object.entries(file.keepsakes)) {
    next.landmarks[id] = oldest(next.landmarks[id], date);
  }
  return next;
}

export async function restore(file, useLook, previewLook, isActive) {
  // The same lock name as arrive()/discover(). Re-read at commit, not when
  // the picker opened: other tabs may have visited new stops in between.
  function apply() {
    if (!isActive()) return false;
    const store = window.localStorage;
    const before = store.getItem(key);
    let dest;
    try { dest = before === null ? window.lvPassport.state() : JSON.parse(before); } catch {}
    requireValid(dest?.version === 1 && isRecord(dest.places) && isRecord(dest.landmarks),
      '本机记录暂时读不出来，已停止导入。');
    const merged = JSON.stringify(mergeTrips(dest, file));
    if (useLook) {
      requireValid(sameLook(loadLook(), previewLook), '装扮刚刚有变化，请重新选择备份。');
    }
    // Storage has no multi-key transaction. Commit synchronously, restoring the
    // exact previous bytes on a second-key failure. No UI events until success.
    store.setItem(key, merged);
    try {
      if (useLook) restoreLook(file.avatar);
    } catch (error) {
      if (store.getItem(key) === merged) {
        if (before === null) store.removeItem(key);
        else store.setItem(key, before);
      }
      throw error;
    }
    window.dispatchEvent(new CustomEvent('lvyou:passport-updated', {detail:{kind:'restore', id:null}}));
    return true;
  }
  return navigator.locks?.request ? navigator.locks.request(key, apply) : apply();
}

function download(backup) {
  const file = new Blob([JSON.stringify(backup)], {type:'application/json'});
  requireValid(file.size <= maxBytes, '暂时无法导出这么多记录。');
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LVYOU-旅行备份-' + backup.savedAt.slice(0,19).replace(/[T:]/g,'-') + 'Z.json';
  document.body.append(link);
  try { link.click(); }
  finally {
    link.remove();
    // The browser's download manager may open the blob after this event.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

const defaultHint = '只在本机处理 · 备份不含旅客编号';
export function installBackup(dialog, tools) {
  const pick = tools.querySelector('[data-lv-import]');
  const save = tools.querySelector('[data-lv-export]');
  if (!window.lvPassport?.state) throw new BackupError('旅行护照暂不可用');
  const input = tools.querySelector('input');
  const status = tools.querySelector('[role=status]');
  const review = document.createElement('dialog');
  review.className = 'lj-restore';
  review.setAttribute('aria-labelledby', 'lj-restore-title');
  review.setAttribute('aria-describedby', 'lj-restore-info lj-restore-help');
  // Only constant markup. User-selected filenames and raw data are not shown.
  review.innerHTML = `
    <p class="lj-plate">LVYOU.APP</p>
    <h3 id="lj-restore-title">带上这段旅程？</h3>
    <img alt="备份中的装扮">
    <p id="lj-restore-info"></p>
    <p id="lj-restore-help">足迹和藏品合并，重复的保留最早日期。</p>
    <label><input type="checkbox" data-lv-use-look>用备份装扮替换本机装扮</label>
    <p class="lj-restore-tip" role="alert" hidden></p>
    <div><button type="button" data-lv-cancel autofocus>取消</button>
      <button type="button" data-lv-confirm>确认导入</button></div>`;
  dialog.append(review);
  const toggle = review.querySelector('input');
  const cancel = review.querySelector('[data-lv-cancel]');
  const confirm = review.querySelector('[data-lv-confirm]');
  const error = review.querySelector('[role=alert]');
  let pending = null, seq = 0;
  function say(text, failed = false) {
    status.textContent = text;
    status.classList.toggle('lj-error', failed);
  }
  function close() {
    seq++;
    pending = null;
    if (review.open) review.close();
  }
  review.addEventListener('cancel', event => {event.preventDefault(); close();});
  review.addEventListener('click', event => {if (event.target === review) close();});
  cancel.onclick = close;
  dialog.addEventListener('close', () => {
    close();
    say(defaultHint);
  });
  dialog.addEventListener('cancel', close);
  save.onclick = () => {
    try {
      const backup = pack(window.lvPassport, loadLook());
      download(backup);
      say(backup.version === 2 ? '备份含脸型微调，请在新版 LVYOU.APP 导入。' :
        '请保存好 JSON 文件，换浏览器后点「导入备份」。');
    } catch (err) { say(err instanceof BackupError ? err.message : '暂时无法导出，请检查下载权限。', true); }
  };
  pick.onclick = () => {
    input.value = ''; // choosing the same file twice must work
    input.click();
  };
  input.onchange = async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const token = ++seq;
    try {
      const data = await unpack(file, window.lvPassport);
      if (token !== seq || !dialog.open) return;
      const look = loadLook();
      const different = !sameLook(look, data.avatar);
      const conflict = different && (window.localStorage.getItem(lookKey) !== null || !sameLook(look, sanitizeLook()));
      const stops = Object.keys(data.visits);
      const entries = stops.filter(isPortal).length;
      const count = Object.keys(data.keepsakes).length;
      const time = new Date(data.savedAt).toLocaleDateString('zh-CN');
      review.querySelector('img').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portrait(data.avatar));
      review.querySelector('#lj-restore-info').textContent = time + ' · ' + (stops.length-entries) + ' 站 · ' + count +
        ' 件藏品' + (entries ? ' · ' + entries + ' 个入口' : '');
      toggle.closest('label').hidden = !conflict;
      toggle.checked = !conflict;
      toggle.disabled = false;
      toggle.onchange = () => {confirm.textContent = conflict && toggle.checked ? '替换并导入' : '确认导入';};
      toggle.onchange();
      error.hidden = true;
      confirm.disabled = false;
      pending = {data, look, token};
      say(defaultHint);
      review.showModal();
    } catch (err) {
      if (token === seq && dialog.open) say(err instanceof BackupError ? err.message : '请允许浏览器保存本机数据后再导入。', true);
    }
  };
  confirm.onclick = async () => {
    if (!pending || confirm.disabled) return;
    const {data, look, token} = pending;
    const useLook = toggle.checked;
    const active = () => token === seq && review.open && dialog.open;
    confirm.disabled = toggle.disabled = true;
    error.hidden = true;
    try {
      if (!await restore(data, useLook, look, active) || !active()) return;
      close();
      say(useLook ? '已导入装扮，足迹和藏品已合并。' : '已合并足迹和藏品，保留了本机装扮。');
      pick.focus({preventScroll:true});
    } catch (err) {
      if (!active()) return;
      error.textContent = err instanceof BackupError ? err.message : '无法保存。请检查本机空间和浏览器存储权限。';
      error.hidden = false;
      confirm.disabled = toggle.disabled = false;
    }
  };
  save.disabled = pick.disabled = false;
  say(defaultHint);
}
