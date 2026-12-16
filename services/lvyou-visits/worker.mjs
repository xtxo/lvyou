// LVYOU.APP — first-party station stamps. Module Worker, D1 binding: DB.
const ORIGINS = new Set(['https://lvyou.app', 'https://www.lvyou.app']);
const SCENES = Object.freeze([
  'base', 'nanning', 'yuanmingyuan', 'tianmen', 'song',
  'spring', 'garden', 'future', 'xiangshan', 'eiffel', 'xian'
]);
const UUID4 = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const MAX_BYTES = 256;
const NEW_PER_SCENE_PER_HOUR = 60;
const encoder = new TextEncoder();

// All values are bound. The single interpolated fragment is a fixed list of
// placeholders. One indexed seek per scene, not a full-table COUNT or GROUP BY.
const TOTALS = `WITH allowed(scene) AS (VALUES ${SCENES.map(() => '(?)').join(',')})
  SELECT a.scene, COALESCE((SELECT MAX(ordinal) FROM lv_visit_stamps
    WHERE scene = a.scene), 0) AS total FROM allowed AS a`;
const LOOKUP = `SELECT
  (SELECT ordinal FROM lv_visit_stamps WHERE scene = ?1 AND receipt_hash = ?2) AS ordinal,
  (SELECT MAX(ordinal) FROM lv_visit_stamps WHERE scene = ?1) AS total`;

// The operations below run in a single D1 batch transaction. Charge only an
// unseen receipt. Saturate used at quota+1; a rejected attempt can't take an
// ordinal. A duplicate racing the first request never consumes another slot.
const RESERVE = `INSERT INTO lv_visit_limits (bucket, rate_key, used)
  SELECT ?1, ?2, 1 WHERE NOT EXISTS (
    SELECT 1 FROM lv_visit_stamps WHERE scene = ?3 AND receipt_hash = ?4
  ) ON CONFLICT(bucket, rate_key)
    DO UPDATE SET used = used + 1 WHERE used <= ?5`;
const APPEND = `INSERT INTO lv_visit_stamps (scene, ordinal, receipt_hash)
  SELECT ?1, COALESCE((SELECT MAX(ordinal) FROM lv_visit_stamps WHERE scene = ?1), 0) + 1, ?2
  WHERE (SELECT used FROM lv_visit_limits WHERE bucket = ?3 AND rate_key = ?4) <= ?5
  ON CONFLICT(scene, receipt_hash) DO NOTHING`;
const SWEEP = `DELETE FROM lv_visit_limits WHERE rowid IN
  (SELECT rowid FROM lv_visit_limits WHERE bucket < ? ORDER BY bucket LIMIT 32)`;

function json(data, status = 200, extra = {}) {
  return Response.json(data, {status, headers: {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer',
    ...extra
  }});
}
const reject = (status, error, extra) => json({error}, status, extra);
class InputError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

async function readStamp(request) {
  const headers = request.headers;
  if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?$/i.test(headers.get('Content-Type') || '') ||
      !/^identity$/i.test(headers.get('Content-Encoding') || 'identity')) {
    throw new InputError(415, 'json_required');
  }
  const length = headers.get('Content-Length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BYTES)) {
    throw new InputError(413, 'too_large');
  }
  if (!request.body) throw new InputError(400, 'invalid_json');
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BYTES);
  let offset = 0, data;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (value.byteLength > MAX_BYTES - offset) {
        await reader.cancel().catch(() => {});
        throw new InputError(413, 'too_large');
      }
      bytes.set(value, offset);
      offset += value.byteLength;
    }
    data = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(0, offset)));
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(400, 'invalid_json');
  } finally {
    reader.releaseLock();
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      Object.keys(data).length !== 2 || !Object.hasOwn(data, 'scene') || !Object.hasOwn(data, 'visitId')) {
    throw new InputError(400, 'invalid_fields');
  }
  if (!SCENES.includes(data.scene)) throw new InputError(400, 'invalid_scene');
  if (typeof data.visitId !== 'string' || !UUID4.test(data.visitId)) {
    throw new InputError(400, 'invalid_visit_id');
  }
  return {scene: data.scene, visitId: data.visitId.toLowerCase()};
}

async function aggregate(db) {
  const {results} = await db.prepare(TOTALS).bind(...SCENES).all();
  const totals = Object.fromEntries(results.map(row => [row.scene, row.total]));
  if (results.length !== SCENES.length ||
      SCENES.some(id => !Number.isSafeInteger(totals[id]) || totals[id] < 0)) {
    throw new Error('invalid totals');
  }
  return json({version: 1, totals});
}

const hex = buffer => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2, '0')).join('');

function ticket(scene, {ordinal, total}) {
  if (!Number.isSafeInteger(ordinal) || !Number.isSafeInteger(total) || ordinal < 1 || total < ordinal) {
    throw new Error('invalid stamp');
  }
  return json({version: 1, scene, ordinal, total});
}

async function stamp(request, db) {
  const {scene, visitId} = await readStamp(request);
  const hash = hex(await crypto.subtle.digest('SHA-256', encoder.encode('lv:v1:' + scene + ':' + visitId)));
  // A repeat normally needs only one read, no transaction or writes.
  const first = await db.prepare(LOOKUP + ', (SELECT limiter_salt FROM lv_visit_settings WHERE id = 1) AS salt')
    .bind(scene, hash).first();
  if (first.ordinal !== null) return ticket(scene, first);

  // Use only the edge-supplied address for abuse control. Never persist the
  // address or associate this hourly, scene-specific bucket with a receipt.
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip || ip.length > 64 || !/^[a-f\d:.]+$/i.test(ip) || !/^[a-f\d]{64}$/.test(first.salt)) {
    throw new Error('edge settings unavailable');
  }
  const key = await crypto.subtle.importKey('raw', encoder.encode(first.salt),
    {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const bucket = Math.floor(Date.now() / 3600000);
  const rateKey = hex(await crypto.subtle.sign('HMAC', key, encoder.encode(bucket + ':' + scene + ':' + ip)));
  const [, , lookup] = await db.batch([
    db.prepare(RESERVE).bind(bucket, rateKey, scene, hash, NEW_PER_SCENE_PER_HOUR),
    db.prepare(APPEND).bind(scene, hash, bucket, rateKey, NEW_PER_SCENE_PER_HOUR),
    db.prepare(LOOKUP).bind(scene, hash),
    db.prepare(SWEEP).bind(bucket - 1)
  ]);
  const row = lookup.results[0];
  if (row.ordinal === null) {
    return reject(429, 'rate_limited', {'Retry-After': String(3600 - Math.floor(Date.now() / 1000) % 3600)});
  }
  return ticket(scene, row);
}

export default {
  async fetch(request, env) {
    try {
      const {origin, href} = new URL(request.url);
      if (!ORIGINS.has(origin) || href !== origin + '/api/visits') return reject(404, 'not_found');
      const {method, headers} = request;
      if (method !== 'GET' && method !== 'POST') return reject(405, 'method_not_allowed', {Allow: 'GET, POST'});
      const from = headers.get('Origin');
      const site = headers.get('Sec-Fetch-Site');
      if ((from !== null && from !== origin) ||
          (site !== null && site !== 'same-origin' && !(method === 'GET' && site === 'none'))) {
        return reject(403, 'forbidden');
      }
      if (method === 'GET') return await aggregate(env.DB);
      if (from !== origin) return reject(403, 'forbidden');
      if (headers.get('Sec-GPC') === '1' || headers.get('DNT') === '1') return reject(403, 'opted_out');
      return await stamp(request, env.DB);
    } catch (error) {
      if (error instanceof InputError) return reject(error.status, error.message);
      // Do not log headers, identifiers, statement parameters or engine errors.
      console.error(JSON.stringify({event: 'visit_service_unavailable'}));
      return reject(503, 'unavailable', {'Retry-After': '60'});
    }
  }
};
