import * as T from '../assets/three.module.min.js';

const PI=Math.PI, tau=2*PI, V=(...a)=>new T.Vector3(...a);
const shaderVertex=`
 varying vec3 p;
 void main(){vec4 a=modelMatrix*vec4(position,1.);p=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}
`;
// The painted bands sit at infinity, so the skyline does not jump at a camera turn.
function backdrop(scene){
  const sky=new T.Mesh(new T.SphereGeometry(159,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,vertexShader:shaderVertex,fragmentShader:`
    varying vec3 p;
    float ridge(float t){
      return .6*sin(t)+.15*sin(t*3.1)+.095*sin(t*5.4)+.06*sin(t*9.1)+.04*sin(t*15.4)+.025*sin(t*27.);
    }
    void main(){
      vec3 v=normalize(p-cameraPosition);
      float h=v.y, t=atan(v.x,v.z);
      vec3 sky=mix(vec3(1.,.90,.72),vec3(.99,.67,.47),smoothstep(-.03,.23,h));
      sky=mix(sky,vec3(.35,.58,.61),smoothstep(.16,.65,h));
      float d=length(v-normalize(vec3(-.31,.206,-1.)));
      sky+=vec3(.16,.1,.11)*exp(-d*6.);
      sky=mix(sky,vec3(1.,1.,.87),1.-smoothstep(.091,.092,d));
      float wisps=sin(t*44.+h*432.+sin(t*17.+h*140.)*.9);
      sky+=.055*vec3(1.,1.,.85)*smoothstep(.52,.95,wisps)*max(0.,ridge(t*3.+h*54.))*(1.-smoothstep(.16,.38,h));
      float mount=.12+.089*ridge(t*6.);
      sky=mix(sky,vec3(.82,.68,.55),smoothstep(-.003,.001,mount-h)*smoothstep(.015,.20,h));
      mount=.088+.064*ridge(t*8.+1.);
      sky=mix(sky,vec3(.36,.52,.54),smoothstep(-.003,.001,mount-h)*smoothstep(.015,.22,h));
      gl_FragColor=vec4(sky,1.);}
    `
  })); scene.add(sky);
  const water=new T.Mesh(new T.PlaneGeometry(186,132),new T.ShaderMaterial({
    uniforms:{u:{value:0}},vertexShader:shaderVertex,fragmentShader:`
    varying vec3 p;uniform float u;
    void main(){
      vec3 v=normalize(p-cameraPosition);
      float a=sin(p.x*1.12+p.z*4.6+u)+.52*sin(p.x*2.61-p.z*5.+u*.9);
      float b=sin(p.z*12.+p.x*2.2+a*2.+u*1.4);
      float c=sin(p.x*4.3+p.z*12.+u*.7);
      float far=smoothstep(6.,40.,length(p-cameraPosition));
      vec3 water=mix(vec3(.075,.34,.335),vec3(.28,.58,.54),far);
      float bridgeShade=smoothstep(1.9,3.,abs(p.x+a*.13-.6));
      float bankShade=1.-smoothstep(4.9,7.25,abs(p.z+b*.09));
      water*=.6+.4*bridgeShade*bankShade;
      water+=vec3(.018,.026,.026)*a+.008*b;
      float light=exp(-abs(v.x+.31)*7.)*smoothstep(.25,.93,-v.z);
      water+=vec3(.7,.47,.22)*(.42+.32*a+.16*b)*light;
      water+=vec3(.56,.37,.17)*max(a,0.)*smoothstep(.72,.95,b)*max(c,0.)*(.18+light*.75);
      water=mix(water,vec3(1.,.878,.70),smoothstep(27.,75.,length(p-cameraPosition)));
      gl_FragColor=vec4(water,1.);}
    `
  }));water.rotation.x=-PI/2;water.position.y=-1.32;scene.add(water);
  return t=>{sky.position.copy(scene.userData.camera.position);water.material.uniforms.u.value=t};
}
const box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1),rock=new T.IcosahedronGeometry(1),pole=new T.CylinderGeometry(1,1,1,8),tip=new T.ConeGeometry(1,1,10),robe=new T.CylinderGeometry(.48,1,1,9);

// A single upturned hipped roof mesh shared by the shops, city gate, and pagodas.
function tiled(n=8,layers=2){
  const positions=[],colors=[];
  function pt(t,d,i){
    const u=t*(1-d*.74);
    const y=d*d*.38+.62*d+.24*Math.pow(Math.abs(t),4)*(1.-d);
    const z=1.-d;
    switch(i){
      case 0:return V(u,y,z);
      case 1:return V(1.-.74*d,y,t*z);
      case 2:return V(-u,y,-z);
      case 3:return V(-1.+.74*d,y,-t*z);
    }
  }
  function tri(a,b,c,q){for(const p of [a,b,c]){positions.push(p.x,p.y,p.z);colors.push(q,q,q)}}
  for(let i=0;i<4;i++)for(let j=0;j<n;j++)for(let k=0;k<layers;k++){
    const t=j*2/n-1,d=k/layers,a=pt(t,d,i),b=pt(t+2/n,d,i),c=pt(t+2/n,d+1/layers,i),e=pt(t,d+1/layers,i);
    let q=(i%2?.88:1)*(j%2?1:.88)*(k===0?1:.92);
    if(i%2){tri(a,e,b,q);tri(b,e,c,q)}
    else{tri(a,b,e,q);tri(b,c,e,q)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  return g;
}
const tiles=tiled(),farTiles=tiled(4,1);
const surface=new T.MeshLambertMaterial(),roofmat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const up=V(0,1,0),wood='#804939',beam='#552e29',red='#b4432b',gold='#f7b55d',ink='#2d4045',ivory='#f6dda3';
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
      const m=new T.InstancedMesh(geo,(geo===tiles||geo===farTiles)?roofmat:surface,items.length);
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
function bridge(k){
  const {B,C,S,rod}=k, N=52, step=landZ*2/N;
  for(let i=0;i<N;i++){
    const z=-landZ+step*i,y=height(z),yy=height(z+step),angle=-Math.atan2(yy-y,step);
    B(['#c28c61','#d6a370','#c99562','#d39a63'][i%4],0,(y+yy)*.5-.104,z+step*.5,4.95,.185,Math.hypot(yy-y,step)-.009,0,angle);
    if(i%4)continue;
    const next=z+step*4,h=height(next);
    B(wood,0,y-.325,z,5.52,.24,.26);
    for(const x of [-2.21,2.21]){
      for(const l of [.17,.55,.94]){
        rod(l===.94?'#aa4928':wood,[x,y+l,z],[x,h+l,next],l===.94?.075:.047);
      }
      for(const xx of [x,x*.45]){
        rod(beam,[xx,y-.38,z],[xx,h-.38,next],.21,true);
        rod('#a46138',[xx,y-1,z],[xx,h-1,next],.18,true);
        rod(wood,[xx,y-.32,z],[xx,h-1.05,next],.155,true);
        rod('#9c5730',[xx,y-1,z],[xx,h-.32,next],.145,true);
      }
      for(let j=0;j<3;j++){
        const zz=z+step*4*j/3;
        C(wood,x,height(zz)+.46,zz,j?.04:.083,j?.93:1.25,j?.04:.083);
      }
      S('#e9ab56',x,y+1.115,z,.104,.13,.104);
    }
  }
  for(const f of [-1,1])for(const m of [-1,1]){
    const x=f*2.23,z=landZ*m;
    C(beam,x,1.41,z,.1,2.84,.1);B(red,x+f*.23,2.73,z,.92,.1,.105);
    lantern(k,x+f*.5,2.27,z,.26);
    rod(beam,[x,.04,z-.48*m],[x,-1.32,z-.48*m],.13);
  }
}
function person(k,x,y,z,angle,c,s=1,hat=1){
  k.transform(x,y,z,angle,()=>{
    
    k.put(robe,c,0,.49,0,.273,.89,.212);
    k.C('#593929',0,.56,0,.205,.086,.16);
    k.S('#ffd4a0',0,1.055,.018,.167,.19,.149);
    for(const f of [-1,1])k.B('#2a2123',f*.052,1.067,.156,.026,.037,.028);
    k.S('#2b2929',0,1.175,-.031,.176,.129,.172);
    for(const f of [-1,1])k.S(c,f*.167,.741,.067,.12,.203,.136,f*.19);
    if(hat)k.put(tip,'#e3b066',0,1.307,0,.327,.224,.327);
    else k.S('#29252a',0,1.303,-.02,.072,.089,.084);
  },s);
}
function roof(k,x,y,z,w,d,h,c=ink){
  k.put(Math.abs(k.frame.elements[12])>18||Math.abs(k.frame.elements[14])>25?farTiles:tiles,c,x,y,z,w,h,d);
  k.B('#29383b',x,y+h,z,.59*w,.127,.14);
  k.B('#a36942',x,y+h+.066,z,.6*w,.036,.124);
  for(const m of [-1,1]){
    k.B(wood,x,y-.11,z+m*d*.793,w*1.78,.2,.11);
    k.B(beam,x+m*w*.78,y-.11,z,d*.06,.2,d*1.64);
    for(const n of [-1,1])k.rod('#5a625a',[x+n*w*.83,y+.098*h,z+m*d*.83],[x+n*w*1.045,y+.317*h,z+m*d*1.045],.074);
  }
}
function signs(parent){
  const tex=new Map();
  return (k,x,y,z,txt,h=1.54)=>{
    const gate=txt==='汴京';
    if(!tex.has(txt)){
      const can=document.createElement('canvas'); can.width=gate?256:128;can.height=gate?128:256;
      const ctx=can.getContext('2d');
      ctx.fillStyle=gate?'#312821':txt==='酒'?'#af3922':'#ffe1a4';ctx.fillRect(0,0,can.width,can.height);
      ctx.fillStyle=ctx.strokeStyle=gate?'#ffce6e':txt==='酒'?'#fff2cc':'#5b2718';
      ctx.lineWidth=3;ctx.strokeRect(9,9,can.width-18,can.height-18);ctx.lineWidth=1;ctx.strokeRect(14,14,can.width-28,can.height-28);
      ctx.font='bold 91px serif';ctx.textAlign='center';ctx.textBaseline='middle';
      if(gate)ctx.fillText(txt,128,68);else [...txt].forEach((c,i)=>ctx.fillText(c,64,132-(txt.length-1)*48+i*96));
      const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;
      tex.set(txt,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    }
    const s=new T.Mesh(new T.PlaneGeometry(gate?h:h*.5,gate?h*.5:h),tex.get(txt));
    s.position.set(x,y,z);s.applyMatrix4(k.frame);parent.add(s);
    if(!gate)k.B(beam,x,y+h*.5,z,h*.6,.058,.054);
  };
}
function house(k,x,z,w,d,stories,rot,plaster,c,sign,txt,detail=true){
  k.transform(x,0,z,rot,()=>{
    const {B,C}=k;
    const floor=2.7,h=floor*stories;
    B('#8d725a',0,.158,0,w+.28,.31,d+.28);
    B(plaster,0,h/2,0,w,h,d);
    for(let i=0;i<stories;i++){
      const y=i*floor;
      for(let j=0;j<4;j++){
        const x=w*(j-1.5)*.237;
        B(j===1&&!i?beam:'#8d5236',x,y+1.33,d*.503,w*.201,1.96,.072);
        B(j===1&&!i?'#3f342e':'#ffbe6a',x,y+1.52,d*.51,w*.169,1.03,.087);
        if(detail){
          for(const t of [-.05,0,.05])B(beam,x+t*w,y+1.52,d*.524,.055,1.1,.068);
          B(wood,x,y+1.53,d*.525,w*.188,.061,.056);
        }
      }
      for(let f of [-1,1]){
        B(wood,0,y+2.382,f*d*.505,w+.32,.256,.146);
        B(beam,w*f*.497,y+2.382,0,.198,.22,d+.32);
        for(let t of [-1,1])C('#8a4028',f*w*.5,y+1.32,t*d*.5,.143,floor,.143);
      }
      if(i+1<stories){
        roof(k,0,y+2.44,0,w*.664,d*.69,.8,c);
        B(wood,0,y+2.71,d*.559,w*1.07,.113,d*.29);
        B(red,0,y+3.38,d*.68,w*1.07,.097,.12);
        for(let j=-4;j<=4;j++)B(wood,j*w*.126,y+3.05,d*.68,.076,.693,.078);
      }
    }
    roof(k,0,h-.055,0,w*.648,d*.688,w*.215,c);
    if(!detail)return;
    for(const f of [-1,1]){
      B(wood,f*w*.367,2.35,d*.562,.098,.125,d*.36);
      lantern(k,f*w*.367,1.829,d*.713,.195);
    }
    if(txt){
      B(wood,-w*.445,2.75,d*.63,.078,.073,d*.786);
      sign(k,-w*.445,1.87,d*.967,txt,1.72);
    }
  });
}
function gate(k,z,dir,sign){
  k.transform(0,0,z,dir,()=>{
    const {B}=k;
    for(const f of [-1,1]){
      B('#a77850',f*6.55,2.075,0,9.18,4.15,3.55);
      B('#665447',f*6.55,.35,0,9.24,.73,3.61);
      B('#84705c',f*6.55,4.22,0,9.35,.3,3.78);
      for(let j=0;j<8;j++)B('#9c805f',f*(2.55+j*1.14),4.56,1.513,.68,.72,.554);
      B(wood,f*1.952,2.1,0,.3,4.24,3.66);
      B('#d4a367',f*2.1,3.67,1.94,1.82,1.013,.52,f*.865);
      lantern(k,f*2.53,3.133,2.186,.328);
    }
    B('#b98a60',0,4.281,0,4.78,1.016,3.55);
    B(wood,0,4.908,0,10.4,.34,4.12);
    sign(k,0,6.429,2.067,"汴京",2.18);
    B('#f4c071',0,6.342,0,7.66,2.785,3.4);
    for(const f of [-1,1]){
      for(let j=-4;j<=4;j++)B(red,j*.989,6.378,f*1.784,.162,2.756,.17);
      B(beam,0,7.323,f*1.75,9.12,.397,.3);
      B(wood,0,5.395,f*2.14,9.89,.134,.189);
      for(let j=-3;j<=3;j++)B(beam,j*1.008,6.388,f*1.743,.73,1.39,.102);
      for(let j=-7;j<=7;j++)B(wood,j*.633,5.252,f*2.146,.068,.658,.099);
    }
    roof(k,0,7.62,0,5.568,2.904,1.846);
    B(red,0,9.051,0,5.806,1.431,2.534);
    roof(k,0,9.72,0,4.28,2.322,1.928);
  });
}
function pagoda(k,x,z,n){
  k.transform(x,0,z,0,()=>{
    for(let j=0;j<n;j++){
      const w=3.4-.241*j,y=j*2.29;
      k.B(j%2?'#b96235':'#d9a859',0,y+1.35,0,w*1.26,2.74,w*1.26);
      for(let f of [-1,1]){
        k.B(beam,0,y+1.286,f*w*.646,w*.95,1.164,.112);
        k.B(beam,f*w*.646,y+1.286,0,.112,1.164,w*.95);
      }
      roof(k,0,y+2.238,0,w,w,1.381);
    }
    k.put(tip,gold,0,n*2.29+1.78,0,.39,2.2,.39);
  });
}
function stall(k,x,z,s,cloth,c){
  k.transform(x,0,z,-s*PI/2,()=>{
    const {B,C,S}=k;
    B('#995836',0,.393,0,2.83,.762,1.1);
    B('#e39e58',0,.799,0,2.989,.104,1.271);
    for(const f of [-1,1]){
      C(beam,f*1.239,1.29,-.527,.054,2.57,.054);
      B(wood,f*1.239,2.352,.177,.061,.093,1.818,0,.34);
    }
    for(let j=-3;j<=3;j++){
      const color=j%2?cloth:ivory;
      B(color,j*.46,2.383,.103,.462,.092,2.267,0,.318);
      B(color,j*.46,1.963,1.151,.446,.193,.053);
      for(let l=0;l<3;l++)S(j<1?'#ec852b':'#c9431b',j*.361,.954,.177-l*.267,.147,.128,.14);
    }
    person(k,0,.11,-.76,0,c,1.19,0);
  });
}
function boat(scene,x,z,scale,dir,full){
  const g=new T.Group(),k=kit(g),{B,C,S,rod}=k;
  B('#733f26',0,.203,0,4.584,.492,1.384);
  B('#df9953',0,.449,0,4.663,.094,1.392);
  for(const m of [-1,1]){
    B(wood,m*2.602,.41,0,.888,.472,1.277,m*.359);
    B('#df9953',m*2.589,.632,0,.912,.076,1.313,m*.359);
    B(beam,0,.369,m*.704,4.607,.233,.068);
    B(red,0,.574,m*.714,4.733,.132,.083);
    B('#f4c372',2.511,.366,m*.698,.811,.074,.076,.27);
  }
  if(full){
    C('#cc904b',-.553,.645,0,.768,2.52,.734,PI/2);
    C('#452926',-.574,.66,0,.63,2.566,.664,PI/2);
    for(let i=-3;i<=3;i++)C(i%3?wood:beam,-.554+i*.412,.656,0,.788,.052,.759,PI/2);
    for(let m of [-1,1]){
      B('#d8a451',-.513,.772,m*.731,2.64,.117,.087);
      rod(beam,[.645,.516,m*.617],[.645,1.25,m*.617],.047);
    }
    lantern(k,.868,1.012,.54,.14);
  }else{
    for(let i=-1;i<=1;i++) for(const m of [-1,1]){
      C('#cd8e44',i*.689-.422,.756,m*.281,.266,.53,.266);
      C('#b8742d',i*.689-.422,.944,m*.281,.296,.063,.296);
      S('#e69531',i*.689-.422,1.11,m*.281,.28,.165,.275);
    }
  }
  person(k,1.726,.486,0,1.12,'#509393',.969,1);
  rod('#734231',[2.024,1.715,-.45],[.192,-.056,1.135],.029);
  rod(wood,[.623,.366,.789],[.192,-.057,1.135],.065,true);
  k.finish();g.scale.setScalar(scale);g.rotation.y=dir>0?0:PI;scene.add(g);
  return t=>{g.position.set(((x+32+dir*((t*.942)%64)+64)%64)-32,-1.327+.039*Math.sin(t*2+x),z); g.rotation.z=.016*Math.sin(t*1.71+z)};
}
function trees(k,x,z,v,rng,type=0){
  k.transform(x,0,z,0,()=>{
    const {rod,S}=k;
    const colors=[
      ['#446b52','#789552','#aabb59','#bcc470'],
      ['#bf7251','#de925a','#f6b55f','#f2c072'],
      ['#305c58','#517a65','#759059','#a7ae5c']
    ][type];
    rod(beam,[0,0,0],[.119,1.377,0],.223);
    rod(wood,[.119,1.377,0],[-.284,2.704,0],.177);
    for(let i=0;i<7;i++){
      const angle=i*2.399,dx=Math.sin(angle),dz=Math.cos(angle),p=.539+rng()*.967;
      const X=dx*p,Y=2.742+rng()*1.484,Z=dz*p;
      rod(wood,[-.122,1.721,0],[X,Y,Z],.088);
      S(colors[i%4],X,Y,Z,1.115,.87+rng()*.47,1.077,angle*.153);
      S(colors[(i+1)%4],X+.359,Y+.442,Z+.119,.733,.89,.748,angle*.175);
      if(!type)for(let j=0;j<4;j++){
        const XX=X+dx*.662+j*.226-.371,ZZ=Z+dz*.644+j*.08,sy=.754+rng()*1.09;
        S(colors[j%4],XX,Y-sy*.691,ZZ,.143,sy,.192,-dx*.083);
      }
    }
  },v);
}
function travelers(scene,personAt){
  const walk=[];
  for(const [s,z,c] of [[1,-2,'#c25736'],[-1,4,'#4b8893'],[1,10,'#c89651'],[-1,-13,'#89493c']]){
    const g=new T.Group(),k=kit(g);personAt(k,0,.015,0,0,c,1.037,s>0?1:0);k.finish();scene.add(g);
    walk.push(t=>{
      let a=((t*.517+z+56)%56);
      const zz=a>28?42-a:a-14;
      g.position.set(s*1.746,height(zz)+Math.abs(.045*Math.sin(t*4.8+z)),zz);g.rotation.y=a>28?PI:0;
    });
  }
  return t=>walk.forEach(f=>f(t));
}
function petals(scene,rng){
  const geo=new T.BufferGeometry(),pos=new Float32Array(188*3);
  for(let i=0;i<pos.length;i+=3){pos[i]=rng()*36-18;pos[i+1]=rng()*13;pos[i+2]=rng()*40-20;}
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  const sparks=new T.Points(geo,new T.PointsMaterial({color:'#fff3bf',size:.059,transparent:true,opacity:.77,depthWrite:false}));scene.add(sparks);
  return t=>{sparks.position.x=Math.sin(t*.24)*1.864;sparks.position.z=Math.sin(t*.153)*1.929;sparks.position.y=Math.cos(t*.305)*1.707}
}
export function makeTown(scene,cam){
  scene.userData.camera=cam;
  scene.fog=new T.FogExp2('#ffcda2',.0205);
  scene.add(new T.HemisphereLight('#e6ecf9','#72a0bf',1.37));
  const sun=new T.DirectionalLight('#ffdb99',2.75);sun.position.set(-19,28,-15);scene.add(sun);
  // One baked sunlight pass; moving actors receive it, but never invalidate the atlas.
  sun.castShadow=true;
  sun.shadow.mapSize.set(innerWidth<960?1024:1536,innerWidth<960?1024:1536);
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:.2,far:83});
  sun.shadow.normalBias=.036;sun.shadow.bias=-.0004;sun.shadow.camera.updateProjectionMatrix();
  const fill=new T.DirectionalLight('#f7efe8',.61);fill.position.set(4,8,9);scene.add(fill);
  let seed=67;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const k=kit(scene),sign=signs(scene),{B,S,C,rod}=k;
  const paints=['#e3bb7b','#efdbb2','#f2c780','#ffcb81','#dca35f','#ded0ae'];
  const roofs=['#233f42','#394c4c','#355255','#4a5247'];
  const cloaks=['#bb5434','#397575','#5f728d','#a45248','#e1a552','#8b5b4c'];
  const pick=arr=>arr[Math.floor(rng()*arr.length)];
  bridge(k);
  for(const side of [-1,1]){
    // Long banks, cut stone quays, timeworn paving and pilings.
    B('#a47752',0,-.82,side*37.55,133,1.57,60);
    B('#c89661',0,-.104,side*37.551,133,.167,60);
    B('#e9be85',0,-.066,side*15.709,6.467,.106,16.218);
    for(let j=-3;j<=3;j++)for(let l=0;l<16;l++){
      const x=j*.922+(l%2)*.143,z=side*(landZ+.514+l);
      B(pick(['#e7c28c','#dfb87f','#e8c898','#e0be8e']),x,-.017,z,.902,.038,.978);
    }
    for(let j=-22;j<=22;j++){
      const x=j*1.48,z=side*7.536;
      B(j%2?'#7a6052':'#926d56',x,-.659,z,1.463,1.318,.461);
      B('#ddbd86',x,-.083,z,1.469,.211,.632);
      if(Math.abs(j)>1){
        C(wood,x,-.412,z-side*.331,.084,1.806,.084);
        B(beam,x,.32,z-side*.331,1.494,.071,.064);
      }
    }
    for(const m of [-1,1]){
      for(let j=0;j<6;j++){
        const x=m*(6.399+5.113*j),z=side*(12.265+rng()*.39);
        const h=j>1&&rng()>.35||side<0&&j===0?2:1;
        house(k,x,z,4.402,3.564,h,side<0?0:PI,pick(paints),pick(roofs),sign,j===0&&side<0?m>0?'酒':'客舍':null,j<4);
        house(k,x+m*2.041,z+side*4.815,4.6,4.086,j%2?1:2,side<0?0:PI,pick(paints),pick(roofs),sign,null,false);
        if(j>=1&&j%2===1)trees(k,side===1&&m===1&&j===1?x+3.282:x-m*2.06,side*(8.961+rng()*.736),.839+rng()*.526,rng,j===3?2:j===1&&side<0&&m>0?1:0);
      }
      house(k,m*6.003,side*18.77,4.436,3.923,m===1?1:2,-m*PI/2,pick(paints),pick(roofs),sign,m===1?'茶坊':'酒');
      stall(k,m*3.28,side*14.733,m,m===1?red:'#377c76',pick(cloaks));
      stall(k,m*4.11,side*8.853,m,m>0?'#cf6929':'#527862',pick(cloaks));
      for(let j=0;j<7;j++){
        const z=side*(9.188+rng()*9.164),x=m*(1.993+rng()*.36);
        person(k,x,0,z,rng()*tau,pick(cloaks),.89+rng()*.24,j%3===0);
      }
      for(let j=0;j<7;j++){
        const x=m*(3.51+rng()*16.037),z=side*(8.528+rng()*.811);
        if(Math.abs(x)<5.7)continue;
        person(k,x,0,z,rng()*tau,pick(cloaks),.872+rng()*.22,j%2);
      }
      trees(k,m*8.762,side*19.363,1.488,rng,1);
      for(let j=0;j<10;j++){
        const x=m*(3+j*5),z=side*(26+rng()*8);
        house(k,x,z,4.8,4,1+(j%3),side<0?0:PI,pick(paints),pick(roofs),sign,null,false);
        if(j%2===0)trees(k,Math.abs(x)<6?x*3:x,side*(19.66+rng()*5),1.736,rng,j%3);
      }
    }
  }
  gate(k,-23,0,sign);gate(k,24,PI,sign);
  pagoda(k,-15.41,-20.7,6);pagoda(k,21.77,-22.881,5);pagoda(k,13.667,29,6);
  // Mooring piers make a visual near/far rhythm on the river.
  for(const f of [-1,1]){
    const x=f*12.652;
    for(let j=0;j<15;j++)B(j%2?'#965733':'#b27b4c',x,-.404,f*(7.583-.211*j),2.794,.16,.206);
    for(let j=0;j<3;j++)for(let m of [-1,1])C(wood,x+m*1.298,-.64,f*(7.5-j*1.47),.096,1.677,.096);
    person(k,x,-.316,f*5.359,1.74,'#766140',.972);
  }
  k.finish();
  scene.children.filter(m=>m.isInstancedMesh).forEach(m=>{m.castShadow=m.receiveShadow=true});
  const effects=[backdrop(scene),boat(scene,-5.911,1.435,1.019,1,false),boat(scene,5.702,-.869,.981,-1,true),boat(scene,18.712,2.932,.784,1,true),boat(scene,-20.243,-2.272,1.104,-1,true),travelers(scene,person),petals(scene,rng)];
  return t=>effects.forEach(fn=>fn(t));
}
const mats=new Map();
function mesh(parent,geo,color,x,y,z,w,h,d,lit=false){
  const key=color+':'+lit;
  if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
  const o=new T.Mesh(geo,mats.get(key));parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
export function traveler(scene){
  const root=group(scene),person=group(root),body=group(person),feet=[];
  const cream='#ffdc95', red='#e96436',hair='#342625',ink='#193b46';
  const shadow=mesh(root,new T.CircleGeometry(.43,24),ink,0,.038,0,1,1,.65);
  shadow.rotation.x=-Math.PI/2;
  shadow.material=new T.MeshBasicMaterial({color:'#041a1a',transparent:true,opacity:.46,depthWrite:false});
  for(const s of [-1,1]){
    const leg=group(person,s*.135,.48,0);feet.push(leg);
    mesh(leg,pole,'#365767',0,-.17,0,.091,.31,.1);
    mesh(leg,ball,'#593925',0,-.353,-.035,.126,.115,.166);
    mesh(body,ball,red,s*.27,.745,-.017,.105,.216,.118).rotation.z=s*.19;
    mesh(body,ball,cream,s*.309,.56,-.015,.071,.094,.082);
  }
  mesh(body,ball,red,0,.738,0,.325,.362,.246);
  mesh(body,pole,'#ae402a',0,.528,0,.292,.077,.217);
  mesh(body,pole,cream,0,1.002,0,.246,.124,.204);
  mesh(body,ball,hair,0,1.27,0,.354,.297,.34);
  mesh(body,ball,'#ffc584',0,1.226,-.16,.3,.245,.223);
  for(const s of [-1,1]){
    mesh(body,ball,hair,s*.119,1.23,-.365,.024,.04,.022);
    mesh(body,ball,hair,s*.29,1.27,-.08,.075,.148,.14);
  }
  mesh(body,pole,cream,0,1.432,0,.5,.058,.5);
  mesh(body,ball,'#ffcd78',0,1.477,0,.342,.213,.345);
  mesh(body,pole,'#0b5f63',0,1.498,0,.349,.077,.345);
  mesh(body,ball,'#207677',0,.753,.235,.258,.294,.151);
  mesh(body,box,'#25565a',0,.715,.313,.371,.285,.129);
  mesh(body,box,'#e1af61',0,.824,.385,.392,.088,.04);
  mesh(body,box,'#ffdd8d',0,.768,.411,.07,.106,.037);
  return {root,person,animate(t,amount){
    const z=root.position.z, slope=Math.abs(z)<landZ?-2*crest*z/(landZ*landZ):0;
    shadow.rotation.x=-PI/2-Math.atan(slope);
    for(let i=0;i<2;i++)feet[i].rotation.x=Math.sin(t*10+i*Math.PI)*.73*amount;
    body.position.y=Math.abs(Math.sin(t*10))*.071*amount+Math.sin(t*2)*.013;
    body.rotation.z=Math.sin(t*10)*amount*.043;
  }};
}
