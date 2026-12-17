import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
// The site ships browser ES modules without a package.json. Read the avatar
// source as an ES module independently of Node's .js default.
const asModule=async path=>'data:text/javascript;base64,'+(await readFile(new URL(path,import.meta.url))).toString('base64');
const core=await asModule('../site/assets/three.core.min.js');
const T=await import(core);
const model=await asModule('../site/assets/traveler-model.js');
const source=(await readFile(new URL('../site/assets/traveler-avatar.js',import.meta.url),'utf8'))
 .replace(/\.\/traveler-model\.js\?v=[a-zA-Z0-9.-]+/,model);
const {createTraveler}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const yaw=Math.PI+.46;
const post=(x,z)=>Math.abs(z-35.9)<.43&&Math.abs(Math.abs(x)-4.2-Math.round((Math.abs(x)-4.2)/14.24)*14.24)<.41;
const canWalk=(x,z)=>z<=40.8&&z>=34.73&&Math.abs(x)<32&&!post(x,z);
const canCamera=(x,z)=>z<=44&&z>=34.73&&Math.abs(x)<35.3&&!post(x,z);
for(const [aspect, fps] of [[1.76,60],[.46,30],[1.76,120]]){
 const world=new T.Scene(),avatar=createTraveler(T,world,{id:'xian'}),cam=new T.PerspectiveCamera(aspect<1?68:57,aspect,.045,420);
 let x=16.85,z=35.242;
 function step(forward,cameraClearance=canCamera){
  ({x,z}=avatar.walk({x,z,yaw,forward,dt:1/fps,speed:5.81,canWalk}));
  cam.position.set(x,1.65,z);
  cam.lookAt(x+Math.sin(yaw),1.743,z+Math.cos(yaw));
  cam.updateMatrixWorld();
  avatar.frame(cam,{x,z,y:0,yaw,pitch:.093,dt:1/fps,canWalk: cameraClearance,ground:()=>0});
  avatar.root.updateMatrixWorld();
  const center=avatar.root.position.clone().add(new T.Vector3(0,.9*avatar.root.scale.y,0)).project(cam);
  assert.ok(avatar.root.visible&&Math.abs(center.x)<1&&Math.abs(center.y)<1&&Math.abs(center.z)<1,`traveler lost at ${z} on ${aspect} @${fps}`);
 }
 for(let i=0;i<fps*3;i++)step(-1);
 assert.ok(z>40.76&&z<=40.8,'player stops on walkable edge');
 assert.ok(cam.position.z>42,'camera retains third person beyond the plaza play boundary');
 step(-1,canWalk); // A true obstruction still keeps the traveler in view.

 for(let i=0;i<fps;i++)step(1);
 assert.ok(z<38.3,'forward movement recovers normally');
}
console.log('Xi’an: sustained reverse at 30/60/120 Hz, edge clamping, and forward return passed');
