// Node 24, built-in SQLite. In-memory DB, synthetic load only; no network.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import app from './worker.mjs';

const db = new DatabaseSync(':memory:');
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const now = Date.now;
const HOUR = 3600000;
let instant = Date.UTC(2026, 11, 15, 22, 59, 59);
const origin = 'https://lvyou.app';
const endpoint = origin + '/api/visits';
const N = 100000;

// Run the Worker's own bound SQL against an independent SQLite engine.
const env = {DB:{
  prepare(sql) {
    const stmt = db.prepare(sql);
    return {bind(...values) {
      const args = sql.includes('?1')
        ? [Object.fromEntries(values.map((v,i) => ['?' + (i + 1), v]))]
        : values;
      return {
        first: () => stmt.get(...args),
        all: () => ({results:stmt.all(...args)})
      };
    }};
  },
  batch(batch) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const results = batch.map(item => item.all());
      db.exec('COMMIT');
      return results;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}};

async function enter(scene, visitId = randomUUID(), ip = '192.0.2.51') {
  const req = new Request(endpoint, {
    method:'POST', headers:{Origin:origin, 'Content-Type':'application/json', 'CF-Connecting-IP':ip},
    body:JSON.stringify({scene, visitId})
  });
  return app.fetch(req, env);
}
const totals = async () => (await (await app.fetch(new Request(endpoint), env)).json()).totals;
const run = async (...args) => {
  const response = await enter(...args);
  assert.equal(response.status, 200);
  return response.json();
};
const buckets = () => db.prepare('SELECT bucket, used, rate_key FROM lv_visit_limits ORDER BY bucket').all();

try {
  Date.now = () => instant;
  db.exec(schema);
  console.log('SQLite', db.prepare('SELECT sqlite_version() AS v').get().v);
  // This fixture never leaves memory. It is not a migration or a production seed.
  db.prepare(`WITH RECURSIVE arrivals(i) AS (VALUES (1) UNION ALL SELECT i+1 FROM arrivals WHERE i<?)
    INSERT INTO lv_visit_stamps(scene,ordinal,receipt_hash)
    SELECT 'spring',i,printf('%064x',i) FROM arrivals`).run(N);
  assert.equal((await totals()).spring, N);
  assert.equal((await totals()).base, 0);
  const id = randomUUID();
  assert.equal((await run('spring', id)).ordinal, N + 1);
  for (let i=2;i<=60;i++) assert.equal((await run('spring')).ordinal, N + i);
  const pending = randomUUID();
  const limited = await enter('spring', pending);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('Retry-After'), '1');
  assert.equal((await totals()).spring, N + 60);
  const oldRate = buckets()[0].rate_key;
  instant += 1000;
  assert.equal((await run('spring', pending)).ordinal, N + 61);
  assert.equal(buckets().length, 2);
  assert.notEqual(buckets()[1].rate_key, oldRate);
  for (let i=0;i<100;i++) {
    const reply = await run('spring', id, '2001:db8::' + (i+1));
    assert.equal(reply.ordinal, N+1);
    assert.equal(reply.total, N+61);
  }
  assert.equal(buckets().length, 2);
  assert.equal(buckets()[1].used, 1);
  instant += 2 * HOUR;
  assert.equal((await run('base')).ordinal, 1);
  assert.equal(buckets().length, 1);
  assert.equal((await totals()).spring, N+61);
  db.exec(schema);
  assert.equal((await run('spring', id)).ordinal, N+1);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  console.log('PASS: 100,000-row fixture, dense append, quota reset, bucket rotation, 100 network changes, expiry, migration, integrity');
} finally {
  Date.now = now;
  db.close();
}
