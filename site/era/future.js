// 云海天港 · 2186.  The city, the cetacean ferry and its three little rituals
// are constructed here. No models, fonts, audio samples or network lookups.
export function build(T, scene) {
  const {sin,cos,PI:P,abs,max,min}=Math, tau=P*2;
  const V=(...v)=>new T.Vector3(...v), clamp=t=>max(0,min(t,1));
  let seed=2186, clock=0, now=0, arrived=-100, highTide=-100, sent=-100;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g};
  const mesh=(geo,mat,parent=scene)=>{const m=new T.Mesh(geo,mat);parent.add(m);return m};
  const ink=0x184266, jade=0x1c8089, sea=0x31758f, copper=0xb4783f, bone=0xffedce,
        pearl=0xc5d9d7, brass=0xf2b45d, gold=0xffce74, mint=0x8bfdfc, lamp=0xfff1bc;
  scene.background=new T.Color(0xf4ddc0);
  scene.fog=new T.FogExp2(0xffdbb8,.0132);
  scene.add(new T.HemisphereLight(0xfff7ee,0x6593bf,1.39));
  const sunlight=new T.DirectionalLight(0xffd597,2.37);
  sunlight.position.set(11,9,-14);scene.add(sunlight);
  const blue=new T.DirectionalLight(0x86cbef,1.04);
  blue.position.set(-12,7,9);scene.add(blue);

  // Batch small architectural details by shape / moving parent.
  const ceramic=new T.MeshPhongMaterial({specular:0x354549,shininess:29});
  const light=new T.MeshBasicMaterial({toneMapped:false});
  const cube=new T.BoxGeometry(), cyl=new T.CylinderGeometry(1,1,1,16),
        ball=new T.SphereGeometry(1,16,9), leaf=new T.IcosahedronGeometry(1,0),
        pole=new T.CylinderGeometry(1,1,1,5,1,true), bevel=new T.CylinderGeometry(1,.68,1,16);
  const temp=new T.Object3D(), buckets=new Map();
  function place(geo,c,x,y,z,w,h,d,root=scene,glow=false,rotation=null){
    const mat=glow?light:ceramic, key=root.id+'|'+geo.id+'|'+mat.id;
    if(!buckets.has(key))buckets.set(key,{root,geo,mat,items:[]});
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    if(rotation?.isQuaternion)temp.quaternion.copy(rotation);else temp.rotation.set(...(rotation||[0,0,0]));
    temp.updateMatrix();buckets.get(key).items.push([temp.matrix.clone(),new T.Color(c)]);
  }
  const box=(...a)=>place(cube,...a), egg=(...a)=>place(a[4]<.155?leaf:ball,...a);
  const disk=(c,x,y,z,r,h,root,glow)=>place(cyl,c,x,y,z,r,h,r,root,glow);
  function wire(c,a,b,r,root,glow){
    const span=V(...b).sub(V(...a)), len=span.length(),mid=span.clone().multiplyScalar(.5).add(V(...a));
    place(pole,c,...mid.toArray(),r,len,r,root,glow,new T.Quaternion().setFromUnitVectors(V(0,1,0),span.normalize()));
  }
  function hoop(c,x,y,z,r,w,root=scene,glow=false,rotation=[P/2,0,0],arc=tau){
    const m=mesh(new T.TorusGeometry(r,w,6,Math.ceil(80*arc/tau),arc),glow?new T.MeshBasicMaterial({color:c,toneMapped:false}):new T.MeshPhongMaterial({color:c}),root);
    m.position.set(x,y,z);m.rotation.set(...rotation);return m;
  }
  function triangles(p,ids,col,parent,twoSided=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);
    if(Array.isArray(col))g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();
    return mesh(g,new T.MeshPhongMaterial({color:Array.isArray(col)?0xffffff:col,vertexColors:Array.isArray(col),specular:0x566874,shininess:45,side:twoSided?T.DoubleSide:T.FrontSide}),parent);
  }

  // A rose-gold sunrise with high-altitude cirrus; colour is painted directly
  // to the display, independent of the exposure used on the porcelain decks.
  const pixels=new Uint8Array(128*128);
  for(let i=0;i<pixels.length;i++)pixels[i]=random()*256;
  const grain=new T.DataTexture(pixels,128,128,T.RedFormat);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=grain.minFilter=T.LinearFilter;grain.needsUpdate=true;
  const time={value:0},pulse={value:0};
  const sky=mesh(new T.SphereGeometry(170,36,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,toneMapped:false,
    uniforms:{time,pulse,grain:{value:grain}},
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform sampler2D grain;
      uniform float time, pulse;
      float n(vec2 p){return texture2D(grain,p/128.).r;}
      void main(){
        vec3 d=normalize(v);
        float t=d.y;
        float q=distance(d,normalize(vec3(.067,.166,-1.)));
        float dawn=exp(-2.55*q);
        vec3 col=mix(vec3(1.,.823,.687),vec3(.235,.624,.761),smoothstep(.0,.42,t));
        col=mix(col,vec3(.019,.155,.35),smoothstep(.31,1.,t));
        col=mix(col,vec3(.96,.537,.367),dawn*.79);
        col+=vec3(.22,.19,.07)*exp(-abs(t-.078)*12.);
        if(t>0.0){
          vec2 uv=d.xz/(.046+t)*vec2(2.1,.66)+time*.012;
          float f=.52*n(uv)+.25*n(uv*2.2)+.14*n(uv*5.)+.09*n(uv*11.);
          col=mix(col,vec3(1.,.909,.779),smoothstep(.49,.82,f)*(.64-.53*t));
          float star=step(.994,texture2D(grain,(floor(d.xy*195.)+.5)/128.).r);
          col+=smoothstep(.38,.74,t)*.62*star*(1.-smoothstep(.01,.22,length(fract(d.xy*195.)-.5)));
        }else{
          vec2 uv=d.xz/(.07-t)*vec2(3.,6.)+time*.045;
          float f=.58*n(uv)+.25*n(uv*2.4)+.17*n(uv*7.);
          col=mix(col,mix(vec3(.247,.458,.631),vec3(.97,.825,.74),f),smoothstep(.0,.28,-t));
        }
        col+=vec3(.36,.41,.3)*exp(-q*8.);
        col+=vec3(1.,.79,.47)*.14*(1.-smoothstep(0.,.0016,abs(q-.126)));
        col+=vec3(.7,.92,1.)*pulse*.16*exp(-q*2.);
        col=mix(col,vec3(1.,1.,.895),1.-smoothstep(.063,.066,q));
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-999;
  // One hand-shaped noise atlas: soft shaded banks with a bright solar rim.
  const cw=320,ch=128,texels=new Uint8Array(cw*ch*4);
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;
    const at=(a,b)=>pixels[((i+a)&127)+(((j+b)&127)<<7)]/255-.5;
    return ((1-f)*at(0,0)+f*at(1,0))*(1-g)+((1-f)*at(0,1)+f*at(1,1))*g;
  };
  const lobes=[[-.72,-.17,.21,.39],[-.49,.03,.26,.55],[-.24,-.13,.3,.61],[0,.08,.32,.78],[.3,.03,.22,.46],[.49,-.08,.28,.68],[.73,-.16,.23,.34]];
  for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){
    const x=2*i/cw-1,y=2*j/ch-1,f=noise(x*9,y*4)*.21+noise(27*x,10*y)*.1+noise(61*x,23*y)*.055+noise(130*x,57*y)*.03;
    let dist=-1;
    for(const [a,b,w,h] of lobes)dist=max(dist,(1-Math.hypot((x-a)/w,(y-b)/h))*h);
    const t=(j*cw+i)*4,v=clamp(.58+.52*y+f*.88+.19*Math.exp(-abs(dist+f)*13));
    texels[t]=105+v*150;texels[t+1]=148+v*91;texels[t+2]=198+v*24;
    texels[t+3]=clamp((dist+f+.115)*4.8)*clamp((y+.94)*2.15)*clamp((1-abs(x))*10)*225;
  }
  const cloudMap=new T.DataTexture(texels,cw,ch);
  cloudMap.colorSpace=T.SRGBColorSpace;cloudMap.magFilter=cloudMap.minFilter=T.LinearFilter;cloudMap.needsUpdate=true;
  const banks=group();
  const puff=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:cloudMap,depthWrite:false,transparent:true,side:T.DoubleSide,toneMapped:false
  }),53);
  let ci=0;
  for(const [count,dist,elev,width,height] of [[22,93,-4,52,16],[14,50,-6,38,13],[11,33,-7.8,27,9.4],[6,18,-7,23,8.4]]){
    for(let j=0;j<count;j++){
      const a=(j+random()*.6)/count*tau,r=dist*(.86+.24*random());
      temp.position.set(sin(a)*r,elev+random()*2,cos(a)*r);
      temp.rotation.set(0,a+P,0);temp.scale.set(width*(.72+random()*.65),height*(.78+random()*.55),1);
      temp.updateMatrix();puff.setMatrixAt(ci++,temp.matrix);
    }
  }
  banks.add(puff);

  // Concentric sky-cities inspired by porcelain incense burners.
  function tower(x,z,h,r,featured){
    const y=-15;
    place(bevel,sea,x,(h+y)/2,z,r,h-y,r);
    for(let i=0;i<6;i++){
      const angle=i*tau/6,l=i%2?1:.88;
      box(i%2?pearl:bone,x+sin(angle)*r*.87,y+(h-y)*l*.5,z+cos(angle)*r*.87,r*.29,(h-y)*l,r*.27,scene,false,[.05,angle,0,'YXZ']);
    }
    const floors=featured?7:3;
    for(let j=0;j<floors;j++){
      const level=h-(j+1)*(featured?1.34:1.06);
      const radius=r*(1.03+.32*Math.sin(P*(j+1)/floors));
      disk(j===0?brass:pearl,x,level,z,radius,.19);
      if(featured&&j%2===0)disk(lamp,x,level+.17,z,radius*.965,.075,scene,true);
    }
    place(bevel,pearl,x,h-.19,z,r*1.4,.65,r*1.4);
    disk(0x2b696e,x,h+.18,z,r*1.33,.13);
    egg(0x70b6b4,x,h+.18,z,r*.55,.7*r,r*.55);
    if(!featured)return;
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      place(leaf,i%2?0x2a7670:0x579b82,x+sin(a)*r,h+.44,z+cos(a)*r,.32,.38+random()*.5,.37);
    }
    const top=h+2.4*r;
    for(const s of [-1,1]){
      wire(bone,[x+s*r*.7,h+.2,z],[x+s*r*.5,top,z-.65*r],.09);
      wire(gold,[x+s*r*.5,top,z-.65*r],[x,top+1,z-.65*r],.065,scene,true);
    }
    egg(lamp,x,top+1,z-.65*r,.16,.16,.16,scene,true);
  }
  for(let i=0;i<57;i++){
    const a=i*2.4,d=61+random()*61;
    tower(sin(a)*d,cos(a)*d,cos(a)<-.92?random()*5:random()*26,1.15+random()*2,false);
  }
  for(const p of [[-26,-33,17,2.7],[-33,-27,10,2.4],[-20,-29,4,1.85],[27,-18,12,2.25],[33,-24,19,2.94],[29,-8,4,1.9],
                  [-30,19,16,2.8],[22,34,9,2.5],[-13,34,5,2.1],[9,40,18,3],[-26,3,5,2.6],[19,13,1.5,1.9]])tower(...p,true);

  // A rail of light encircles the pier. Four shuttles have their own clocks.
  const track=(a,dy=0)=>[sin(a)*35,3.5+sin(2*a-1)*3+dy,cos(a)*30-3];
  for(let j=0;j<112;j++)for(let i=0;i<2;i++){
    wire(i?gold:ink,track(j*tau/112,i*.18),track((j+1)*tau/112,i*.18),i?.042:.125,scene,!!i);
  }
  const trams=Array.from({length:4},()=>{
    const car=group();
    egg(bone,0,0,0,2.25,.38,.45,car);egg(ink,.54,.094,0,1.68,.31,.455,car);
    for(let k=-1;k<=1;k+=2)for(let j=-4;j<=3;j++)
      box(lamp,j*.32,0,k*.42,.205,.12,.04,car,true);
    return car;
  });

  // The great tidal orrery marks time against the sun.
  const orrery=group(),rim=group(orrery),arm=group(orrery);
  orrery.position.set(3.6,10.4,-41);
  hoop(ink,0,0,0,12.25,.59,orrery,false,[0,0,0]);
  hoop(gold,0,0,.62,12.38,.084,orrery,true,[0,0,0]);
  hoop(copper,0,0,-.4,14.1,.117,orrery,false,[0,0,0]);
  hoop(brass,0,0,.28,10.43,.09,orrery,false,[0,0,0]);
  for(let i=0;i<96;i++){
    const a=i*tau/96;
    box(i%4?pearl:gold,sin(a)*11.85,cos(a)*11.85,.61,i%4?.095:.26,i%4?.4:1.25,.13,rim,true,[0,0,-a]);
    if(i%12===0){
      box(bone,sin(a)*13.7,cos(a)*13.7,0,.88,2.8,.72,rim,false,[0,0,-a]);
      place(leaf,gold,sin(a)*15.15,cos(a)*15.15,0,.67,.67,.67,rim,true);
      hoop(pearl,0,0,.13,13.24,.26,orrery,false,[0,0,a+.05],tau/8-.1);
    }
  }
  hoop(brass,0,0,0,15.18,.23,arm,false,[.84,.2,.35]);
  hoop(lamp,0,0,.13,15.23,.068,arm,true,[.84,.2,.35]);
  for(let i=-1;i<=1;i+=2){
    place(bevel,pearl,3.6+i*10,-4,-41,1.82,17,1.82);
    disk(copper,3.6+i*10,4.61,-41,2.03,.41);
  }
  const flood=group(orrery);
  for(let i=0;i<72;i++){
    const a=i*tau/72;
    box(i%3?gold:mint,sin(a)*10.3,cos(a)*10.3,1,.057,.35+random()*1.2,.045,flood,true,[0,0,-a]);
  }

  // Promenade: copper seams in blue ceramic, lanterns and a brass compass.
  const slate=0x38687b, tiles=0x6693a7;
  const quay=[[0,14,4.7],[0,0,6.25],[-11,0,3.74],[11,0,3.74],[0,-13.5,3.92]];
  const roads=[[0,7,5.6,14],[0,-6.75,4.2,13.5],[0,0,22,4.2]];
  const dist2=(x,z)=>x*x+z*z;
  function waterGap(x,z,inset){
    return !quay.some(([a,b,r])=>dist2(x-a,z-b)<(r-inset)**2)&&
           !roads.some(([a,b,w,d])=>abs(x-a)<w/2-inset&&abs(z-b)<d/2-inset);
  }
  function canWalk(x,z){
    return !waterGap(x,z,.28)&&dist2(x-13.3,z)>.75&&dist2(x+13.5,z)>.66;
  }
  for(const [x,z,w,d] of roads){
    box(ink,x,-.35,z,w,.6,d);
    box(slate,x,-.065,z,w-.11,.1,d-.05);
    const cross=w>d;
    for(const sign of [-1,1]){
      if(cross){
        box(copper,x,-.005,z+sign*(d/2-.22),w,.025,.07);
      }else{
        if(sign<0){
          box(copper,x,-.005,z,w-.71,.02,d);
          box(tiles,x,-.002,z,w-.88,.02,d-.04);
        }
        box(lamp,x+sign*(w/2-.32),.021,z,.028,.03,d,scene,true);
      }
    }
    const size=cross?w:d;
    if(!cross){
      for(const s of [-1,1]) {
        box(ink,s*(w*.5-.75),.012,z,.17,.019,d-.08);
        box(brass,s*(w*.5-.75),.024,z,.033,.005,d-.08);
      }
      // Inlaid strips of glass lead the eye to the astronomical dial.
      for(let j=0;j<Math.floor(d/2);j++){
        const zz=z+j*2-d*.5+.65;
        for(const s of [-1,1]){
          wire(mint,[.17*s,.027,zz+.121],[0,.027,zz],.015,scene,true);
          wire(ink,[.17*s,.023,zz+.255],[0,.023,zz+.135],.022);
        }
      }
    }
    for(let i=.5;i<size;i+=1){
      box(slate,x+(cross?i-size*.5:0),.014,z+(cross?0:i-size*.5),cross?.034:w-.83,.009,cross?d-.32:.034);
    }
    for(const sign of [-1,1])for(let i=.35;i<size;i+=.76){
      const a=x+(cross?i-size*.5:sign*(w*.5-.06)),b=z+(cross?sign*(d*.5-.06):i-size*.5);
      if(!waterGap(a+(cross?0:sign*.14),b+(cross?sign*.14:0),0))continue;
      box(ink,a,.38,b,.064,.8,.064);
      box(bone,a,.795,b,cross?.79:.075,.069,cross?.075:.79);
      box(gold,a,.1,b,cross?.79:.05,.04,cross?.05:.79,scene,true);
    }
  }
  for(const [x,z,r] of quay){
    place(bevel,ink,x,-.8,z,r,1.39,r);
    disk(jade,x,-.15,z,r+.09,.19);
    disk(bone,x,-.03,z,r,.115);disk(tiles,x,.002,z,r-.34,.06);
    disk(slate,x,.014,z,r-.62,.048);
    hoop(brass,x,.034,z,r-.41,.041);
    hoop(copper,x,.038,z,r-.82,.015);
    disk(ink,x,-5,z,r*.28,8);
    disk(brass,x,-1.48,z,r*.71,.25);
    const count=x===0&&z===0?44:32;
    for(let i=0;i<count;i++){
      const a=i*tau/count,b=(i+1)*tau/count;
      const pt=(q,y,dr=0)=>[x+sin(q)*(r+dr),y,z+cos(q)*(r+dr)];
      if(waterGap(x+(r+.15)*sin((a+b)*.5),z+(r+.15)*cos((a+b)*.5),0)){
        wire(ink,pt(a,0),pt(a,.79),.041);
        wire(bone,pt(a,.79),pt(b,.79),.043);
        wire(gold,pt(a,.13),pt(b,.13),.026,scene,true);
        if(i%4===0)egg(lamp,...pt(a,.81),.1,.1,.1,scene,true);
      }
      box(i%4?0x97b9bc:brass,...pt(a,.044,-.81),.054,.012,i%4?.18:.38,scene,false,[0,a,0]);
    }
  }
  for(const [x,z,r] of quay){
    hoop(0x99c8c6,x,.043,z,r*.36,.026);
    disk(ink,x,.04,z,r*.3,.012);
    for(let n=0;n<8;n++){
      const a=n*P/4,rad=n%2?r*.17:r*.26;
      for(const s of [-1,1])wire(n%2?sea:brass,[x+rad*sin(a),.049,z+rad*cos(a)],
        [x+.12*sin(a+s*P/2),.049,z+.12*cos(a+s*P/2)],.017);
    }
    disk(brass,x,.057,z,.19,.013);
  }
  // Sky-chart in the middle of the promenade, with a little sun for each
  // spoke. Thin brass lines follow the imaginary orbital paths.
  const chart=group();
  for(let n=0;n<3;n++){
    const radius=2.69+.61*n;
    hoop(n===1?brass:0x719ea8,0,.054,0,radius,.015);
    const phase=n*2.4;
    egg(n===0?gold:mint,sin(phase)*radius,.082,cos(phase)*radius,.095,.04,.095,chart,true);
  }
  for(let n=0;n<48;n++){
    const a=n*tau/48;
    box(n%4===0?brass:0x658e98,sin(a)*4.53,.055,cos(a)*4.53,.045,.011,n%4===0?.83:.18,scene,false,[0,a,0]);
  }
  for(const s of [-1,1]){
    for(const [x,z,h] of [[2.86,10,2.33],[2.86,5.97,1.71],[2.17,-7.88,1.33],[5.2,16.2,6.5]]){
      const a=x*s;
      disk(ink,a,.09,z,.32,.27);
      place(bevel,pearl,a,h*.5,z,.13,h,.13);
      disk(brass,a,h-.02,z,.255,.26);
      egg(lamp,a,h+.18,z,.145,.38,.145,scene,true);
      for(const side of [-1,1])wire(copper,[a,h-.05,z],[a+.245*side,h+.52,z],.025);
      if(z>15)wire(pearl,[a,-9,z],[a,.1,z],.52);
    }
  }
  // A button wakes these fountains. Their arcs curl back down into the mist.
  const jets=group();
  for(let n=0;n<2;n++)for(let i=0;i<52;i++){
    const a=i*tau/52;
    const high=n?7.2:3.8;
    for(let j=0;j<6;j++){
      const t=j/6;
      const sample=q=>[3.6+sin(a)*(14+q*5),-4+(1-(q*2-1)**2)*(high+sin(a*4)*2),-41+cos(a)*(13+q*5)];
      wire(n?mint:lamp,sample(t),sample(t+1/6),.048,jets,true);
    }
  }

  // A long-necked, whale-shaped ferry. Loft each cross-section, giving
  // the lower hull a porcelain belly and the cabin a line of amber windows.
  const whale=group(),tail=group(whale),fins=[];
  const ribs=[[-6.1,.34,.076],[-5.55,.15,.29],[-4.6,.03,.38],[-3.7,-.09,.62],
    [-2.2,-.09,1.06],[-.9,-.035,1.33],[.5,.03,1.56],[2,.08,1.67],
    [3.1,.12,1.63],[4.14,.14,1.47],[4.79,.19,1.1],[5.12,.16,.59],[5.23,.16,.05]];
  const p=[],idx=[],col=[];
  for(let i=0;i<ribs.length;i++){
    const [x,y,r]=ribs[i];
    for(let j=0;j<28;j++){
      const a=tau*j/28,sy=cos(a);
      p.push(x,y+sy*r*.94,sin(a)*r);
      const c=new T.Color(sy<-.43?bone:sy<-.20?brass:sy<.49?0x25506c:sy<.74?0x328592:0x86d3cd);
      col.push(c.r,c.g,c.b);
      if(i){
        const a=(i-1)*28+j,b=(i-1)*28+(j+1)%28;
        idx.push(a,b,a+28,a+28,b,b+28);
      }
    }
  }
  triangles(p,idx,col,whale);
  function fin(root,s,scale,x,y,z,dx,dy){
    const f=group(root);f.position.set(x,y,z);
    const vs=[.46,0,0, -.65,-.08,0, -1.11,.11,s*1.25, -.12,.18,s*1.28,
      dx,dy,s*3.15, -.51,.33,s*1.46,-.59,-.11,s*1.37];
    const ids=[0,1,5,1,2,5,2,4,5,3,5,4,0,5,3, 0,1,6,1,2,6,2,4,6,3,6,4,0,6,3];
    triangles(vs,ids,pearl,f,true);
    wire(brass,[.46,0,0],[-.12,.18,s*1.28],.053,f);
    wire(brass,[-.12,.18,s*1.28],[dx,dy,s*3.15],.047,f);
    egg(mint,dx,dy,s*3.15,.083,.083,.083,f,true);
    f.scale.setScalar(scale);return f;
  }
  tail.position.set(-5.83,.25,0);
  for(const s of [-1,1]){
    fin(tail,s,.93,0,0,0,-1.6,.49);
    fins.push([fin(whale,s,1.13,.43,-.64,1.28*s,-2.36,-.88),s]);
    egg(ink,3.42,.08,s*1.542,.41,.34,.092,whale);
    egg(gold,3.52,.12,s*1.636,.163,.152,.049,whale,true);
    for(let i=1;i<10;i++){
      const [x,y,r]=ribs[i],[x2,y2,r2]=ribs[i+1];
      wire(brass,[x,y-.377*r,r*.937*s],[x2,y2-.377*r2,r2*.937*s],.041,whale);
      if(i<8)for(let j=0;j<4;j++){
        const t=j/4;
        const rad=r+(r2-r)*t;
        egg(lamp,x+(x2-x)*t,y+(y2-y)*t+.18*rad,rad*s,.056,.066,.044,whale,true);
      }
    }
  }
  triangles([-1.78,.9,0,-.28,1.41,0,-1.85,2.18,0,-1.36,1.48,.22,-1.36,1.48,-.22],
    [0,3,2,1,3,2,0,3,1,0,4,2,1,4,2,0,4,1],0x69acae,whale,true);
  // Constellations trail behind the rudder instead of exhaust.
  const stream=group(whale);
  for(let i=0;i<74;i++){
    const t=random(),w=.02+random()*.043;
    egg(i%3?lamp:mint,-6.53-t*10,sin(t*8)*.37+(random()-.5)*(1+t), (random()-.5)*(2+t*3),w,w,w,stream,true);
  }
  // Soft additive haloes on the low pier lanterns.
  const pix=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++){
    const u=(i%64-31.5)/31.5,v=(Math.floor(i/64)-31.5)/31.5;
    pix[i*4]=255;pix[i*4+1]=191;pix[i*4+2]=89;
    pix[i*4+3]=128*max(0,1-Math.hypot(u,v))**2;
  }
  const haloMap=new T.DataTexture(pix,64,64);
  haloMap.magFilter=haloMap.minFilter=T.LinearFilter;haloMap.needsUpdate=true;
  const halo=new T.SpriteMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  for(const sign of [-1,1]){
    for(const [x,z,h] of [[2.86,10,2.33],[2.86,5.97,1.71],[2.17,-7.88,1.33]]){
      const glow=new T.Sprite(halo);glow.scale.setScalar(1.66);glow.position.set(sign*(x-.12),h+.22,z+.19);scene.add(glow);
    }
  }
  // Modular beacons and an origami post service.
  for(const s of [-1,1]){
    const x=s>0?13.3:-13.5;
    place(bevel,ink,x,.39,0,.52,.63,.52);
    disk(brass,x,.69,0,.59,.13);
    disk(mint,x,.764,0,.44,.027,scene,true);
    hoop(lamp,x,.925,0,.39,.017,scene,true);
    hoop(gold,x,1.04,0,.28,.011,scene,true);
  }
  const paper=group();
  triangles([.87,0,0,-.39,-.18,0,-.53,.09,.11,-.53,.09,-.11,-.52,.05,.66,-.52,.05,-.66],
     [0,1,2,0,1,3,0,2,4,0,3,5],bone,paper,true);
  wire(copper,[.87,0,0],[-.39,-.18,0],.035,paper);
  const streak=group();
  for(let i=0;i<40;i++){
    const w=.018+random()*.05;
    egg(i%3?gold:lamp,-random()*6,(random()-.5)*.37,(random()-.5)*.82,w,w,w,streak,true);
  }
  const signal=group();
  for(let i=0;i<3;i++)hoop(i===1?gold:mint,0,i*.3,0,.47+i*.15,.018,signal,true);
  signal.position.set(-13.5,1.16,0);
  egg(gold,-13.5,1.41,0,.19,.19,.19,scene,true);
  const star=group();
  for(let i=0;i<84;i++){
    const t=random()*tau,a=random()*1.8-1,w=.02+random()*.06;
    egg(i%3?lamp:mint,sin(t)*cos(a),sin(a),cos(t)*cos(a),w,w,w,star,true);
  }
  // One draw per batch, even for the hundreds of clock ticks/rail joints.
  for(const {root,geo,mat,items} of buckets.values()){
    const batch=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
    root.add(batch);
  }
  buckets.clear();

  const spots=[
    {x:-11,z:.88,heading:P,pitch:.23,pinHeight:1.32,label:'候鲸台',
     description:'天港不报时。每天第一艘鲸舟从云里游出来，人们就知道天亮了。',actionLabel:'呼唤鲸舟',action(){arrived=now}},
    {x:0,z:-14,heading:P-.13,pitch:.255,pinHeight:1.15,label:'潮汐环',
     description:'太阳穿过金环的一刻，沉睡的云海会升起一圈光潮。',actionLabel:'唤醒光潮',action(){highTide=now}},
    {x:10.35,z:.04,heading:P*.5,pitch:.105,pinHeight:1.32,label:'云上邮局',
     description:'把一封没有地址的信，折成一架纸飞机。收信人是下一个抬头的人。',actionLabel:'把信寄向云海',action(){sent=now}}
  ];
  const ease=t=>(t=clamp(t),t*t*(3-2*t));
  function update(elapsed,dt,reducedMotion=false){
    now=elapsed;if(!reducedMotion)clock=elapsed;
    time.value=clock;banks.rotation.y=.004*clock;chart.rotation.y=.11*clock;
    const a=now-arrived,b=now-highTide,c=now-sent;
    const dock=ease(a/2)*(1-ease((a-6.8)/3.2));
    const flight=clock*.098-.35;
    const loiter=-16.5+min(a,9)*.69;
    whale.position.set((1-dock)*(-6+sin(flight)*8)+loiter*dock,
      (1-dock)*(7.8+sin(clock*.52)*.57+sin(flight)*1.26)+dock*(4.08+.32*sin(a*1.86)),
      (1-dock)*(-15+cos(flight)*4)-dock*10.4);
    whale.rotation.set(.09*sin(clock*.37),.13+(1-dock)*Math.atan2(sin(flight)*4,cos(flight)*8),.048*cos(clock*.73));
    tail.rotation.z=.24*cos(clock*1.55);stream.rotation.x=clock*.45;
    for(const [fin,s] of fins)fin.rotation.x=s*(.2*sin(clock*1.15)-.08);
    signal.position.y=1.21+.08*sin(clock*2);
    signal.scale.setScalar(1+dock*(.48+.24*sin(a*6)));
    const burst=ease(b/.79)*(1-ease((b-4)/2.7));
    pulse.value=burst;
    flood.visible=jets.visible=burst>.002;
    flood.scale.setScalar(1+burst*(.6+.15*sin(4*b)));
    jets.position.y=-5+5*burst;jets.rotation.y=.1*burst*sin(b);
    rim.rotation.z=clock*.023+tau*ease(b/6.7);
    arm.rotation.z=-clock*.036-tau*ease(b/6.7);
    trams.forEach((car,i)=>{
      const a=clock*.141+i*tau/trams.length;
      car.position.set(...track(a,.61));
      const next=V(...track(a+.012,.61)).sub(car.position);
      car.quaternion.setFromUnitVectors(V(1,0,0),next.normalize());
    });
    const u=clamp(c/4.2),jump=u*u;
    paper.position.set(13.3+15*jump,1.44+.068*sin(clock*1.83)+jump*6.3,-1.6*sin(P*u));
    const flying=c<4.2?ease(u*4):0;
    paper.rotation.set(.44+.33*sin(7*u),(.77+.22*sin(clock*1.5))*(1-flying)+.3*cos(5*u)*flying,.28*jump+.09*sin(clock*1.4));
    paper.scale.setScalar(c>4.2?ease((c-4.2)/.74):1);
    streak.visible=c<4.2;streak.position.copy(paper.position);streak.rotation.z=.34;streak.scale.setScalar(jump);
    star.visible=c>4.2&&c<5.98;star.position.set(28.3,7.74,0);
    star.scale.setScalar(3.5*ease((c-4.2)/1.78));
    if(c>4.2)paper.position.set(13.3,1.44+.068*sin(clock*1.83),0);
  }
  update(0,0);
  return {start:[0,13.2,P],startPitch:.095,ground:()=>.035,canWalk,spots,update};
}
