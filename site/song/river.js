import * as T from '../assets/three.module.min.js';
import { buildBian } from './bian.js?v=bian-quiet1';
import { installRiverLight } from './river-light.js?v=bian-quiet1';
import { riverLife, person } from './life.js?v=bian-quiet1';

const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
const box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1);
const rock=new T.IcosahedronGeometry(1),pole=new T.CylinderGeometry(1,1,1,8);
const surface=new T.MeshLambertMaterial(),beam='#552e29',gold='#f7b55d';

// Batch by geometry, not by paint colour; additional static objects cost no extra draw calls.
function kit(parent){
  const batches=new Map(),obj=new T.Object3D(),color=new T.Color();
  let frame=new T.Matrix4();
  function transform(x,y,z,angle,fn,scale=1){
    const prev=frame;
    frame=prev.clone().multiply(new T.Matrix4().makeRotationY(angle).scale(V(scale,scale,scale)).setPosition(x,y,z));
    fn();frame=prev;
  }
  function put(geo,c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);
    if(typeof rz==='number')obj.rotation.set(rx,ry,rz,'YXZ');else obj.quaternion.copy(rz);
    obj.updateMatrix();
    if(!batches.has(geo))batches.set(geo,[]);
    batches.get(geo).push([new T.Matrix4().multiplyMatrices(frame,obj.matrix),c]);
  }
  const B=(...a)=>put(box,...a),C=(...a)=>put(pole,...a),S=(...a)=>put(rock,...a);
  function rod(c,p,q,r,rect=false){
    const a=V(...p),b=V(...q),dir=b.clone().sub(a),mid=a.add(b).multiplyScalar(.5);
    const rot=new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize());
    put(rect?box:pole,c,mid.x,mid.y,mid.z,r,dir.length()+.014,r,rot)
  }
  function finish(){
    for(const [geo,items] of batches){
      const m=new T.InstancedMesh(geo,surface,items.length);
      items.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,color.set(c))});
      parent.add(m);
    }
    batches.clear();
  }
  return {put,B,C,S,rod,transform,finish,get frame(){return frame}};
}
const landZ=7.6,crest=2.4;
export const height=z=>Math.max(0,crest*(1-(z/landZ)**2));
function lantern(k,x,y,z,r=.18){
  k.C(beam,x,y+r*2,z,.013,r*2,.013);
  k.C(gold,x,y,z,.57*r,r*2.75,r*.57);
  k.put(ball,'#ef5630',x,y,z,r,r*1.29,r);
  k.C('#feac54',x,y,z,r*1.01,r*.18,r*1.01);
  k.C('#c43e21',x,y-r*1.77,z,.17*r,r*.95,r*.17);
}
// Gold leaf on a blue-black lacquer panel, once per gate, never an HTML overlay.
function gateTablet(parent){
  const can=document.createElement('canvas');can.width=768;can.height=384;
  const c=can.getContext('2d');
  const wood=c.createLinearGradient(0,0,0,384);
  wood.addColorStop(0,'#1d1918');wood.addColorStop(.55,'#343330');wood.addColorStop(1,'#253133');
  c.fillStyle=wood;c.fillRect(0,0,768,384);
  for(let i=10;i<376;i+=2){
    c.globalAlpha=.048+.042*Math.sin(i*72.31);c.fillStyle=i%8?'#bd8e56':'#230e0a';
    c.fillRect(0,i,768,1);
  }
  c.globalAlpha=1;
  const gold=c.createLinearGradient(0,48,0,336);
  gold.addColorStop(0,'#c78338');gold.addColorStop(.23,'#ffe8ad');
  gold.addColorStop(.72,'#f5c27b');gold.addColorStop(1,'#bc7e3e');
  c.strokeStyle=gold;c.lineWidth=5;c.strokeRect(17,17,734,350);
  c.lineWidth=2.5;c.strokeRect(26,26,716,332);
  for(const x of [0,768])for(const y of [0,384]){
    c.save();c.translate(x,y);c.scale(x?-1:1,y?-1:1);
    c.beginPath();c.moveTo(38,99);c.lineTo(38,38);c.lineTo(99,38);
    c.moveTo(38,70);c.lineTo(70,70);c.lineTo(70,38);
    c.moveTo(49,60);c.lineTo(60,60);c.lineTo(60,49);c.stroke();c.restore();
  }
  return (k,x,y,z,txt,w)=>{
    c.font='700 248px "Songti SC", STSong, SimSun, "Noto Serif CJK SC", serif';
    c.textAlign='center';c.textBaseline='middle';
    for(let i=0;i<txt.length;i++){
      const at=384+286*(i-(txt.length-1)*.5);
      c.fillStyle='#100d09';c.fillText(txt[i],at+3,212);
      c.fillStyle=gold;c.fillText(txt[i],at,206);
    }
    const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const plaque=new T.Mesh(new T.PlaneGeometry(w,w*.5),new T.MeshBasicMaterial({map}));
    plaque.position.set(x,y,z);plaque.applyMatrix4(k.frame);parent.add(plaque);
  };
}

export function makeTown(scene,cam,renderer){
  scene.userData.camera=cam;
  const skyRiver=installRiverLight(scene,cam,renderer);
  const k=kit(scene),sign=gateTablet(scene);
  const streets=buildBian({scene,height,landZ,k,sign,person,kit,
    lantern:(k,x,y,z,r)=>{lantern(k,x,y,z,r);scene.userData.songLamp?.(k.frame,x,y,z,r)}
  });
  scene.children.filter(m=>m.isInstancedMesh).forEach(m=>{m.castShadow=m.receiveShadow=true});
  const life=riverLife(scene,cam,kit,height);
  return (t,shipTime,beforeWater)=>{
    streets?.(t);life(t,shipTime);
    beforeWater();
    skyRiver(t);
  };
}
