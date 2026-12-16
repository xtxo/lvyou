import {makeYard} from './spring-real-yard.js';
import {makeRoom} from './spring-real-room.js?v=family1';
import {makeMother} from './spring-family-mother.js?v=1';
import {makeFather} from './spring-family-father.js?v=1';

const wallInner=.27, pi=Math.PI;
const insideBox=(x,z,x0,x1,z0,z1,p=.18)=>x>=x0-p&&x<=x1+p&&z>=z0-p&&z<=z1+p;
export const ground=(x,z)=>Math.max(0,Math.min(1,(.47-z)/.77))*.18;
export function canWalk(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>4.25||z< -5.72||z>10.55) return false;
  if(z>=-wallInner&&z<=.34) return Math.abs(x)<.51;
  if(z>.34) return Math.hypot(x+3.6,z-1.03)>.62&&!(x<-3.80&&z>2.65&&z<4.47);
  return !(
    insideBox(x,z,-4.41,-1.921,-4.017,-2.344,.20) ||
    insideBox(x,z,1.064,3.952,-5.873,-4.932) ||
    insideBox(x,z,-3.95,-1.0,-5.88,-5.4) ||
    insideBox(x,z,3.485,4.473,-4.256,-3.244) ||
    insideBox(x,z,3.752,4.37,-1.46,-.906)
  );
}
export function build(T,scene){
  scene.background=new T.Color('#445265');
  scene.fog=new T.FogExp2('#546373',.0105);
  const sky=new T.HemisphereLight('#aabbd1','#59594f',.88);scene.add(sky);
  const dusk=new T.DirectionalLight('#b3c3d8',1.4);
  dusk.position.set(-6.2,11.5,8.5);dusk.target.position.set(0,0,-1);
  dusk.castShadow=true;
  const shadow=dusk.shadow; shadow.bias=-.00017;shadow.normalBias=.020;shadow.radius=3.5;
  shadow.mapSize.set(1024,1024);
  Object.assign(shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.25,far:35});
  scene.add(dusk,dusk.target);
  // Broad, quiet winter dusk. The gradients are computed from view direction, never a backdrop photo.
  const horizon = new T.Mesh(new T.SphereGeometry(95,24,13),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.0);}`,
    fragmentShader:`varying vec3 ray;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,317.3)))*43758.5453);}
      float soft(vec2 p){vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),u.x),u.y);}
      void main(){vec3 d=normalize(ray);
      vec3 c=mix(vec3(.38,.418,.465),vec3(.148,.196,.274),smoothstep(-.13,.57,d.y));
      c+=vec3(.055,.018,-.006)*exp(-6.*length(d-normalize(vec3(-.7,.045,-.7))));
      vec2 p=vec2(8.1*d.x+3.3*d.z+d.y*4.2,d.y*20.4+.32*d.x*d.z);
      float clouds=.64*soft(p)+.23*soft(p*2.1)+.13*soft(p*3.9);
      c-=vec3(.052,.048,.045)*smoothstep(.38,.73,clouds)*smoothstep(-.018,.15,d.y);
      gl_FragColor=vec4(c,1.0);}`
  }));
  horizon.frustumCulled=false;horizon.renderOrder=-20;scene.add(horizon);


  const yard=makeYard(T,scene)||{},room=makeRoom(T,scene)||{};
  const mother=makeMother(T,scene)||{},father=makeFather(T,scene)||{};
  const occupied=[mother.obstacle,father.obstacle].filter(o=>Array.isArray(o)&&o.length===4&&o.every(Number.isFinite));
  const walkable=(x,z)=>canWalk(x,z)&&!occupied.some(o=>insideBox(x,z,...o,.12));
  let t=0, litAt=-20, channel=0, was, stillNow=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let tuneAt=Infinity,tuneUntil=0,foldAt=Infinity,foldUntil=0;
  const sparksCount=104;
  const verts=new Float32Array(sparksCount*3), colors=new Float32Array(sparksCount*3), params=[];
  const rand=(()=>{let s=20000204;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})();
  const driftN=76,driftPos=new Float32Array(driftN*3),driftSeed=[];
  for(let i=0;i<driftN;i++)driftSeed.push([rand()*9.4-4.7,rand()*4.3,rand()*10.6+.19,rand()]);
  const driftGeo=new T.BufferGeometry(),driftAttr=new T.BufferAttribute(driftPos,3);
  driftGeo.setAttribute('position',driftAttr);
  const drift=new T.Points(driftGeo,new T.PointsMaterial({size:.015,color:'#cbd4df',opacity:.48,transparent:true,depthWrite:false}));
  drift.frustumCulled=false;drift.visible=false;scene.add(drift);
  for(let i=0;i<sparksCount;i++){
    const a=rand()*2*pi, v=.2+rand()*1.05;
    params.push([Math.cos(a)*v,Math.sin(a)*v,.3+rand()*.98,rand()*.94,-1.65+(rand()-.5)*.85,3.59+(rand()-.5)*.33]);
    new T.Color(i%5===0?'#d5512d':i%2===0?'#eaa965':'#fff0b0').toArray(colors,i*3);
  }
  const geom=new T.BufferGeometry();const pos=new T.BufferAttribute(verts,3);
  geom.setAttribute('position',pos);geom.setAttribute('color',new T.BufferAttribute(colors,3));
  const pointMat=new T.PointsMaterial({size:.026,transparent:true,opacity:.9,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false});
  const sparks=new T.Points(geom,pointMat);sparks.visible=false;sparks.frustumCulled=false;scene.add(sparks);
  const flare=new T.PointLight('#c77e41',0,1.1,2);flare.position.set(-1.62,.23,3.6);scene.add(flare);
  const pop=()=>{litAt=t;document.dispatchEvent(new CustomEvent('lvyou:spring-sound',{detail:'pop'}));};
  const foldDumpling=()=>{room.fold?.();document.dispatchEvent(new CustomEvent('lvyou:spring-sound',{detail:'fold'}));};
  const changeShow=()=>{
    channel=(channel+1)%4;room.channel?.(channel);
    document.dispatchEvent(new CustomEvent('lvyou:spring-channel',{detail:channel}));
    document.dispatchEvent(new CustomEvent('lvyou:spring-sound',{detail:'switch'}));
  };
  const fold=()=>{
    if(stillNow){foldDumpling();return;}
    if(t<foldUntil)return;
    mother.fold?.(t);foldAt=t+.48;foldUntil=t+1.02;
  };
  const next=()=>{
    if(stillNow){changeShow();return;}
    if(t<tuneUntil)return;
    father.channel?.(t);tuneAt=t+.63;tuneUntil=t+1.52;
  };
  const spots=[
    {x:-.55,z:5.24,heading:3.74,pitch:-.34,marker:[-1.65,.12,3.62],region:'out',label:'院里放鞭炮',description:'雪泥里还留着碎红纸。',actionLabel:'放一串鞭炮',action:pop},
    {x:0,z:-1.13,heading:3.74,mobileX:-.10,mobileZ:-.88,mobileHeading:4.06,pitch:-.124,marker:[0,1.32,.10],region:'out',label:'进屋过年',description:'“回来啦？快进屋，外头冷。”'},
    {x:-2.48,z:-1.46,heading:3.63,pitch:-.255,mobileX:-1.73,mobileZ:-.66,mobileHeading:3.66,mobilePitch:-.195,marker:[-2.624,1.10,-3.30],region:'in',label:'一起包饺子',description:'捏紧点儿，别煮破了。',actionLabel:'包一只饺子',action:fold},
    {x:.47,z:-2.12,heading:2.34,pitch:-.036,mobileX:.12,mobileZ:-1.65,mobileHeading:2.29,mobilePitch:-.034,marker:[2.51,1.865,-4.94],region:'in',label:'看春晚',description:'爸爸守着老彩电：“春晚开始了。”',actionLabel:'换个节目',action:next}
  ];
  // Click actual world-space props in addition to the labelled navigation.
  // The front wall can't be clicked through: only its real open doorway is a target.
  const tbox=(x0,y0,z0,x1,y1,z1)=>new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
  const hotspots=[
    tbox(-2.11,.01,3.25,-1.16,.26,4.11),
    tbox(-.65,.30,-.02,.65,2.18,.16),
    tbox(-3.88,.77,-3.92,-1.98,1.26,-2.43),
    tbox(1.93,1.30,-5.57,3.17,2.38,-4.876)
  ],hit=new T.Vector3();
  return {
    tap(ray,{playerZ}={}){
      const from=ray.ray.origin,inRoom=(Number.isFinite(playerZ)?playerZ:from.z)<-.40;
      let nearest=inRoom?5.55:10.4,chosen;
      const begin=inRoom?2:0;
      for(let i=begin;i<begin+2;i++)if(ray.ray.intersectBox(hotspots[i],hit)){
        const d=hit.distanceTo(from);
        if(d>.025&&d<nearest){nearest=d;chosen=i}
      }
      return chosen;
    },
    start:[-.58,8.6,pi-.067],startPitch:-.005,speed:2.20,ground,canWalk:walkable,spots,
    configureRenderer(renderer){
      renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    },
    pose(x,z){
      const inside=z<-.48;
      if(inside!==was){if(was!==undefined)document.dispatchEvent(new CustomEvent('lvyou:spring-sound',{detail:'door'}));was=inside;document.dispatchEvent(new CustomEvent('lvyou:spring-region',{detail:inside}));}
    },
    update(time,dt,still){
      t=time;stillNow=still;
      if(t>=foldAt||(still&&Number.isFinite(foldAt))){foldAt=Infinity;foldDumpling();}
      if(t>=tuneAt||(still&&Number.isFinite(tuneAt))){tuneAt=Infinity;changeShow();}
      yard.update?.(time,dt,still);room.update?.(time,dt,still);mother.update?.(time,dt,still);father.update?.(time,dt,still);
      drift.visible=!still;
      if(!still){
        for(let i=0;i<driftN;i++){const [x,y,z,a]=driftSeed[i];const j=i*3;
          driftPos[j]=x+.13*Math.sin(t*.51+24*a);
          driftPos[j+1]=((y-t*(.14+.22*a))%4.3+4.3)%4.3;
          driftPos[j+2]=z+.12*Math.cos(t*.56+9*a);
        }driftAttr.needsUpdate=true;
      }
      const age=t-litAt;sparks.visible=age>=0&&age<1.72;
      if(!sparks.visible){flare.intensity=0;return}
      flare.intensity=still?0:Math.max(0,(1-age*.7)*2.4);
      pointMat.opacity=Math.max(0,Math.min(.95,(1.72-age)*1.8));
      for(let i=0;i<sparksCount;i++){
        const [vx,vz,H,wait,x,z]=params[i];const u=still?.39:(age-wait)/.7;
        verts[3*i]=x+vx*u;verts[3*i+1]=u<0||u>1?-1.0:.028+H*4*u*(1-u);verts[3*i+2]=z+vz*u;
      }
      pos.needsUpdate=true;
    }
  };
}
