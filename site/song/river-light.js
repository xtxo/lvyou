import * as T from '../assets/three.module.min.js';
import {WILLOW_X,WILLOW_LANDING,willowHeight} from './lanes.js?v=bian-quiet1';

// 汴河春晓 | Light is scattered by the silt, not a clear blue sea. This rig
// approximates warm bounce from the quays with a hemisphere + low fill. The
// one existing static sun shadow pass remains the only full shadow render.
const LEVEL = -1.32;
const vertex = `
  varying vec3 world;
  varying vec4 clip;
  void main() {
    vec4 h = modelMatrix * vec4(position,1.);
    world = h.xyz;
    clip = projectionMatrix * viewMatrix * h;
    gl_Position = clip;
  }
`;

// Tileable, seeded value noise. Mipmaps take the shimmer out of the distant
// canal. The same small texture is shared with the two layers of spring cloud.
function noiseMap() {
  let seed = 1972;
  const data = new Uint8Array(128*128*4);
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const map=new T.DataTexture(data,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// Sky and water are graded directly in display space, like the original
// painted background. No screen filter over the shops or traveller.
const skyFragment = `
  varying vec3 world;
  uniform sampler2D noiseMap;
  uniform float clock;
  uniform vec3 sunDir;
  float cloud(vec2 q) {
    vec2 k=q*.0078125;
    return texture2D(noiseMap,k).r*.54+
      texture2D(noiseMap,k*2.15).g*.26+
      texture2D(noiseMap,k*4.37).b*.14+
      texture2D(noiseMap,k*9.36).a*.06;
  }
  void main(){
    vec3 ray=normalize(world-cameraPosition);
    float h=ray.y;
    float r=length(ray-sunDir);
    float warm=exp(-1.8*r);
    vec3 horizon=vec3(.972,.867,.729);
    vec3 zenith=mix(vec3(.31,.55,.63),vec3(.79,.71,.60),warm);
    vec3 col=mix(horizon,zenith,smoothstep(.018,.54,h));
    col+=vec3(.151,-.011,-.112)*exp(-abs(h-.15)*7.)*(.38+.62*warm);
    vec2 q=ray.xz*vec2(2.53,2.85)/(.095+max(0.,h))+vec2(clock*.025,0.);
    float body=cloud(q);
    float curl=cloud(q*vec2(1.67,2.95)+body*1.56-vec2(clock*.01,0.));
    float veil=smoothstep(.38,.69,body*.67+curl*.33);
    float edge=smoothstep(.40,.49,curl)*(1.-smoothstep(.49,.63,curl));
    vec3 cumulus=mix(vec3(.69,.665,.653),vec3(1.,.93,.775),smoothstep(.38,.70,curl)+.11*edge);
    cumulus+=vec3(.16,.078,.037)*warm;
    col=mix(col,cumulus,veil*.87*smoothstep(.025,.17,h));
    col+=vec3(.19,.11,.032)*exp(-5.2*r)+vec3(.13,.077,.031)*exp(-13.*r);
    col=mix(col,vec3(1.,1.,.927),1.-smoothstep(.043,.047,r));
    // The city is on a plain: a low bank of hazy willows, not alpine peaks.
    vec2 line=normalize(ray.xz+vec2(.00001,0.));
    float bank=texture2D(noiseMap,line*.18).g*.024+
      texture2D(noiseMap,line*.054).r*.055+texture2D(noiseMap,line*.9).b*.007;
    col=mix(col,mix(horizon,vec3(.48,.56,.51),.36),
      (1.-smoothstep(bank-.001,bank+.002,h))*smoothstep(-.02,.073,h));
    col=mix(horizon,col,smoothstep(-.014,.024,h));
    gl_FragColor=vec4(col,1.);
  }
`;

// An oblique “ink wash” of the scene, projected through the actual camera.
// Keep only big quay facades, arch ribs, pontoons and the hulls, as seen
// through choppy water. One instanced draw to a small depth-tested RGBA
// target, never recursively rendering the world or re-baking its shadows.
function wash(scene,cam,renderer,wakes,small,boats) {
  const flat=new T.Scene(), o=new T.Object3D(), paint=new T.Color();
  const N=740;
  const blocks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),N);
  blocks.frustumCulled=false;
  blocks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flat.add(blocks);
  flat.scale.y=-1;
  flat.position.y=2*LEVEL;
  let n=0;
  function box(c,x,y,z,w,h,d,rot=0,yawZ=0) {
    if(n>=N)return;
    o.position.set(x,y,z);o.rotation.set(rot,0,yawZ);o.scale.set(w,h,d);o.updateMatrix();
    blocks.setMatrixAt(n,o.matrix);blocks.setColorAt(n++,paint.set(c));
  }
  const bridge=z=>2.4*(1-z*z/57.76);
  for(let j=0;j<19;j++){
    const z=-7.2+j*.8,y=bridge(z),r=Math.atan(4.8*z/57.76);
    box(0x5a3428,0,y-.51,z,6.13,1.03,.96,r);
    for(const side of [-1,1]){
      box(0x9e532e,side*3.01,y+.76,z,.12,.123,.96,r);
      box(0x763d25,side*3.01,y+.35,z,.11,.89,.12);
    }
  }
  // The east crossing shares the original mirror target. Geometry is still
  // one instanced draw; the dark wet timber and delicate rail read at a
  // distance without a costly second full-scene reflection.
  const span=2*WILLOW_LANDING/16;
  for(let j=0;j<16;j++){
    const z=(j+.5)*span-WILLOW_LANDING,y=willowHeight(z);
    const tilt=Math.atan((willowHeight(z+span*.48)-willowHeight(z-span*.48))/(span*.96));
    box(0x62432e,WILLOW_X,y-.38,z,3.06,.66,span+.07,-tilt);
    for(const side of [-1,1]){
      box(0x79593c,WILLOW_X+side*1.49,y+.72,z,.115,.12,span+.05,-tilt);
      if(j%2===0)box(0x69472d,WILLOW_X+side*1.49,y+.36,z,.137,.72,.15);
    }
  }
  for(const side of [-1,1]){
    box(0x685143,0,-.66,side*7.64,93,1.36,.74);
    box(0xb7a17e,0,-.04,side*7.46,93,.18,.51);
    box(0x6a4530,side*12.65,-.44,side*6.,2.86,.38,3.12);
    for(let j=-11;j<=11;j++){
      const x=j*2.93;
      box(0x54392b,x,-.4,side*7.12,.126,1.88,.13);
      if(Math.abs(j)>1)box(0x644234,x,.41,side*7.12,2.98,.1,.09);
    }
  }
  // Select large shapes once from the built town. Tiny ornaments are
  // intentionally lost at this resolution. Keep a hard cap on fill.
  const M=new T.Matrix4(),C=new T.Color();
  for(const m of scene.children){
    if(!m.isInstancedMesh||!m.instanceColor)continue;
    const a=m.instanceMatrix.array;
    for(let i=0,j=0;i<m.count&&n<N-36;i++,j+=16){
      const x=a[j+12],y=a[j+13],z=a[j+14];
      if(y<.22||Math.abs(z)>16||Math.abs(x)>44)continue;
      const w=Math.hypot(a[j],a[j+1],a[j+2]),d=Math.hypot(a[j+8],a[j+9],a[j+10]);
      const h=Math.hypot(a[j+4],a[j+5],a[j+6]);
      if(w*d*h<.15||Math.max(w,h,d)>12||Math.abs(z)<7.3&&h<.28)continue;
      m.getMatrixAt(i,M);m.getColorAt(i,C);
      blocks.setMatrixAt(n,M);blocks.setColorAt(n++,C.multiplyScalar(.72));
    }
  }
  const still=n;
  const width=small?224:352;
  const target=new T.WebGLRenderTarget(width,Math.max(124,Math.min(392,Math.round(width/cam.aspect))));
  target.texture.name='song:quay-wash';
  const oldClear = new T.Color(), prev=new T.Matrix4();
  let last=-10,aspect=0,fov=0;
  function update(t){
    cam.updateMatrixWorld();
    if(t>=last&&t-last<(small?.099:.066)&&aspect===cam.aspect&&fov===cam.fov&&prev.equals(cam.matrixWorld))return;
    last=t;aspect=cam.aspect;fov=cam.fov;prev.copy(cam.matrixWorld);n=still;
    for(let i=0;i<boats.length;i++) {
      const p=wakes[i],data=boats[i].userData;
      const s=p.w,dir=p.z;
      box(0x452920,p.x,LEVEL+.226*s,p.y,5.54*s,.53*s,1.45*s);
      box(0x9a6536,p.x,LEVEL+.493*s,p.y,5.42*s,.105*s,1.52*s);
      if(data.hero) {
        const tilt=.063+1.395*(data.fold||0);
        const dx=Math.sin(tilt),dy=Math.cos(tilt),z=p.y+.33*s*dir;
        box(0x6a4c32,p.x+dir*s*(1.195-dx*1.98),LEVEL+s*(.82+dy*1.98),z,.145*s,3.98*s,.175*s,0,tilt*dir);
        box(0x98432c,p.x+dir*s*(1.195-dx*3.96),LEVEL+s*(.82+dy*3.96),z,.72*s,.33*s,.3*s);
        box(0x784d2b,p.x,LEVEL+.8*s,p.y,2.68*s,.67*s,1.02*s);
      }else box(0xb38452,p.x-dir*.26*s,LEVEL+.96*s,p.y,2.72*s,.84*s,1.38*s);
      box(0x403d35,p.x+1.8*dir*s,LEVEL+1.11*s,p.y,.43*s,1.29*s,.49*s);
    }
    blocks.count=n;blocks.instanceMatrix.needsUpdate=true;blocks.instanceColor.needsUpdate=true;
    const oldTarget=renderer.getRenderTarget(), alpha=renderer.getClearAlpha();
    renderer.getClearColor(oldClear);
    const shadows=renderer.shadowMap, wasEnabled=shadows.enabled;
    try {
      shadows.enabled=false;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0,0);
      renderer.render(flat,cam);
    } finally {
      shadows.enabled=wasEnabled;
      renderer.setRenderTarget(oldTarget);
      renderer.setClearColor(oldClear,alpha);
    }
  }
  return {texture:target.texture,update};
}

const waterFragment=`
  varying vec3 world;
  varying vec4 clip;
  uniform sampler2D noiseMap;
  uniform sampler2D reflection;
  uniform float clock;
  uniform vec3 sunDir;
  uniform vec4 boats[4]; // centre x,z, direction and scale
  uniform vec4 drops[4];
  void main() {
    vec2 p=world.xz;
    vec3 eye=cameraPosition-world;
    float dist=length(eye);
    vec3 V=eye/dist;
    // Two intersecting sets of capillary ripples drift with the current.
    vec2 st=p*vec2(.021,.073);
    vec2 v=vec2(clock*.008,clock*.0028);
    vec2 w=texture2D(noiseMap,st-v).rg-.5;
    w+=.72*(texture2D(noiseMap,st*1.92+v.yx+w*.008).ba-.5);
    w+=.46*(texture2D(noiseMap,st*3.6-v*.53+w*.012).rg-.5);
    vec2 curl=texture2D(noiseMap,p*.00195+v*.16).rg-.5;
    w+=curl*.54;
    vec2 q=p+w*.082;
    float bank=1.-smoothstep(6.38,7.35,abs(q.y));
    float under=1.-smoothstep(2.79,4.84,abs(q.x));
    float shade=1.-smoothstep(2.5,3.53,abs(q.x-2.68+.036*q.y*q.y));
    float ambient=1.-.27*under-.28*(1.-bank);
    float sunlit=(1.-shade)*bank;
    float foam=0.;
    float hull=0.;
    if(abs(p.y)<7.6) {
      for(int i=0;i<4;i++) {
        vec4 b=boats[i];
        if(b.w<.02) continue;
        vec2 a=(p-b.xy)/b.w;
        a.x*=b.z;
        if(abs(a.y)>3.8||abs(a.x)>9.)continue;
        // Wide hull contact and a thin lip of broken water at each bow.
        float end=length(vec2(max(abs(a.x)-2.04,0.),a.y));
        hull=max(hull,1.-smoothstep(.6,1.27,end+w.x*.055));
        vec2 e=vec2(a.x,abs(a.y));
        // Pale froth just behind the stern trails back into the current.
        float ruffle=(1.-smoothstep(.04,.63,abs(e.y-.35+w.y*.15)))
                   *smoothstep(-5.79,-2.55,e.x)*(1.-smoothstep(-2.71,-2.24,e.x));
        foam+=ruffle*(.136+.124*w.x);
        w+=vec2(.12,.24)*ruffle*sin(e.x*13.+clock*3.);
        float bow=1.-smoothstep(.0,.16,abs(end-.785+w.x*.086));
        float lane=e.y-.65-max(0.,2.41-e.x)*.205;
        float fan=(1.-smoothstep(.02,.4,abs(lane)))*smoothstep(-8.,1.,a.x)*(1.-smoothstep(1.6,2.46,a.x));
        float turbulence=sin(lane*33.+w.y*5.+clock*3.2);
        w+=vec2(.08,.4)*fan*turbulence;
        // Each oar leaves an expanding ring where the blade first touched.
        vec4 drop=drops[i];
        vec2 delta=p-drop.xy;
        float ring=length(delta)-drop.z*.67;
        float ripple=(1.-smoothstep(.0,.32,abs(ring)))*drop.w;
        w+=delta*.37*ripple*sin(ring*40.);
        foam+=ripple*.36*(1.-smoothstep(0.,.068,abs(ring)));
        foam+=bow*(.14+.86*smoothstep(-2.,3.,a.x))*(.72+.49*w.y)
             +fan*(.21+turbulence*.16);
      }
    }
    vec3 N=normalize(vec3(w.x*.14,1.,w.y*.225));
    float fresnel=pow(1.-clamp(dot(V,N),0.,1.),3.);
    vec2 screen=clip.xy/clip.w*.5+.5;
    vec2 offset=w*vec2(.006,.041)*clamp(19./dist,.47,1.23);
    vec4 image=texture2D(reflection,screen+offset);
    vec3 sepia=sqrt(max(vec3(0.),image.rgb));
    float alignment=max(0.,dot(normalize(-V.xz+vec2(.0001)),normalize(sunDir.xz)));
    vec3 sky=mix(vec3(.507,.716,.757),vec3(1.,.852,.568),alignment*alignment);
    sky+=vec3(.056,.037,.013)*(1.-V.y);
    vec3 returned=sky*(1.-image.a)+sepia;
    vec3 water=mix(vec3(.139,.331,.347),vec3(.211,.454,.44),.46+.62*curl.y);
    water+=w.x*.035+w.y*.028;
    water=mix(water,returned,.343+.36*fresnel);
    water*=ambient*(.79+.21*sunlit)*(1.-hull*.51);
    vec3 halfV=normalize(V+sunDir);
    float lobe=max(0.,dot(halfV,N));
    float glitter=pow(lobe,534.)*1.22+pow(lobe,93.)*.19;
    water+=vec3(1.,.765,.413)*glitter*sunlit*(1.-hull);
    // Rougher, oblique facets glint even outside the narrow centre line.
    float gold=pow(alignment,9.)*sunlit*(1.-image.a*.58);
    float fleck=smoothstep(.42,.91,w.y+.23*w.x);
    water+=vec3(1.,.687,.228)*gold*(.033+.139*max(w.y,0.)+.72*fleck);
    water+=vec3(.107,.081,.032)*alignment*alignment*sunlit*(.55+.37*w.y);
    water=mix(water,vec3(.923,.914,.767),clamp(foam,0.,1.)*.69*ambient);
    float haze=1.-exp(-.000382*dist*dist);
    water=mix(water,vec3(.972,.867,.729),haze);
    gl_FragColor=vec4(water,1.);
  }
`;

// Spring swallows: two wing strokes and a glide. No sprites or billboard
// orientation; the tails and wing tips bank in world space over the eaves.
function swallows(scene) {
  const flight=[
    // centre X, altitude, centre Z, radius, phase, wing span
    [-12,3.49,0,6.3,.39,.54],[-12.32,3.81,-.21,6.5,.07,.45],
    [-12.85,3.63,.19,6.4,-.06,.48],
    [0,9.27,-7.35,7.9,-.631,.80],[0,9.79,-6.45,7.8,-.28,.59],
    [-.29,9.51,-6.73,7.9,-.06,.68],[1,9.14,-7.49,8.6,-.05,.72],
  ];
  const g=new T.BufferGeometry();
  const a=new T.BufferAttribute(new Float32Array(flight.length*18*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',a);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x302b2b,side:T.DoubleSide}));
  m.name='song:swallows';m.frustumCulled=false;scene.add(m);
  return t=>{
    let k=0;
    for(let j=0;j<flight.length;j++){
      const [x,y,z,r,phase,size]=flight[j];
      const h=t*(j<3?.41:.38)+phase;
      const sx=Math.sin(h),cz=Math.cos(h);
      const bx=x+r*sx,by=y+.28*Math.cos(h*2.36+j*.24),bz=z+4.4*cz;
      const wing=t*(17.61+j*.63)+j*4.42;
      const bend=.23*Math.sin(wing)*(.52+.48*Math.cos(t*2.84+j))+.068;
      function pt(f,u,v) {
        a.setXYZ(k++,bx+size*(cz*f+sx*v),by+size*(u-v*.29),bz+size*(cz*v-sx*f));
      }
      for(const s of [-1,1]){
        pt(.17,0,0);pt(.042,.06,s*.217);pt(-.077,.015,s*.074);
        pt(-.077,.015,s*.074);pt(-.239,bend,s*.54);pt(.042,.06,s*.217);
        pt(.12,0,s*.042);pt(-.31,-.042,s*.096);pt(-.074,.029,-s*.048);
      }
    }
    a.needsUpdate=true;
  };
}

// Soft ground contact stays attached to feet, tables and porters without
// re-rendering a moving shadow map. Fit each patch to the arched deck.
function contacts(scene) {
  const stamps=[],local=new T.Object3D();
  scene.userData.songContact=(frame,x,y,z,rx=.46,rz=rx,angle=0)=>{
    if(stamps.length>=300)return;
    local.position.set(x,y,z);
    local.rotation.set(-Math.PI*.5,angle,0,'YXZ');
    local.scale.set(rx,rz,1);
    local.updateMatrix();
    stamps.push(new T.Matrix4().multiplyMatrices(frame,local.matrix));
  };
  let mesh,walkers;
  return ()=>{
    if(!walkers){
      walkers=scene.children.filter(o=>o.userData.songWalker);
      if(!stamps.length&&!walkers.length)return;
      const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`
          varying vec2 disc;
          varying float fade;
          void main(){
            vec4 pos=instanceMatrix*vec4(position,1.);
            vec2 centre=instanceMatrix[3].xz;
            bool road=abs(centre.x)<3.11 && abs(centre.y)<8.45;
            if(road)pos.y=max(0.,2.4*(1.-pos.z*pos.z/57.76));
            pos.y+=.013;
            disc=position.xy;
            fade=1.-smoothstep(13.,40.,length(pos.xyz-cameraPosition));
            gl_Position=projectionMatrix*viewMatrix*pos;
          }
        `,
        fragmentShader:`
          varying vec2 disc;
          varying float fade;
          void main(){
            float k=max(0.,1.-dot(disc,disc));
            gl_FragColor=vec4(.091,.055,.031,.42*k*k*k*fade);
          }
        `
      });
      mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2,2,6),material,stamps.length+walkers.length);
      stamps.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.name='song:contact';mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
      local.rotation.set(-Math.PI*.5,0,0);
      local.scale.set(.42,.51,1);
    }
    if(!mesh||!walkers.length)return;
    for(let i=0;i<walkers.length;i++){
      local.position.copy(walkers[i].position);local.position.y=0;
      local.updateMatrix();mesh.setMatrixAt(stamps.length+i,local.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

// A candle core and its pool of reflected honey on the paving, batched
// together. Keeping the paper geometry opaque lets eaves mask the light.
// One draw, no per-fragment list of point lights or full-screen bloom.
function lanterns(scene,clock) {
  const lamps=[];
  scene.userData.songLamp=(frame,x,y,z,r=.18)=>{
    const p=new T.Vector3(x,y,z).applyMatrix4(frame);
    lamps.push({p,r:r*frame.getMaxScaleOnAxis()});
  };
  return ()=>{
    if(!lamps.length)return;
    const material=new T.ShaderMaterial({
      uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float clock;
        varying vec2 ellipse;
        varying float power;
        varying float pool;
        void main(){
          vec3 centre=instanceMatrix[3].xyz;
          float r=instanceMatrix[0].x;
          pool=step(.5,instanceMatrix[1].y);
          vec4 eye=viewMatrix*vec4(centre,1.);
          float range=length(eye.xyz);
          float flicker=sin(clock*4.4+centre.x)*sin(clock*2.6+centre.z);
          power=(.98+.04*flicker)*(1.-smoothstep(12.,39.,range))*smoothstep(.35,1.5,range);
          if(pool>.5){
            vec3 floorPoint=centre+vec3(position.x,0.,-position.y)*r;
            eye=viewMatrix*vec4(floorPoint,1.);
            ellipse=position.xy;
          }else{
            ellipse=position.xy*3.87;
            // Centre a tangent plane on the candle, even at wide FOV.
            vec3 face=-eye.xyz/max(.001,range);
            vec3 right=normalize(cross(abs(face.y)<.99?vec3(0.,1.,0.):vec3(0.,0.,1.),face));
            vec3 up=cross(face,right);
            eye.xyz+=(face*1.33+ellipse.x*right+ellipse.y*up)*r;
          }
          gl_Position=projectionMatrix*eye;
        }
      `,
      fragmentShader:`
        varying vec2 ellipse;
        varying float power;
        varying float pool;
        void main(){
          float d2=dot(ellipse,ellipse);
          float fall=max(0.,1.-d2);
          float glow=(1.-smoothstep(.0,14.5,d2));
          float core=max(0.,1.-dot(ellipse,ellipse*vec2(1.05,.63)));
          float energy=mix(.124*glow*glow+.54*core*core,.173*fall*fall*fall,pool);
          gl_FragColor=vec4(1.,.543,.158,power*energy);
        }
      `
    });
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),material,lamps.length*2);
    const M=new T.Matrix4();
    let i=0;
    for(const {p,r} of lamps) {
      M.makeScale(r,.1,1).setPosition(p);
      mesh.setMatrixAt(i++,M);
      if(Math.abs(p.z)>8.72){
        M.makeScale(1.25+p.y*.27,1,1).setPosition(p.x,.009,p.z);
        mesh.setMatrixAt(i++,M);
      }
    }
    mesh.count=i;mesh.frustumCulled=false;
    mesh.name='song:lanterns';
    scene.add(mesh);
  };
}

export function installRiverLight(scene,cam,renderer) {
  const small=innerWidth<840||innerHeight<480;
  scene.fog=new T.FogExp2(0xf8ddba,.0186);
  const skyLight=new T.HemisphereLight(0xe1edff,0xdcaa80,1.51);
  const sun=new T.DirectionalLight(0xffdba1,3.04);
  sun.position.set(-23,24,-19);
  sun.castShadow=true;
  const span=small?1024:1536;
  sun.shadow.mapSize.set(span,span);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.2,far:86});
  sun.shadow.normalBias=.034;
  sun.shadow.bias=-.00036;
  sun.shadow.radius=1.42;
  sun.shadow.camera.updateProjectionMatrix();
  const bounce=new T.DirectionalLight(0xffe0ba,.536);
  bounce.position.set(5,-1.3,4);
  scene.add(sun,skyLight,bounce);

  const clock={value:0}, noise={value:noiseMap()}, sunDir={value:new T.Vector3(-.36,.19,-.917).normalize()};
  const wakes=Array.from({length:4},()=>new T.Vector4(0,0,0,0));
  const birds=swallows(scene),ground=contacts(scene),lightLamps=lanterns(scene,clock);
  const impacts=wakes.map(()=>new T.Vector4(0,0,0,0));
  const touched=[],splash=[],tip=new T.Vector3();
  const sky=new T.Mesh(new T.SphereGeometry(157,24,14),
    new T.ShaderMaterial({vertexShader:vertex,fragmentShader:skyFragment,side:T.BackSide,
      depthWrite:false,uniforms:{clock,noiseMap:noise,sunDir}}));
  sky.renderOrder=10;
  sky.name='song:dawn';
  const atlas={value:null};
  const water=new T.Mesh(new T.PlaneGeometry(184,132),
    new T.ShaderMaterial({vertexShader:vertex,fragmentShader:waterFragment,
      uniforms:{clock,noiseMap:noise,sunDir,boats:{value:wakes},drops:{value:impacts},reflection:atlas}}));
  water.name='song:bian';
  water.rotation.x=-Math.PI*.5;
  water.position.y=LEVEL;
  water.renderOrder=8;
  scene.add(sky,water);

  let boats,mirror,oars;
  return t=>{
    clock.value=t;
    sky.position.copy(cam.position);
    if(!boats){
      lightLamps();
      boats=scene.children.filter(m=>m.userData.songWake).slice(0,4);
      oars=boats.map(m=>m.getObjectByName('song-oar'));
      if(renderer){
        mirror=wash(scene,cam,renderer,wakes,small,boats);
        atlas.value=mirror.texture;
      }
    }
    for(let i=0;i<boats.length;i++){
      const {position,userData:{songWake}}=boats[i];
      wakes[i].set(position.x,position.z,songWake.dir,songWake.scale);
      const blade=oars[i];
      if(!blade)continue;
      tip.set(0,0,-1.405);blade.localToWorld(tip);
      const hit=tip.y<LEVEL, ring=impacts[i];
      if(hit&&!touched[i]){
        ring.x=tip.x;ring.y=tip.z;splash[i]=t;
      }
      touched[i]=hit;
      ring.z=Math.min(2,t-(splash[i]??-5));
      ring.w=Math.max(0,1.-ring.z*.72);
    }
    ground();birds(t);
    if(mirror)mirror.update(t);
  };
}
