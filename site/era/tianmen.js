import {isSoundEnabled,watchSound} from '../assets/scene-sound.js?v=1';
// 云上天门 · 受张家界天门山启发的原创想象场景，并非实景复原。
// Metres, north = -Z. Terrain, woodwork, birds and weather are made locally.
// A continuous path through a perforated ridge, not a skybox with a painted door.
export function build(T, scene) {
  const {sin, cos, abs, min, max, hypot, PI} = Math, tau = 2*PI;
  const clamp = (v,a=0,b=1)=>min(max(v,a),b);
  const smooth = (a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
  let seed = 307;
  const rnd = ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const range = (a,b)=>a+rnd()*(b-a);
  const tint = (c,s=1)=>typeof c==='number' ? [((c>>16)&255)*s/255,((c>>8)&255)*s/255,(c&255)*s/255] : [c[0]*s,c[1]*s,c[2]*s];
  const mix = (a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  const shade = (a,b,k)=>mix(tint(a),tint(b),k);
  const theme = new T.Group();theme.name='云上天门 · 天风万里';scene.add(theme);
  // The scene itself uses a baked sRGB palette, the shared traveler uses these lights.
  scene.background = new T.Color(0xf8c590);
  scene.add(new T.HemisphereLight(0xfff0dc,0x79849b,1.8));
  const sun = new T.DirectionalLight(0xffd487,2.3);
  sun.position.set(-7,6,-7);scene.add(sun);
  const clock = {value:0};
  const noiseData = new Uint8Array(128*128);
  for(let i=0;i<noiseData.length;i++)noiseData[i]=rnd()*256;
  const noise = new T.DataTexture(noiseData,128,128,T.RedFormat);
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter;
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.generateMipmaps=true;noise.needsUpdate=true;
  const weather = {N:{value:noise},time:clock};
  const atmosphere = `
    uniform sampler2D N;uniform float time;
    float n(vec2 p){return texture2D(N,p*(1./128.)).r;}
    const vec3 sunDir=vec3(.012,.149,-.9888);
    vec3 air(vec3 dir){
      float k=max(0.,dot(sunDir,dir));return mix(vec3(.75,.77,.81),vec3(1.,.725,.53),k*k*k*k);
    }`;
  const sky = new T.Mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:weather,toneMapped:false,
    vertexShader:`
      varying vec3 d;
      void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:atmosphere+`
      varying vec3 d;
      void main(){
        vec3 dir=normalize(d);float h=max(dir.y,0.);float r=distance(dir,sunDir);
        vec3 c=mix(air(dir),vec3(.97,.656,.49),.55*smoothstep(.0,.145,h));
        c=mix(c,vec3(.293,.482,.601),smoothstep(.076,.48,h));
        c=mix(c,vec3(.06,.218,.32),smoothstep(.36,.83,h));
        vec2 uv=dir.xz/(h+.12)*vec2(2.4,7.);
        uv.x+=time*.045;
        float silk=.53*n(uv)+.27*n(uv*2.4)+.14*n(uv*6.6)+.06*n(uv*15.);
        float ice=.78*smoothstep(.48,.79,silk)*smoothstep(.012,.17,h)*(1.-smoothstep(.34,.79,h));
        c=mix(c,mix(vec3(1.,.725,.50),vec3(.80,.79,.80),smoothstep(.21,.47,h)),ice);
        c+=vec3(.58,.34,.114)*exp(-r*6.)+vec3(.31,.29,.15)*exp(-r*17.);
        c=mix(c,vec3(1.,.995,.862),1.-smoothstep(.052,.055,r));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=1;theme.add(sky);

  // Bulk opaque geometry has one draw call. Extra parameters encode wood and
  // cliff grain so unpainted rock can keep its strata right down to eye height.
  let P=[],C=[],M=[],kind=0;
  const vert=(a,c)=>{P.push(a[0],a[1],a[2]);C.push(c[0],c[1],c[2]);M.push(kind)};
  function tri(a,b,c,col){
    if(typeof col==='number')col=tint(col);
    vert(a,col);vert(b,col);vert(c,col);
  }
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
  function panel(a,b,c,d,ca,cb,cc,cd){
    vert(a,ca);vert(b,cb);vert(c,cc);vert(a,ca);vert(c,cc);vert(d,cd);
  }
  function cap(points,col){
    for(let i=2;i<points.length;i++)tri(points[0],points[i-1],points[i],col);
  }
  function band(a,b,col,v=.12) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(a[i],a[j],b[j],b[i],tint(col,1+cos(i*tau/a.length+1.2)*v));
    }
  }
  function ring(x,y,z,w,d,walls=8,rot=0) {
    return Array.from({length:walls},(_,i)=>[x+w*cos(rot+tau*i/walls),y,z+d*sin(rot+tau*i/walls)]);
  }
  function column(x,y,z,w,d,h,col,f=1,walls=8,rot=0) {
    const a=ring(x,y,z,w,d,walls,rot),b=ring(x,y+h,z,f*w,f*d,walls,rot);
    band(a,b,col,.24);cap(b,tint(col,1.3));cap(a,tint(col,.58));
  }
  function beam(a,b,w,h,col){
    const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)||1;
    const end=([x,y,z])=>[[x-w*dz/l,y,z+w*dx/l],[x-w*dz/l,y+h,z+w*dx/l],
      [x+w*dz/l,y+h,z-w*dx/l],[x+w*dz/l,y,z-w*dx/l]];
    const s=end(a),e=end(b);
    const shades=[.84,1.3,.94,.53];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;quad(s[i],s[j],e[j],e[i],tint(col,shades[i]));
    }
    cap(s,col);cap(e,col);
  }
  function bough(a,b,r,f,col,n=5) {
    // A branch grows along its own axis, including near-horizontal limbs.
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=(abs(axis.y)<.8?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).cross(axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    const row=(o,s)=>Array.from({length:n},(_,i)=>{
      const t=i*tau/n;return o.map((x,k)=>x+s*(u.getComponent(k)*cos(t)+v.getComponent(k)*sin(t)));
    });
    const top=row(b,r*f);band(row(a,r),top,col,.24);cap(top,col);
  }
  function pine(x,y,z,h,lean=1,autumn=false,small=false) {
    const bark=autumn?0x513531:0x372f2c;
    const outside=lean*h, crown=[x+outside*.24,y+h*.94,z+h*.06];
    const elbow=[x+outside*.09,y+h*.38,z-h*.045];
    bough([x,y-.24,z],elbow,h*.046,.76,bark);
    bough(elbow,crown,h*.035,.2,bark);
    const color=autumn?[0x913f27,0xc9562f,0xe4893c]:[0x173633,0x245048,0x476a4b];
    for(let i=0;i<(small?3:7);i++) {
      const t=i/(small?2:6),a=i*2.52;
      const r=h*(.46-t*.28),p=mix(elbow,crown,.13+t*.87);
      const top=[p[0]+r*lean*cos(a)*(1-t),p[1]+.04*h,p[2]+r*sin(a)*(1-t)];
      bough([p[0],p[1]-h*.13,p[2]],top,h*.019,.25,bark,4);
      const outline=ring(...top,.68*r,.52*r,small?5:8,a);
      const mid=tint(color[i%3],.77+.21*t);
      const high=[top[0]+r*.11,top[1]+.29*r,top[2]];
      for(let j=0;j<outline.length;j++){
        const v=outline[j],q=outline[(j+1)%outline.length];
        tri(v,q,high,tint(mid,range(.98,1.31)));
        tri(v,q,[top[0],top[1]-r*.18,top[2]],tint(mid,.58));
        if(!small) {
          const e=mix(v,q,.43);
          tri(v,high,[e[0]+range(-.16,.16)*r,e[1]+range(-.06,.12)*r,e[2]+.08*r],tint(mid,range(1.,1.65)));
        }
      }
    }
  }
  // Irregular, fluted pillars in three progressively softer valleys.
  function pinnacle(x,z,w,d,height,detail=false,tree=true) {
    const n=detail?15:8, tilt=range(-.2,.2)*w,base=min(-19,height-19);
    const rim=ring(0,0,0,w,d,n,rnd()).map(([u,,v])=>[u*range(.82,1.15),v*range(.81,1.1)]);
    const light=range(.8,1.14),side=shade(0x183749,0x547575,rnd());
    const values=rim.map(([u,v])=>tint(side,light*range(.72,1.19)*(.9-.23*v/d-.08*u/w)));
    let old;
    const layers=detail?[[0,1.33],[.29,1.04],[.57,.97],[.76,.86],[.92,.82],[.98,.68],[1,.61]]:[[0,1.18],[.81,.83],[.97,.69],[1,.53]];
    kind=detail?1:0;
    for(const [t,s] of layers){
      const row=rim.map(([u,v])=>[x+u*s+tilt*t,base+(height-base)*t+(t<1?range(-.31,.31):0),z+v*s]);
      if(old)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const k=t===1?shade(0x24443b,0x849058,rnd()):tint(values[i],.6+t*.56);
        const top=t===1?tint(k,1.3):tint(k,range(.92,1.1));
        panel(old[i],old[j],row[j],row[i],k,k,top,top);
      }
      old=row;
    }
    cap(old,0x526746);kind=0;
    if(tree)pine(x+tilt,height-.08,z,min(4.5,range(.66,1.28)*w),rnd()<.5?-1:1,false,true);
  }
  for(let i=0;i<76;i++) {
    const a=(i+rnd())*tau/76,d=range(96,185);
    const h=range(.018,.196)+.055*sin(a*7)+.05*cos(a*11);
    pinnacle(d*sin(a),d*cos(a),range(7,19),range(8,18),d*h*(.26+.74*smooth(.09,.54,abs(sin(a)))),false,false);
  }
  for(let i=0;i<37;i++) {
    const a=(i+rnd())*tau/37,d=range(53,96);
    if(abs(sin(a))<.15&&cos(a)<0)continue;
    const h=range(-.029,.235)*d;
    pinnacle(d*sin(a),d*cos(a),range(3.8,8),range(3.6,8),h);
  }
  for(const [x,z,w,d,h] of [
    [-28,-61,6,5,15],[-18,-51,5,4,9],[-23,-49,3,3,12],[-13,-45,2,3,4],
    [12,-53,3,5,7],[18,-62,3.5,4,10],[23,-59,5,5,13],[25,-49,3,4,6],
    [-26,-25,6,5,7],[23,-26,5,4,4],[-20,19,4,5,9],[20,16,6,6,13],
    [-14,36,3,6,6],[17,39,4,5,9],[7,46,6,5,8],[-8,47,5,4,4]
  ])pinnacle(x,z,w,d,h,true);

  // Each rib describes the full cross-section: inner vault, sunlit rear lip,
  // crown, shaded face and back to the continuous intrados.
  const inner=[[-5.5,-14],[-5.1,.4],[-4.7,4.1],[-4.42,6],[-4.64,7.4],
    [-3.86,8.1],[-3.76,9.45],[-3.17,9.9],[-2.77,11.4],[-1.64,12.23],
    [-.44,12.71],[.37,12.37],[1.52,12.44],[2.78,11.5],[3.02,10.42],[3.55,9.94],
    [4.16,8.63],[4.08,7.63],[4.68,6.75],[4.48,4.7],[5.14,.15],[5.25,-14]];
  const outer=[[-16,-14],[-15,1.4],[-14,6],[-12.6,9],[-12.1,12],
    [-10.7,13.5],[-9.5,13.3],[-9.1,14.3],[-7.2,15.2],[-6.6,16.2],
    [-3.5,16.52],[-1.4,16.11],[.56,15.94],[2.94,15.5],[4.73,14.93],[5.37,14.13],
    [7.1,14.54],[8.74,13.63],[10.15,10.6],[11.31,7.8],[13.55,1],[14.1,-14]];
  const strata=[
    [0,1.9,0x25343d],[.035,-1.5,0x4a5153],[.075,-3.,0x958472],[.27,-3.65,0xa08762],
    [.83,-3.7,0x67605a],[1,-2.1,0x6e7e50],[1,2.3,0x657348],[.936,2.86,0x526442],
    [.76,3.25,0x485255],[.5,3.82,0x4e5958],[.26,3.57,0x3c494e],[.10,3.05,0x313e47]
  ];
  kind=1;
  let prev,values;
  for(let i=0;i<inner.length;i++){
    const k=range(.79,1.13),v=range(-.35,.35);
    const row=strata.map(([t,z])=>{
      const a=mix([...inner[i],0],[...outer[i],0],t);
      return [a[0],a[1],z+v+range(-.17,.17)];
    });
    const cols=strata.map((s,j)=>tint(s[2],k*range(.81,1.09)*(j>=8?.94:1)));
    if(prev)for(let j=0;j<strata.length;j++){
      const m=(j+1)%strata.length;
      panel(prev[j],prev[m],row[m],row[j],values[j],values[j],cols[j],cols[j]);
    }
    prev=row;values=cols;
  }
  kind=0;
  for(const [x,z,w,d,h] of [[-11,3.2,2.8,2.3,14],[-7.6,3.1,1.7,2.2,14.3],[-6.3,3.85,1.35,1.36,9.3],
    [-9.2,4.4,2.35,2.1,10.4],[-6.2,5.1,1.1,1.34,6.14],[-6.6,7.4,1.5,1.1,4.48],
    [7.2,3.3,2.1,1.8,12.6],[6.4,4.7,1.21,1.35,7.8],[5.6,5.54,.88,1.1,4.3],
    [8.3,5.45,1.76,1.95,6.49],[9.2,4.36,1.59,1.8,9.4],[11.8,5.2,2.68,2.4,8.6],
    [14,1,2.03,2.24,6.1],[-6,-4.3,1.43,2.07,6.8],[7.5,-3.4,2.3,1.75,9.8],
    [-8,18,2.2,1.8,2],[8,13,1.8,2.1,3.4],[-8,30,3.4,3.3,.25],[7,34,2.4,3.6,.56],
    [-8.8,-19,2.12,1.7,.86],[8.55,-23,1.9,1.65,.93],[-10,-28,2.1,2.5,2.]
  ])pinnacle(x,z,w,d,h,true,x!==11.8);
  for(const [x,h,k] of [[-9,14.05,2.2],[-6.3,15.9,2.1],[-3.8,16.25,1.45],
    [-2.1,16.12,2.46],[-.10,15.88,1.74],[2.3,15.29,1.34],[5.5,14.05,1.41],[6.9,14.41,2.37]]){
    pine(x,h-.14,range(-1.55,1.52),k,x<0?-1:1);
  }
  pine(-7.6,.16,29,5.7,-1);pine(6.41,.45,33.4,5,-1,true);
  pine(7.96,3.22,12.5,4.6,-1,true);pine(-6.2,4.15,5.24,3.6,1,true);
  pine(-7.73,.63,-19,5.3,1);pine(8.4,.76,-23,4,-1,true);

  function pavilion(x,y,z){
    column(x,y-.12,z,2,2,.28,0x9a8260,.94,6);
    const corners=ring(x,y,z,1.32,1.32,6);
    for(const [a,,b] of corners){
      column(a,y+.15,b,.115,.115,2.07,0xa33f25,.86,6);
      column(a,y+1.82,b,.136,.136,.11,0xe4a54f,1,6);
    }
    for(const [r,base] of [[2.22,2.03],[1.43,2.94]]){
      const eaves=ring(x,y+base,z,r,r,6),outline=[];
      eaves.forEach(([a,h,b],i)=>{
        const [u,,v]=eaves[(i+1)%6];
        outline.push([a,h+.38,b],[(a+u)*.5,h,(b+v)*.5]);
      });
      const layer=(s,h,k=0)=>outline.map(([a,t,b])=>[x+(a-x)*s,y+base+h+(t-y-base)*k,z+(b-z)*s]);
      const low=layer(1,-.1,1),mid=layer(.54,.3,.12),peak=layer(.23,r*.45);
      cap(low,0x462f28);band(low,outline,0xdea960);band(outline,mid,0x1f3d42);band(mid,peak,0x29484b);cap(peak,0x22464e);
    }
    column(x,y+3.54,z,.18,.18,.71,0xe6a544,.066);
  }
  pavilion(11.8,8.6,5.2);

  // Mesh and collision use the exact same piecewise-linear rail guide.
  // Sloping planks end in two flared decks. Keep x=0 open all the way.
  const path=[[-26,0,3.5],[-24,0,5.5],[-18,0,5.5],[-15,.12,2.64],[-8,.4,2.34],
    [-4,0,2.53],[4,0,2.53],[11,-.93,2.44],[16,-1,2.39],[23,.23,2.52],
    [27,.3,3.7],[35,0,3.7],[37,0,2.3]];
  const ground=(_x,z)=>2.46*smooth(29,3,z);
  function track(z,idx){
    for(let i=1;i<path.length;i++){
      const [lo,x,w]=path[i-1],[hi]=path[i],a=idx===1?x:w;
      if(z<=hi)return a+(path[i][idx]-a)*clamp((z-lo)/(hi-lo));
    }
    return path.at(-1)[idx];
  }
  const canWalk=(x,z)=>z>=-25.47&&z<=36.42&&abs(x-track(z,1))<=track(z,2)-.53;
  const rail=(z,s,h,margin=.09)=>[track(z,1)+s*(track(z,2)-margin),ground(0,z)+h,z];
  const oxblood=0x9e321e, gold=0xe5a850, base=0x482c26;
  const glows=[];
  function lantern(x,y,z){
    column(x,y,z,.057,.057,.64,base,1,6);
    column(x,y+.5,z,.13,.13,.13,0x735538,.52);
    column(x,y+.62,z,.102,.102,.14,0xc4381c,1.82,10);
    column(x,y+.76,z,.186,.186,.213,0xff8138,1,10);
    column(x,y+.973,z,.186,.186,.115,0xdf4e1e,.63,10);
    column(x,y+1.085,z,.243,.243,.031,0xeaad66,1,8);
    column(x,y+1.116,z,.251,.251,.115,0x26383c,.31);
    column(x,y+1.229,z,.063,.063,.091,0xffba52,.46);
    glows.push([x,y+.86,z]);
  }
  for(let i=1;i<path.length;i++){
    const z0=path[i-1][0],z1=path[i][0],count=Math.ceil((z1-z0)*3.7);
    for(let j=0;j<count;j++){
      const z=z0+(z1-z0)*j/count,q=z+(z1-z0)/count-.011;
      const lit=(.81+.22*smooth(-6,-16,z)+.13*smooth(5,25,z))*(.55+.45*smooth(1,6,abs(z)));
      const c=tint(shade(0x966146,0xbf8c5b,rnd()),lit);
      const a=rail(z,-1,0,0),b=rail(z,1,0,0),d=rail(q,-1,0,0),e=rail(q,1,0,0);
      const k=tint(c,.74);
      kind=2;panel(a,b,e,d,k,c,c,k);kind=0;
      quad(d,e,[e[0],e[1]-.113,q],[d[0],d[1]-.113,q],base);
      quad(a,b,[b[0],b[1]-.113,z],[a[0],a[1]-.113,z],base);
    }
    const bays=Math.ceil((z1-z0)/2);
    for(const s of [-1,1]){
      for(let j=0;j<=bays;j++){
        const z=z0+(z1-z0)*j/bays;
        if(j===bays&&i!==path.length-1)continue;
        const [x,y]=rail(z,s,0,.16),p=PI*.25,light=.65+.35*smooth(1,6,abs(z));
        column(x,y-.6,z,.126,.126,1.76,tint(oxblood,light),.9,4,p);
        column(x,y+.03,z,.172,.172,.21,base,.82,4,p);
        column(x,y+1.14,z,.162,.162,.064,0x422722,1,4,p);
        column(x,y+1.20,z,.159,.159,.093,gold,.54,4,p);
        if(j===0&&[-24,-15,-4,4,16,27,35].includes(z))lantern(x,y+1.25,z);
        if(j<bays){
          const q=z0+(z1-z0)*(j+1)/bays;
          for(const [h,r,w,c] of [[-.31,.132,.26,base],[.32,.05,.073,0x772a1e],[.92,.079,.109,oxblood],[1.029,.072,.017,0xe28045]]){
            beam(rail(z,s,h,.16),rail(q,s,h,.16),r,w,tint(c,light));
          }
          if(abs(z)>15) {
            beam(rail(.77*z+.23*q,s,.38,.16),rail((z+q)*.5,s,.91,.16),.029,.082,0x803421);
            beam(rail((z+q)*.5,s,.91,.16),rail(.23*z+.77*q,s,.38,.16),.029,.082,0x803421);
          }
        }
      }
    }
    quad(rail(z0,-1,-.089,0),rail(z0,1,-.089,0),rail(z1,1,-.089,0),rail(z1,-1,-.089,0),0x342425);
  }
  for(const z of [-26,37]){
    const [x,y]=rail(z,1,0,.16);
    for(const h of [.35,.95])beam([-x,y+h,z],[x,y+h,z],.073,.093,oxblood);
    for(const k of [-.5,0,.5]){
      column(x*k,y,z,.11,.11,1.1,0x902b22,1,4,PI/4);
      column(x*k,y+1.1,z,.15,.15,.094,gold,.53,4,PI/4);
    }
  }

  // A small wind bell at the overlook. Its command is also available from
  // the accessible waypoint menu, without having to land a precise tap.
  const bellPos=[-1.89,ground(0,-25.9),-25.9], [bx,by,bz]=bellPos;
  column(bx-.46,by,bz,.091,.091,2.53,base,.9,6);
  beam([bx-.63,by+2.44,bz],[bx+.37,by+2.44,bz],.069,.08,oxblood);
  column(bx,by+2.11,bz,.012,.012,.33,0xfbd494);
  const mark=P.length;
  column(bx,by+1.68,bz,.245,.245,.071,0xf0b857,.96,12);
  column(bx,by+1.75,bz,.219,.219,.245,0xa46429,.69,12);
  column(bx,by+1.99,bz,.165,.165,.12,0xecb360,.21,12);
  column(bx,by+1.15,bz,.031,.031,.55,0xe94520,.68,5);
  column(bx,by+1.44,bz,.066,.066,.116,0xffcb68,.67,6);
  glows.push([bx,by+1.92,bz]);

  function batch(name,p,c,m){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('ink',new T.Float32BufferAttribute(c,3));
    geo.setAttribute('grain',new T.Uint8BufferAttribute(m,1));
    const mesh=new T.Mesh(geo,land);
    mesh.name=name;theme.add(mesh);return mesh;
  }
  const land=new T.ShaderMaterial({
    uniforms:weather,toneMapped:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 ink;attribute float grain;
      varying vec3 pos,color0;varying float style;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;color0=ink;style=grain;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 pos,color0;varying float style;
      void main(){
        vec3 d=pos-cameraPosition;float dist=length(d);vec3 dir=d/dist;
        vec3 color=color0;
        if(style>.5 && style<1.5){
          vec2 uv=vec2(pos.x+pos.z*.83,pos.y);
          uv.y+=.09*uv.x+.13*n(uv*2.);
          float mineral=n(uv*vec2(6.7,1.4))*.41+n(uv*vec2(2.5,15.))*.24+n(uv*35.)*.35;
          color*=.73+.48*mineral;
          color+=vec3(.084,.081,.062)*smoothstep(.67,.85,mineral);
          color*=.77+.23*smoothstep(2.,7.,abs(pos.z)+abs(pos.x)*.5);
        }
        if(style>1.5){
          vec2 uv=pos.xz;
          float grain=n(uv*vec2(1.9,92.))*.52+n(uv*vec2(12.,44.))*.48;
          color*=.85+.27*grain;
          float shine=1.-smoothstep(.08,1.8,abs(uv.x+.26*uv.y*.08+grain*.42-.24));
          color+=shine*(.15+grain*.15)*vec3(.78,.50,.22)*smoothstep(2.,16.,abs(pos.z));
        }
        float haze=1.-exp(-.0134*max(dist-12.,0.));
        float cloud=smoothstep(1.,13.,-pos.y);
        vec3 fog=mix(vec3(.40,.57,.63),air(dir),smoothstep(.1,.79,haze));
        fog=mix(fog,vec3(.99,.77,.59),.75*cloud);
        color=mix(color,fog,max(haze,cloud));
        float glow=exp(-length(dir-sunDir)*6.);
        color+=vec3(.33,.165,.061)*glow*smoothstep(1.,25.,dist);
        gl_FragColor=vec4(color,1.);
      }`
  });
  const bell=batch('听云台 · 风铃',P.splice(mark),C.splice(mark),M.splice(mark/3));
  bell.geometry.translate(-bx,-by-2.11,-bz);bell.position.set(bx,by+2.11,bz);
  batch('云上天门 · 栈道、山门与群峰',P,C,M);
  P=C=M=null;

  // A displaced, drifting cloud sea below the planks. The same tile drives
  // the high, wind-stretched cirrus and the lower layers, no bitmap downloads.
  const cloud=new T.Mesh(new T.PlaneGeometry(420,420,92,92),new T.ShaderMaterial({
    uniforms:weather,side:T.DoubleSide,toneMapped:false,
    vertexShader:atmosphere+`
      varying vec3 pos;
      void main(){
        pos=vec3(position.x,-9.,position.y);
        pos.y+=6.*n(pos.xz*.11+time*.017)+2.2*n(pos.xz*.3-time*.012);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:atmosphere+`
      varying vec3 pos;
      void main(){
        vec3 ray=pos-cameraPosition;vec3 dir=normalize(ray);
        vec2 uv=pos.xz*vec2(.177,.108)+vec2(.033,.01)*time;
        float f=.47*n(uv)+.27*n(uv*2.5)+.15*n(uv*6.3)+.075*n(uv*13.2)+.035*n(uv*28.);
        float light=smoothstep(.12,.85,f+(pos.y+4.5)*.064);
        vec3 shade=mix(vec3(.345,.513,.61),vec3(.935,.84,.757),light);
        float sun=pow(max(0.,dot(dir,sunDir)),7.);
        shade+=sun*vec3(.36,.19,.068);
        gl_FragColor=vec4(mix(shade,air(dir),smoothstep(47.,185.,length(ray))),1.);
      }`
  }));
  cloud.frustumCulled=false;theme.add(cloud);
  // Single soft point batch for bronze lamps.
  const glints=new T.BufferGeometry();
  glints.setAttribute('position',new T.Float32BufferAttribute(glows.flat(),3));
  const scale={value:480};
  const glow=new T.Points(glints,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{scale},
    vertexShader:`
      uniform float scale;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(scale/max(-p.z,.5),1.,190.);
        p.z+=.196;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      void main(){
        float k=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(.98,.52,.17,.73*k*k*k);
      }`
  }));
  theme.add(glow);

  // White silhouettes lift from below the deck after the walk through the
  // vault. One dynamic mesh; no per-frame spawn or per-bird draw call.
  const birds=Array.from({length:9},(_,i)=>({
    x:(i%2?1:-1)*i*1.1,z:-i*1.05,h:rnd()*.88,p:rnd()*tau,k:range(.88,1.19)
  }));
  const flockGeo=new T.BufferGeometry();
  const wing=new T.BufferAttribute(new Float32Array(9*8*9),3).setUsage(T.DynamicDrawUsage);
  const feather=[];
  for(const b of birds)for(const c of [0xfdf6d7,0x583936,0xfdf6d7,0x583936,0xffffed,0xedd3aa,0x573b39,0x613d31]){
    for(let i=0;i<3;i++)feather.push(...tint(c));
  }
  flockGeo.setAttribute('position',wing);flockGeo.setAttribute('ink',new T.Float32BufferAttribute(feather,3));
  flockGeo.setAttribute('grain',new T.Uint8BufferAttribute(new Uint8Array(wing.count),1));
  const flock=new T.Mesh(flockGeo,land);
  flock.name='听云台 · 归鹤';flock.frustumCulled=false;theme.add(flock);
  function flight(t){
    let at=0;
    for(const b of birds){
      const x=b.x+12*sin(t*.44-1.4),z=-29+b.z-2.65*t,y=-1.1+b.h+8*smooth(0,3.25,t)+t*.35;
      const flap=sin(b.p+t*5.65)*.45,k=b.k;
      const point=(u,v,w)=>wing.setXYZ(at++,x+u*k,y+v*k,z+w*k);
      for(const side of [-1,1]){
        point(-.24,.055,.06);point(.54*side,flap,-.36);point(.22,.05,.27);
        point(.54*side,flap,-.36);point(1.03*side,flap*1.32-.14,-.31);point(.10*side,.06,.21);
      }
      point(-.13,.06,.2);point(.13,.06,.21);point(.18,.11,-.58);
      point(-.13,.06,.2);point(.13,.06,.21);point(-.19,.07,.55);
      point(.18,.11,-.58);point(.15,.14,-.39);point(.27,.10,-.68);
      point(-.12,.055,.32);point(-.02,.055,.35);point(-.22,.03,.72);
    }
    wing.needsUpdate=true;
  }
  let audio,elapsed=0,trigger=-60,rang=-60,entered=false;
  const sounding=new Set();
  function silence(){for(const o of sounding){try{o.stop()}catch{}}sounding.clear();}
  watchSound(on=>{if(!on)silence();});
  addEventListener('pagehide',silence);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();});
  function ringBell(){
    if(elapsed-rang<.44)return;
    rang=elapsed;trigger=elapsed-2.55;
    // A gesture unlocks only this short bronze chime. No autoplay or samples.
    if(!isSoundEnabled()||document.hidden)return;
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      if(!audio)audio=new Context();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      for(const [delay,hz,vol] of [[0,784,.067],[0,1615,.024],[.23,1174.7,.036],[.55,987.8,.028]]){
        const osc=audio.createOscillator(),amp=audio.createGain(),start=audio.currentTime+delay;
        osc.frequency.value=hz;amp.gain.setValueAtTime(.0001,start);
        amp.gain.exponentialRampToValueAtTime(vol,start+.012);amp.gain.exponentialRampToValueAtTime(.0001,start+2.6);
        osc.connect(amp).connect(audio.destination);sounding.add(osc);
        osc.onended=()=>{sounding.delete(osc);osc.disconnect();amp.disconnect();};
        osc.start(start);osc.stop(start+2.72);
      }
    }catch{/* Audio is optional; the bell and birds work without it. */}
  }
  function hit(ray){
    if(ray.ray.origin.z>-13)return false;
    return ray.ray.distanceToPoint(bell.position)<.61;
  }
  const start=[0,30.25,PI], startPitch=.151;
  return {
    start,startPitch,ground,canWalk,speed:4.77,
    spots:[
      {label:'松风栈道',description:'朱栏沿山而上，远处的石门正好框住落日。',x:0,z:start[1],heading:PI,pitch:startPitch,marker:[-3.3,2.45,27]},
      {label:'天门洞',description:'门洞上方是整片岩壁，再往前几步，白鹤会从崖下飞起。',x:0,z:2,heading:PI,pitch:.085,marker:[4.1,5.1,4.1]},
      {label:'听云台',description:'轻碰左手边的风铃，等山谷里的回音。',x:0,z:-20.3,heading:PI,pitch:-.047,marker:[4.6,4.07,-21],actionLabel:'摇响风铃',action:ringBell}
    ],
    pose(_x,z){
      if(!entered&&z<-.5){entered=true;trigger=elapsed}
      if(z>6)entered=false;
    },
    arrive(_s,i){
      entered=i===2;
      if(i===2)trigger=elapsed-2.5;
      else if(i<1)trigger=rang=-60;
    },
    hover:hit,
    tap(ray){if(hit(ray))ringBell()},
    update(time,dt,reduced,cam){
      elapsed=time;
      if(!reduced)clock.value+=dt;
      scale.value=1.43*(cam.aspect<.9?795:685);
      const t=time-trigger,r=time-rang;
      bell.rotation.z=reduced?0:.025*sin(clock.value*2.1)+.68*sin(r*11)*Math.exp(-1.6*r);
      flock.visible=t<14;
      if(flock.visible)flight(reduced?3:t);
    }
  };
}
