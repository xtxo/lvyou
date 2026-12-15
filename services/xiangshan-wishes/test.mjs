// Local only. Run against Miniflare + workerd and an ephemeral D1, never production.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import app from './worker.mjs';

const {Miniflare} = createRequire(import.meta.url)('miniflare');
const source = fileURLToPath(new URL('./worker.mjs', import.meta.url));
const sql = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  .replace(/^--.*$/gm, '').trim().split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
const mf = new Miniflare({
  cf: false, host:'127.0.0.1', port:0, compatibilityDate:'2026-07-01', d1Databases:['DB'],
  modules:[{type:'ESModule', path:source}]
});

const origin='https://lvyou.app';
const url=origin+'/api/xiangshan-wishes';
const www=url.replace('://','://www.');
const addr='192.0.2.3';
const ip=n=>({'CF-Connecting-IP':'192.0.2.'+n});
const preset=(presetId='peace') => ({requestId:crypto.randomUUID(), presetId});
const custom=(text='愿故乡的月亮照亮每一条归途')=>({requestId:crypto.randomUUID(), text});
const post=(body,extra={},path=url)=>mf.dispatchFetch(path, {
  method:'POST', duplex:'half', headers:{
    'Content-Type':'application/json; charset=utf-8', 'Origin':origin,
    'Sec-Fetch-Site':'same-origin','CF-Connecting-IP':addr,...extra
  },
  body:typeof body==='string'||body instanceof Uint8Array||body instanceof ReadableStream ? body : JSON.stringify(body)
});
const get=async()=> (await mf.dispatchFetch(url)).json();
let num=0;
async function check(name, fn) {
  await fn();
  console.log('✓',name);
  num++;
}
async function expect(r, status) {
  const json=await r.json();
  assert.equal(r.status,status,JSON.stringify(json));
  assert.equal(r.headers.get('Cache-Control'),'no-store');
  assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
  assert.match(r.headers.get('Content-Type'), /^application\/json/);
  if(status>=400) {
    assert.deepEqual(Object.keys(json).sort(),['code','error']);
    assert.match(json.error,/\p{Script=Han}/u);
  }
  return json;
}

async function run() {
  const db=await mf.getD1Database('DB');
  const init=async()=>{for(const statement of sql) await db.prepare(statement).run()};
  const rows=async()=> (await db.prepare('SELECT * FROM xs_wishes ORDER BY id').all()).results;
  const pending=async()=> (await db.prepare("SELECT count(*) AS n FROM xs_wishes WHERE status='pending'").first('n'));
  const approve=async row=>db.prepare("UPDATE xs_wishes SET status='approved', " +
    "public_text=pending_text, pending_text=NULL, reviewed_at=strftime('%Y-%m-%d %H:%M:%f','now') " +
    "WHERE id=? AND created_at=? AND status='pending' AND pending_text=?")
    .bind(row.id,row.created_at,row.pending_text).run();
  const reject=async row=>db.prepare("UPDATE xs_wishes SET status='rejected', pending_text=NULL, " +
    "reviewed_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending' AND pending_text=?")
    .bind(row.id,row.pending_text).run();

  await check('schema is repeatable, empty public tree and six fixed blessings',async()=>{
    await init(); await init();
    const tree=await expect(await mf.dispatchFetch(url),200);
    assert.deepEqual(Object.keys(tree).sort(),['count','presets','wishes']);
    assert.deepEqual(tree.wishes,[]);
    assert.equal(tree.count,0);
    assert.deepEqual(tree.presets.map(p=>p.id),['peace','health','study','love','journey','dream']);
    assert.equal(tree.presets[0].text,'愿家人平安喜乐');
  });
  await check('exact routes, allowed methods and strict same-origin writes on apex and www',async()=>{
    for(const endpoint of [url+'/admin',url+'-other','https://other.example/api/xiangshan-wishes',
      url.replace('https:','http:')]) await expect(await mf.dispatchFetch(endpoint),404);
    for(const method of ['PUT','DELETE','OPTIONS']) await expect(await mf.dispatchFetch(url,{method}),405);
    for(const headers of [{Origin:'null'},{Origin:''},{Origin:'https://www.lvyou.app'},
      {'Sec-Fetch-Site':'same-site'},{'Sec-Fetch-Site':'cross-site'}]) {
      await expect(await post(preset(),headers),403);
    }
    await expect(await post(preset(),{},www),403);
    assert.equal((await rows()).length,0);
  });
  await check('bounds before parsing: invalid encoding, wrong type, invalid/streamed oversized body',async()=>{
    await expect(await post(preset(),{'Content-Type':'text/plain'}),415);
    await expect(await post(preset(),{'Content-Encoding':'gzip'}),415);
    await expect(await post(new Uint8Array([0xff])),400);
    await expect(await post('{'),400);
    await expect(await post('x'.repeat(1025)),413);
    await expect(await post(new ReadableStream({start(c){
      c.enqueue(new Uint8Array(700));c.enqueue(new Uint8Array(325));c.close();
    }})),413);
  });
  await check('only request UUID + exactly one content field; client cannot assign approval or publish text',async()=>{
    for(const body of [null,[],{},{text:'平安'},{...preset(),requestId:'not-a-uuid'},{...custom(),presetId:'peace'},
      {...custom(),status:'approved'},{...custom(),public_text:'平安'},{...custom(),reviewed_at:'now'},
      {...preset(),url:'https://example.com'},{requestId:crypto.randomUUID(),id:'peace'},
      ...['',null,123,'constructor','__proto__','小明','other',{}].map(preset)]) {
      await expect(await post(body),400);
    }
    assert.equal((await rows()).length,0);
  });
  await check('reject line breaks, controls, overlength, nontext, URL, contact, spam, abusive text',async()=>{
    for (const value of [null,[],'',' ',42,'愿','愿\n安','平安\r','家人\u200b平安','❤\u202e安安','\ud800安安',
      '愿\u2029健康','愿'.repeat(41),'。。。','<b>平安</b>','ＨＴＴＰＳ：／／a.example','请访问abc.com',
      '找我＠example.cn','联系我：abc','微信abc','愿１３８ １１１１ ２２２２','请加群','去死','刷单返利']) {
      await expect(await post(custom(value)),400);
    }
    assert.equal((await rows()).length,0);
  });

  const fixed=preset();
  await check('public approved preset, no IP or raw UUID; guaranteed idempotency and body mismatch conflict',async()=>{
    const r=await expect(await post(fixed),201);
    assert.deepEqual(r,{status:'approved',count:1});
    const [row]=await rows();
    assert.equal(row.request_hash,createHash('sha256').update(fixed.requestId).digest('hex'));
    assert.equal(row.preset_id,'peace');
    assert.equal(row.public_text,null);
    assert.equal(row.pending_text,null);
    assert.ok(row.reviewed_at);
    assert.match(row.rate_key,/^[a-f0-9]{64}$/);
    assert.ok(!JSON.stringify(row).includes(addr)&&!JSON.stringify(row).includes(fixed.requestId));
    assert.deepEqual((await get()).wishes,[{text:'愿家人平安喜乐'}]);
    assert.deepEqual(await expect(await post(fixed),200),r);
    await expect(await post({...fixed,presetId:'health'}),409);
    await expect(await post({...custom(),requestId:fixed.requestId}),409);
    assert.equal((await rows()).length,1);
  });
  const handwritten=custom('  愿和最爱的人一起看红叶 🍁  ');
  const duplicate=custom('愿家人平安喜乐');
  let queued;
  await check('custom text always pending, even if identical to a preset; no text or count disclosure',async()=>{
    for(const form of [handwritten,duplicate]) {
      assert.deepEqual(await expect(await post(form),201),{status:'pending',count:1});
    }
    assert.equal(await pending(),2);
    queued=(await rows())[1];
    assert.equal(queued.pending_text,handwritten.text.trim());
    assert.equal(queued.public_text,null);
    assert.equal(queued.reviewed_at,null);
    const tree=await get();
    assert.equal(tree.count,1);
    assert.deepEqual(tree.wishes,[{text:'愿家人平安喜乐'}]);
    assert.deepEqual(await expect(await post(handwritten),200),{status:'pending',count:1});
    assert.ok(!JSON.stringify(tree).includes(queued.pending_text));
  });
  await check('approval requires explicit move; guard stale review, approve once, count updates without re-deploy',async()=>{
    await assert.rejects(db.prepare("UPDATE xs_wishes SET status='approved', reviewed_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(queued.id).run());
    assert.equal((await approve({...queued,pending_text:'这是另一条签'})).meta.changes,0);
    assert.equal((await get()).count,1);
    await approve(queued);
    assert.equal((await approve(queued)).meta.changes,0);
    assert.equal((await reject(queued)).meta.changes,0);
    assert.equal(await pending(),1);
    const tree=await get();
    assert.equal(tree.count,2);
    assert.deepEqual(tree.wishes,[{text:handwritten.text.trim()},{text:'愿家人平安喜乐'}]);
    assert.deepEqual(await expect(await post(handwritten),200),{status:'approved',count:2});
  });
  await check('rejection scrubs private text, withdrawal hides immediately, migration does not reset count',async()=>{
    await reject((await rows())[2]);
    assert.equal(await pending(),0);
    assert.equal((await rows())[2].pending_text,null);
    await expect(await post(duplicate),409);
    await db.prepare("UPDATE xs_wishes SET status='rejected', public_text=NULL, reviewed_at=CURRENT_TIMESTAMP " +
      "WHERE id=? AND status='approved'").bind(queued.id).run();
    await init();
    const tree=await get();
    assert.equal(tree.count,1);
    assert.deepEqual(tree.wishes,[{text:'愿家人平安喜乐'}]);
  });
  await check('www shares the same tree, 40 Unicode code points and conservative read-time validation',async()=>{
    const full=custom('平安🍁🍁'.repeat(10));
    await expect(await post(full,{Origin:'https://www.lvyou.app',...ip(4)},www),201);
    const signed=(await rows()).at(-1);
    await approve(signed);
    assert.equal((await get()).wishes[0].text,full.text);
    await db.prepare("UPDATE xs_wishes SET public_text='<script>invalid</script>' WHERE id=?").bind(signed.id).run();
    assert.deepEqual((await get()).wishes,[{text:'愿家人平安喜乐'}]);
    await db.prepare("DELETE FROM xs_wishes WHERE id=?").bind(signed.id).run();
    assert.equal((await get()).count,1);
  });
  await check('parallel per-hour custom and overall quotas; retries work at capacity, independent users unaffected',async()=>{
    const same=custom('平安喜乐');
    const replays=await Promise.all(Array.from({length:5},()=>post(same,ip(5))));
    assert.equal(replays.filter(r=>r.status===201).length,1);
    assert.equal(replays.filter(r=>r.status===200).length,4);
    const batch=await Promise.all(Array.from({length:10},(_,i)=>post(custom('越来越好'+i),ip(5))));
    assert.equal(batch.filter(r=>r.status===201).length,2);
    assert.equal(batch.filter(r=>r.status===429).length,8);
    assert.equal(await pending(),3);
    assert.ok(Number(batch.find(r=>r.status===429).headers.get('Retry-After'))>0);
    const more=await Promise.all(Array.from({length:9},()=>post(preset('study'),ip(5))));
    assert.equal(more.filter(r=>r.status===201).length,3);
    assert.equal(more.filter(r=>r.status===429).length,6);
    await expect(await post(same,ip(5)),200);
    await expect(await post(custom(),ip(6)),201);
    assert.equal((await get()).count,4);
  });
  await check('old hourly pseudonyms are forgotten; published rows preserved and bounded feed is newest first',async()=>{
    await db.prepare("UPDATE xs_wishes SET created_at=datetime('now','-3 hours')").run();
    for(let n=10;n<36;n++) await expect(await post(preset(n===35?'dream':'health'),ip(n)),201);
    const tree=await get();
    assert.equal(tree.count,30);
    assert.equal(tree.wishes.length,24);
    assert.equal(tree.wishes[0].text,'愿心中所念，来日可期');
    assert.equal((await rows())[0].rate_key,null);
  });
  await check('database failure returns redacted 503; no false positive or unreviewed feed',async()=>{
    const noDb=await app.fetch(new Request(url),{});
    const failed=await expect(noDb,503);
    assert.equal(failed.code,'unavailable');
    await db.prepare('DELETE FROM xs_settings').run();
    await expect(await mf.dispatchFetch(url),503);
    await expect(await post(preset()),503);
  });
  console.log(num+' checks passed on local workerd + D1.');
}
try { await run(); } finally { await mf.dispose(); }
