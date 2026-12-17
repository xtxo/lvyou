import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {walkerHead, portrait, sanitizeLook, faceShapes, inks, patterns} from '../site/assets/traveler-model.js?v=looks5';

const shoulders=/<path fill="#[0-9a-f]{6}" d="M10 108Q12 69 50 69Q88 69 90 108Z"\/>/;
const straps=/<path fill="#694235" d="M22 101L26 77L32 76L30 101ZM68 76L74 77L78 101H70Z"\/>/;
const scarf=/<path fill="#[0-9a-f]{6}" d="M21 72Q25 67 50 66Q80 64 79 77L50 90Q19 84 21 72"\/><circle fill="#ffda7f" cx="50" cy="88" r="4"\/>/;
const parts=[shoulders,straps,scarf];
const extrema=[[50,50,50],[0,0,0],[0,0,100],[0,100,0],[0,100,100],[100,0,0],[100,0,100],[100,100,0],[100,100,100]];
let count=0;
for(const face of faceShapes.keys())for(const {look} of patterns)for(const [faceWidth,faceLength,chinWidth] of extrema){
  const data=sanitizeLook({...look,face,faceWidth,faceLength,chinWidth});
  const before=JSON.stringify(data), full=portrait(data), head=walkerHead(data);
  for(const part of parts){assert.match(full,part);assert.doesNotMatch(head,part)}
  // Every face, ear and hair pixel is rendered with the same styling. No
  // camera or saved look controls have been changed for the sprite.
  assert.equal(head,parts.reduce((markup,part)=>markup.replace(part,''),full));
  assert(head.includes('fill="'+inks[data.ink]+'"'));
  assert.equal(JSON.stringify(data),before);
  count++;
}
const code=readFileSync(new URL('../site/assets/home-v1.js',import.meta.url),'utf8');
assert.match(code,/parseFromString\(walkerHead\(look\),'image\/svg\+xml'\)/);
assert.doesNotMatch(code,/parseFromString\(portrait\(/);
console.log('Globe walker: '+count+' same-head comparisons; no duplicate coat, straps or scarf; untouched full-bust render.');
