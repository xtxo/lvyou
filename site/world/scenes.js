import * as T from '../assets/three.module.min.js';

const box = new T.BoxGeometry(1,1,1);
const sphere = new T.IcosahedronGeometry(1,1);
const cyl = new T.CylinderGeometry(1,1,1,12);
const cone = new T.ConeGeometry(1,1,11);
const m = (color,roughness=.65,metalness=.02)=>new T.MeshStandardMaterial({color,roughness,metalness});
const l = (color)=>new T.MeshBasicMaterial({color});
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function solid(g,ge,mat,x,y,z,sx,sy,sz){
  const o=new T.Mesh(ge,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;
}
const cube=(g,mat,x,y,z,sx,sy,sz)=>solid(g,box,mat,x,y,z,sx,sy,sz);
const bell=(g,mat,x,y,z,sx,sy,sz)=>solid(g,cyl,mat,x,y,z,sx,sy,sz);
function beam(g,mat,start,end,width){
  const d=end.clone().sub(start);
  const o=solid(g,cyl,mat,...start.clone().add(end).multiplyScalar(.5).toArray(),width,d.length(),width);
  o.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());return o;
}
function random(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}}
function tube(g,mat,points,width,segments=28,sides=7){
  const path=new T.CatmullRomCurve3(points);
  return solid(g,new T.TubeGeometry(path,segments,width,sides,false),mat,0,0,0,1,1,1);
}
function polygon(g,points,mat,x,y,z,depth){
  const shape=new T.Shape();points.forEach(([a,b],i)=>i?shape.lineTo(a,-b):shape.moveTo(a,-b));shape.closePath();
  const mesh=solid(g,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.065,bevelThickness:.055,bevelSegments:1,curveSegments:5}),mat,x,y,z,1,1,1);
  mesh.rotation.x=-Math.PI/2;return mesh;
}
function lamps(g,ge,mat,arr){
  if(!arr.length)return;
  const o=new T.InstancedMesh(ge,mat,arr.length);
  const t=new T.Object3D();
  for(let i=0;i<arr.length;i++){
    const [x,y,z,a,b,c,r=0]=arr[i];t.position.set(x,y,z);t.scale.set(a,b,c);t.rotation.y=r;t.updateMatrix();o.setMatrixAt(i,t.matrix);
  }
  g.add(o);
}
const groundShape=[[-6.9,-2.2],[-6.2,-3.5],[-4.5,-4.1],[-3,-3.97],[-1.7,-4.46],[1.4,-4.5],[2.57,-4.28],[4.95,-3.63],[6.47,-2.58],[6.6,-1.03],[7.12,.49],[6.75,2.82],[5.35,3.73],[3.65,4.11],[1.94,4.65],[-.66,4.58],[-2.12,4.28],[-4.45,3.9],[-6.34,2.98],[-6.95,1.35]];
function pedestal(g,looks){
  const base=new T.Group();g.add(base);
  for(const [i,scale,offset] of [[0,.91,-.77],[1,.965,-.59],[2,1,-.41],[3,.99,-.24]]){
    polygon(base,groundShape.map(([x,z])=>[x*scale,z*scale]),looks[i],0,offset,0,.135);
  }
}
function lineRibbon(g,points,w,mat,y=.06){
  const c=new T.CatmullRomCurve3(points.map(([x,z])=>vec(x,y,z)));
  const ps=c.getPoints(96),verts=[],inds=[];
  for(let i=0;i<ps.length;i++){
    const p=ps[i], d=ps[Math.min(i+1,96)].clone().sub(ps[Math.max(i-1,0)]).normalize();
    for(const sign of [-1,1]){verts.push(p.x+d.z*w*sign,y,p.z-d.x*w*sign);}
    if(i>0)inds.push(2*i-2,2*i,2*i-1,2*i,2*i+1,2*i-1);
  }
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(verts,3));b.setIndex(inds);b.computeVertexNormals();mat.side=T.DoubleSide;g.add(new T.Mesh(b,mat));return c;
}
function trees(g,items,leafM,trunkM,rng){
  const trunks=[], groups=leafM.map(()=>[]);
  items.forEach(([x,z,t],i)=>{
    trunks.push([x,t*.28,z,t*.08,t*.55,t*.08]);
    for(let j=0;j<4;j++){const a=j*1.71+i;const r=j===3?0:t*.23;groups[(i+j)%leafM.length].push([x+Math.cos(a)*r,t*(.65+.095*j),z+Math.sin(a)*r,t*(.27+rng()*.13),t*(.31+rng()*.11),t*(.28+rng()*.11),a]);}
  });
  lamps(g,cyl,trunkM,trunks);groups.forEach((xs,i)=>lamps(g,sphere,leafM[i],xs));
}
export function city(){
  const g=new T.Group(), rng=random(6503);
  const blue=m('#16363b'), jade=m('#315753'), cyan=m('#27565e',.33,.25), edge=m('#769b94'), black=m('#122329'), sidewalks=m('#3b544c'), concrete=m('#d3c6a0'), stone=m('#70877b'), warm=l('#f6bf72'), cool=l('#9acfc2'), dim=l('#47767b'), darkGold=m('#846047');
  pedestal(g,[m('#121f24'),m('#274646'),m('#527262'),m('#233f3e')]);
  const river=[[-6.75,-2.25],[-5.6,-2.2],[-4.1,-1.7],[-2.7,-.8],[-1.25,-.36],[.55,-.62],[2.42,-.51],[3.85,.42],[4.93,1.7],[6.5,2.66]];
  const rmat=new T.ShaderMaterial({side:T.DoubleSide, uniforms:{time:{value:0}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float time;varying vec3 p;void main(){
    float waves=pow(max(0.,sin(p.z*64.+sin(p.x*18.)+time*.9)),15.);
    float glow=pow(max(0., 1.-abs(p.x+.85)*.16),2.);
    float veins=pow(max(0.,sin(p.x*14.+p.z*7.)),19.);
    vec3 dark=vec3(.035,.14,.16); vec3 light=vec3(.63,.39,.18);
    gl_FragColor=vec4(mix(dark,light,glow*.57)+waves*(.03+glow*.1)+veins*.10,1.);
    }`});
  lineRibbon(g,river,.76,m('#88917a'),-.018);
  lineRibbon(g,river,.70,rmat,.004);
  const lanes=[[[-5.5,2.1],[-2.5,2.75],[.1,2.5],[2.15,2.85],[4.1,3.25]],[[-5.3,-3.18],[-2.9,-2.9],[-.5,-2.56],[2.43,-2.65],[5.4,-1.7]]];
  for(const road of lanes){lineRibbon(g,road,.245,sidewalks,.017);lineRibbon(g,road,.167,black,.029);}
  const ws=[[],[],[]], litStreets=[];
  function tower(x,z,w,d,h,type){
    const mat=[blue,jade,cyan,black][type%4], levels=Math.max(3,Math.floor(h/.163));
    cube(g,black,x,.095,z,w*1.19,.18,d*1.12);
    cube(g,mat,x,h/2+.08,z,w,h,d);
    cube(g,edge,x,h+.084,z,w*1.05,.048,d*1.04);
    if(h>2){cube(g,blue,x,h+.154,z,w*.65,.15,d*.74);if(rng()>.4){bell(g,concrete,x,h+.34,z,.013,.34,.013);solid(g,sphere,warm,x,h+.51,z,.032,.032,.032);}}
    const xCount=Math.floor(w/.16), zCount=Math.floor(d/.16);
    for(let i=0;i<levels;i++){
      const y=.18+(h-.23)*i/levels;
      for(const sn of [-1,1]){
        for(let a=0;a<xCount;a++){const p=rng();ws[p>.87?0:p>.52?1:2].push([x+(a+.5-xCount/2)*w/Math.max(1,xCount),y,z+sn*(d/2+.003),Math.min(.085,w*.3),.035,.012]);}
        for(let a=0;a<zCount;a++){const p=rng();ws[p>.87?0:p>.52?1:2].push([x+sn*(w/2+.003),y,z+(a+.5-zCount/2)*d/Math.max(1,zCount),.012,.036,Math.min(.087,d*.3)]);}
      }
    }
  }
  [[-4,-2.63,.67,.55,1.38],[-3.48,-3.10,.43,.5,1.7],[-2.75,-2.40,.62,.59,2.32],[-2,-3.05,.70,.55,3.05],[-1.14,-2.13,.57,.64,2.0],[-.93,-3.46,.82,.65,3.86],[.04,-2.44,.73,.64,3.15],[.46,-3.63,.78,.68,4.39],[1.43,-3.11,.55,.59,3.1],[2.25,-3.68,.55,.45,2.28],[2.4,-2.48,.79,.66,2.78],[3.52,-2.88,.68,.63,2.03],[4.26,-2.39,.49,.55,1.72],[-4.9,1.35,.55,.42,.91],[-4.12,.96,.62,.42,1.15],[-3.36,1.43,.57,.54,1.43],[-2.57,1.13,.52,.51,1.83],[2.1,1.61,.61,.46,1.15],[2.96,2.22,.66,.53,1.38],[3.76,2.56,.45,.4,.89],[4.54,3.02,.62,.55,.77]].forEach((a,i)=>tower(...a,i));
  for(let i=0;i<35;i++){
    const x=-5.4+(i%12)*.8+(rng()-.5)*.25,z=3.15+Math.floor(i/12)*.35+(rng()-.5)*.3;
    if(Math.abs(x)>5.5&&z>3.45)continue;
    const w=.16+rng()*.22,d=.17+rng()*.17,h=.16+rng()*.48;
    cube(g,[jade,black,darkGold][i%3],x,h/2,z,w,h,d);
    cube(g,stone,x,h+.01,z,w*1.08,.027,d*1.07);
    ws[0].push([x,h*.72,z+d/2+.01,w*.55,.036,.012]);
  }
  lamps(g,box,warm,ws[0]);lamps(g,box,cool,ws[1]);lamps(g,box,dim,ws[2]);
  for(const [side,offset] of [[1,.34],[-1,-.34]]){
    const deck=[];
    const arc=[];
    for(let i=0;i<=24;i++){
      const q=i/24,x=-.85+(q-.5)*.94+offset,z=-1.94+q*3.46;
      const y=.20+.19*Math.sin(q*Math.PI);
      deck.push(vec(x,y,z));arc.push(vec(x,y+1.36*Math.sin(Math.PI*q),z));
      if(i%3===0&&i>0&&i<24)beam(g,concrete,deck[i],arc[i],.015);
    }
    tube(g,concrete,arc,.035,34,7);tube(g,concrete,deck,.047,34,7);
  }
  const road=[];
  for(let i=0;i<=24;i++){const q=i/24;road.push(vec(-.85+(q-.5)*.94,.18+.19*Math.sin(q*Math.PI),-1.94+q*3.46));}
  const bridge=tube(g,black,road,.037,28,7);
  const dx=.94,dz=3.46;
  for(let i=0;i<=19;i++){
    const q=i/19;const x=-.85+(q-.5)*dx,z=-1.94+q*dz;
    const o=cube(g,black,x,.15+.19*Math.sin(q*Math.PI),z,.64,.06,.2);o.rotation.y=Math.atan2(dx,dz);
  }
  const beacon=solid(g,sphere,warm,0,0,0,.066,.052,.065);
  const bead=solid(g,sphere,l('#ffe8b1'),0,0,0,.085,.03,.045);
  for(let i=0;i<29;i++){
    const x=-5.7+i*.394,z=i%2?3.9:2.52;
    if(Math.abs(x)>5.4&&z>3.1)continue;
    litStreets.push([x,.13,z,.05,.04,.045]);
  }
  lamps(g,box,warm,litStreets);
  const ts=[];
  for(let i=0;i<65;i++){const x=-5.9+rng()*11.9,z=(i%3===0?-1:1)*(2.45+rng()*1.5);if(z<0&&x>-4.8&&x<4.8)continue;if(z>3.82&&Math.abs(x)>4.7)continue;ts.push([x,z,.25+rng()*.22]);}
  trees(g,ts,[m('#1b4c40'),m('#2b634d'),m('#3b6554'),m('#5b7359')],black,rng);
  for(let i=0;i<6;i++){
    const x=-4.9+i*.58,z=-3.33+Math.cos(i)*.25;const o=solid(g,cone,m('#294f4b'),x,.16+i*.045,z,.64,.48+i*.12,.61);o.rotation.y=i;
  }
  return {g,point:vec(-.86,.7,.06),tick(t){rmat.uniforms.time.value=t;const q=(t*.12+.17)%1;const p=bridge.geometry.parameters.path.getPointAt(q);beacon.position.copy(p);beacon.position.y+=.095;bead.position.set(p.x+.11,p.y+.06,p.z-.05)}};
}
function arch(g,material,x,z,width,rise,thick,y0,partial=15){
  const center=y0+rise;
  for(let j=0;j<partial;j++){
    const a=(j+.5)*Math.PI/15;
    const bx=x+Math.cos(a)*width,b=center+Math.sin(a)*width;
    const o=cube(g,material[(j+1)%material.length],bx,b,z,thick,width*.211,.56);o.rotation.z=a;
  }
}
export function ruins(){
  const g=new T.Group(),rng=random(1712);
  const earth=m('#55584e'), gravel=m('#948276'), ivory=m('#d3bb99'), sand=m('#b79e84'), milk=m('#e3c6a4'), shadow=m('#796b61'), trim=m('#ead0a7'), bronze=m('#68564d'), moss=m('#565b4f');
  pedestal(g,[m('#2d2529'),m('#4e4141'),m('#82705c'),earth]);
  const upper=[[-5.65,-2.08],[-3.8,-2.95],[-1.3,-3.24],[1.5,-3.1],[3.2,-2.77],[5.0,-2.22],[5.5,-.5],[4.53,2.39],[2.95,2.93],[.7,3.06],[-1.5,2.85],[-3.4,2.64],[-5.08,1.67]];
  polygon(g,upper,gravel,0,-.1,0,.075);
  for(let i=0;i<4;i++)cube(g,[shadow,sand,gravel,ivory][i],0,.03+i*.072,-.65,8.55-i*.54,.073,2.76-i*.31);
  const floorY=.30, front=-.77;
  const mats=[ivory,sand,milk,ivory,milk];
  function pillar(x,z,h,n=1){
    cube(g,shadow,x,floorY+.09,z,.81,.18,.76);
    cube(g,sand,x,floorY+.22,z,.72,.12,.69);
    cube(g,milk,x,floorY+.31,z,.58,.073,.58);
    const pole=bell(g,sand,x,floorY+.35+h/2,z,.257,h,.257);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      bell(g,i%2?ivory:milk,x+Math.cos(a)*.241,floorY+.35+h/2,z+Math.sin(a)*.241,.04,h*.96,.04);
    }
    const y=floorY+.35+h;
    if(n){bell(g,trim,x,y,z,.35,.12,.35);cube(g,milk,x,y+.096,z,.69,.12,.64);cube(g,shadow,x,y+.174,z,.68,.05,.63);}
    return pole;
  }
  for(const [x,h] of [[-3.55,1.67],[-2.61,2.13],[-1.33,2.73],[1.33,2.73],[2.59,1.98],[3.57,1.39]])pillar(x,front,h);
  cube(g,gravel,0,3.17,front,3.20,.11,.71);
  // Build the middle arch in individually cut voussoirs, leaving its opening clear.
  g.children[g.children.length-1].visible=false;
  arch(g,mats,0,front,1.28,2.42,.35,.30,15);
  arch(g,mats,-2.05,front+.06,.59,1.94,.22,.30,15);
  arch(g,mats,2.05,front+.06,.59,1.95,.22,.30,10);
  cube(g,sand,0,4.10,front,1.22,.17,.65);
  cube(g,trim,0,4.22,front,1.43,.085,.68);
  const rosette=new T.Group();rosette.position.set(0,4.45,front+.31);g.add(rosette);
  solid(rosette,new T.TorusGeometry(.17,.031,7,24),trim,0,0,0,1,1,1);
  solid(rosette,sphere,sand,0,0,0,.10,.10,.07);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const leaf=solid(rosette,sphere,milk,Math.sin(a)*.22,Math.cos(a)*.22,.03,.04,.10,.037);leaf.rotation.z=-a;}
  for(const [x,z,h] of [[-3.1,-2.38,1.78],[-1.95,-2.37,.86],[1.84,-2.37,1.91],[3.15,-2.27,1.12],[-4.25,-.94,.53],[4.05,-.62,.62]])pillar(x,z,h,false);
  for(let i=0;i<48;i++){
    const x=(rng()-.5)*10,z=.85+rng()*2.1;if(Math.abs(x)<1.45&&rng()>.15)continue;
    const s=.09+rng()*.34;
    const o=cube(g,mats[i%5],x,s*.19,z,s*(1+rng()),s*.68,s*(.7+rng()));o.rotation.y=rng()*Math.PI;o.rotation.z=(rng()-.5)*.6;
  }
  for(const [x,z,a] of [[-2.35,1.62,1.05],[2.46,2.06,-.81],[3.9,1.2,.91]]){
    const base=vec(x,.25,z),end=vec(x+Math.cos(a)*1.29,.25,z+Math.sin(a)*1.29);
    beam(g,ivory,base,end,.22);for(let j=0;j<5;j++){const q=j*.038;beam(g,sand,base.clone().lerp(end,q),base.clone().lerp(end,q+.02),.245);}
  }
  const pool=[[-1.21,-.28],[-.75,-.6],[.75,-.6],[1.21,-.28],[1.21,.28],[.75,.60],[-.75,.60],[-1.21,.28]];
  polygon(g,pool,trim,0,.023,2.60,.08);
  polygon(g,pool.map(p=>p.map(v=>v*.90)),m('#61787a',.31,.4),0,.115,2.60,.01);
  const grove=[[-5,-2.3,1.25],[-4.2,-2.57,.95],[-3.8,-3.03,1.65],[4.35,-2.06,1.58],[5.1,-1.74,1.17],[4.75,.08,.82],[-4.86,.54,1.02],[-5.14,1.02,.75],[5.42,1.37,.66],[3.62,-3.08,1.00]];
  trees(g,grove,[m('#bc513c'),m('#ce7445'),m('#e29c5b'),m('#a54e3a'),m('#8f473b'),m('#d68455')],bronze,rng);
  const gold=[];
  for(let i=0;i<90;i++){
    const x=-5.6+rng()*11.2,z=-2.85+rng()*5.5;if(Math.abs(x)<1.45)continue;
    gold.push([x,.012,z,.04+rng()*.05,.008,.06,rng()*6.3]);
  }
  lamps(g,box,moss,gold);
  return {g,point:vec(0,2.53,front),tick(){}};
}
