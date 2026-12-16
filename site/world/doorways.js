// In the harbour north is -Z. A door's local +Z points OUT into the plaza.
// These dimensions are shared by the renderer, collision map and crossing test.
export const arcade = [
  ['xiangshan', -70, 0xa04735], ['spring', -42, 0xaa3227], ['xian', -14, 0x3f5874],
  ['garden', 14, 0x326f63], ['eiffel', 42, 0x765277], ['future', 70, 0x267487]
].map(([id,angle,color])=>{
  const yaw=-angle*Math.PI/180;
  return {id,color,yaw,x:-15.79-7.4*Math.sin(yaw),z:-30.55-7.4*Math.cos(yaw)};
});

export function createEntrances(T,points){
  const entrances=arcade.map(({id,x,z,yaw,color})=>({
    id, yaw, color, end:new T.Vector3(x,0,z), width:1.12, arcade:true
  }));
  for(const p of points){
    if(p.id!=='song'&&p.id!=='tianmen')continue;
    const end=p.end.clone();
    if(p.id==='tianmen')end.z-=1.85; // actual tunnel, not the island's centre
    entrances.push({id:p.id,end,yaw:p.yaw,point:p.point,width:p.id==='song'?1.58:1.06});
  }
  for(const d of entrances){
    d.out=new T.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw));
    d.side=new T.Vector3(d.out.z,0,-d.out.x);
    d.point??=d.end.clone().addScaledVector(d.out,3.12);
    d.anchor=d.end.clone().setY(4.04);
  }
  return entrances;
}
const project=(p,d,axis)=>(p.x-d.end.x)*axis.x+(p.z-d.end.z)*axis.z;
export function approach(p,doors){
  let pick=null,distance=Infinity;
  for(const d of doors){
    const depth=project(p,d,d.out),x=Math.abs(project(p,d,d.side));
    if(depth<-.35||depth>(d.arcade?4.45:11)||x>d.width+Math.max(.15,.19*depth))continue;
    const score=depth+x*1.3;
    if(score<distance){pick=d;distance=score;}
  }
  return pick;
}

// Arm only on the approach, and commit only on a real forward footstep.
// No timer, ray cast, camera direction, teleport or automatic path can enter.
export function createCrossing(doors){
  let armed=null;
  function clear(){armed=null;}
  function step(a,b,wish){
    for(const d of doors){
      const near=project(a,d,d.out),far=project(b,d,d.out);
      if(near<0||near>2.7||Math.abs(project(a,d,d.side))>d.width+.24)continue;
      const delta=near-far;
      if(near>=.48&&delta>0)armed=d;
      if(armed!==d||near<.13||far>=.13||delta<=0)continue;
      const f=(near-.13)/delta;
      const crossX=project(a,d,d.side)*(1-f)+project(b,d,d.side)*f;
      const toward=-(wish.x*d.out.x+wish.z*d.out.z);
      if(Math.abs(crossX)<=d.width&&toward>.56*Math.hypot(wish.x,wish.z)
        &&delta>.56*Math.hypot(b.x-a.x,b.z-a.z)){
        clear();return d.id;
      }
    }
    if(armed&&(project(b,armed,armed.out)<.13||project(b,armed,armed.out)>2.75
      ||Math.abs(project(b,armed,armed.side))>armed.width+.28))clear();
    return null;
  }
  return {step,clear};
}

// A fan of six in-world arches. They share one little atlas, not six
// running scenes. Previews only download when someone nears the station.
export function buildDoorways(T,scene,doors,places,redraw){
  const group=new T.Group();group.name='时空站 · 六扇门';scene.add(group);
  const stone=new T.MeshStandardMaterial({color:0xffffff,roughness:.69,metalness:.15});
  const glow=new T.MeshBasicMaterial({color:0xffffff});
  const cube=new T.BoxGeometry(),arch=new T.TorusGeometry(1,.062,6,32,Math.PI);
  const diamond=new T.OctahedronGeometry(1),ring=new T.RingGeometry(.95,1,60);
  const batches=new Map(),dummy=new T.Object3D(),white=new T.Color();
  function part(base,geom,mat,x,y,z,w,h,length,color,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,length);dummy.updateMatrix();
    const k=geom.id+':'+mat.id;
    if(!batches.has(k))batches.set(k,{geom,mat,items:[]});
    batches.get(k).items.push([base.clone().multiply(dummy.matrix),color]);
  }
  const V=(...xyz)=>new T.Vector3(...xyz),origin=new T.Matrix4().makeTranslation(-15.79,0,-30.55);
  for(const r of [1.32,2.65,2.82])part(origin,ring,stone,0,.056,0,r,r,1,0xe3c28a,-Math.PI/2);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    part(origin,cube,stone,Math.sin(a)*2.28,.054,Math.cos(a)*2.28,.045,.012,i%4?.21:.52,0xbca77d,0,a);
  }
  const cards=doors.filter(d=>d.arcade),tile=256,atlas=document.createElement('canvas');
  atlas.width=tile*3;atlas.height=tile*2;
  const ctx=atlas.getContext('2d'),texture=new T.CanvasTexture(atlas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
  const glass=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,alphaTest:.18,depthWrite:false});
  const corners=[],uv=[],faces=[];
  const border=0xf1ce8d,ink=0x2c484e;
  const paint=(d,i,img)=>{
    const x=i%3*tile,y=Math.floor(i/3)*tile;
    ctx.save();ctx.translate(x,y);ctx.clearRect(0,0,tile,tile);ctx.beginPath();
    ctx.arc(128,133,88,Math.PI,0);ctx.lineTo(216,254);ctx.lineTo(40,254);ctx.closePath();ctx.clip();
    const shade='#'+d.color.toString(16).padStart(6,'0');
    const sky=ctx.createLinearGradient(0,48,0,254);
    sky.addColorStop(0,shade);sky.addColorStop(.66,'#f9deac');sky.addColorStop(1,shade);
    ctx.fillStyle=sky;ctx.fillRect(0,0,tile,tile);
    if(img){
      const w=img.height*.82;
      ctx.drawImage(img,(img.width-w)*.5,0,w,img.height,40,43,176,212);
    }
    const light=ctx.createRadialGradient(128,149,40,128,149,122);
    light.addColorStop(0,'#ffedc200');light.addColorStop(.67,'#ffdfa531');light.addColorStop(1,'#ffedbfed');
    ctx.fillStyle=light;ctx.fillRect(0,0,tile,tile);ctx.restore();
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=shade;ctx.fillRect(46,2,164,36);
    ctx.strokeStyle='#ffe8b3';ctx.lineWidth=1.5;ctx.strokeRect(49,5,158,30);
    ctx.fillStyle='#fff2cf';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 22px "Noto Serif CJK SC","Songti SC",serif';
    ctx.fillText(places[d.id].short,128,20,146);ctx.restore();
    texture.needsUpdate=true;redraw();
  };
  for(const [i,d] of cards.entries()){
    const base=new T.Matrix4().makeRotationY(d.yaw).setPosition(d.end);
    for(const s of [-1,1]){
      part(base,cube,stone,1.31*s,.16,0,.38,.29,.67,ink);
      part(base,cube,stone,1.31*s,.98,0,.23,1.62,.38,d.color);
      part(base,cube,glow,1.21*s,.9,.20,.033,1.7,.032,border);
      for(const h of [.31,1.68])part(base,cube,stone,1.31*s,h,0,.33,.085,.46,border);
      part(base,diamond,glow,1.31*s,1.91,.22,.07,.15,.07,border);
      part(base,cube,stone,.78*s,.046,1.74,.033,.019,3.45,d.color);
    }
    part(base,arch,stone,0,1.73,0,1.32,1.32,3.07,d.color);
    part(base,arch,glow,0,1.73,.12,1.24,1.24,.58,border);
    part(base,cube,stone,0,3.28,-.053,2.34,.52,.125,ink);
    part(base,cube,stone,0,3.56,-.053,2.54,.095,.21,border);
    part(base,diamond,stone,0,3.72,-.053,.129,.22,.129,border);
    const j=corners.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      corners.push(...V((u-.5)*3.54,v*3.54,.032).applyMatrix4(base).toArray());
      uv.push((i%3+.003+.994*u)/3,1-(Math.floor(i/3)+.997-.994*v)/2);
    }
    faces.push(j,j+1,j+2,j,j+2,j+3);
    paint(d,i);
  }
  const pane=new T.BufferGeometry();
  pane.setAttribute('position',new T.Float32BufferAttribute(corners,3));pane.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pane.setIndex(faces);
  group.add(new T.Mesh(pane,glass));
  for(const {geom,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geom,mat,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,white.setHex(color));});
    group.add(mesh);
  }

  // Physical runway lights and drifting sparks respond to the player's
  // position. Their brightest point leads forward through the actual opening.
  const lights=new T.InstancedMesh(diamond,glow,36);lights.frustumCulled=false;scene.add(lights);
  let requested=false;
  function animate(pos,t,visible,reduced){
    const r=Math.hypot(pos.x+15.79,pos.z+30.55);
    if(!requested&&r<29){
      requested=true;
      cards.forEach((d,i)=>{
        const image=new Image();image.decoding='async';
        image.onload=()=>paint(d,i,image);image.src='../assets/'+places[d.id].cover;
      });
    }
    const chosen=visible&&approach(pos,doors);
    lights.visible=!!chosen;
    if(!chosen)return;
    const d=chosen,depth=project(pos,d,d.out),power=1-Math.min(1,depth/4);
    const matrix=new T.Matrix4().makeRotationY(d.yaw).setPosition(d.end);
    let n=0;
    function shine(x,y,z,w,h,l,a){
      dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,l);dummy.updateMatrix();
      lights.setMatrixAt(n++,dummy.matrix.premultiply(matrix));
    }
    for(let i=0;i<5;i++){
      const j=(i+(reduced?0:t*1.8))%5;
      for(const side of [-1,1])shine(side*.108,.086,.29+(5-j)*.54,.057,.043,.178,side*.95);
    }
    for(let i=0;i<26;i++){
      const k=(i*.618+(reduced?0:t*.28))%1;
      const s=(.015+.034*power)*Math.sin(k*Math.PI);
      shine((i%2?1:-1)*(d.width*.93+Math.sin(k*4+i)*.09),.12+k*2.47,.3+Math.cos(k*4+i)*.15,s,2*s,s,0);
    }
    lights.instanceMatrix.needsUpdate=true;
  }
  lights.material=new T.MeshBasicMaterial({color:0xffefae});
  return animate;
}
