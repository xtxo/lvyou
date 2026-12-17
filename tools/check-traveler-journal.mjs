// node tools/check-traveler-journal.mjs — no browser, network or storage access.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source = await readFile(new URL('../site/assets/traveler-journal.js',import.meta.url));
const {journalSnapshot} = await import('data:text/javascript;base64,' + source.toString('base64'));
const sites = ['xian','xiangshan','eiffel','garden','spring','future','tianmen'].map(id=>({id}));
const original = {
  version:1,
  places:{
    base:{at:'2026-11-13T11:00:00.000Z',ordinal:511,total:3406},
    song:{at:'2026-11-16T12:00:00.000Z'},
    xian:{at:'2026-11-21T22:00:00.000Z',ordinal:105,total:603},
    nanning:{at:'2026-11-13T11:00:00.000Z',ordinal:10},
    yuanmingyuan:{at:'2026-11-13T11:00:00.000Z'},
    unknown:{at:'2026-11-13T11:00:00.000Z'},
    future:{at:'invalid'}, eiffel:{ordinal:500}, garden:{at:1}
  },
  landmarks:{post:'2026-11-13T11:00:00.000Z',tide:'2026-11-14T11:00:00.000Z',echo:'2026-11-14T12:00:00.000Z',unexpected:true},
  off:true
};
const before = JSON.stringify(original);
const view = journalSnapshot(original,sites);
assert.equal(view.visited,3);
assert.equal(view.collected,3);
assert.deepEqual(view.stops.filter(s=>s.date).map(s=>s.id), ['base','xian','song']);
assert.deepEqual(view.items.map(item=>item.name), ['纸船','海玻璃','小铜铃']);
assert.equal(view.stops.find(s=>s.id==='song').date.toISOString(),original.places.song.at);
assert.deepEqual(journalSnapshot(original,sites),view,'reopening is idempotent');
assert.deepEqual(journalSnapshot(original),view,'a missing time script must not hide legacy stamps');
assert.equal(JSON.stringify(original),before,'no data migration or privacy changes');
assert.equal(journalSnapshot(original,[...sites,...sites,{id:'nanning'},{id:'yuanmingyuan'}]).visited,3);
for (const input of [null,{}, {version:2,places:original.places},{version:1,places:[],landmarks:{post:'invalid'}}]) {
  const empty = journalSnapshot(input,sites);
  assert.equal(empty.visited,0);
  assert.equal(empty.collected,0);
}
const future = journalSnapshot(original,[...sites,{id:'new-station'}]);
assert.equal(future.stops.at(-1).id,'new-station');
assert.equal(future.stops.at(-1).date,null);
assert.equal(future.visited,3);
console.log('Travel journal: valid local visits only, original island keepsakes, immutable history, repeats, unavailable storage, invalid data and additional stations passed.');
