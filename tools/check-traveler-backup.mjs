// Run with Node 22+: no network, real data, or credentials.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pack, unpack, mergeTrips, restore} from '../site/assets/traveler-backup.js';
import {loadLook, patterns, faceShapes, tuningDefaults} from '../site/assets/traveler-model.js?v=looks4';

const {stations, landmarks} = JSON.parse(await readFile(new URL('../site/scene-spec/registry.json',import.meta.url)));
const all = ids => Object.fromEntries(ids.map(id => [id, id]));
const old = '2026-12-03T08:00:00.000Z', recent = '2026-12-16T08:00:00.000Z';
const local = {
  version:1, off:true,
  places:{base:{at:recent, total:987, ordinal:55}, song:{at:old}},
  landmarks:{echo:recent, tide:old}
};
const original = {
  version:1, off:false, extra:'never copy me',
  places:{base:{at:old, ordinal:777, total:9999}, xian:{at:recent}, song:{at:recent}, nanning:{at:old},
    unknown:{at:recent}, future:{at:'invalid'}},
  landmarks:{post:old, tide:true, echo:old, fake:recent}
};
const passport = {labels:all(stations.map(s => s.id)), landmarkLabels:all(landmarks), state:()=>structuredClone(original)};
const avatar = {...patterns[2].look, size:93, space:2};
const read = data => unpack(new Blob([JSON.stringify(data)]), passport);
const backup = pack(passport, avatar);
assert.equal(backup.version, 1);
assert.deepEqual(await read(backup), {...backup, avatar:{...avatar,...tuningDefaults}});
assert.deepEqual(backup.visits, {base:old, xian:recent, song:recent, nanning:old});
assert.deepEqual(backup.keepsakes, {post:old, tide:true, echo:old});
assert.deepEqual(backup.avatar, avatar);
assert.doesNotMatch(JSON.stringify(backup), /ordinal|total|777|fake|invalid|seed|never copy|off|unknown/);
// v1 face IDs are permanent. Every shape must cross browsers unchanged, and
// out-of-range IDs must fail rather than silently changing someone's face.
assert.deepEqual(faceShapes.slice(0,3).map(shape=>shape.name), ['团子','鹅蛋','方圆']);
for (const face of faceShapes.keys()) {
  const look = {...avatar, face};
  assert.deepEqual((await read(pack(passport, look))).avatar, {...look,...tuningDefaults});
  const adjusted = {...look, faceWidth:17, faceLength:100, chinWidth:0};
  const v2 = pack(passport, adjusted);
  assert.equal(v2.version, 2);
  assert.deepEqual(await read(v2), v2);
}
assert.deepEqual(pack(passport, {...avatar,...tuningDefaults}).avatar, avatar);
const v2 = pack(passport, {...avatar, faceWidth:0, faceLength:77, chinWidth:100});
const malformedAxes = [
  {...v2, version:1}, {...v2, avatar:{...avatar,...tuningDefaults, faceLength:undefined}},
  {...v2, avatar:{...v2.avatar, faceWidth:101}}, {...v2, avatar:{...v2.avatar, chinWidth:-1}},
  {...v2, avatar:{...v2.avatar, faceLength:12.5}}, {...v2, avatar:{...v2.avatar, faceWidth:"50"}}
];
const before = JSON.stringify(local);
const expected = {
  version:1, off:true,
  places:{base:{at:old, total:987, ordinal:55}, song:{at:old}, xian:{at:recent}, nanning:{at:old}},
  landmarks:{echo:old, tide:old, post:old}
};
assert.deepEqual(mergeTrips(local,backup),expected);
assert.deepEqual(mergeTrips(expected,backup),expected);
assert.equal(JSON.stringify(local),before);

const invalid = [null, {}, [], {format:'unrelated'}, {...backup,version:2}, {...backup,savedAt:'bad'},
  {...backup,off:true}, {...backup,ordinal:1}, {...backup,seed:'ignored'}, {...backup,avatar:null},
  {...backup,avatar:{...avatar,face:faceShapes.length}}, {...backup,avatar:{...avatar,face:-1}},
  {...backup,avatar:{}}, {...backup,avatar:{...avatar,coat:6}}, {...backup,avatar:{...avatar,eyes:2.4}},
  {...backup,avatar:{...avatar,size:'45'}}, {...backup,avatar:{...avatar,ink:-1}},
  {...backup,avatar:{...avatar,extra:true}}, {...backup,visits:{post:old}}, {...backup,visits:{constructor:old}},
  {...backup,visits:{['__proto__']:old}}, {...backup,visits:{base:old.replace('12-03','02-30')}},
  {...backup,visits:{xian:{at:old,total:333}}}, {...backup,visits:{xian:'<img onerror=alert(1)>'}},
  {...backup,keepsakes:{bad:old}}, {...backup,keepsakes:[]}, {...backup,keepsakes:{tide:1}}];
for (const x of [...invalid,...malformedAxes]) await assert.rejects(read(x));
for (const s of ['', '{', ' '.repeat(32769), Uint8Array.of(0xff,0xfe)]) await assert.rejects(unpack(new Blob([s]),passport));

// Separate, volatile test-only destination. Simulate a failure on the second write.
const key='lvyou.passport.v1', lookKey='lvyou.avatar.v1';
let quota = true;
const memory = new Map([[key,before],[lookKey,JSON.stringify(patterns[3].look)],['other','leave alone']]);
const storage = {
  getItem:k=>memory.get(k)??null,
  removeItem:k=>memory.delete(k),
  setItem(k,v){ if (quota && k===lookKey) throw Error('quota'); memory.set(k,v); }
};
const events = [];
Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
Object.defineProperty(globalThis,'navigator',{value:{locks:{request:(key,fn)=>fn()}},configurable:true});
globalThis.window = {lvPassport:passport,localStorage:storage,dispatchEvent:e=>events.push(e.type)};
const ready = ()=>true;
const look = loadLook();
await assert.rejects(restore(backup,true,look,ready),/quota/);
assert.equal(memory.get(key),before);
assert.deepEqual(loadLook(),look);
assert.deepEqual(events,[]);
quota=false;
await assert.rejects(restore(backup,true,{...patterns[0].look,...tuningDefaults},ready));
assert.equal(await restore(backup,true,look,()=>false),false);
assert.equal(memory.get(key),before);
assert.equal(await restore(backup,false,look,ready),true);
assert.deepEqual(loadLook(),look);
assert.deepEqual(JSON.parse(memory.get(key)),expected);
assert.equal(await restore(backup,true,look,ready),true);
assert.deepEqual(JSON.parse(memory.get(key)),expected);
assert.deepEqual(loadLook(),{...avatar,...tuningDefaults});
assert.equal(await restore(v2,true,loadLook(),ready),true);
assert.deepEqual(loadLook(),v2.avatar);
assert.equal(memory.get('other'),'leave alone');
assert.deepEqual(events,['lvyou:passport-updated','lvyou:avatar','lvyou:passport-updated','lvyou:avatar','lvyou:passport-updated']);
console.log('Traveler backup: '+faceShapes.length+' face IDs, safe roundtrip, earliest visits, idempotent merge, untouched privacy/ordinals, cancel/keep/replace/rollback, '+(invalid.length+malformedAxes.length+4)+' invalid files passed.');
