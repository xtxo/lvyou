// Local Miniflare/workerd + ephemeral D1 only. No production requests.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash, randomUUID} from 'node:crypto';
import app from './worker.mjs';

const require = createRequire(import.meta.url);
const {Miniflare} = require('miniflare');
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  .replace(/^--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean);
const mf = new Miniflare({
  cf: false, host: '127.0.0.1', port: 0, compatibilityDate: '2026-07-01',
  d1Databases: ['DB'], modules: [{type: 'ESModule', path: fileURLToPath(new URL('./worker.mjs', import.meta.url))}]
});
const scenes = ['base', 'nanning', 'yuanmingyuan', 'tianmen', 'song', 'spring', 'garden', 'future', 'xiangshan', 'eiffel', 'xian'];
const origin = 'https://lvyou.app', www = 'https://www.lvyou.app';
const url = origin + '/api/visits';
const ip = '192.0.2.41';
const headers = {Origin: origin, 'Content-Type': 'application/json; charset=utf-8',
  'Sec-Fetch-Site': 'same-origin', 'CF-Connecting-IP': ip};
const fresh = (scene = 'spring') => ({scene, visitId: randomUUID()});
const post = (body, override = {}, endpoint = url) => mf.dispatchFetch(endpoint, {
  method:'POST', duplex:'half', headers: {...headers, ...override},
  body: typeof body === 'string' || body instanceof Uint8Array || body instanceof ReadableStream ? body : JSON.stringify(body)
});
const get = (extra = {}, endpoint = url) => mf.dispatchFetch(endpoint, {headers:extra});
async function checkResult(r, status = 200, code = '') {
  const res = await r;
  const value = await res.json();
  assert.equal(res.status, status, 'unexpected ' + res.status + ': ' + JSON.stringify(value));
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert(!res.headers.has('access-control-allow-origin'));
  assert(!res.headers.has('set-cookie'));
  assert.match(res.headers.get('content-type'), /^application\/json/);
  if (status !== 200) assert.deepEqual(value, {error: code});
  if (status === 429 || status === 503) assert(Number(res.headers.get('retry-after')) > 0);
  return value;
}
const list = () => checkResult(get()).then(j => j.totals);
const receive = (...args) => checkResult(post(...args));
const zero = Object.fromEntries(scenes.map(scene => [scene, 0]));
const stub = (scene, ordinal, total = ordinal) => ({version:1, scene, ordinal, total});
const first = fresh();
let tests = 0;
async function check(name, fn) {
  await fn();
  console.log('ok', ++tests, '-', name);
}

try {
  const db = await mf.getD1Database('DB');
  const migrate = () => db.batch(schema.map(sql => db.prepare(sql)));
  const rows = sql => db.prepare(sql).all().then(x => x.results);
  const scalar = sql => db.prepare(sql).first('n');
  const nLedger = () => scalar('SELECT count(*) n FROM lv_visit_stamps');
  const nSlots = () => scalar('SELECT COALESCE(SUM(used),0) n FROM lv_visit_limits');

  await check('additive schema, no fake historical counts; direct GET is read-only', async () => {
    await migrate();
    assert.deepEqual(await checkResult(get()), {version:1, totals:zero});
    assert.deepEqual(await list(), zero);
    assert.deepEqual(await checkResult(get({'Sec-Fetch-Site':'none'}, www + '/api/visits')), {version:1, totals:zero});
    assert.equal(await nLedger(), 0);
    assert.equal(await nSlots(), 0);
  });
  await check('exact HTTPS routes, same-origin requests only, no cross-site CORS', async () => {
    for (const path of [url + '/', url + '?x=1', 'http://lvyou.app/api/visits', 'https://example.org/api/visits', origin + '/api/other']) {
      await checkResult(post(first, {}, path), 404, 'not_found');
    }
    for (const method of ['OPTIONS','PUT','DELETE']) {
      const response = await mf.dispatchFetch(url, {method});
      assert.equal(response.headers.get('allow'), 'GET, POST');
      await checkResult(response, 405, 'method_not_allowed');
    }
    for (const extra of [{Origin:'null'}, {Origin:www}, {'Sec-Fetch-Site':'cross-site'}, {'Sec-Fetch-Site':'same-site'}]) {
      await checkResult(get(extra), 403, 'forbidden');
      await checkResult(post(first, extra), 403, 'forbidden');
    }
    await checkResult(mf.dispatchFetch(url, {method:'POST', body:JSON.stringify(first)}), 403, 'forbidden');
    await checkResult(post(first, {'Sec-Fetch-Site':'none'}), 403, 'forbidden');
  });
  await check('DNT and GPC block stamping, not public totals', async () => {
    for (const extra of [{DNT:'1'}, {'Sec-GPC':'1'}]) {
      await checkResult(post(first, extra), 403, 'opted_out');
      assert.deepEqual(await checkResult(get(extra)), {version:1, totals:zero});
    }
  });
  await check('strict byte cap, media type, UTF-8, schema, UUID v4 and scene allowlist', async () => {
    await checkResult(post(first, {'Content-Type':'text/plain'}), 415, 'json_required');
    await checkResult(post(first, {'Content-Type':'application/json; charset=iso-8859-1'}), 415, 'json_required');
    await checkResult(post(' '.repeat(257)), 413, 'too_large');
    await checkResult(post(' '.repeat(256)), 400, 'invalid_json');
    await checkResult(post('{'), 400, 'invalid_json');
    await checkResult(post(new Uint8Array([0xc3, 0x28])), 400, 'invalid_json');
    for (const body of [null, 1, [], {}, {scene:'eiffel'}, {...first, note:'extra'}]) {
      await checkResult(post(body), 400, 'invalid_fields');
    }
    for (const scene of ['Spring','not_registered', 'constructor','',null, ['spring']]) {
      await checkResult(post({...first, scene}), 400, 'invalid_scene');
    }
    for (const visitId of ['101', 104, null, first.visitId + ' ', first.visitId.replace('-4','-1').slice(0,14) + '1' + first.visitId.slice(15)]) {
      await checkResult(post({...first, visitId}), 400, 'invalid_visit_id');
    }
    const stream = new ReadableStream({start(c){c.enqueue(new Uint8Array(120));c.enqueue(new Uint8Array(200));c.close();}});
    const req = new Request(url, {method:'POST', headers, body:stream, duplex:'half'});
    assert.equal(req.headers.get('content-length'), null);
    await checkResult(app.fetch(req, {DB:db}), 413, 'too_large');
    assert.equal(await nLedger(), 0);
    assert.equal(await nSlots(), 0);
  });

  await check('concurrent replays give one ordinal, one receipt, one quota use', async () => {
    const replies = await Promise.all(Array.from({length:24}, () => receive(first)));
    for (const r of replies) assert.deepEqual(r, stub('spring', 1));
    assert.equal(await nLedger(), 1);
    assert.equal(await nSlots(), 1);
    assert.deepEqual(await receive({...first, visitId:first.visitId.toUpperCase()}, {Origin:www}, www + '/api/visits'), stub('spring', 1));
    assert.equal(await nSlots(), 1);
  });
  await check('concurrent distinct + duplicate POSTs have dense ordinals, consistent totals', async () => {
    const arrivals = Array.from({length:32}, () => fresh());
    const replies = await Promise.all([...arrivals, ...arrivals].map(x => receive(x)));
    assert.deepEqual(replies.slice(0,32).map(x => x.ordinal).sort((a,b) => a-b), arrivals.map((_,i) => i+2));
    for (const [i, r] of replies.entries()) {
      assert(r.total >= r.ordinal && r.total <= 33);
      assert.equal(r.ordinal, replies[i % 32].ordinal);
    }
    assert.equal(await nLedger(), 33);
    assert.equal(await nSlots(), 33);
    assert.deepEqual(await receive(first), stub('spring', 1, 33));
  });
  await check('scenes independent (even on accidental UUID reuse), no cross-scene join key', async () => {
    const others = scenes.filter(x => x !== first.scene);
    for (const scene of others) assert.deepEqual(await receive({...first, scene}), stub(scene, 1));
    const expected = Object.fromEntries(scenes.map(x => [x, x === 'spring' ? 33 : 1]));
    assert.deepEqual(await list(), expected);
    const ledger = await rows('SELECT * FROM lv_visit_stamps');
    const rates = await rows('SELECT * FROM lv_visit_limits');
    assert.equal(new Set(ledger.map(x => x.receipt_hash)).size, ledger.length);
    assert.equal(new Set(rates.map(x => x.rate_key)).size, scenes.length);
    assert.deepEqual(Object.keys(ledger[0]).sort(), ['ordinal', 'receipt_hash', 'scene']);
    assert.deepEqual(Object.keys(rates[0]).sort(), ['bucket', 'rate_key', 'used']);
    const sha = createHash('sha256').update('lv:v1:spring:' + first.visitId).digest('hex');
    assert(ledger.some(x => x.receipt_hash === sha && x.ordinal === 1 && x.scene === 'spring'));
    const serialized = JSON.stringify([ledger,rates]);
    assert(!serialized.includes(ip) && !serialized.includes(first.visitId));
  });
  await check('parallel last quota slot, stable replay at limit, no gaps after throttling', async () => {
    const all = await Promise.all(Array.from({length:30}, () => post(fresh())));
    const ok = all.filter(x => x.status === 200);
    const tooMany = all.filter(x => x.status === 429);
    assert.equal(ok.length, 27);
    assert.equal(tooMany.length, 3);
    for (const x of ok) await checkResult(x);
    for (const x of tooMany) await checkResult(x, 429, 'rate_limited');
    assert.deepEqual(await receive(first), stub('spring', 1, 60));
    assert.deepEqual(await receive(fresh('song')), stub('song', 2));
    assert.deepEqual(await receive(fresh(), {'CF-Connecting-IP':'2001:db8::2'}), stub('spring', 61));
    assert.deepEqual(await receive(first), stub('spring', 1, 61));
    assert.equal((await list()).spring, 61);
  });
  await check('rate sweep removes expired pseudonyms, not issued stamps', async () => {
    await db.prepare('INSERT INTO lv_visit_limits(bucket, rate_key, used) VALUES (1, ?, 1)').bind('a'.repeat(64)).run();
    await receive(fresh('base'));
    assert.equal(await scalar('SELECT COUNT(*) n FROM lv_visit_limits WHERE bucket=1'), 0);
    assert.deepEqual(await receive(first), stub('spring',1,61));
  });
  await check('re-running migration preserves ledger, limits and random salt', async () => {
    const before = [await list(), await nLedger(), await nSlots(), await rows('SELECT * FROM lv_visit_settings')];
    await migrate();
    assert.deepEqual([await list(), await nLedger(), await nSlots(), await rows('SELECT * FROM lv_visit_settings')], before);
    assert.deepEqual(await receive(first), stub('spring',1,61));
  });
  await check('index-backed counts and lookups; no full ledger scan', async () => {
    const seen = [];
    const capture = {prepare(sql){return {bind(...args){
      seen.push([sql, args]); return db.prepare(sql).bind(...args);
    }};}, batch(stmts){return db.batch(stmts);}};
    await checkResult(app.fetch(new Request(url), {DB:capture}));
    await checkResult(app.fetch(new Request(url, {method:'POST', headers, body:JSON.stringify(fresh('eiffel'))}), {DB:capture}));
    assert.equal(seen.length, 6);
    for (const [sql, args] of seen) {
      const {results} = await db.prepare('EXPLAIN QUERY PLAN ' + sql).bind(...args).all();
      const plan = results.map(r => r.detail).join(' / ');
      assert(!/SCAN (?:TABLE )?lv_visit_(?:stamps|limits)/.test(plan), plan);
      if (/MAX\(ordinal\)/.test(sql)) assert.match(plan, /SEARCH lv_visit_stamps USING PRIMARY KEY/, plan);
    }
  });
  await check('D1 batch rollback and safe failures; no phantom receipt or quota consumption', async () => {
    const before = [await list(), await nLedger(), await nSlots()];
    // A test-only trigger forces rejection *after* the quota reservation in the same transaction.
    await db.prepare(`CREATE TRIGGER visit_test_rollback BEFORE INSERT ON lv_visit_stamps
      BEGIN SELECT RAISE(ABORT, 'private-test-failure'); END`).run();
    const next = fresh('garden');
    await checkResult(post(next), 503, 'unavailable');
    assert.deepEqual([await list(), await nLedger(), await nSlots()], before);
    await db.prepare('DROP TRIGGER visit_test_rollback').run();
    assert.deepEqual(await receive(next), stub('garden',2));
    const logs = [];
    const savedLog = console.error;
    try {
      console.error = s => logs.push(s);
      await checkResult(app.fetch(new Request(url), {}), 503, 'unavailable');
      const missingEdge = new Request(url, {method:'POST', headers:{Origin:origin, 'Content-Type':'application/json'}, body: JSON.stringify(fresh())});
      await checkResult(app.fetch(missingEdge, {DB:db}), 503, 'unavailable');
    } finally { console.error = savedLog; }
    assert.deepEqual(logs, Array(2).fill('{"event":"visit_service_unavailable"}'));
  });
  await check('Xi’an numbering is independent from existing destinations', async () => {
    const prior=await list(), next=prior.xian+1;
    const visit=fresh('xian');
    assert.deepEqual(await receive(visit),stub('xian',next));
    assert.deepEqual(await receive(visit),stub('xian',next));
    assert.deepEqual(await list(),{...prior,xian:next});
  });
  console.log('PASS:', tests, 'groups, ephemeral D1 only');
} finally {
  await mf.dispose();
}
