// LVYOU.APP coastal atlas. Every island, road and waterway is native geometry.
// North = -Z, pedestrian surface y = 0. Collision reads the very same outline.
const TAU=Math.PI*2;
function islet(x,z,w,d,n=16,phase=0,rough=.055){
  return Array.from({length:n},(_,k)=>{
    const a=(k+phase)/n*TAU;
    const f=1+rough*(Math.sin(a*5+.4)+.5*Math.cos(a*3+.76));
    return [+(x+w*Math.cos(a)*f).toFixed(3),+(z+d*Math.sin(a)*f).toFixed(3)];
  });
}
export const BASE_LAND={
  main:[[0,27],[-8.4,27.3],[-17.9,23.6],[-23.8,19.2],[-28.5,13.7],[-30.8,7.7],[-30.4,2.1],[-28.8,-4.1],[-27.5,-11.5],[-24.3,-16.9],[-18.7,-20.5],[-11.9,-22.8],[-4.1,-24.5],[3.1,-25.6],[11.6,-24.3],[18.5,-21.6],[23.1,-17.8],[27.3,-12.7],[30.6,-7.5],[31.2,-1.0],[30.1,6.8],[27.7,13.1],[23.8,18.8],[18.3,23.1],[10.5,26.3]],
  nanning:islet(-39.7,-12.3,8.8,8.1,18,.47,.071),
  yuanmingyuan:islet(39.7,-14.9,8.6,8.6,19,.53,.069),
  tianmen:islet(.2,-58.1,11.7,10.4,22,.48,.081),
  song:islet(28.7,-40.8,8.9,8.3,20,.02,.069),
  time:islet(-15.1,-32.0,7.16,6.75,20,.5,.058)
};
export const BASE_BRIDGES={
  west:{points:[[-25,-8],[-34.9,-11]],width:5.8},
  east:{points:[[24,-11],[35,-14]],width:5.8},
  summit:{points:[[0,-21],[0,-53.8]],width:6.2},
  station:{points:[[-12,-20],[-14,-30]],width:6.2},
  scroll:{points:[[17,-18],[21.1,-24.8],[24.2,-32.4],[27,-39]],width:5.8}
};
export const terrainHeight=()=>0;
export function insidePolygon(x,z,points){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,az]=points[i],[bx,bz]=points[j];
    if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
  }
  return hit;
}
export const BASE_POINTS={
  hub:[0,6],post:[0,-7],tide:[-24,8],echo:[26,2],time:[-14,-30],
  nanning:[-37,-12],yuanmingyuan:[36,-14],tianmen:[0,-58],song:[27,-40]
};
export const BASE_BOUNDS=[-53,53,-69.5,29];
export const BASE_LANDSCAPE_OBSTACLES=[
  [-21.1,16.68,.29],[-18.75,17.62,.24],[-8.7,17.6,.27],[-12.7,19.75,.26],
  [9.2,20.12,.27],[15.0,19.65,.33],[19.36,16.53,.30],[20.2,11.85,.27],
  [-21.5,-1.08,.30],[-25.5,-4.4,.27],[24.2,-4.05,.25],[25.7,-6.21,.29],
  [-3.62,-.47,.23],[4.0,-.46,.23],[-5.85,1.78,.19],[6.42,1.37,.19],[-6.65,12.52,.26],[6.91,10.72,.27],[-7.7,.26,.24],[7.92,.57,.21]
];
export function buildBaseLandscape(T,scene,_network){
  const root=new T.Group();root.name='旅行基地 · 地貌';scene.add(root);
  let seed=245712703;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const rng=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)];
  const {abs,sin,cos,hypot,atan2,exp,max,min}=Math;
  const sat=a=>max(0,min(1,a)),mix=(a,b,k)=>a+(b-a)*k;
  const v=(x,y,z)=>new T.Vector3(x,y,z),up=v(0,1,0);
  const seaLevel=-1.115;
  const small=typeof innerWidth==="number"&&innerWidth<650, detail=small ? .78 : 1;
  const u=(value)=>({value});
  // A pale westward sun and thin wind-shaped cirrus, evaluated on a sphere,
  // not an equirectangular photo. XYZ is continuous at wrap-around.
  const direction=v(-.62,.192,-.81).normalize();
  const uniforms={clock:u(0),sun:u(direction),high:u(0)};
  function shader(vertex,fragment,props={}){
    return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,toneMapped:false,...props});
  }
  const sky=new T.Mesh(new T.SphereGeometry(280,28,16),shader(`
    varying vec3 d;
    void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
  `,`
    varying vec3 d;
    uniform vec3 sun;
    uniform float clock,high;
    void main(){
      vec3 n=normalize(d);float h=n.y;
      float r=length(n-sun);
      vec3 c=mix(vec3(.967,.693,.515),vec3(.927,.593,.50),smoothstep(-.05,.166,h));
      c=mix(c,vec3(.35,.58,.675),smoothstep(.087,.37,h));
      c=mix(c,vec3(.102,.259,.385),smoothstep(.34,.86,h));
      c+=vec3(.118,.095,.032)*exp(-r*3.1)+vec3(.219,.163,.103)*exp(-r*12.);
      c=mix(c,vec3(.999,.943,.755),1.-smoothstep(.035,.039,r));
      vec3 q=vec3(n.x*5.15+clock*.0013,(h+.02)*111.,n.z*5.9);
      float p=.49*sin(q.y+2.1*sin(q.x*2.8+q.z*.73)+1.26*cos(q.z*2.8-q.x))+
              .28*cos(q.y*1.69+q.z*3.1+1.46*sin(q.x*2.4))+
              .17*sin(q.y*2.71+q.x*2.6-q.z*3.1)+.19*cos(q.y*.49+q.z*4.6-q.x*2.51);
      float k=smoothstep(.295,.736,p)*smoothstep(.043,.145,h)*(1.-smoothstep(.38,.8,h));
      c=mix(c,vec3(.96,.715,.603),k*(.20+.30*exp(-r*3.)));
      c+=k*exp(-r*3.2)*vec3(.193,.107,.012);
      c=mix(c,vec3(.28,.437,.52),(1.-smoothstep(-.40,.008,h))*.55);
      gl_FragColor=vec4(c,1.);
    }`,{side:T.BackSide,depthWrite:false,fog:false}));
  sky.frustumCulled=false;sky.renderOrder=-10;root.add(sky);
  const sea=new T.Mesh(new T.PlaneGeometry(770,770),shader(`
    varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
  `,`
    varying vec3 p;
    uniform vec3 sun;
    uniform float clock,high;
    void main(){
      vec3 ray=normalize(p-cameraPosition);float d=length(p-cameraPosition);
      float roll=sin(p.z*.263+p.x*.326-clock*.15);
      float a=sin(p.z*1.91+p.x*.69-clock*.52+roll*.57);
      float b=sin(p.z*.63-p.x*1.86+clock*.36),j=sin(p.z*5.4+p.x*.74-clock*.89+b*.73+roll*.76);
      float w=.8*a+.42*b+.18*j;
      vec3 nr=normalize(vec3(.029*b+a*.014,1.,.031*a+j*.011));
      vec3 reflectRay=reflect(ray,nr);float r=length(reflectRay-sun),h=max(0.,reflectRay.y);
      vec3 near=mix(vec3(.164,.435,.466),vec3(.078,.258,.324),smoothstep(.0,.73,h));
      vec3 c=mix(near,vec3(.735,.682,.617),smoothstep(46.,245.,d)*(1.-high*.62));
      float rough=exp(-5.3*r)*(.34+.267*smoothstep(-.5,1.1,w))+
                  .26*exp(-17.*r)*smoothstep(-.19,1.15,a+j*.52+roll*.19);
      c+=vec3(.81,.58,.324)*rough*(1.-high*.72);
      c+=vec3(.047,.084,.073)*smoothstep(.63,1.36,w)*(1.-smoothstep(45.,120.,d));
      c=mix(c,vec3(.064,.225,.274),high*.18);
      gl_FragColor=vec4(c,1.);
    }`,{fog:false}));
  sea.rotation.x=-Math.PI*.5;sea.position.y=seaLevel;root.add(sea);
  function tex(size,paint,linear=false){
    const c=document.createElement('canvas');c.width=c.height=size;
    paint(c.getContext('2d'),size);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
    if(!linear)t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=4;
    return t;
  }
  const stoneTile=tex(384,(c,n)=>{
    const a=c.createImageData(n,n),p=a.data;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      let k=(j*n+i)*4,x=i/n,z=j/n;
      const veins=8*sin(z*51+2*cos(8*x)+.7*sin(21*x))+4*cos(7*z-11*x);
      const chip=random()*11-5;
      const g=217+veins+chip;
      p[k]=g+7;p[k+1]=g+1;p[k+2]=g-13;p[k+3]=255;
    }
    c.putImageData(a,0,0);
    for(let j=0;j<12;j++)for(let i=-1;i<8;i++){
      const dx=(j%2)*24,x=i*48+dx,y=j*32;
      c.fillStyle=pick(['#ddd3bf21','#9d897725','#e3d3b622','#f5e0b726']);c.fillRect(x,y,48,32);
      c.fillStyle='#8b84765a';c.fillRect(x,y,1.1,32);c.fillRect(x,y,48,.9);
      c.fillStyle='#fff5e897';c.fillRect(x+1.1,y+1.1,46,.73);
    }
  });
  const tuftMap=tex(256,(c,n)=>{
    c.fillStyle='#89935b';c.fillRect(0,0,n,n);
    for(let i=0;i<4300;i++){
      c.fillStyle=pick(['#56583754','#5d6e4450','#afad6553','#afb77254','#77774870','#444d3354']);
      c.fillRect(rng(0,n),rng(0,n),rng(1.1,7.2),rng(.6,3.3));
    }
  });
  const beachMap=tex(256,(c,n)=>{
    c.fillStyle='#c3aa88';c.fillRect(0,0,n,n);
    for(let i=0;i<8800;i++){
      c.fillStyle=pick(['#87766459','#cac0a374','#e7d4b96b','#71644e33','#f0dfc366']);
      c.fillRect(rng(0,n),rng(0,n),rng(.6,3.15),rng(.5,1.08));
    }
  });
  const plankMap=tex(384,(c,n)=>{
    c.fillStyle='#b68f66';c.fillRect(0,0,n,n);
    for(let i=0;i<20;i++){
      c.fillStyle=pick(['#cab08d40','#6e59432c','#a2775345','#b1856050']);c.fillRect(i*19.2,0,19.2,n);
      c.fillStyle='#413d3080';c.fillRect(i*19.2,0,.86,n);
      c.fillStyle='#f0d09d60';c.fillRect(i*19.2+.87,0,1,n);
      for(let j=0;j<200;j++){
        c.fillStyle=pick(['#70543c26','#dfbc8830','#604c3941']);
        c.fillRect(i*19.2+rng(1.9,18.1),rng(0,n),rng(.35,1),rng(2.1,69));
      }
    }
  });
  const m=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.89,...options});
  const gravel=m(0xa3a198,{map:beachMap}), grass=m(0x88a784,{map:tuftMap}), sand=m(0xc7bea6,{map:beachMap});
  const road=m(0xcec5b3,{map:stoneTile,roughness:.91}), stone=m(0xc0ad97);
  const basalt=m(0x566066,{roughness:.78}), limestone=m(0xc1b59b,{roughness:.81});
  const deepStone=m(0xffffff,{vertexColors:true,roughness:.93,side:T.DoubleSide});
  const bronze=m(0x847056,{roughness:.64,metalness:.34}), copper=m(0xa36a46,{roughness:.61,metalness:.31});
  const brass=m(0xc4a374,{roughness:.58,metalness:.22});
  const timber=m(0x89664b,{roughness:.83}), decking=m(0xb49b80,{map:plankMap,roughness:.88});
  const darkWood=m(0x504633,{roughness:.92}), iron=m(0x4c5452,{roughness:.64,metalness:.24});
  const steel=m(0x546263,{roughness:.62,metalness:.22}), teal=m(0x47746e);
  const darkTeal=m(0x3d544f), clover=m(0xffffff,{roughness:.9});
  const emission=m(0xffc77e,{emissive:0xffa654,emissiveIntensity:.54,roughness:.42});
  const enamel=m(0xede2c5,{roughness:.77});
  const bluestone=m(0x6a8d88,{map:stoneTile,roughness:.86});
  const promenade=m(0xab9f88,{map:stoneTile,roughness:.89});
  const lowPebble=m(0xffffff,{roughness:.91});
  const ashlar=m(0xffffff,{roughness:.84});
  const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,9);
  const disc=new T.CylinderGeometry(1,1,1,28);
  const ico=new T.IcosahedronGeometry(1,1), faceted=new T.DodecahedronGeometry(1,0);
  const lean=new T.CylinderGeometry(.65,1,1,7);
  const oakLeaf=new T.IcosahedronGeometry(1,0);
  const tmp=new T.Object3D(),paint=new T.Color(), batches=new Map(), glimmers=[];
  function mesh(g,m,parent=root){
    const o=new T.Mesh(g,m);parent.add(o);
    // Illumination with texture and pooled contact shadows; no huge atlas shadow map.
    return o;
  }
  function part(g,m,x,y,z,a,b,d,r=0,color=null,parent=root){
    const k=parent.uuid+'/'+g.uuid+'/'+m.uuid;
    let entries=batches.get(k);
    if(!entries){entries={g,m,parent,stuff:[],colored:false};batches.set(k,entries);}
    tmp.position.set(x,y,z);tmp.scale.set(a,b,d);
    if(typeof r==='number')tmp.rotation.set(0,r,0);
    else tmp.quaternion.setFromUnitVectors(up,r);
    tmp.updateMatrix();
    entries.stuff.push([tmp.matrix.clone(),color]);
    if(color!==null)entries.colored=true;
  }
  const brick=(m,x,y,z,a,b,d,r=0,c=null,p=root)=>part(cube,m,x,y,z,a,b,d,r,c,p);
  function pole(m,a,b,r,g=cyl,c=null,rZ=r,parent=root){
    const d=v(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();
    if(l<1e-5)return;
    part(g,m,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,l,rZ,d.multiplyScalar(1/l),c,parent);
  }
  function flush(){
    for(const {g,m,parent,stuff,colored} of batches.values()){
      const o=new T.InstancedMesh(g,m,stuff.length);
      for(let i=0;i<stuff.length;i++){
        const [matrix,color]=stuff[i];o.setMatrixAt(i,matrix);
        if(colored)o.setColorAt(i,paint.setHex(color??0xffffff));
      }
      o.computeBoundingSphere();parent.add(o);
    }
    batches.clear();
  }
  const inLand=(x,z)=>Object.values(BASE_LAND).some(poly=>insidePolygon(x,z,poly));
  function geo(pts,idx,uv,col){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    if(idx)g.setIndex(idx);
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();return g;
  }
  function polygon(plan,material,y=.009,uvScale=.13){
    const ps=[],uv=[],idx=[];
    for(const [x,z] of plan){
      ps.push(x,y,z);uv.push(x*uvScale,z*uvScale);
    }
    for(const f of T.ShapeUtils.triangulateShape(plan.map(([x,z])=>new T.Vector2(x,z)),[])){
      const [a,b,c]=f,A=plan[a],B=plan[b],C=plan[c];
      if((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0)idx.push(a,c,b);
      else idx.push(a,b,c);
    }
    return mesh(geo(ps,idx,uv),material);
  }
  function subdiv(poly,maxLength){
    const result=[];
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/maxLength);
      for(let k=0;k<n;k++)result.push([mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)]);
    }
    return result;
  }
  function centre(poly){
    const N=poly.length;return poly.reduce(([x,z],[a,b])=>[x+a/N,z+b/N],[0,0]);
  }
  function offset(poly,d){
    const area=poly.reduce((tot,[x,z],i)=>{const [X,Z]=poly[(i+1)%poly.length];return tot+x*Z-X*z;},0);
    return poly.map(([x,z],i)=>{
      const a=poly[(i+poly.length-1)%poly.length],b=poly[(i+1)%poly.length];
      const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz),s=area>0?1:-1;
      return [x+d*dz/l*s,z-d*dx/l*s];
    });
  }
  const foamPos=[],foamUv=[],foamI=[],cliffPos=[],cliffCol=[];
  function rockySkirt(plan,main){
    const p=subdiv(plan,main?1.95:1.54),N=p.length,base=offset(p,.72),mid=offset(p,.27);
    const heights=[0,-.26,-.69,seaLevel-.24,seaLevel-.87];
    const shell=heights.map((y,j)=> {
      const L=j===0?p:j===1?mid:base;
      return L.map(([x,z],i)=>[x+(j>0?rng(-.18,.18)*j:0),
        y+(j>0?rng(-.062,.075)*j:0),z+(j>0?rng(-.18,.17)*j:0)]);
    });
    const hue=[0x736d5d,0x7c7061,0x605c51,0x506264,0x405759];
    function face(a,b,c,color){
      cliffPos.push(...a,...b,...c);
      paint.setHex(color).multiplyScalar(rng(.79,1.118));
      for(let j=0;j<3;j++)cliffCol.push(paint.r,paint.g,paint.b);
    }
    for(let k=0;k<shell.length-1;k++)for(let j=0;j<N;j++){
      const i=(j+1)%N,a=shell[k][j],b=shell[k][i],c=shell[k+1][i],d=shell[k+1][j];
      face(a,b,c,hue[k]);face(a,c,d,hue[k+1]);
    }
    const outward=offset(p,2.29),fs=foamPos.length/3;
    for(let j=0;j<=N;j++){
      const k=j%N;
      foamPos.push(base[k][0],seaLevel+.007,base[k][1],outward[k][0],seaLevel+.011,outward[k][1]);
      foamUv.push(j*.256,0,j*.256,1);
      if(j){const i=fs+2*j;foamI.push(i-2,i-1,i,i,i-1,i+1);}
    }
  }
  for(const [id,p] of Object.entries(BASE_LAND)){
    rockySkirt(p,id==='main');
    polygon(p,id==='main'?grass:id==='time'?basalt:id==='tianmen'?bluestone:id==='song'?sand:gravel,0,.122);
  }
  mesh(geo(cliffPos,null,null,cliffCol),deepStone);
  const foam=mesh(geo(foamPos,foamI,foamUv),shader(`
    varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,`
    varying vec2 st;
    uniform float clock;
    void main(){
      float a=st.x,b=st.y;
      float p=.08*sin(a*9.83+clock*.49)+.11*sin(a*3.88-clock*.31)+.05*cos(a*23.2-clock*.36);
      float t=b+p+clock*.09;
      float show=1.-smoothstep(.03,.27,abs(b-.43-.16*sin(clock*.6+a*4.4)));
      float stripe=smoothstep(.63,.99,sin(t*18.))*.45+smoothstep(.64,1.,sin(t*31.))*.13;
      float a0=show*stripe*(.59+.37*sin(a*3.1+.9)+.07*sin(a*29.1));
      gl_FragColor=vec4(.713,.845,.814,clamp(a0,0.,.45));
    }`,{side:T.DoubleSide,depthWrite:false,transparent:true}));
  foam.renderOrder=1;
  // Roads are drawn with swept bands and asphalt/concrete seams, not lines
  // billboarded onto the screen. Main circulation is unobstructed end to end.
  function ribbon(points,width,mat,y=.014,curve=true,repeat=.14,parent=root){
    const line=curve?new T.CatmullRomCurve3(points.map(([x,z])=>v(x,y,z)),false,'centripetal'):null;
    const data=line?line.getPoints(Math.max(16,Math.round(line.getLength()/.66))):points.map(([x,z])=>v(x,y,z));
    const P=[],I=[],U=[];let d=0;
    for(let i=0;i<data.length;i++){
      const a=data[i],before=data[max(0,i-1)],after=data[min(data.length-1,i+1)],delta=after.clone().sub(before).normalize();
      if(i)d+=a.distanceTo(before);
      for(const sign of [-1,1]){
        P.push(a.x+delta.z*width*.5*sign,y,a.z-delta.x*width*.5*sign);
        U.push(sign>0?width*repeat:0,d*repeat);
      }
      if(i){const j=i*2;I.push(j-2,j,j+1,j-2,j+1,j-1);}
    }
    const part=mesh(geo(P,I,U),mat,parent);
    mat.side=T.DoubleSide;
    return {data,line,part};
  }
  const roads=[
    {name:'sundown',width:5.8,points:[[-.15,26],[-.14,22],[.03,16],[0,10],[0,5],[0,.63]]},
    {name:'quay',width:6.20,points:[[-.7,3.3],[-5.4,2.42],[-10.5,2.65],[-14.1,4.48],[-19.5,7.2],[-24.1,8.11]]},
    {name:'echo',width:5.8,points:[[.67,3.25],[5.6,2.15],[11.3,.62],[16.2,.91],[21.3,2.4],[26.13,2.05]]},
    {name:'westfork',width:5.38,points:[[-6.7,2.65],[-9.0,-3.8],[-11.25,-9.9],[-16.5,-11.1],[-21.1,-9.0],[-26.1,-8.25]]},
    {name:'eastfork',width:5.5,points:[[6.04,1.90],[8.95,-3.52],[11.8,-8.36],[17.2,-11.4],[24.45,-11.06]]},
    {name:'northwest',width:5.22,points:[[-11.27,-9.85],[-10.21,-13.79],[-10.74,-17.35],[-12.15,-21.1]]},
    {name:'back',width:5.4,points:[[-10.42,-15.37],[-5.15,-16.51],[-.40,-17.51],[4.58,-17.14],[10.63,-16.41],[16.85,-18.04]]},
    {name:'summit',width:6.1,points:[[.02,-14.93],[.04,-18.25],[.0,-22],[0,-24.9]]},
    {name:'backeast',width:4.8,points:[[11.71,-8.84],[11.81,-12.43],[11.76,-16.24]]}
  ];
  // Overlapping intersections are identical stone artwork down to the grout;
  // subdivisions get minute height offsets rather than depth-fighting.
  for(const [i,a] of roads.entries()){
    const p=ribbon(a.points,a.width,road,.019+i*.0007,true,.135);
    // Tapered stone setbacks run along the two opening paths. Their gaps
    // keep the worn lawn edge from looking like a flat green polygon.
    if(i<3&&p.line){
      const L=p.line.getLength();
      for(let l=.62;l<L-.82;l+=.81){
        const q=p.line.getPointAt(l/L),f=p.line.getTangentAt(l/L),a0=atan2(f.x,f.z);
        for(const sign of [-1,1]){
          const x=q.x+f.z*sign*(a.width*.5+.067),z=q.z-f.x*sign*(a.width*.5+.067);
          if(!insidePolygon(x,z,BASE_LAND.main)||x*x+(z-6)*(z-6)<42.8||random()<.09)continue;
          brick(ashlar,x,.019+rng(-.008,.004),z,rng(.142,.189),.071,rng(.66,.77),a0+rng(-.032,.032),pick([0xa6a197,0xb8ac99,0x9e978e,0xbab19d]));
        }
      }
    }
    // Short, amber brass curb marks guide visitors without HUD clutter.
    if(!p.line||a.name==='backeast')continue;
    const L=p.line.getLength();
    for(let l=1.1;l<L-1;l+=3.65){
      const t=l/L,q=p.line.getPointAt(t),dir=p.line.getTangentAt(t);
      const shoulder=a.width*.5-.31;
      for(const sign of [-1,1]){
        const x=q.x+sign*dir.z*shoulder,z=q.z-sign*dir.x*shoulder;
        if(!insidePolygon(x,z,BASE_LAND.main))continue;
        brick(brass,x,.036,z,.057,.017,.565,atan2(dir.x,dir.z));
      }
    }
  }
  const pathEdge=[
    [[-28.85,8.2],[-26.14,15.6],[-21.1,19.59],[-15.6,22.52],[-8.66,24.47],[-.22,24.94],[8.61,24.66],[15.4,22.52],[21.27,19.16],[25.75,13.98],[27.48,8.9]],
    [[-25.94,-13.56],[-20.62,-16.86],[-16.51,-18.67],[-13.37,-19.52]],
    [[13.91,-20.66],[19.6,-18.84],[23.5,-15.41]]
  ];
  for(const points of pathEdge)ribbon(points,2.48,promenade,.0139,true,.144);
  const gardens=[
    {x:-18.0,z:14.05,w:5.45,d:3.70},
    {x:-19.35,z:-2.16,w:4.40,d:3.48},
    {x:17.8,z:8.4,w:5.20,d:4.18},
    {x:14.4,z:17.35,w:4.04,d:3.62},
    {x:23.44,z:-3.64,w:5.03,d:3.23},
    {x:-9.6,z:15.10,w:3.3,d:4.97},
    {x:9.6,z:14.70,w:3.6,d:4.9}
  ];
  for(const a of gardens){
    polygon(islet(a.x,a.z,a.w,a.d,17,.1,.115),grass,.030,.21);
    polygon(islet(a.x,a.z,a.w*.61,a.d*.62,15,.4,.136),sand,.034,.22);
  }
  // The compass is an architectural floor: concentric grooves, stone inlay,
  // cardinal rays and one off-centre brass needle, not a HUD icon.
  function ring(x,z,r,w,y,material,n=74){
    const o=mesh(new T.RingGeometry(r-w,r,n),material);
    o.position.set(x,y,z);o.rotation.x=-Math.PI*.5;
    return o;
  }
  polygon(islet(0,6,6.43,6.43,52,0,0),bluestone,.029,.142);
  polygon(islet(0,6,5.49,5.49,54,0,0),road,.031,.172);
  for(const [r,w,mat] of [[6.23,.08,brass],[5.96,.034,bronze],[4.19,.063,bronze],[3.68,.032,brass],[2.27,.038,bronze],[.94,.057,bronze]]){
    ring(0,6,r,w,.041,mat);
  }
  for(let i=0;i<36;i++){
    const a=i/36*TAU,x=cos(a),z=sin(a);
    const l=i%9===0?.58:i%3===0?.27:.15;
    brick(brass,x*4.55,.041,6+z*4.55,.048,.022,l,atan2(x,z));
  }
  const artI=[],artP=[],artC=[];
  for(let i=0;i<8;i++){
    const a=i/8*TAU,x=cos(a),z=sin(a),r=i%2===0?3.59:2.29,wi=i%2===0?.55:.34;
    for(const s of [-1,1]){
      const p0=artP.length/3;
      artP.push(0,.043,6,x*r,.043,6+z*r,x*.56-s*z*wi,.043,6+z*.56+s*x*wi);
      artI.push(p0,p0+(s>0?2:1),p0+(s>0?1:2));
      paint.setHex(s<0?0xb78f62:0x858b81);
      for(let j=0;j<3;j++)artC.push(paint.r,paint.g,paint.b);
    }
  }
  mesh(geo(artP,artI,null,artC),m(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.74,metalness:.11}));
  // Five real shoreline crossings. These rails and pier piles are omitted where
  // the same route is already on land, so a junction never has bars across it.
  for(const [id,{points,width}] of Object.entries(BASE_BRIDGES)){
    const crossing=ribbon(points,width,id==='scroll'?bluestone:decking,.016,false,.144);
    const nodes=crossing.data;
    for(let k=1;k<nodes.length;k++){
      const a=nodes[k-1],b=nodes[k],d=b.clone().sub(a),L=d.length();
      const heading=atan2(d.x,d.z);d.normalize();
      const cast=(along,offset)=>[a.x+d.x*along+d.z*offset,a.z+d.z*along-d.x*offset];
      for(let i=0;i<Math.ceil(L/.72);i++){
        const l0=i*.72,l1=min(L,(i+1)*.72);
        const [x,z]=cast((l0+l1)*.5,0);
        if(inLand(x,z))continue;
        brick(darkWood,x,-.137,z,width,.27,l1-l0+.06,heading);
        if(i%2===0)brick(timber,x,-.006,z,width+.08,.084,.057,heading);
      }
      for(let i=0;i<Math.ceil(L/.88);i++){
        const l0=i*.88,l1=min(L,(i+1)*.88);
        for(const s of [-1,1]){
          const xoff=s*(width*.5-.14),[x,z]=cast(l0,xoff),[X,Z]=cast(l1,xoff);
          if(inLand(x,z)&&inLand(X,Z))continue;
          pole(brass,[x,.896,z],[X,.896,Z],.047,cube,null,.061);
          pole(steel,[x,.285,z],[X,.285,Z],.029,cube,null,.035);
          pole(steel,[x,.567,z],[X,.567,Z],.023,cube,null,.034);
          pole(darkWood,[x,-.163,z],[x,.913,z],.080,cyl);
          part(disc,brass,x,.926,z,.078,.033,.078);
          if(i%4===1){
            pole(iron,[x,-1.44,z],[x,-.23,z],.17,cyl);
            boxFoot(x,z,heading);
          }
          if(i%5===2)lamp(x+s*.035,z,1.38,true);
        }
      }
    }
  }
  function boxFoot(x,z,r){
    brick(basalt,x,-.87,z,.493,.27,.479,r);
    brick(stone,x,-.782,z,.382,.08,.365,r);
  }
  function lamp(x,z,h=2.05,small=false){
    const weight=small?.65:1;
    part(disc,basalt,x,.064,z,.212*weight,.133,.212*weight);
    pole(steel,[x,.105,z],[x,h-.163,z],.058*weight,lean);
    part(disc,bronze,x,h-.193,z,.153*weight,.062,.153*weight);
    part(ico,emission,x,h-.071,z,.122*weight,.130*weight,.122*weight);
    part(lean,iron,x,h+.086,z,.182*weight,.114,.182*weight);
    part(ico,copper,x,h+.192,z,.046*weight,.062*weight,.046*weight);
    glimmers.push(x,h-.063,z);
  }
  // Coastal planting in small, designed groves: yaupon, wind-sheared
  // pines, silver grass and a few ruby seedheads on the landward side.
  const palette=[0x4c6c51,0x5e8060,0x759363,0x70986d,0x8d9b65,0x999a61,0x566b57];
  const blossom=[0xd19a66,0xdcc49c,0xaa7258,0x987f56,0xd6b67b];
  const shadowTex=tex(96,(c,n)=>{
    const g=c.createRadialGradient(n*.5,n*.5,0,n*.5,n*.5,n*.48);
    g.addColorStop(0,'#172d27a8');g.addColorStop(.38,'#22372e76');g.addColorStop(.7,'#26383027');g.addColorStop(1,'#28372d00');
    c.fillStyle=g;c.fillRect(0,0,n,n);
  });
  const softShadow=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,color:0x77a094,opacity:.80,polygonOffset:true,polygonOffsetFactor:-.25});
  const shadowQuad=new T.PlaneGeometry(1,1);shadowQuad.rotateX(-Math.PI/2);
  function shade(x,z,r,d=r,y=.0415){
    part(shadowQuad,softShadow,x,y,z,r,1,d,rng(-.24,.24));
  }
  function windPine(x,z,h,c0=0){
    const angle=rng(.25,1.67),a=cos(angle),b=sin(angle),yaw=rng(0,TAU);
    const trunk=0x715943;
    const middle=[x+.052*a*h,h*.48,z+.09*b*h];
    const high=[x+.125*a*h,h*.80,z+.153*b*h];
    pole(timber,[x,-.012,z],middle,.047*h,lean,trunk);
    pole(timber,middle,high,.029*h,lean,trunk);
    for(let k=0;k<6;k++){
      const q=k===5?0:rng(.122,.225),t=yaw+k*2.36;
      const ax=cos(t)*q*h,zz=sin(t)*q*h,rr=h*rng(.126,.184);
      const xx=x+ax+.133*a*h, yy=h*(.63+.049*k+rng(-.017,.023)),z0=z+zz+.147*b*h;
      pole(timber,k<3?middle:high,[xx,yy-.017*h,z0],(k<4?.014:.011)*h,lean,trunk);
      const tint=palette[(c0+k)%palette.length];
      part(ico,clover,xx,yy,z0,rr*1.18,rr*.82,rr*.97,t+.27,tint);
      part(ico,clover,xx+ax*.29,yy-.02*h,z0+zz*.19,rr*.88,rr*.66,rr*.97,t+.86,palette[(c0+k+1)%palette.length]);
      if(!small&&k%3===0)part(oakLeaf,clover,xx-rng(.018,.046)*h,yy+.035*h,z0-rng(.015,.026)*h,rr*.89,rr*.63,rr*.78,t+.52,palette[(c0+k+4)%palette.length]);
    }
    shade(x+.132*h,z+.16*h,h*.98,h*.85);
  }
  function shrub(x,z,r,cl=.49,tips=false){
    for(let i=0;i<4;i++){
      const theta=TAU*i/4+rng(-.52,.54),dx=cos(theta),dz=sin(theta);
      const w=r*rng(.33,.62),xx=x+dx*rng(.05,.33)*r,zz=z+dz*rng(.06,.34)*r,yy=r*rng(.47,.72);
      part(oakLeaf,clover,xx,yy,zz,w,w*cl,w*1.09,theta,pick(palette));
      if(tips)for(let j=0;j<4;j++){
        part(oakLeaf,clover,xx+rng(-w*.55,w*.55),yy+w*cl*rng(.41,.88),zz+rng(-w*.64,w*.61),r*.05,r*.082,r*.05,theta,pick(blossom));
      }
    }
  }
  for(const [i,[x,z,h]] of [
    [-6.65,12.52,3.00],[6.91,10.72,2.97],[-7.7,.26,2.70],[7.92,.57,2.51],[-21.1,16.68,4.01],[-18.75,17.62,3.08],[-8.7,17.6,3.25],[-12.7,19.75,3.1],[-15.6,15.7,2.80],[-4.75,20.72,2.58],
    [9.2,20.12,3.28],[15.0,19.65,3.78],[19.36,16.53,3.55],[20.2,11.85,3.22],[26.21,10.36,3.1],
    [-21.5,-1.08,3.75],[-25.5,-4.4,3.23],[-16.98,-1.4,2.51],[-19.68,-14.89,3.44],
    [24.2,-4.05,3.04],[25.7,-6.21,3.53],[19.8,-6.0,2.72],[16.66,-7.35,2.40],[16.76,-20.15,3.04],
    [-19.19,-32.2,2.62],[-16.9,-34.59,2.19],[-12.0,-35.18,2.58],[-10.35,-31.31,2.96],
    [-45.64,-15.13,3.59],[-44.47,-7.28,2.81],[44.85,-19.6,3.10],[45.40,-15.50,3.2],[41.0,-20.91,2.97],
    [32.7,-43.48,3.52],[25.27,-44.81,3.24],[28.76,-47.18,2.85],[-8.67,-56.73,3.33],[9.18,-60.51,3.37]
  ].entries())windPine(x,z,h,i%palette.length);
  const grassVerts=[],grassColors=[];
  function stems(x,z,r,n,wet=false){
    n=Math.round(n*detail);
    for(let j=0;j<n;j++){
      const a=rng(0,TAU),d=r*Math.sqrt(random()),px=x+cos(a)*d,pz=z+sin(a)*d;
      if(!inLand(px,pz))continue;
      const h=rng(.12,.48)*(wet?1.24:1),tilt=rng(.033,.14),wide=rng(.021,.049);
      const V=v(cos(a+.3),0,sin(a+.3)),tip=[px+tilt*V.x,h,pz+tilt*V.z];
      const n0=[px-V.z*wide,.012,pz+V.x*wide],n1=[px+V.z*wide,.012,pz-V.x*wide];
      grassVerts.push(...n0,...n1,...tip);
      paint.setHex(pick(wet?[0x7d926c,0xc8bb88,0xabb27f]:[0x68784b,0x8b9463,0xb59b68,0xa9a075,0x547152]));
      grassColors.push(paint.r*.62,paint.g*.70,paint.b*.63,paint.r*.64,paint.g*.72,paint.b*.66,paint.r,paint.g,paint.b);
    }
  }
  for(const patches of [
    [[-22.8,13.9],[-23.24,16.1],[-26.49,12.3],[-26.3,-2.7],[-24.5,-5.64],[-18.5,10.17],[-15.8,11.89]],
    [[17.27,6.70],[15.1,8.89],[15.9,16.3],[20.86,14.62],[24.21,12.21],[24.74,8.17],[24.75,-1.89]],
    [[5.5,16.4],[8.1,19.6],[-4.61,15.16],[-7.86,17.87],[-11,22.61],[12.05,22.22]],
    [[-21.29,-19.13],[-26.24,-12.57],[-15.8,-17.81],[17.4,-15.73],[21.61,-15.6],[23.2,-18.4]],
    [[-17.84,-35.86],[-11.72,-35.72],[-20.39,-28.6],[33.08,-38.76],[30.80,-46.13],[22.34,-43.32]]
  ]){
    for(const [x,z] of patches){
      stems(x,z,rng(.50,1.14),rng(36,70),random()>.55);
      if(random()>.29)shrub(x+rng(-.28,.28),z+rng(-.33,.33),rng(.53,.81),.61,random()>.52);
    }
  }
  // Footstep-level path accents. Low pebbles double as wind-break beds.
  for(const [x,z,r] of [[-11.6,6.2,1.4],[-16.2,9.5,1.2],[13.4,4.6,1.41],[15.8,5.5,1.37],[10.64,17.48,1.18],[-9.24,20.9,1.62],[-21.9,-5.03,1.19],[22.1,-7.1,1.19]]){
    for(let k=0;k<6;k++){
      const a=k*TAU/6+random()*.17,w=rng(.19,.63),xx=x+cos(a)*r*.71,zz=z+sin(a)*r*.61;
      part(faceted,lowPebble,xx,.05,zz,w,rng(.09,.26),w*.76,a,pick([0xd0c3b0,0xa69b83,0xc9baa3,0xc1b49b]));
      if(k%2===0)shrub(xx,zz,rng(.38,.61),.72,k===2);
    }
  }
  // The closest view has asymmetric flowers and benches rather than a
  // sterile centre aisle. Silvery awns and bronze seed-heads catch light.
  for(const [x,z,w,d] of [[-5.18,10.76,1.36,.87],[5.63,11.66,1.29,.77],[-5.46,15.12,1.22,1.44],[5.24,15.74,1.11,1.40],[-7.27,3.27,1.42,.72],[6.96,5.67,1.48,.72],[-6.4,-.8,1.27,.53],[6.44,-.86,1.14,.57]]){
    polygon(islet(x,z,w,d,15,.3,.16),sand,.039,.24);
    shade(x,z,w*2.45,d*2.32,.0438);
    for(let i=0;i<8;i++){
      const a=i/8*TAU+rng(-.26,.27),r=rng(.18,.74);
      const xx=x+w*r*cos(a),zz=z+d*r*sin(a);
      if(i%2===1)stems(xx,zz,.288,24,true);else shrub(xx,zz,rng(.32,.46),.74,i>3);
      if(i%3===0)part(faceted,lowPebble,xx,.079,zz,rng(.103,.23),rng(.081,.139),rng(.095,.204),a,pick([0xb2a592,0x9e998c,0xb6aa98]));
    }
  }
  mesh(geo(grassVerts,null,null,grassColors),m(0xffffff,{vertexColors:true,side:T.DoubleSide}));
  // North stones blend with the older attraction architecture; no same block
  // repeated under different flags. Whimsical small stack & sea-glass rail.
  function bench(x,z,angle,s=1){
    const ox=cos(angle),oz=-sin(angle),tx=sin(angle),tz=cos(angle);
    const at=(a,y,b)=>[x+s*(a*ox+b*tx),s*y,z+s*(a*oz+b*tz)];
    for(const a of [-.62,.62]){
      pole(iron,at(a,.01,-.18),at(a,.42,-.18),.046*s,cube);
      pole(iron,at(a,.03,.14),at(a,.86,.25),.038*s,cube);
      pole(bronze,at(a,.412,-.19),at(a,.416,.24),.034*s,cube);
    }
    for(let j=0;j<4;j++){
      const [X,Y,Z]=at(0,.447,-.137+j*.10);
      brick(timber,X,Y,Z,1.71*s,.062*s,.089*s,angle,j%2?0xb5a087:null);
    }
    for(const h of [.617,.748]){
      const [X,Y,Z]=at(0,h,.219);
      brick(timber,X,Y,Z,1.72*s,.084*s,.06*s,angle);
    }
    shade(x,z,1.8*s,.66*s,.043);
  }
  for(const [x,z,r,s] of [
    [-11.45,6.17,1.1,.95],[11.8,4.48,-.1,.91],[-20.51,12.88,-2.76,1],
    [-22.54,16.11,.88,1],[-6.24,23.09,1.02,1],[7.23,23.36,-.52,1],
    [20.55,11.99,-.34,.91],[27.43,5.66,-1.06,.91],[17.32,-15.42,.15,.83],
    [-17.97,-28.27,-.19,.84],[31.56,-37.43,.44,.83],[-6.6,-53.78,.38,.89]
  ])bench(x,z,r,s);
  for(const [x,z,h] of [
    [-3.95,8.72,1.82],[4.16,8.73,1.82],[-7.82,2.83,1.76],[7.52,3.9,1.72],
    [-14.5,6.22,1.91],[-22.56,12.22,1.67],[13.62,-1.62,1.92],[22,4.4,1.81],
    [-17.6,-7.4,1.83],[18.66,-8.95,1.81],[-10.3,-17.49,1.95],[8.31,-15.2,1.91],
    [-3.38,-21.7,1.81],[3.4,-21.72,1.81],[-20.0,19.43,1.66],[17.9,20.27,1.72],
    [-10.4,24.37,1.55],[10.56,23.67,1.55],[-16.58,-29.47,1.58],[-11.18,-30.01,1.58]
  ])lamp(x,z,h);
  // Weathered brass signs, mounted at eye height, mark the two town walks.
  function signBoard(x,z,text,accent,textColor,turn){
    const at=(a,y,d)=>v(x+a*cos(turn)+d*sin(turn),y,z-a*sin(turn)+d*cos(turn));
    const shaft=1.78;
    const po=at(-.25,0,0);
    part(disc,basalt,po.x,.062,po.z,.214,.127,.20);
    pole(iron,[po.x,.115,po.z],[po.x,shaft+.18,po.z],.058,lean);
    part(ico,brass,po.x,shaft+.211,po.z,.077,.079,.077);
    const c=at(.14,shaft,0);
    brick(iron,c.x,c.y,c.z,1.25,.28,.096,turn);
    const letters=tex(256,(g,n)=>{
      g.fillStyle=accent;g.fillRect(0,0,n,n);
      g.strokeStyle='#fff1cf99';g.lineWidth=2;g.strokeRect(7,15,n-14,n-30);
      g.textBaseline='middle';g.textAlign='center';g.font='600 49px "Noto Serif CJK SC","Songti SC","STSong","SimSun",serif';
      g.fillStyle=textColor;g.fillText(text,n*.50,n*.53);
    });
    const face=mesh(new T.PlaneGeometry(1.21,.25),new T.MeshBasicMaterial({map:letters,color:0xe9e1c9,side:T.DoubleSide}));
    face.position.copy(at(.14,shaft,.050));face.rotation.y=turn;
  }
  signBoard(-3.62,-.47,'← 潮风小径','#315b62','#ecedf0',.15);
  signBoard(4.0,-.46,'山海长廊 →','#86523f','#ffe6c4',-.13);
  // Separating steps are coastal terraces, not collision disguises: from
  // the accessible rim you can look down to three tidal shelves below you.
  const ledge=[[-28.8,10.5],[-27.0,13.9],[-24.8,16.8],[-22.4,19.0],[-19.8,21.02]];
  for(let i=0;i<3;i++){
    const pts=ledge.map(([x,z])=>[x-.31-i*.51,z+.30+i*.52]);
    ribbon(pts,1.42,i===2?basalt:stone,-.27-i*.26,true,.17);
  }
  // Individual stone blocks mark the corners of each low landing.
  for(const [x,z] of [[-26.52,14.55],[-25.15,16.39],[-23.52,18.05],[-20.58,20.51],[13.5,24.06],[15.2,23.6],[17.2,22.41]]){
    part(disc,limestone,x,.185,z,.187,.377,.188);
    part(disc,bronze,x,.390,z,.181,.047,.182);
  }
  // On the east side a calm, long decorative channel catches the
  // light. Raised rim acts as a low edge, only 10 cm above the pavement.
  const poolWater=m(0x477e81,{metalness:.21,roughness:.21,emissive:0x315962,emissiveIntensity:.06});
  for(const [x,z,w,d,r] of [[15.07,10.35,1.31,3.13,-.30],[16.39,12.63,1.24,1.72,-.30]]){
    brick(basalt,x,.059,z,w+.18,.117,d+.18,r);
    brick(poolWater,x,.123,z,w,.023,d,r);
    for(const side of [-1,1]){
      brick(limestone,x+side*cos(r)*(w*.50+.028),.145,z-side*sin(r)*(w*.5+.028),.082,.054,d+.194,r);
      brick(limestone,x+side*sin(r)*(d*.50+.041),.145,z+side*cos(r)*(d*.5+.041),w+.09,.054,.083,r);
    }
  }
  // Distinct animated wind sleeves at the mouth of each walk: teal to
  // the sea, vermilion into the village. Real waving fabric surfaces.
  const flags=[],flagTeal=m(0x437887,{side:T.DoubleSide,roughness:.97});
  const flagRed=m(0x9f563c,{side:T.DoubleSide,roughness:.97});
  function flag(x,z,h,color,direction=-1){
    part(disc,basalt,x,.072,z,.164,.15,.164);
    pole(steel,[x,.045,z],[x,h,z],.032,lean);
    part(ico,brass,x,h+.05,z,.065,.066,.064);
    const geoF=new T.PlaneGeometry(1,.47,11,4),mat=color===0?flagTeal:flagRed;
    const model=mesh(geoF,mat);model.position.set(x,h-.47,z);model.rotation.y=direction*.19;
    flags.push({p:geoF.attributes.position,geometry:geoF,side:direction,phase:rng(0,TAU),base:geoF.attributes.position.array.slice()});
    model.frustumCulled=false;
  }
  flag(-5.85,1.78,2.73,0,-1);flag(6.42,1.37,2.70,1,1);
  flag(-15.44,4.44,2.51,0,-1);flag(17.93,.56,2.55,1,1);
  flag(-22.90,6.14,2.42,0,-1);flag(23.36,4.91,2.39,1,1);
  // Layered horizon islands use 3D radial profiles. Lower rock sides fall
  // under the sea, segmented slopes keep their silhouette from either coast.
  const ranges=[
    [-135,-191,55,28,21,0x6f8589],[-74,-209,55,24,28,0x708589],[-17,-199,38,24,17,0x728e92],
    [-120,-128,38,19,11,0x788b8d],[-151,-145,26,18,9,0x84969a],[-94,-159,41,26,17,0x6c8190],
    [-25,-153,22,14,8,0x728689],[22,-193,45,19,12,0x858e93],[77,-173,44,23,15,0x73868c],
    [123,-148,32,23,14,0x708688],[163,-133,25,16,16,0x617e84],[-163,-35,34,16,17,0x687f7e],
    [-148,52,42,19,19,0x5c7e7d],[-106,82,19,13,12,0x7e8c8a],[90,92,39,24,12,0x78928b],
    [147,39,26,18,21,0x657e7b],[154,-53,34,22,22,0x6c8782],
    [-55,-81,12,7.31,4.36,0x719177],[54,-67,13,7.52,5.14,0x6f927a],
    [-66,18,13,6.85,4.63,0x6e8c76],[58,8,11,6.89,3.29,0x78967c],[13,58,12,6.64,3.36,0x78967c],
    [-24,47,10,6.59,3.16,0x7e9d84]
  ];
  const distantPos=[],distantColors=[];
  for(const [x,z,w,d,h,color] of ranges){
    const f=insidePolygon(x,z,BASE_LAND.main);
    if(f)continue;
    const N=h>12?18:14,R=[1,.91,.71,.49,.26,.009];
    const angle=rng(-.13,TAU),ax=rng(-w*.17,w*.16),az=rng(-d*.21,d*.31);
    const samples=Array.from({length:N},()=>rng(.86,1.08));
    const bands=R.map((r,k)=>Array.from({length:N},(_,i)=>{
      const a=angle+i/N*TAU,b=.91+.108*cos(a*3.+.58)+.095*sin(a*5.+.2);
      const xx=x+(w*r*cos(a)+ax*k/R.length)*samples[i],zz=z+(d*r*sin(a)+az*k/R.length)*samples[i];
      const y=k===0?seaLevel-.3:k===R.length-1?h:seaLevel+(h-seaLevel)*Math.pow(k/(R.length-1),.83)*b;
      return [xx,y,zz];
    }));
    for(let j=1;j<bands.length;j++)for(let i=0;i<N;i++){
      const a=bands[j-1][i],b=bands[j-1][(i+1)%N],c=bands[j][(i+1)%N],d0=bands[j][i];
      distantPos.push(...a,...b,...c,...a,...c,...d0);
      paint.setHex(j===1?0x75877c:color).multiplyScalar(rng(.95,1.025));
      for(let k=0;k<6;k++)distantColors.push(paint.r,paint.g,paint.b);
    }
  }
  const outlyingIslands=mesh(geo(distantPos,null,null,distantColors),shader(`
    varying vec3 shade,wp;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      vec3 n=normalize(mat3(modelMatrix)*normal);
      float diffuse=max(0.,dot(n,normalize(vec3(-.54,.43,-.34))));
      shade=pow(color,vec3(.45455))*(.93+.12*diffuse);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }
  `,`
    varying vec3 shade,wp;
    uniform float high;
    void main(){
      float d=length(wp-cameraPosition);
      float m=smoothstep(34.,175.,d);
      float y=smoothstep(-1.,17.,wp.y);
      vec3 fg=mix(shade,vec3(.72,.733,.711),.15+.44*m);
      vec3 mist=mix(vec3(.793,.727,.667),vec3(.654,.699,.714),y);
      float depth=clamp(m*(.66+.27*(1.-y)),0.,.94);
      gl_FragColor=vec4(mix(fg,mist,depth*(1.-.49*high)),1.);
    }
  `,{vertexColors:true,side:T.DoubleSide,fog:false}));
  // Independent sailboats use lathe-like hull sections and generous triangular
  // gaff sails. Both sides read backlit at sunset, without any source imagery.
  const boats=[],hullMat=m(0x708e87,{roughness:.77}),deckMat=m(0xc7a27e),creamSail=m(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.94});
  function boat(x,z,s=1,heading=0,track=2.5){
    const p=new T.Group();p.position.set(x,seaLevel+.073,z);p.scale.setScalar(s);p.rotation.y=heading;root.add(p);
    const pts=[],idx=[],uv0=[];
    const profile=[[-1.58,.055],[-1.3,.34],[-.89,.55],[0,.67],[.86,.51],[1.42,.26],[1.71,.035]];
    for(let j=0;j<profile.length;j++){
      const [Z,r]=profile[j];
      for(let i=0;i<=13;i++){
        const a=(i/13)*Math.PI;
        pts.push(r*cos(a),.10-.29*sin(a)*Math.pow(r/.67,.33)+.075*abs(Z),Z);
        uv0.push(i/13,j/(profile.length-1));
        if(i&&j){const k=j*14+i;idx.push(k-15,k-14,k,k-15,k,k-1);}
      }
    }
    const hull=mesh(geo(pts,idx,uv0),hullMat,p);hullMat.side=T.DoubleSide;
    const top=profile.map(([z,r])=>[r,z]).concat(profile.slice().reverse().map(([z,r])=>[-r,z]));
    const deckPts=[],deckIdx=[];
    for(const [u,z] of top)deckPts.push(u,.103+.075*abs(z),z);
    for(let i=2;i<top.length;i++)deckIdx.push(0,i,i-1);
    deckMat.side=T.DoubleSide;mesh(geo(deckPts,deckIdx),deckMat,p);
    pole(timber,[.0,.06,.243],[0,2.82,.243],.047,lean,null,.05,p);
    pole(iron,[.008,.392,.241],[.214,.431,-1.26],.022,cyl,null,.022,p);
    pole(iron,[.0,2.75,.243],[0,.285,1.49],.009,cyl,null,.009,p);
    const xs=[],uv=[],ii=[],cl=[];
    for(const [i,args] of [[0,1,.39,.265,2.56],[-.034,-1,.365,-.634,1.89]].entries()){
      const [off,_side,bottom,_reach,top]=args,N=10,H=8;
      const from=xs.length/3;
      for(let j=0;j<=H;j++)for(let k=0;k<=N;k++){
        const b=j/H,a=k/N,r=1-b*.94;
        const w=(i===0?-1.41:1.17)*r;
        const z=.22+w*a+off,y=bottom+(top-bottom)*b-.08*a*r;
        const x=off+.215*sin(a*Math.PI)*sin(b*Math.PI*.84)*r;
        xs.push(x,y,z);uv.push(a,b);
        paint.setHex((j+i)%3===0?0xe1cdc0:0xf3e5c9).multiplyScalar(.924+.064*a+.03*b);
        cl.push(paint.r,paint.g,paint.b);
        if(j&&k){const I=from+j*(N+1)+k;ii.push(I-N-2,I-N-1,I,I-N-2,I,I-1);}
      }
    }
    mesh(geo(xs,ii,uv,cl),creamSail,p);
    brick(bronze,0,.228,-.72,.31,.148,.372,0,null,p);
    part(disc,emission,0,.251,.943,.059,.075,.059,0,null,p);
    boats.push({p,x,z,heading,track,phase:rng(0,TAU)});
  }
  boat(-39.5,3.21,1.23,.98,2.34);
  boat(-33.07,18.10,.70,-.89,2.14);
  boat(40.12,8.42,1.06,2.68,2.42);
  boat(24.72,29.64,.86,.63,2.75);
  boat(-33.75,-26.28,.87,.57,2.86);
  boat(18.53,-47.0,.70,.23,2.08);
  // Above the beach: small swifts on a long loop, not a particle storm.
  const flier=11,wingPos=new Float32Array(flier*18),wingGeo=new T.BufferGeometry();
  const wings=new T.BufferAttribute(wingPos,3);
  wingGeo.setAttribute('position',wings);
  const flock=mesh(wingGeo,new T.MeshBasicMaterial({color:0x3e565d,side:T.DoubleSide}));
  flock.frustumCulled=false;
  const markerGeometry=new T.BufferGeometry();
  markerGeometry.setAttribute('position',new T.Float32BufferAttribute(glimmers,3));
  const light=new T.Points(markerGeometry,shader(`
    varying float f;
    uniform float high;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(286./max(1.,-eye.z),2.,23.)*(1.-.45*high);
      f=smoothstep(2.5,4.2,-eye.z)*(1.-.65*high);
    }`,`
    varying float f;
    void main(){
      float d=length(gl_PointCoord-vec2(.5));
      gl_FragColor=vec4(.94,.66,.343,f*.49*pow(max(0.,1.-2.*d),1.8));
    }`,{depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  root.add(light);light.frustumCulled=false;
  flush();
  // One mesh per material and district for static inlaid ground. Animated
  // waves/flags, point lights and spatially culled instanced props are untouched.
  const grouped=new Map();
  for(const ob of [...root.children]){
    if(!ob.isMesh||ob.isInstancedMesh||!ob.material.isMeshStandardMaterial||ob.material.transparent||
       ob.material.vertexColors||flags.some(f=>f.geometry===ob.geometry))continue;
    const g=ob.geometry;g.computeBoundingSphere();
    const center=g.boundingSphere.center;
    const k=ob.material.uuid+':'+Math.floor((center.x+25)/40)+':'+Math.floor((center.z+5)/44);
    if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(ob);
  }
  for(const items of grouped.values()){
    if(items.length<2)continue;
    let n=0;const P=[],N=[],U=[],I=[];
    for(const ob of items){
      ob.updateMatrix();
      const g=ob.geometry.clone().applyMatrix4(ob.matrix),a=g.attributes;
      P.push(...a.position.array);N.push(...a.normal.array);
      if(a.uv)U.push(...a.uv.array);
      else for(let k=0;k<a.position.count;k++)U.push(0,0);
      if(g.index)for(const i of g.index.array)I.push(i+n);
      else for(let i=0;i<a.position.count;i++)I.push(i+n);
      n+=a.position.count;root.remove(ob);ob.geometry.dispose();g.dispose();
    }
    const merged=geo(P,I,U);
    merged.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    mesh(merged,items[0].material);
  }
  // Five cheap scene uniforms and a few transforms; no postprocessing stack.
  let lastFlagFrame=-1;
  function update(time,cam,reduced=false){
    const t=reduced?0:time;
    uniforms.clock.value=t;
    uniforms.high.value=sat(((cam?.position.y??4)-20)/55);
    outlyingIslands.visible=uniforms.high.value<.82;
    for(const {p,x,z,heading,track,phase} of boats){
      const delta=sin(phase+t*.09)*track;
      p.position.x=x+cos(heading)*delta;
      p.position.z=z-sin(heading)*delta*.66;
      p.position.y=seaLevel+.073+sin(t*.88+phase)*.058;
      p.rotation.z=sin(t*.77+phase)*.073;
      p.rotation.x=cos(t*.63+phase)*.030;
      p.rotation.y=heading+sin(phase+t*.16)*.061;
    }
    const frame=Math.floor(t*18);
    if(frame!==lastFlagFrame){
      lastFlagFrame=frame;
      for(const {p,base,side,phase,geometry} of flags){
        for(let i=0;i<p.count;i++){
          const x=base[i*3],y=base[i*3+1],a=x+.5;
          p.setXYZ(i,side*(a+.031*sin(a*13-phase-t*3)*a),y-.11*a+.103*sin(x*8-phase-t*3)*a,.13*sin(x*9-phase-t*3.8)*a);
        }
        p.needsUpdate=true;geometry.computeVertexNormals();
      }
    }
    let mark=0;
    for(let i=0;i<flier;i++){
      const f=t*.136+i*.026,x=-26+18*sin(f)+((i%2)?i*.55:-i*.55),z=-52-i*.73+12*cos(f);
      const y=7.57+i*.23+sin(i*.9+t*.78)*.41,b=sin(t*4.1+i*.82)*.149;
      for(const s of [-1,1]){
        wings.setXYZ(mark++,x,y,z);wings.setXYZ(mark++,x+s*.39,y+.02+b,z+.151);
        wings.setXYZ(mark++,x+s*.117,y+.015+b*.4,z+.212);
      }
    }
    wings.needsUpdate=true;
  }
  update(0,null,true);
  return {update};
}

