// LVYOU.APP · 香山许愿树 | D1 binding DB. No public review API or outbound requests.
const ORIGINS = new Set(['https://lvyou.app', 'https://www.lvyou.app']);
const PRESETS = [
  { id: 'peace',   text: '愿家人平安喜乐' },
  { id: 'health',  text: '愿岁岁健康，日日心安' },
  { id: 'study',   text: '愿所学有成，所行有光' },
  { id: 'love',    text: '愿相爱的人常相伴' },
  { id: 'journey', text: '愿山海皆可赴，归来有灯火' },
  { id: 'dream',   text: '愿心中所念，来日可期' }
];
const FIXED = new Map(PRESETS.map(p => [p.id, p.text]));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BYTES = 1024;
const TOTAL_PER_HOUR = 6;
const CUSTOM_PER_HOUR = 3;
const encoder = new TextEncoder();

function json(data, status = 200, extra = {}) {
  return Response.json(data, {status, headers: {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer',
    ...extra
  }});
}

class BadInput extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function parse(request) {
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?$/i.test(request.headers.get('Content-Type') || '') ||
      !/^identity$/i.test(request.headers.get('Content-Encoding') || 'identity')) {
    throw new BadInput('json_required', '请用许愿页上的表单提交。', 415);
  }
  const length = request.headers.get('Content-Length');
  const tooLarge = () => new BadInput('too_large', '红签写不下了，请缩短到 40 个字以内。', 413);
  const invalid = () => new BadInput('invalid_json', '没有读到这张红签，请重新填写。');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BYTES)) throw tooLarge();
  if (!request.body) throw invalid();
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BYTES);
  let used = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (value.byteLength > MAX_BYTES - used) {
        await reader.cancel().catch(() => {});
        throw tooLarge();
      }
      bytes.set(value, used);
      used += value.byteLength;
    }
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, used)));
  } catch (error) {
    if (error instanceof BadInput) throw error;
    throw invalid();
  } finally {
    reader.releaseLock();
  }
}

// Only an early rejection filter. It does NOT decide who gets published.
function validateText(input) {
  const invalid = () => new BadInput('invalid_text', '请写一句 2 到 40 字的祝福，不要换行或加入特殊符号。');
  if (typeof input !== 'string' || /[\p{C}\p{Zl}\p{Zp}\u2800\u3164\uffa0]/u.test(input)) throw invalid();
  const text = input.normalize('NFC').trim().replace(/\s+/gu, ' ');
  const len = [...text].length;
  const plain = text.normalize('NFKC').toLowerCase();
  if (len < 2 || len > 40 || !/\p{L}/u.test(plain) || /[<>\\]/u.test(plain)) throw invalid();
  const compact = plain.replace(/[\s\p{P}\p{S}]/gu, '');
  if (/[@]|(?:\w|[\u4e00-\u9fff])[.。](?:com|net|org|cn|app|top|io|cc|me|co|xyz)\b|https?:|www[.。]/u.test(plain) ||
      /微信|微聊|扫码|二维码|加群|扣扣|联系方式|联系我|手机号|电话号码|qq号|加qq|加vx|加v信|telegr[a@]m|whatsapp|\p{Nd}{7}/u.test(compact)) {
    throw new BadInput('no_contact', '请去掉联系方式、链接和个人信息，只留下祝福。');
  }
  if (/刷单|返佣|返利|博彩|代开发票|招代理|色情|约炮|去死|杀光|灭绝人类|煽动暴力|([\p{L}\p{N}])\1{6}/u.test(compact)) {
    throw new BadInput('wish_only', '这里只收祝福，请换一句温暖的心愿。');
  }
  return text;
}

function fields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length !== 2 || !Object.hasOwn(body, 'requestId') ||
      typeof body.requestId !== 'string' || !UUID.test(body.requestId)) {
    throw new BadInput('invalid_form', '红签格式有误，请重新打开许愿页。');
  }
  const requestId = body.requestId.toLowerCase();
  if (Object.hasOwn(body, 'text')) return {requestId, text: validateText(body.text), preset: null};
  if (!Object.hasOwn(body, 'presetId') || !FIXED.has(body.presetId)) {
    throw new BadInput('invalid_preset', '请选择一条现成的祝福，或自己写一句。');
  }
  return {requestId, text: null, preset: body.presetId};
}

const countStatement = db => db.prepare('SELECT approved_count FROM xs_settings WHERE singleton = 1');
function countFrom(result) {
  const value = result.results[0]?.approved_count;
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('bad counter');
  return value;
}

async function list(db) {
  // Deliberately never select pending_text, request_hash or rate_key in the public feed.
  const [total, feed] = await db.batch([
    countStatement(db),
    db.prepare("SELECT preset_id, public_text FROM xs_wishes WHERE status = 'approved' " +
      'AND reviewed_at IS NOT NULL ORDER BY reviewed_at DESC, id DESC LIMIT 24')
  ]);
  const wishes = [];
  for (const row of feed.results) {
    try {
      const text = row.preset_id !== null ? FIXED.get(row.preset_id) : validateText(row.public_text);
      if (text) wishes.push({text});
    } catch (error) {
      if (!(error instanceof BadInput)) throw error;
      // Bad manual edits do not leak onto the public tree.
    }
  }
  return json({presets: PRESETS, count: countFrom(total), wishes});
}

const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');

async function submit(request, db) {
  const {requestId, text, preset} = fields(await parse(request));
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip || ip.length > 64 || !/^[a-f0-9:.]+$/i.test(ip)) throw new Error('no edge metadata');
  const salt = await db.prepare('SELECT limiter_salt FROM xs_settings WHERE singleton = 1').first('limiter_salt');
  if (typeof salt !== 'string' || !/^[a-f0-9]{64}$/.test(salt)) throw new Error('no salt');
  const key = await crypto.subtle.importKey('raw', encoder.encode(salt),
    {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const hour = Math.floor(Date.now() / 3600000);
  const rateKey = hex(await crypto.subtle.sign('HMAC', key, encoder.encode(hour + ':' + ip)));
  const requestHash = hex(await crypto.subtle.digest('SHA-256', encoder.encode(requestId)));

  // One transaction. Replays must match both the request UUID and original payload;
  // quota is checked in the INSERT, so parallel writes cannot both take the last slot.
  // Status is derived only from a recognised preset ID, never from user text.
  const [insert, lookup, total] = await db.batch([
    db.prepare(
      "INSERT INTO xs_wishes(request_hash, rate_key, preset_id, pending_text, status, reviewed_at) " +
      "SELECT ?, ?, ?, ?, CASE WHEN ? IS NULL THEN 'pending' ELSE 'approved' END, " +
      "CASE WHEN ? IS NOT NULL THEN strftime('%Y-%m-%d %H:%M:%f','now') END " +
      "WHERE (SELECT count(*) FROM xs_wishes WHERE rate_key = ?) < ? " +
      "AND (? IS NOT NULL OR (SELECT count(*) FROM xs_wishes WHERE rate_key = ? AND preset_id IS NULL) < ?) " +
      "ON CONFLICT(request_hash) DO NOTHING RETURNING id"
    ).bind(requestHash, rateKey, preset, text, preset, preset,
           rateKey, TOTAL_PER_HOUR, preset, rateKey, CUSTOM_PER_HOUR),
    db.prepare("SELECT CASE WHEN preset_id IS ? AND coalesce(pending_text, public_text) IS ? " +
      "THEN status ELSE 'conflict' END AS result FROM xs_wishes WHERE request_hash = ?")
      .bind(preset, text, requestHash),
    countStatement(db),
    // Forget inactive pseudonyms as new requests arrive; no raw IP is persisted.
    db.prepare("UPDATE xs_wishes SET rate_key = NULL WHERE id IN (SELECT id FROM xs_wishes " +
      "WHERE rate_key IS NOT NULL AND created_at < datetime('now', '-2 hours') ORDER BY created_at LIMIT 64)")
  ]);
  const status = lookup.results[0]?.result;
  if (!status) {
    return json({code: 'rate_limited', error: '这一小时挂的红签够多啦，请稍后再来。'}, 429,
      {'Retry-After': String(3600 - Math.floor(Date.now() / 1000) % 3600)});
  }
  if (status !== 'approved' && status !== 'pending') {
    return json({code: 'request_conflict', error: '这张红签已处理过，请重新写一张。'}, 409);
  }
  return json({status, count: countFrom(total)}, insert.results.length ? 201 : 200);
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (!ORIGINS.has(url.origin) || url.pathname !== '/api/xiangshan-wishes') {
        return json({code: 'not_found', error: '找不到这个入口。'}, 404);
      }
      if (request.method === 'GET') return await list(env.DB);
      if (request.method !== 'POST') {
        return json({code: 'method_not_allowed', error: '请在许愿页上操作。'}, 405, {Allow: 'GET, POST'});
      }
      if (request.headers.get('Origin') !== url.origin ||
          (request.headers.has('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site') !== 'same-origin')) {
        return json({code: 'forbidden', error: '请回到网上旅游的香山许愿树再试。'}, 403);
      }
      return await submit(request, env.DB);
    } catch (error) {
      if (error instanceof BadInput) return json({code: error.code, error: error.message}, error.status);
      // Deliberately omit database error strings, request bodies, client metadata and identifiers.
      console.error(JSON.stringify({event: 'xiangshan_unavailable'}));
      return json({code: 'unavailable', error: '许愿树暂时连不上，请稍后再试。'}, 503, {'Retry-After': '60'});
    }
  }
};
