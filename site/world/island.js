import * as T from '../assets/three.module.min.js';
import {city,ruins} from './scenes.js';
import {createTianmen} from './tianmen.js';
const tau=Math.PI*2, v=(...p)=>new T.Vector3(...p);
const box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1),rock=new T.DodecahedronGeometry(1),pole=new T.CylinderGeometry(1,1,1,12),tip=new T.ConeGeometry(1,1,9);
const mats=new Map();
function mesh(parent,geo,color,x,y,z,w,h,d,lit=false){
  const key=color+':'+lit;
  if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
  const o=new T.Mesh(geo,mats.get(key));parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
// Repeated static pieces share one draw call per geometry / material pair.
export function batch(g){
  g.updateWorldMatrix(true,true);
  const batches=new Map(),inv=g.matrixWorld.clone().invert();
  g.traverseVisible(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.children.length||o.geometry.type==='TubeGeometry')return;
    const key=o.geometry.id+':'+o.material.id;
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(o);
  });
  batches.forEach(items=>{
    if(items.length<3)return;
    const {geometry,material}=items[0];
    const m=new T.InstancedMesh(geometry,material,items.length);
    items.forEach((o,i)=>{m.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));o.removeFromParent()});
    g.add(m);
  });
}
// Ground the miniatures in the sea with one soft pooled shadow per island.
function shade(scene,paths,piers){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');
  if(!c)return;
  const fill=c.createRadialGradient(64,64,0,64,64,64);
  fill.addColorStop(0,'#022332ee');fill.addColorStop(.66,'#022332a2');fill.addColorStop(1,'#02233200');
  c.fillStyle=fill;c.fillRect(0,0,128,128);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const quad=new T.PlaneGeometry(1,1);quad.rotateX(-Math.PI/2);
  const instances=new T.InstancedMesh(quad,mat,paths.length+piers.length);
  const pivot=new T.Object3D();
  let i=0;
  for(const p of [...paths,...piers]){
    const x=p.id==='song'?6.6:p.radius?p.radius*1.6:10;
    const z=p.id==='song'?6.6:p.radius?p.radius*1.6:7.25;
    pivot.position.copy(p.pos||p.end);pivot.position.y=-.687;
    pivot.scale.set(2*x,1,2*z);pivot.rotation.y=p.yaw||0;pivot.updateMatrix();
    instances.setMatrixAt(i++,pivot.matrix);
  }
  scene.add(instances);
}

// Thin birds cross the western light. All wings share a single draw call.
function swifts(scene){
  const wing=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(7*18),3);
  wing.setAttribute('position',pos);
  const flock=new T.Mesh(wing,new T.MeshBasicMaterial({color:'#3a434d',side:T.DoubleSide}));
  flock.frustumCulled=false;
  scene.add(flock);
  return t=>{
    let k=0;
    for(let i=0;i<7;i++){
      const x=(i%2?-1:1)*i*.73+Math.sin(t*.108)*6-20;
      const y=10.46+i*.18+Math.cos(t*.6+i)*.3,z=-44-i*1.1;
      const rise=.31*Math.sin(t*4.6+i*2.6);
      for(const sign of [-1,1]){
        pos.setXYZ(k++,x,y,z);
        pos.setXYZ(k++,x+sign*.62,y+.16+rise,z-.23);
        pos.setXYZ(k++,x+.17*sign,y+.13+rise*.46,z-.28);
      }
    }
    pos.needsUpdate=true;
  };
}

// A small stand-alone moon gate suggests the Song district, without fetching
// its JS, textures or scene. The travel link is a regular document navigation.
export function moonGate(scene,p){
  const root=group(scene,p.end.x,0,p.end.z);root.rotation.y=p.yaw;
  const cinnabar='#ad351e',tile='#18545a',gold='#ffd28b';
  const foot=new T.CylinderGeometry(4.23,4,1,32);
  mesh(root,foot,'#4a6159',0,-.56,-.91,1,1,1);
  mesh(root,foot,'#b78146',0,-.13,-.91,1,.11,1);
  for(const sign of [-1,1]){
    const x=2.22*sign;
    mesh(root,box,'#786c57',x,.2,0,.74,.54,.74);
    mesh(root,pole,cinnabar,x,2.28,0,.21,4.14,.21);
    for(const h of [.52,3.5,4.05])mesh(root,pole,gold,x,h,0,.274,.12,.274);
    for(const dx of [2.93,1.73]){
      const z=dx<2?.47:0;
      mesh(root,pole,cinnabar,dx*sign,3.65,z,.018,.79,.018);
      mesh(root,ball,'#ff692a',dx*sign,3.27,z,.239,.35,.239,true);
      mesh(root,pole,gold,dx*sign,3.24,z,.246,.05,.246,true);
      mesh(root,pole,gold,dx*sign,2.91,z,.053,.24,.053,true);
    }
    for(let n=0;n<7;n++){
      const a=n*1.45,u=(2.98+.56*Math.sin(a))*sign,z=-1.57+Math.cos(a)*1.68;
      mesh(root,rock,'#657353',u,.04,z,.59,.59,.61);
      mesh(root,ball,n%2?'#bb4b26':'#eb7b27',u,.81+n*.11,z,.61,.7,.65);
    }
    mesh(root,pole,'#643b29',3.48*sign,1.11,-1.38,.12,2.31,.13);
    for(let n=0;n<8;n++){
      const a=n*tau/8;
      mesh(root,rock,['#cc4e26','#e97423','#ffb34c'][n%3],(3.47+.65*Math.sin(a))*sign,2.45+.39*Math.cos(n*2),-1.39+.64*Math.cos(a),.78,.81,.69);
    }
  }
  for(const [y,w,h,c] of [[3.93,4.73,.33,cinnabar],[4.1,6.28,.13,gold],[4.21,6.4,.13,cinnabar],[4.57,3.08,.64,'#bc4725']]){
    mesh(root,box,c,0,y,0,w,h,1.32);
  }
  // Lettering is drawn on the lintel, not laid over the browser viewport.
  const panel=document.createElement('canvas');panel.width=768;panel.height=144;
  const ctx=panel.getContext('2d');
  if(ctx){
    ctx.fillStyle='#702412';ctx.fillRect(0,0,768,144);
    ctx.strokeStyle='#f8c364';ctx.lineWidth=4;ctx.strokeRect(6,6,756,132);
    ctx.strokeRect(14,14,740,116);
    ctx.font='bold 92px "Songti SC","STSong","SimSun",serif';
    ctx.fillStyle='#ffe8b2';ctx.textBaseline='middle';ctx.textAlign='center';
    for(const [i,letter] of [...'东京汴梁'].entries())ctx.fillText(letter,183+i*134,76);
    for(const x of [63,705]){ctx.beginPath();ctx.arc(x,72,8,0,tau);ctx.fill()}
    const ink=new T.CanvasTexture(panel);ink.colorSpace=T.SRGBColorSpace;
    const words=new T.Mesh(new T.PlaneGeometry(3.04,.569),new T.MeshBasicMaterial({map:ink}));
    words.position.set(0,4.573,.666);root.add(words);
  }
  // Swept tiled roofs. The two halves share the ridge, the tips turn upward.
  function canopy(y,w,d,scale){
    const geo=new T.BufferGeometry(),verts=[];
    for(const sign of [-1,1]){
      for(let i=0;i<16;i++){
        const pair=(j,s)=>{const f=j/8-1;return [w*f*(1-.46*s),y+scale*(.48*f**4*(1-s)+.74*s*s),sign*d*(1-s)]};
        for(let k=0;k<4;k++){
          const a=pair(i,k/4),b=pair(i+1,k/4),c=pair(i+1,(k+1)/4),e=pair(i,(k+1)/4);
          verts.push(...a,...b,...c,...c,...e,...a);
        }
        const a=pair(i,0),b=pair(i+1,0);
        mesh(root,box,gold,(a[0]+b[0])*.5,(a[1]+b[1])*.5,sign*d,Math.hypot(b[0]-a[0],b[1]-a[1])+.01,.075,.07).rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
    const roof=mesh(root,geo,tile,0,0,0,1,1,1);
    roof.material.side=T.DoubleSide;
    mesh(root,box,tile,0,y+.76*scale,0,w*1.2,.16,.21);
    for(const s of [-1,1])mesh(root,ball,gold,s*w*.6,y+.92*scale,0,.096,.16,.096);
  }
  canopy(4.26,3.7,1.28,1);canopy(4.95,2.27,.97,.83);
  const ring=(size,stroke,c)=>{
    const o=mesh(root,new T.TorusGeometry(size,stroke,8,64),c,0,1.81,.01,1,1,1,true);return o;
  };
  ring(1.98,.08,'#ff942e');ring(1.85,.032,'#ffe9a7');
  const veil=new T.Mesh(new T.CircleGeometry(1.95,64),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{time:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float time;
    void main(){
      vec2 a=v+vec2(.06,-.12);float r=length(a);
      vec3 c=mix(vec3(1.,.55,.21),vec3(.99,.86,.52),1.-smoothstep(.0,.95,r));
      c=mix(c,vec3(1.,.98,.8),1.-smoothstep(.27,.275,r));
      for(int i=0;i<3;i++){
        float k=float(i),x=v.x*(2.+k)+k*5.+time*.09*(1.+k);
        float y=.14*sin(2.2*x)+.082*sin(4.*x)+.14*cos(x)-.14-k*.24;
        c=mix(c,mix(vec3(.81,.33,.15),vec3(.14,.22,.26),k*.46),1.-smoothstep(y-.006,y+.006,v.y));
      }
      c+=vec3(.42,.38,.22)*pow(length(v),14.);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  root.add(veil);veil.position.set(0,1.81,-.012);
  batch(root);
  return t=>{veil.material.uniforms.time.value=t};
}

export function landscape(scene,{hub,piazzas,edges,places:paths,nearest}){
  // A painted horizon is cheaper and more readable than models of distant
  // mountains competing with the four silhouettes. Keep the sun unclipped.
  const sky=new T.Mesh(new T.SphereGeometry(370,48,24),new T.ShaderMaterial({
    uniforms:{drift:{value:0}},side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p; uniform float drift;
    void main(){
      vec3 n=normalize(p);float y=n.y;
      vec3 color=mix(vec3(1.,.81,.60),vec3(.94,.60,.52),smoothstep(-.02,.12,y));
      color=mix(color,vec3(.21,.40,.57),smoothstep(.07,.36,y));
      color=mix(color,vec3(.04,.09,.21),smoothstep(.32,.69,y));
      float d=length(n-normalize(vec3(-.34,.112,-1.)));
      if(y<.4){
        float a=atan(n.x,-n.z+0.00001);
        float x=a+drift*.003;
        float veil=sin(y*145.+2.*sin(x*19.))+sin(y*76.+sin(x*7.))+sin(y*23.-x*24.);
        color+=vec3(.12,.14,.105)*smoothstep(.1,2.35,veil)*(1.-smoothstep(.13,.35,y));
        color+=vec3(.32,.23,.12)*exp(-d*6.);
        color=mix(color,vec3(1.,.985,.82),1.-smoothstep(.066,.067,d));
        if(y<.15){
          float farH=.075+.029*sin(11.*a-.3)+.013*sin(29.*a)+.014*sin(57.*a+.1)+.004*cos(143.*a);
          float nearH=.029+.025*cos(17.*a)+.014*sin(39.*a)+.003*cos(91.*a);
          float valley=smoothstep(.025,.17,abs(a+.33));
          farH*=.15+.85*valley;nearH*=.09+.91*valley;
          color=mix(color,mix(vec3(.93,.75,.60),vec3(.53,.47,.54),smoothstep(-.012,.16,y)),.92*(1.-smoothstep(farH,farH+.001,y)));
          color=mix(color,mix(vec3(.88,.70,.55),vec3(.32,.42,.51),smoothstep(-.03,.108,y)),1.-smoothstep(nearH,nearH+.001,y));
          color+=vec3(.14,.085,.026)*exp(-d*9.);
        }
      }
      gl_FragColor=vec4(color,1.);}`
  }));scene.add(sky);
  const sea=new T.Mesh(new T.PlaneGeometry(330,330),new T.ShaderMaterial({
    uniforms:{u:{value:0}},
    vertexShader:`varying vec3 p;void main(){vec4 a=modelMatrix*vec4(position,1.);p=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
    fragmentShader:`varying vec3 p; uniform float u;
    void main(){vec3 eye=p-cameraPosition;float d=length(eye);vec3 n=normalize(eye);
      float a=sin(p.z*6.+sin(p.x*2.3)+u)+.45*sin(p.z*11.+p.x*1.6-u*.75);
      float row=sin(p.z*15.+sin(p.x*2.3-u)*2.+u);
      vec3 c=mix(vec3(.045,.235,.29),vec3(.2,.53,.55),smoothstep(2.,28.,d));
      c+=vec3(.035,.12,.12)*max(a,0.)*smoothstep(.64,.96,row);
      float high=smoothstep(12.,30.,cameraPosition.y);
      c=mix(c,vec3(.97,.77,.62),smoothstep(20.,90.,d)*(1.-high));
      c*=1.-high*.33;
      float sunlight=(1.-high)*exp(-abs(n.x+.32)*13.)*smoothstep(.2,1.,-n.z);
      c+=vec3(1.,.68,.31)*sunlight*(.15+.66*smoothstep(.4,1.3,a))*smoothstep(10.,27.,d);
      gl_FragColor=vec4(c,1.);}`
  }));
  sea.rotation.x=-Math.PI/2;sea.position.y=-.70;scene.add(sea);
  let seed=441;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  shade(scene,paths,piazzas);
  const birds=swifts(scene);
  const cityModel=city(),garden=ruins();
  const animateGate=moonGate(scene,paths.find(p=>p.id==='song'));
  for(const p of paths){
    if(p.id==='song')continue;
    const model=p.id==='nanning'?cityModel.g:p.id==='yuanmingyuan'?garden.g:createTianmen(T);
    model.position.copy(p.end);model.rotation.y=p.yaw;scene.add(model);batch(model);
  }
  const base=group(scene,hub.x,0,hub.z),plinth=new T.CylinderGeometry(1,1,1,60);
  for(const [size,height,color] of [[5.8,-.57,'#344553'],[5.71,-.42,'#aa844d'],[5.63,-.27,'#3f655e'],[5.56,-.15,'#a2865b'],[5.54,-.086,'#436770']]){
    mesh(base,plinth,color,0,height,0,size,.158,size);
  }
  function ring(parent,r,width,y,col){
    const o=mesh(parent,new T.RingGeometry(r-width,r,96),col,0,y,0,1,1,1,true);o.rotation.x=-Math.PI/2;
  }
  ring(base,3.46,.043,.013,'#e7bf81');ring(base,3.3,.018,.016,'#f3c98b');ring(base,1.88,.026,.02,'#eaac69');
  for(let i=0;i<48;i++){
    const a=i*tau/48,x=Math.sin(a),z=Math.cos(a);
    mesh(base,box,'#f8d393',x*3.07,.013,z*3.07,.023,.02,i%4===0?.31:.125,true).rotation.y=a;
    if(i%6===0){
      const s=i%12===0?2.77:1.56;
      for(const sign of [-1,1]){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,x*s,0,z*s,x*.6+sign*z*.38,0,z*.6-sign*x*.38],3));geo.computeVertexNormals();
        const face=mesh(base,geo,sign>0?'#eaca8b':'#ae8655',0,.022,0,1,1,1,true);face.material.side=T.DoubleSide;
      }
    }
  }
  const arbors=group(scene),lights=[];
  const spot=v();
  function lantern(g,x,z,s=1,red=false){
    const post=group(g,x,0,z);post.scale.setScalar(s);
    mesh(post,pole,'#563f32',0,.46,0,.08,.96,.08);
    mesh(post,pole,'#c4975a',0,.95,0,.17,.073,.17);
    mesh(post,ball,red?'#ff692a':'#ffda83',0,1.18,0,.175,.26,.175,true);
    mesh(post,tip,'#345756',0,1.49,0,.27,.27,.27);
    mesh(post,ball,'#ffcd76',0,1.65,0,.052,.075,.052,true);
    post.updateWorldMatrix(true,false);
    spot.set(0,1.18,0).applyMatrix4(post.matrixWorld);lights.push(...spot);
  }
  // All bridges are drawn from the same graph that constrains travel. Rails
  // stop before each plaza; the ends of the planks overlap the round decks.
  const timber=group(scene);
  for(const {a,b,length,yaw,destination} of edges){
    const dock=group(timber,a.pos.x,0,a.pos.z);dock.rotation.y=yaw;
    const start=Math.sqrt(a.radius*a.radius-2.42);
    const finish=destination?(b.id==='tianmen'?length-7.43:b.id==='song'?length+.46:length+.4):length-Math.sqrt(b.radius*b.radius-2.42);
    const total=finish-start,mid=-start-total/2;
    const boards=Math.ceil(total/.41),red=b.id==='song';
    mesh(dock,box,'#584634',0,-.20,mid,3.12,.32,total);
    for(let i=0;i<boards;i++){
      const z=-start-total*(i+.5)/boards;
      mesh(dock,box,(red?['#a24632','#b95235','#c3623a','#b95235']:['#b0885d','#ae875e','#b9966b','#ac835b'])[i%4],0,-.05,z,3.02,.105,total/boards-.013);
    }
    for(const s of [-1,1]){
      const first=a.radius+.07,end=destination?finish-.15:length-b.radius-.07;
      const n=Math.max(1,Math.round((end-first)/1.53));
      mesh(dock,box,'#d2ac67',s*1.49,.047,-(first+end)*.5,.085,.11,end-first);
      for(let i=0;i<=n;i++){
        const z=-first-i*(end-first)/n;
        mesh(dock,pole,'#553e34',s*1.48,-.175,z,.089,1.39,.089);
        mesh(dock,pole,'#f1bd72',s*1.48,.51,z,.108,.055,.108);
        if(red?i%2===0:i%4===0)lantern(dock,s*1.48,z,.86,red);
      }
      for(const h of [.21,.42])mesh(dock,box,red?'#b02f1a':'#855537',s*1.48,h,-(first+end)*.5,.063,.056,end-first);
    }
    if(destination&&b.id!=='tianmen')ring(group(dock,0,0,-destination.point.distanceTo(a.pos)),.74,.035,.032,'#ffe5a9');
  }
  for(const {id,pos,radius,links} of piazzas){
    if(id==='hub')continue;
    const deck=group(timber,pos.x,0,pos.z);
    for(const [dr,y,color] of [[.09,-.58,'#153e42'],[.04,-.42,'#b48952'],[0,-.22,'#316065'],[-.02,-.07,'#436770']]){
      mesh(deck,plinth,color,0,y,0,radius+dr,.166,radius+dr);
    }
    ring(deck,radius-.15,.06,.027,'#daad6e');
    ring(deck,1.47,.026,.024,'#efc782');
    // A gold star points along each onward route, including the red branch.
    for(const {dir,to} of links){
      const arrow=group(deck,dir.x*1.08,.034,dir.z*1.08);
      arrow.rotation.y=Math.atan2(-dir.x,-dir.z);
      for(const sign of [-1,1]){
        mesh(arrow,box,to.id==='song'?'#ff9f52':'#ffdda0',sign*.118,0,0,.08,.014,.38,true).rotation.y=sign*.68;
      }
    }
    const lanternPier=id==='lantern';
    for(let i=0;i<20;i++){
      const x=Math.sin(tau*i/20),z=Math.cos(tau*i/20);
      if(links.some(({dir})=>dir.x*x+dir.z*z>.73))continue;
      mesh(deck,rock,'#528071',x*radius,-.05,z*radius,.48,.42,.53);
      mesh(deck,ball,lanternPier?'#eb7841':'#91a959',x*radius,.33,z*radius,.33,.36,.33);
      if(i%4===0)lantern(deck,x*radius,z*radius,1.44,lanternPier);
      if(i%4===1)mesh(deck,ball,'#ffdd91',x*radius,.6,z*radius,.11,.14,.13,true);
    }
  }
  batch(timber);
  for(let i=0;i<46;i++){
    const a=tau*i/46;
    if(piazzas[0].links.some(({dir})=>-Math.sin(a)*dir.x-Math.cos(a)*dir.z>.934))continue;
    const x=-Math.sin(a),z=-Math.cos(a),r=5.1, h=rand();
    if(i%4===0)lantern(base,r*x,r*z,1.15);
    mesh(base,rock,i%3?'#508367':'#87a35b',r*x,.18,r*z,.5,.24+h*.35,.54);
    for(let j=0;j<4;j++)mesh(base,ball,j%2?'#ffbd57':'#ffefe0',r*x+rand()*.45,.42+h*.31,r*z+rand()*.44,.069,.075,.07);
  }
  // Leave each walkable route clear. Small coves and passing boats give the
  // camera a landmark even when it is looking away from the main islands.
  for(let i=0;i<70;i++){
    const a=tau*i/70,r=11+rand()*27;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,pos=v(x,0,z);
    if(nearest(pos).point.distanceTo(pos)<5.8||paths.some(p=>p.end.distanceTo(pos)<10)||Math.abs(x)<6&&z>0)continue;
    mesh(arbors,rock,'#3b696b',x,-.7,z,1.6,1.3,1.6);
    for(let j=0;j<3;j++){
      const h=1+rand()*2.35;
      mesh(arbors,tip,['#426e52','#447562','#29564d'][j],x+rand()-.5,h*.44,z+rand()-.5,.5,h,.5);
    }
  }
  batch(arbors);batch(base);
  const halo=new T.BufferGeometry();halo.setAttribute('position',new T.Float32BufferAttribute(lights,3));
  const glow=new T.Points(halo,new T.ShaderMaterial({
    uniforms:{scale:{value:500}},
    vertexShader:`uniform float scale;void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_PointSize=clamp(scale/(-eye.z),2.,118.);
      gl_Position=projectionMatrix*eye;}`,
    fragmentShader:`void main(){
      float radius=length(gl_PointCoord-vec2(.5));
      gl_FragColor=vec4(1.,.63,.22,.6*exp(-radius*9.));}`,
    depthWrite:false,blending:T.AdditiveBlending,transparent:true
  }));
  scene.add(glow);
  const boats=[];
  for(const [x,z,scale,heading] of [[-6.9,-7,1,.4],[7.64,-8.8,.77,-1.1],[19.7,-1,1.23,1],[-17,-27,.84,2],[-11,8,1.14,.52]]){
    const boat=group(scene,x,-.59,z);
    boat.rotation.y=heading;boat.scale.setScalar(scale);
    mesh(boat,rock,'#7c432c',0,0,0,.47,.31,1.47);
    mesh(boat,pole,'#7e5034',0,1.13,0,.037,2.31,.037);
    for(const side of [-1,1]){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute([0,.42,side*.064,.15,.46,side*1.1,0,side<0?2.1:1.72,side*.062],3));geo.computeVertexNormals();
      mesh(boat,geo,side<0?'#ffcd83':'#fff0c2',0,0,0,1,1,1).material.side=T.DoubleSide;
    }
    mesh(boat,ball,'#ffd07e',0,.37,1,.094,.12,.094,true);
    boats.push(boat);
  }
  const motes=new T.BufferGeometry(),stars=[];
  for(let i=0;i<370;i++)stars.push((rand()-.5)*53,.2+rand()*3,rand()*39-30);
  motes.setAttribute('position',new T.Float32BufferAttribute(stars,3));
  const particles=new T.Points(motes,new T.PointsMaterial({color:'#ffde98',size:.045,transparent:true,opacity:.84}));scene.add(particles);
  return (t,camera)=>{
    glow.material.uniforms.scale.value=Math.min(1800,innerHeight*1.88);birds(t);sky.material.uniforms.drift.value=t;
    sky.position.copy(camera.position);sea.material.uniforms.u.value=t*.6;
    cityModel.tick(t);animateGate(t);
    boats.forEach((boat,i)=>{
      boat.position.y=-.59+Math.cos(t*1.26+i)*.048;boat.rotation.z=Math.sin(t+i)*.08;
    });
    particles.position.y=.29*Math.sin(t*.45);particles.rotation.y=.02*Math.sin(t*.09);
  };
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
    for(let i=0;i<2;i++)feet[i].rotation.x=Math.sin(t*10+i*Math.PI)*.73*amount;
    body.position.y=Math.abs(Math.sin(t*10))*.071*amount+Math.sin(t*2)*.013;
    body.rotation.z=Math.sin(t*10)*amount*.043;
  }};
}
