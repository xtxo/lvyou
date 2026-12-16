// Paris | Le dernier bateau. Original low-poly illustration; distances compressed for walking.
// Tower proportions: https://www.toureiffel.paris/fr/le-monument/chiffres-cle
// Lighting below belongs to the city, not to the real tower's night display.
export function build(T,scene){
  const {PI,sin,cos,abs,hypot,min,max}=Math,TAU=2*PI;
  const s=.285,deck=115*s;
  let seed=18890331;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rng=(a,b)=>a+(b-a)*random(),pick=a=>a[(random()*a.length)|0];
  const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>max(0,min(1,t));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const V=(x,y,z)=>new T.Vector3(x,y,z),U=val=>({value:val});
  function canvas(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const m=new T.CanvasTexture(c);m.wrapS=m.wrapT=T.RepeatWrapping;
    return m;
  }
  function object(geo,mat,parent=scene){
    const o=new T.Mesh(geo,mat);parent.add(o);return o;
  }
  function shader(vert,frag,opts={}){
    return new T.ShaderMaterial({uniforms:uniform,vertexShader:vert,fragmentShader:frag,toneMapped:false,...opts});
  }
  const noise=canvas(256,256,(c,w,h)=>{
    const pic=c.createImageData(w,h);for(let i=0;i<pic.data.length;i+=4){
      pic.data[i]=random()*255;pic.data[i+1]=random()*255;pic.data[i+2]=random()*255;pic.data[i+3]=255;
    }c.putImageData(pic,0,0);
  });
  const uniform={dusk:U(0),clock:U(0),speck:U(noise),sun:U(V(-.139,.143,-1).normalize())};
  // A distant layered panorama extends beyond the model in every direction.
  // R encodes haze layers and G a scattering of windows. Keep its random
  // sequence independent of the trees, streets and boats in the foreground.
  const skySeed=seed;
  uniform.ridge=U(canvas(2048,128,(c,w,h)=>{
    for(let layer=0;layer<3;layer++){
      for(let x=0;x<w;){
        const a=TAU*x/w;
        const y=Math.floor(39+13*layer+5*cos(4*a+layer)+3*sin(12*a)+2*sin(31*a)-rng(0,5));
        const width=1+Math.floor(rng(1,6));
        c.fillStyle=['#430000','#8d0000','#c70000'][layer];
        c.fillRect(x,y,width,h-y);
        if(random()>.83)c.fillRect(x+1,y-rng(1,6),1,7);
        if(layer===0&&x>826&&x<861)c.fillRect(x,y-rng(1,14),width-1,21);
        if(layer>0){
          c.fillStyle=layer===1?'#8d9500':'#c7c800';
          for(let l=0;l<6;l++)c.fillRect(x+Math.floor(random()*width),y+Math.floor(rng(3,23)),1,1);
        }
        x+=width;
      }
    }
  }));
  uniform.ridge.value.generateMipmaps=false;
  uniform.ridge.value.minFilter=T.LinearFilter;
  seed=skySeed;
  // Painterly cirrus, pale sunset disc and its own (non-photographic) summer sky.
  const sky=object(new T.SphereGeometry(338,48,24),shader(`
    varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
  `,`
    varying vec3 ray;
    uniform float dusk,clock;
    uniform vec3 sun;
    uniform sampler2D speck,ridge;
    float n(vec2 p){return texture2D(speck,p/256.).x;}
    float fbm(vec2 q){
      return .5*n(q)+.24*n(2.13*q)+.15*n(4.14*q)+.08*n(8.13*q)+.03*n(16.6*q);
    }
    void main(){
      vec3 d=normalize(ray);
      float h=max(0.,d.y),dist=distance(d,sun);
      float glare=exp(-dist*3.);
      vec3 day=mix(vec3(1.,.718,.519),vec3(.88,.485,.485),smoothstep(.005,.183,h));
      day=mix(day,vec3(.277,.341,.538),smoothstep(.14,.53,h));
      day=mix(day,vec3(.065,.146,.283),smoothstep(.37,.99,h));
      day+=vec3(.14,.26,.072)*glare + vec3(.13,.18,.108)*exp(-12.*dist);
      vec3 night=mix(vec3(.625,.36,.412),vec3(.116,.183,.377),smoothstep(0.,.185,h));
      night=mix(night,vec3(.019,.051,.157),smoothstep(.14,.66,h));
      vec3 col=mix(day,night,dusk);
      vec2 q=vec2((d.x*8.-d.z*3.)/(.35+h)+clock*.041, h*72.+d.z*5.+d.x*2.);
      float cloud=fbm(q+vec2(3.,fbm(q*.28)*6.));
      float ribbon=smoothstep(.50,.68,cloud)*smoothstep(.05,.16,h)*(1.-smoothstep(.46,.9,h));
      vec3 reflected=mix(vec3(.98,.55,.484),vec3(.15,.181,.373),dusk);
      col=mix(col,reflected+(.32*glare+.14)*(1.-dusk),ribbon*.64);
      col+=vec3(1.,.685,.41)*.065*smoothstep(.53,.6,fbm(q*vec2(1.6,3.)))*smoothstep(.12,.42,h)*(1.-dusk);
      // No sweeping tower beacon. The stars appear as the Paris horizon goes blue.
      float arc=atan(d.x,d.z);
      vec2 grid=vec2(arc,asin(clamp(d.y,-1.,1.)))*95.;
      float stars=smoothstep(.93,.993,n(floor(grid)+.5))*(1.-smoothstep(.007,.12,length(fract(grid)-.5)));
      col+=vec3(.91,.85,.6)*stars*dusk*smoothstep(.12,.46,h);
      col=mix(col,vec3(1.,.967,.756),(1.-dusk)*(1.-smoothstep(.046,.048,dist)));
      col+=vec3(.14,.09,.025)*(1.-dusk)*exp(-16.*dist);
      // An apricot moon appears over the opposite bank at blue hour.
      if(dusk>.18){
        vec3 moon=normalize(vec3(-.213,.043+.119*dusk,1.));
        float r=length(d-moon),light=smoothstep(.18,.98,dusk);
        float grain=texture2D(speck,vec2(d.xy*1.21)).r;
        vec3 face=vec3(1.,.903,.735)+.085*(grain-.5);
        col+=light*vec3(.40,.296,.20)*exp(-r*15.);
        col=mix(col,face,light*(1.-smoothstep(.028,.0295,r)));
      }
      float elevation=d.y+cameraPosition.y*.00145;
      vec4 city=texture2D(ridge,vec2(.5+arc/6.2831853,clamp((elevation+.238)*2.8,.01,.99)));
      vec3 ink=mix(vec3(.671,.426,.463),vec3(.169,.19,.37),dusk);
      vec3 skyline=mix(col,ink,.14+.72*city.r);
      skyline+=city.g*dusk*vec3(.467,.215,.046);
      col=mix(col,skyline,city.a);
      gl_FragColor=vec4(col+(texture2D(speck,gl_FragCoord.xy/256.).g-.5)/220.,1.);
    }`,{side:T.BackSide,depthWrite:false,fog:false}));
  sky.frustumCulled=false;sky.renderOrder=-10;
  // Repeated materials are batched by primitive, with the sun and haze baked
  // into vertex colours. One uniform moves every layer from gold hour to blue.
  const shade=`
    uniform float dusk;
    uniform vec3 sun;
    vec3 atmos(vec3 rgb,vec3 pos,float emit){
      vec3 ray=pos-cameraPosition;
      float d=length(ray);
      float g=max(0.,dot(normalize(ray),sun));
      vec3 haze=mix(vec3(.939,.566,.485)+pow(g,12.)*vec3(.112,.191,.042),vec3(.202,.242,.40),dusk);
      float f=1.-exp(-pow(max(0.,d-15.)*.00375,2.23));
      return mix(rgb,haze,min(.955,f)*(1.-emit*.48));
    }
    vec3 surface(vec3 base,vec3 normal,float emit){
      float u=dot(normal,normalize(vec3(.65,.39,-.78)));
      float bounce=dot(normal,vec3(.02,.98,.13));
      vec3 c=base*(.79+.32*max(0.,u)+.13*bounce)+max(u,0.)*vec3(.21,.09,.015);
      c+=max(-u,0.)*vec3(.013,.006,.055);
      c=mix(c,base*vec3(.315,.419,.599)+vec3(.01,.02,.045),dusk);
      return mix(c,base*mix(.78,1.09,dusk),emit);
    }`;
  const mass=shader(shade+`
    attribute float warmth; varying vec3 v;
    void main(){
      vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
      vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      v=atmos(surface(instanceColor,n,warmth),wp.xyz,warmth);
      gl_Position=projectionMatrix*viewMatrix*wp;
    }`,`varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}`);
  const shapes={box:new T.BoxGeometry(1,1,1),ball:new T.IcosahedronGeometry(1,0),round:new T.CylinderGeometry(1,1,1,8),cone:new T.CylinderGeometry(.08,1,1,8)};
  const scratch=new T.Object3D(),Y=V(0,1,0),batch=new Map();
  function prim(shape,x,y,z,w,h,d,col,rot=0,em=0){
    scratch.position.set(x,y,z);scratch.scale.set(w,h,d);
    if(typeof rot==='number')scratch.rotation.set(0,rot,0);else scratch.quaternion.setFromUnitVectors(Y,rot);
    scratch.updateMatrix();let a=batch.get(shape);
    if(!a){a=[];batch.set(shape,a)}
    a.push([scratch.matrix.clone(),col,em]);
  }
  const box=(x,y,z,w,h,d,c,r=0,e=0)=>prim('box',x,y,z,w,h,d,c,r,e);
  const ball=(x,y,z,w,h,d,c,e=0)=>prim('ball',x,y,z,w,h,d,c,0,e);
  const round=(x,y,z,w,h,c,e=0)=>prim('round',x,y,z,w,h,w,c,0,e);
  function line(a,b,w,c,em=0,thick=w){
    const d=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();if(l<.0001)return;
    box((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,w,l,thick,c,d.normalize(),em);
  }
  function flush(parent=scene){
    for(const [primitive,group] of batch){
      const geo=shapes[primitive].clone(),warm=new Float32Array(group.length),rgb=new T.Color();
      const o=new T.InstancedMesh(geo,mass,group.length);
      for(let i=0;i<group.length;i++){
        const [mat,col,em]=group[i];o.setMatrixAt(i,mat);
        o.setColorAt(i,rgb.setRGB(((col>>16)&255)/255,((col>>8)&255)/255,(col&255)/255));warm[i]=em;
      }
      geo.setAttribute('warmth',new T.InstancedBufferAttribute(warm,1));parent.add(o);
    }batch.clear();
  }
  // The tower is constructed in metres then scaled against the walkable diorama.
  // Four hollow tapered legs, trussed arches, two promenades and a narrowing mast.
  const profile=[
    [0,62.5,37.5],[11,57.1,33.7],[22,51.8,29.7],[33,46.9,25.8],
    [44,42.8,22.4],[56,38,18.7],[68,33.3,15.6],[80,29.4,12.9],
    [92,25.9,10.4],[104,22.8,8.3],[115,20.3,6.45],[126,18.4,5.02],
    [137,16.5,3.6],[148,14.94,2.54],[159,13.46,1.9],[170,12.2,1.36],
    [181,11.1,.84],[193,10.12,.35],[205,9.3,0],[217,8.56,0],
    [229,7.9,0],[241,7.34,0],[253,6.92,0],[265,6.5,0],[276,6.18,0]
  ];
  function radius(h){
    for(let i=1;i<profile.length;i++){
      const [y,w]=profile[i],[a,b]=profile[i-1];
      if(h<=y)return mix(b,w,(h-a)/(y-a));
    }return 6.18;
  }
  function face(n,x,y,z){
    const co=[1,0,-1,0][n],si=[0,1,0,-1][n];
    return [(x*co+z*si)*s,y*s,(z*co-x*si)*s];
  }
  const metal=0x4b3137,chine=0x955b43,truss=0x654042,dark=0x302738;
  const beam=(a,b,w,c=metal,deep=w)=>line(a,b,w*s,c,0,deep*s);
  const panel=(x,h,z,w,y,d,c)=>box(x*s,h*s,z*s,w*s,y*s,d*s,c);
  for(let n=0;n<4;n++){
    const F=(x,y,z)=>face(n,x,y,z);
    for(const ax of [-1,1])for(const az of [-1,1]){
      if(n!==0)continue;
      panel(50*ax,.65,50*az,25,1.3,25,0xb88865);
      panel(50*ax,1.64,50*az,23,1,23,0x614339);
      for(const dx of [-9,9])for(const dz of [-9,9])panel((50+dx)*ax,3.14,(50+dz)*az,4.4,2.1,4.4,0x84554b);
    }
    for(let k=1;k<profile.length;k++){
      const [a,b,c]=profile[k-1],[d,e,f]=profile[k];
      const weight=mix(1.15,.56,clamp(a/160)),trim=k%4===0?chine:truss;
      for(const sign of [-1,1]){
        const q00=F(sign*b,a,b),q01=F(sign*c,a,b),q10=F(sign*e,d,e),q11=F(sign*f,d,e);
        beam(q00,q10,weight*1.55,sign>0?chine:metal);
        beam(q01,q11,weight*1.08,metal);
        beam(q00,q01,weight*.68,metal);
        beam(q00,q11,weight*.57,trim);
        beam(q01,q10,weight*.57,truss);
        if(a<115){
          const back0=F(sign*c,a,c),back1=F(sign*f,d,f);
          beam(back0,back1,weight*1.06,metal);
          beam(back0,q01,weight*.75,metal);
          beam(back0,q11,weight*.55,truss);beam(q01,back1,weight*.55,metal);
          if(a<56){
            const low=F(sign*(b+c)*.5,a,b),high=F(sign*(e+f)*.5,d,e);
            beam(low,high,.39,truss);
          }
        }
      }
      if(a>=104){
        beam(F(-b,a,b),F(b,a,b),weight*.72,metal);
        if(a<205){beam(F(-c,a,b),F(f,d,e),weight*.43,truss);beam(F(c,a,b),F(-f,d,e),weight*.43,truss);}
      }
    }
    // Two nested parabolic ribs with lacy radial struts.
    for(let j=0;j<32;j++){
      const hoop=(i,yoff=0,depth=0)=>{
        const phi=(i/32-.5)*PI*.91;
        const y=6+41.5*cos(phi)+yoff;
        return F(39.8*sin(phi),y,radius(y)-1.42-depth);
      };
      const a=hoop(j),b=hoop(j+1),c=hoop(j,3.6),d=hoop(j+1,3.6);
      beam(a,b,1.06,metal,1.72);beam(c,d,.65,chine);
      beam(a,d,.38,truss);beam(a,c,.3,truss);
      if(j%2===0){
        const x=39.8*sin((j/32-.5)*PI*.91);
        beam(c,F(x,55.3,36.75),.40,truss);
        beam(c,F(x*.89,55.3,36.75),.29,chine);
      }
    }
    for(const [y,w,pitch,qty] of [[57,38.6,3.65,22],[115,21.9,2.12,18]]){
      const beamAt=(u,v,l)=>F(u,v,l);
      for(let j=0;j<qty;j++){
        const x=w*(2*j/qty-1),xx=w*(2*(j+1)/qty-1);
        beam(beamAt(x,y-pitch,w),beamAt(xx,y-.35,w),.30,chine);
        beam(beamAt(xx,y-pitch,w),beamAt(x,y-.35,w),.30,truss);
        beam(beamAt(x,y,w),beamAt(x,y+2.6,w),.19,metal);
      }
      for(const [yo,wid,clr] of [[-pitch,.86,metal],[-.8,.75,truss],[-.25,.41,chine],[2.14,.18,truss],[2.7,.24,metal]])
        beam(F(-w,y+yo,w),F(w,y+yo,w),wid,clr);
    }
    for(const z of [115,155,199,240,270]){
      const w=radius(z);beam(F(-w,z,w),F(w,z,w),.73,chine);
    }
  }
  for(const [y,w,depth,col] of [[53.5,75,.88,metal],[56.52,79,.95,chine],[57,78,.28,dark],[60.3,68,.6,metal],[112.4,43,.65,metal],[114.51,45,.96,truss],[114.97,45,.08,0xb58a6c],[119.4,37,.6,metal],[274.8,18,1.9,metal],[277.4,17,2.6,truss],[278.58,18.9,.6,chine],[282,15,.7,metal],[284.8,12.9,5.3,truss]]){
    if(y<61){
      // Leave the heart of the first storey open above the esplanade.
      const rim=(w-29)/2,offset=(w-rim)/2;
      for(const side of [-1,1]){
        panel(side*offset,y,0,rim,depth,w,col);
        panel(0,y,side*offset,29,depth,rim,col);
      }
    }else panel(0,y,0,w,depth,w,col);
  }
  for(let n=0;n<4;n++){
    const span=(x,y,z)=>face(n,x,y,z);
    beam(span(-15,52.4,15),span(15,52.4,15),1.5,chine);
    beam(span(-34,52.4,34),span(34,52.4,34),1.45,truss);
    for(let j=-4;j<=4;j++){
      const x=j*3.75;
      beam(span(x,52.65,15),span(x*2.27,52.65,34),.78,truss);
      if(j<4){
        beam(span(x,52.45,15),span((x+3.75)*2.27,52.45,34),.48,chine);
        beam(span(x+3.75,52.45,15),span(x*2.27,52.45,34),.48,truss);
      }
    }
  }
  // Shaded galleries and brass rail caps. No decorative night illumination on the monument.
  for(const y of [57,115]){
    const w=y===57?32:14;
    for(let n=0;n<4;n++){
      const A=(x,h,z)=>face(n,x,h,z);
      for(let j=-w;j<w;j+=2){
        const [x,h,z]=A(j+1,y+1.48,w);
        box(x,h,z,(n%2?.36:.54),.82,(n%2?.54:.36),j%8===0?0x70545a:0x372c39);
      }
      if(y===115){
        for(const yo of [0,1.7,3.35])beam(A(-22.2,y+yo,22.2),A(22.2,y+yo,22.2),yo>2?.23:.11,yo>2?chine:dark);
        for(let j=-22;j<=22;j+=1.15)beam(A(j,y,22.2),A(j,y+3.35,22.2),.092,metal);
      }
    }
  }
  for(let n=0;n<4;n++){
    const a=face(n,5.8,286,5.8),b=face(n,2.3,301,2.3);
    beam(a,b,.75,chine);beam(a,face(n,-2.3,301,2.3),.44,metal);
    for(let j=0;j<6;j++){
      const p=57+j*9.3;beam(face(n,0,p,radius(p)-1),face(n,0,p+9.3,radius(p+9.3)-1),.49,truss);
    }
  }
  for(const [h,w,H,c] of [[295,3.65,18,truss],[300,4.3,.7,metal],[304,2.2,8,metal],[309,2.65,.8,chine],[314,1.24,9,truss],[321,.82,7.8,metal],[327,.45,6,chine]])round(0,h*s,0,w*s,H*s,c);
  flush();
  // Seine: a single bounded surface with procedural ripples and broken reflections.
  const water=object(new T.PlaneGeometry(535,60),shader(`
    varying vec3 wp;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,`
    varying vec3 wp;
    uniform sampler2D speck;
    uniform float dusk,clock;
    uniform vec3 sun;
    float noise(vec2 x){return texture2D(speck,x/256.).x;}
    void main(){
      vec2 p=wp.xz;
      vec2 sw=vec2(p.x*.59,p.y*4.4);
      float n=noise(sw+vec2(clock*.24,clock*.66));
      float m=noise(sw*1.63+vec2(-clock*.34,clock*.5));
      float wave=n*.064+m*.036-.05;
      vec3 r=reflect(normalize(wp-cameraPosition),normalize(vec3(.55*wave,1.,wave)));
      float h=max(0.,r.y);
      vec3 paint=mix(vec3(.88,.535,.439),vec3(.164,.323,.446),smoothstep(.0,.56,h));
      vec3 blue=mix(vec3(.33,.257,.361),vec3(.024,.088,.191),smoothstep(.0,.5,h));
      vec3 c=mix(paint,blue,dusk);
      float amount=distance(r,sun);
      c+=mix(vec3(1.,.728,.34),vec3(.032,.063,.13),dusk)*(.38*exp(-amount*6.)+.96*exp(-amount*36.));
      if(r.z<-.007){
        vec3 ghost=wp-r*(wp.z/r.z);
        float w=abs(ghost.x);float y=ghost.y;
        float taper=1.82+18.*exp(-max(0.,y)*.044);
        float a=y>0.&&y<79.4&&w<taper&&(y>14.6||w>max(0.,10.-y*.46))?.58:0.;
        if(y>=0.&&y<7.+noise(vec2(ghost.x*.155,1.))*3.)a=max(a,.31);
        c=mix(c,vec3(.088,.12,.217),a*(.32+m*.6));
      }
      vec2 grid=vec2(r.x/max(.02,abs(r.z))*48.,n*4.);
      float trail=smoothstep(.72,.98,noise(vec2(grid.x,33.)))*pow(max(0.,n),3.);
      c+=vec3(1.,.599,.254)*trail*(.35+.85*dusk);
      c*=.818+.15*m+.081*n;
      if(abs(p.x)<4.4)c*=.47;
      c+=vec3(.265,.226,.194)*smoothstep(.90,.99,m);
      float moonSpot=length(r-normalize(vec3(-.213,.043+.119*dusk,1.)));
      c+=vec3(.69,.51,.36)*smoothstep(.18,.98,dusk)*exp(-moonSpot*17.);
      float edge=smoothstep(155.,262.,abs(p.x));
      c=mix(c,mix(vec3(.815,.532,.49),vec3(.239,.241,.416),dusk),edge);
      gl_FragColor=vec4(c,1.);
    }`));
  water.position.set(0,-2.4,72);water.rotation.x=-PI/2;
  // Haussmann stone, repeated sash windows and Parisian zinc roofs.
  // Material detail in screen space means no separate object per window.
  const homes=[],obstacles=[],walls=[];
  function home(x,z,w,d,h,angle=0,landmark=false){
    const c=pick([0xe5be99,0xe9b891,0xebc5b1,0xd4af98,0xae8990,0xe9c49c,0xc18772]);
    scratch.position.set(x,h*.5-.08,z);scratch.rotation.set(0,angle,0);scratch.scale.set(w,h,d);scratch.updateMatrix();
    homes.push([scratch.matrix.clone(),c,random()]);
    if(abs(x)<74&&z>-33&&z<137)walls.push([x,z,w*.5+.33,d*.5+.33,cos(angle),sin(angle)]);
    const roof=pick([0x364159,0x4d4860,0x5b4f57,0x39485c,0x544356]);
    box(x,h+.44,z,w*1.027,1.14,d*1.035,roof,angle);box(x,h+1.21,z,w*.86,.51,d*.88,roof,angle);
    if(landmark||random()>.55)box(x+w*.21,h+1.9,z+.26,.64,1.06,.84,0xa8695c,angle);
    if(landmark){
      box(x,h-.21,z,w*1.05,.18,d*1.05,0xffd5ac,angle);
      box(x,h*.29,z,w*1.01,.15,d*1.018,0x8c6a64,angle);
      for(let j=-1;j<2;j++)box(x+j*w*.29,h+1.39,z-d*.29,.56,.86,.58,0x9b635c);
    }
  }
  // Central axis and postcard streets; keep an open perspective at both landings.
  for(let row=0;row<19;row++){
    const z=row<10?30-row*18.8:120+(row-10)*19.4;
    for(let ix=-13;ix<=13;ix++){
      const x=ix*16+(row%2)*2;
      if(abs(x)<35&&z>-96&&z<=32)continue;
      if(abs(x)<44&&z>110&&z<170)continue;
      if(hypot(x,z-37)>257||abs(x)<6)continue;
      const central=abs(x)<112&&abs(z-50)<110;
      home(x+rng(-.55,.55),z+rng(-.5,.5),rng(9.5,15.2),rng(9.3,14.5),rng(4.7,9.45)+max(0,(z-150)/20),row%4===0?.082:0,central);
    }
  }
  // Trocadéro. The axial reflecting basin, its paired gardens, broad steps,
  // and the two wings of the Palais de Chaillot give the deck a focal point.
  const urbanSeed=seed;
  for(let z=179;z<286;z+=19.4)home(rng(-1,1),z,14.2,15.4,rng(8,15),.12);
  for(let z=-108;z>-153;z-=19.4)home(rng(-1,1),z,14,16,rng(7,12));
  const ivory=0xf7d8b2,stone=0xd9ad89,blue=0x405368,jet=0xfff2dd;
  for(const sign of [-1,1]){
    box(sign*26,.045,134.3,20.8,.13,31.6,0x637c55);
    for(let k=0;k<8;k++){
      const t=k*.103,angle=sign*t;
      const x=sign*(12.5+42*sin(t)),z=160-42*(1-cos(t));
      const height=11.8-k*.38;
      box(x,height*.5,z,5.3,height,9.8,stone,angle);
      box(x,height+.28,z,5.5,.56,10.1,ivory,angle);
      box(x,height+.84,z,5.3,.59,9.65,0x87675f,angle);
      box(x,height*.47,z-4.82,4.26,height*.67,.61,blue,angle);
      for(let j=-1;j<=1;j++){
        const cx=x+j*1.49*cos(t)-5.12*sin(angle),cz=z-5.12*cos(t)-j*1.49*sin(angle);
        box(cx,height*.46,cz,.77,height*.85,.8,ivory,angle);
        if(j!==0)box(cx,.73,cz-.45,.34,.25,.18,jet,angle,1);
      }
    }
    box(sign*13,6.8,158,5.9,13.65,10.1,ivory);
    box(sign*13,13.8,158,6.25,.48,10.3,stone);
    for(let k=0;k<4;k++)box(sign*(11.53+k*.96),7.2,152.9,.55,8.4,.28,blue);
    for(let k=0;k<7;k++){
      const z=117.7+k*4.52;
      box(sign*8.05,.25,z,.47,.56,4.65,ivory);
      box(sign*8.05,.67,z,.54,.24,4.6,stone);
      box(sign*8.05,1.05,z-1.42,.28,.75,.28,jet,0,1);
    }
  }
  for(let k=0;k<15;k++){
    const z=143.5+k*.82,h=.35+k*.32;
    box(0,h*.5,z,21.9,h,.84,k%2?stone:ivory);
  }
  box(0,2.4,160.7,21.6,4.8,11.25,ivory);
  for(const [z,w,d] of [[128.2,11.3,21.4],[140.9,15.3,4.3]]){
    box(0,.25,z,w+.82,.54,d+.48,ivory);
    box(0,.58,z,w,.15,d,0x3b909c,0,.48);
  }
  for(let k=0;k<6;k++){
    for(const sign of [-1,1]){
      const z=119.3+k*3.56,x=3.84*sign;
      const h=1.21+k*.36;
      line([x,.63,z],[x*.55,h,z+.9],.142,0xe1f4ed,.66);
      line([x*.55,h,z+.9],[x*.31,.65,z+1.41],.073,0xb3cdd8,.39);
      round(x,.71,z,.38,.37,jet,.99);
    }
  }
  for(let j=-3;j<=3;j++){
    const h=6.5-abs(j)*1.27;
    prim('cone',j*1.19,.63+h*.5,140.6,.245,h,.245,0xc7e4f4,0,.72);
    round(j*1.19,.68,140.6,.43,.31,jet,1);
  }
  seed=urbanSeed;
  const house=shader(shade+`
    attribute float trait;
    varying vec3 base;
    varying vec2 st;
    varying float vTrait,fade,edge;
    void main(){
      vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
      vec3 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      vTrait=trait;
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      float width=abs(normal.x)>.5?size.z:size.x;
      st=uv*vec2(floor(width/1.06),floor(size.y/1.29));
      edge=step(abs(normal.y),.55);
      fade=1.-smoothstep(46.,243.,length(wp.xyz-cameraPosition));
      base=atmos(surface(instanceColor,n,0.),wp.xyz,0.);
      gl_Position=projectionMatrix*viewMatrix*wp;
    }`,`
    varying vec3 base;
    varying vec2 st;
    varying float vTrait,fade,edge;
    uniform float dusk;
    uniform sampler2D speck;
    void main(){
      vec2 f=fract(st);
      float a=texture2D(speck,vec2(floor(st)+floor(vTrait*151.)+.5)/256.).r;
      vec2 aa=max(fwidth(st),vec2(.002));
      vec2 w=abs(f-.5);
      vec2 win=1.-smoothstep(vec2(.215,.305)-aa,vec2(.215,.305)+aa,w);
      float k=win.x*win.y*edge;
      float glow=smoothstep(.46,.48,a)*smoothstep(vTrait*.67+.02,vTrait*.67+.31,dusk);
      vec3 rgb=mix(base,base*.78,smoothstep(.39,.5,w.y)*fade);
      vec3 windowTone=mix(base*vec3(.36,.46,.65),vec3(1.,.625,.23)+a*vec3(.03,.21,.29),glow);
      rgb=mix(rgb,windowTone,k*(.53+fade*.47));
      gl_FragColor=vec4(rgb,1.);
    }`);
  {
    const geom=shapes.box.clone(),block=new T.InstancedMesh(geom,house,homes.length);
    const traits=new Float32Array(homes.length),rgb=new T.Color();
    homes.forEach(([m,c,q],i)=>{block.setMatrixAt(i,m);block.setColorAt(i,rgb.setRGB((c>>16)/255,((c>>8)&255)/255,(c&255)/255));traits[i]=q;});
    geom.setAttribute('trait',new T.InstancedBufferAttribute(traits,1));scene.add(block);
  }
  // Rounded distant skyline: cupolas and punctuating spires, not a cadastral map.
  for(let j=0;j<10;j++){
    const side=j%2?-1:1,x=side*rng(47,163),z=j<4?rng(154,212):rng(-85,18),h=rng(10,17);
    round(x,h*.5,z,3.8,h,0xc19377);round(x,h,z,4.09,1,0xe5b27f);
    ball(x,h+.55,z,3.78,4.9,3.78,j%3===0?0xb68049:0x597b7f);
    prim('cone',x,h+5.5,z,.82,3.6,.82,0x3a3744);round(x,h+7.8,z,.095,1.76,0x9b6534);
  }
  // Plazas, canalside stone and avenue lawns.
  const limestone=0xd8a77c,pavement=0xb28b78,slate=0x46506b,grass=0x557660,rail=0x332433,amber=0xffd080;
  // Divide the streets into districts so the atmospheric perspective follows
  // the camera at the edge of each block, not just at the four map corners.
  for(let i=0;i<18;i++)for(let j=0;j<15;j++){
    const x=(i-8.5)*30.5,z=j<9?42-(j+.5)*33.33:102+(j-8.5)*33.33;
    box(x,-1.35,z,30.5,2.68,33.33,abs(x)<38?pavement:0x77787e);
  }
  // Cobblestones at pedestrian level, muted at a distance.
  const tiles=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#745b5a';c.fillRect(0,0,w,h);
    for(let j=0;j<16;j++)for(let k=-1;k<9;k++){
      const x=k*64+(j%2)*32,y=j*32;
      c.fillStyle=pick(['#ceaa8d','#d1a98b','#caa189','#caa487','#c9a78c','#d4ae8f']);
      c.fillRect(x+1,y+1,63,31);c.fillStyle='#ffddb5';c.fillRect(x+1,y+1,63,1);
    }
    for(let j=0;j<6200;j++){c.fillStyle=random()<.45?'#4c2f2432':'#f1d9bb2d';c.fillRect(rng(0,w),rng(0,h),rng(.6,2.1),rng(.6,1.6));}
  });uniform.paving=U(tiles);
  const paved=shader(shade+`
    varying vec3 pos;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}
  `,shade+`
    uniform sampler2D paving;
    varying vec3 pos;
    void main(){
      vec3 rgb=texture2D(paving,pos.xz*.149).rgb;
      rgb*=.91+.09*cos(pos.z*.43+pos.x*.23);
      gl_FragColor=vec4(atmos(surface(rgb,vec3(0,1,0),0.),pos,0.),1.);
    }`);
  for(const [x,z,w,d] of [[0,8,74,67],[26,117,172,29]]){
    const floor=object(new T.PlaneGeometry(w,d),paved);floor.rotation.x=-PI*.5;floor.position.set(x,0,z);
  }
  for(const side of [-1,1]){
    box(side*19,-.001,-84,22,.049,116,grass);
    box(side*18,.028,127,17,.058,29,grass);
    for(let k=0;k<27;k++){
      const x=(k*7+11)*side;
      box(x,.036,109.8,6.3,.042,.15,0xeecd9e);
      box(x,.048,37.53,6.3,.045,.13,0xe9bd8b);
      box(x,.019,112.4,6.91,.042,4.6,slate);
      box(x,.029,34,6.88,.051,5.3,slate);
    }
  }
  for(const z of [42,102]){
    box(0,-1.53,z,480,2.97,.32,0xad7760);
    box(0,-.22,z,480,.39,.52,limestone);
    for(let k=-24;k<=24;k++)box(k*7,-1.29,z,1.2,2.44,.59,0x976150);
  }
  flush();
  // Pont d'Iéna: five repeated arches and a walkable crossing.
  function bridge(x,wide=4.4,details=true){
    box(x,-.185,72,wide*2,.37,60,limestone);
    for(let i=0;i<=5;i++){
      const z=42+12*i;
      box(x,-1.55,z,wide*2+.19,2.8,1.34,0xb48770);
      if(i<5)for(let j=0;j<14;j++){
        const a=j/14*PI,b=(j+1)/14*PI;
        line([x,-2.65+2.12*sin(a),z+6-5.8*cos(a)],[x,-2.65+2.12*sin(b),z+6-5.8*cos(b)],wide*2,limestone,0,.58);
      }
      for(let side of [-1,1]){
        round(x+wide*side,-1.46,z,.69,2.82,0xba8a67);
        box(x+wide*side,-.14,z,1.53,.32,1.54,limestone);
      }
    }
    for(const side of [-1,1]){
      box(x+side*(wide-.11),.24,72,.36,.48,60,0xc99470);
      box(x+side*(wide-.11),.78,72,.41,.105,60,0xf4cb9e);
      for(let j=0;j<=100;j++)box(x+side*(wide-.11),.602,42+j*.6,.21,.31,.19,limestone);
      if(details)box(x+side*(wide-1.15),.012,72,.21,.023,59,0x786460);
    }
  }
  bridge(0);bridge(116,3.2,false);bridge(-103,3.4,false);
  flush();
  // Plane trees, clipped limes and pools of light on the quays.
  const halos=[];
  function lantern(x,z,h=3.25){
    const y=0;
    round(x,y+.18,z,.16,.36,rail);round(x,y+h*.44,z,.057,h*.87,rail);
    round(x,y+h*.8,z,.114,.17,rail);round(x,y+h*.91,z,.22,.085,rail);
    const j=h*.91+.283;
    box(x,j,z,.255,.46,.255,0xffda98,PI/4,1);
    prim('cone',x,j+.37,z,.29,.27,.29,rail);
    round(x,j+.58,z,.032,.19,rail);
    for(const dx of [-.14,.14])for(const dz of [-.14,.14])box(x+dx,j,z+dz,.022,.47,.022,rail);
    halos.push([x,j,z,1.85]);obstacles.push([x,z,.29]);
  }
  for(let k=0;k<6;k++)for(let side of [-1,1])lantern(side*4.14,42+k*12,3.33);
  for(let k=-13;k<=13;k++){
    if(!k)continue;
    const x=k*9+1.8;
    lantern(x,102.87);lantern(x,40.8);
    if(abs(k)<5){lantern(k*8,-21);lantern(k*8,abs(k)===1?27.5:24.4);}
  }
  for(const z of [41.65,102.4])for(const side of [-1,1]){
    const a=side*4.55;
    for(const h of [.17,.66])box(a+side*57,h,z,114,.043,.042,rail);
    for(let k=0;k<228;k++)box(a+side*k*.5,.35,z,k%4===0?.067:.025,.7,k%4===0?.066:.025,rail);
  }
  function tree(x,z,height,near=false){
    const t=height*.46,a=pick([0x214845,0x416054,0x3a5049,0x345957,0x395f4b,0x495244]);
    const leaf=pick([0x628161,0x7e8651,0x878c54,0x6c764e,0x8f8a4b]);
    round(x,t*.6,z,height*.032,t*1.24,0x634341);
    if(near)obstacles.push([x,z,.52]);
    const size=near?7:3;
    for(let j=0;j<size;j++){
      const r=(j+1)/size,theta=j*2.4,xx=x+cos(theta)*height*.194*r,zz=z+sin(theta)*height*.194*r;
      const y=height*(.82-.109*r+rng(-.055,.06)),w=height*rng(.172,.237);
      if(near&&j%2===0)line([x,t*.56,z],[xx,y,zz],.113,0x503535);
      ball(xx,y,zz,w,w*1.18,w,j%3===0?leaf:a);
    }
    if(near)round(x,.055,z,height*.32,.054,0x79564a);
  }
  for(let j=-24;j<=24;j++){
    const x=j*6.85;
    if(abs(x)>9.5)tree(x,29.4,rng(4.9,6.82),abs(x)<38);
    if(abs(x)>10)tree(x+2,117.4,rng(5.8,7.65),abs(x)<66);
    if(abs(x)>29)tree(x-2,38.15,rng(4.7,6.55));
    if(abs(x)>49)tree(x+1.64,103.9,rng(5.45,7.8));
  }
  for(const n of [-1,1]){
    for(let k=0;k<21;k++){
      const z=22-k*6.4;
      tree(n*23.1,z,rng(5.08,8.04),z>-24);
      if(z< -22)tree(n*9.4,z,rng(4.9,6.4));
    }
    for(let k=0;k<7;k++)tree(n*11.4,119+k*5.5,rng(4.83,7.48));
    const saved=seed;
    for(let k=0;k<7;k++){
      const z=120.3+k*4.2;
      tree(n*(24.3-3.8*cos(k*.5)),z,rng(5.1,7.8));
      tree(n*(31.2-2.6*sin(k*.7)),z+1.2,rng(4.7,6.6));
    }
    seed=saved;
    for(let k=0;k<7;k++)halos.push([n*8.05,1.05,116.3+k*4.52,2.52]);
    for(let k=0;k<13;k++)halos.push([n*(10.9+2.44*k),1.5,152.6-7.5*(1-cos(k*.13)),4.3]);
    const x=n*18.1;
    for(let z=-12;z<24;z+=8)lantern(x,z,3.55);
  }
  // Small human-scale wrought-iron benches facing the water.
  for(const z of [39,105.3])for(let j=-5;j<=5;j++){
    if(!j||z>100&&j===3)continue;
    const x=j*10.4,b=z===39?-1:1;
    for(const dx of [-.84,.84]){
      box(x+dx,.34,z,.071,.68,.084,rail);
      box(x+dx,.59,z+b*.24,.066,.91,.07,rail);
    }
    for(const t of [-1,0,1]){
      box(x,.53,z+.17*t,2.14,.092,.147,0x966443);
      box(x,.85+t*.12,z+b*.265,2.14,.092,.082,0xa3684b);
    }
    obstacles.push([x,z,1.02]);
  }
  for(let i=0;i<260;i++){
    const x=rng(-160,160),z=pick([33,34.37,112.3,114.1]);
    if(abs(x)<6)continue;
    box(x,.21,z,1.07,.43,.48,pick([0x344961,0xfcdfb8,0x83565f,0x86393c,0x826a6d]));
    box(x-.045,.49,z,.61,.274,.45,0x40505a);
    box(x+.55,.225,z,.03,.095,.41,amber,0,1);
  }
  flush();
  // Soft optical halos, instanced via a single points draw.
  const haloGeo=new T.BufferGeometry();
  haloGeo.setAttribute('position',new T.Float32BufferAttribute(halos.flatMap(v=>v.slice(0,3)),3));
  haloGeo.setAttribute('diam',new T.Float32BufferAttribute(halos.map(v=>v[3]),1));
  const halo=new T.Points(haloGeo,shader(`
    attribute float diam;
    varying float f;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=clamp(diam*810./max(1.,-p.z),3.,115.);
      f=smoothstep(1.,3.,-p.z);
    }`,`
    varying float f;uniform float dusk;
    void main(){
      float d=distance(gl_PointCoord,vec2(.5));
      gl_FragColor=vec4(1.,.542,.171,(.135+.60*dusk)*f*pow(max(0.,1.-2.*d),2.2));
    }`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  scene.add(halo);

  // A low glass-roofed bateau; the same boat is visible on the river and from the deck.
  const boats=[];
  function bateau(x,z,scale,dir,rate){
    const g=new T.Group();g.position.set(x,-2.26,z);g.scale.setScalar(scale);scene.add(g);
    box(0,.25,0,11.85,.63,2.64,0x20334b);
    box(0,.55,0,12.16,.17,2.68,0xa23d38);box(0,.69,0,11.74,.16,2.55,0xf2d5a6);
    box(0,1.31,0,8.35,1.16,2.09,0x405164);
    for(const side of [-1,1]){
      for(let k=-5;k<=5;k++){
        box(k*.72,1.35,side*1.09,.63,.69,.061,k%3?0xffc27c:0xffda9c,0,1);
        box(k*.72,1.93,side*.63,.62,.095,.91,0x96a9ba);
      }
      box(0,2.02,side*1.06,8.64,.112,.147,0xffeca8);
      box(0,.926,side*1.22,11.48,.061,.071,0xdee2d2);
      for(let k=-7;k<=7;k++)box(k*.73,.85,side*1.22,.035,.32,.034,rail);
      line([-5.71,-.10,side*1.2],[-13,-.10,side*2.01],.081,0xdfb4a6,0,.12);
      for(let j=0;j<9;j++)box(-6.5-j*.65,-.107,side*rng(.55,1.13),.46,.022,.15,0xd3cbbe);
    }
    box(4.38,1.44,0,1.4,1.47,1.76,0xf6d9bb);
    box(4.38,1.67,0,1.44,.54,1.77,0x405365);
    box(4.38,2.21,0,1.62,.127,1.98,0xd1563e);
    box(-5.37,1.97,0,.039,2.74,.04,rail);
    for(let k=0;k<3;k++)box(-5.56-.213*k,3.1,0,.219,.41,.033,[0x304373,0xf2dfcf,0xd13940][k]);
    flush(g);g.rotation.y=dir<0?PI:0;boats.push({g,x,z,dir,rate});
  }
  bateau(25.6,78,1.1,1,2.15);bateau(-45,55,.78,-1,2.8);
  // A tiny flock drifting across the warm western sky.
  const wings=[];
  for(let i=0;i<14;i++){
    const g=new T.Group(),phase=rng(0,TAU),A=rng(.62,1.14);
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.28,.16,.09,-.79,.17,.14,0,-.045,.17,-.26,.04,.25],3));
    shape.setIndex([0,1,4,0,4,3,1,2,4]);
    const m=new T.MeshBasicMaterial({side:T.DoubleSide,color:0x3d3147,toneMapped:false});
    const a=object(shape,m,g),b=object(shape,m,g);b.scale.x=-1;
    g.position.set(-1+(i%2===0?1:-1)*i*1.14,16+i*.43+rng(-1,1),19+i*.9);
    g.scale.setScalar(A);scene.add(g);wings.push({g,a,b,x:g.position.x,y:g.position.y,phase});
  }
  const mobile=innerWidth<innerHeight*.90;
  const start=[43.09,107.05,PI+.389],pitch=mobile ? .328 : .244;
  let onDeck=false,lit=false,night=0;
  function switchLights(){
    lit=!lit;
    for(const a of spots)if(a.action)a.actionLabel=lit?'回到黄昏':'等巴黎亮灯';
    window.dispatchEvent(new CustomEvent('lvyou:eiffel-lights',{detail:{on:lit}}));
  }
  const spots=[
    {x:start[0],z:start[1],heading:start[2],pitch,altitude:0,label:'塞纳河岸',description:'河上的游船从耶拿桥下驶过。巴黎为 1889 年世界博览会建起了这座铁塔。',actionLabel:'等巴黎亮灯',action:switchLights},
    {x:4.66,z:26.9,heading:PI+.255,pitch:.75,altitude:0,label:'塔下广场',description:'仰头看交叉的铁梁。四根塔脚，在地面围出边长约 125 米的正方形。',actionLabel:'等巴黎亮灯',action:switchLights},
    {x:1.85,z:5.61,heading:-.04,pitch:-.223,altitude:deck,journey:'lift',label:'二层观景台',description:'从约 115 米高处俯瞰，游船像一粒光，从桥的另一边浮出来。',actionLabel:'等巴黎亮灯',action:switchLights}
  ];
  function canWalk(x,z){
    if(onDeck){
      const a=max(abs(x),abs(z));return a<6.07&&a>5.23;
    }
    if(x< -62||x>64||z< -24||z>126)return false;
    if(z>41.37&&z<102.64&&abs(x)>3.76)return false;
    if(abs(abs(x)-14.25)<3.73&&abs(abs(z)-14.25)<3.73)return false;
    if(z>109.93&&z<114.9&&abs(x)>7)return false;
    if((z>117&&abs(x)<6.46)||(z>115&&abs(abs(x)-8.05)<.48))return false;
    if(z>=30.6&&z<=36.6&&abs(x)>7)return false;
    for(const [a,b,w,d,c,s] of walls){
      const u=x-a,v=z-b;
      if(abs(u*c-v*s)<w&&abs(u*s+v*c)<d)return false;
    }
    for(const [a,b,r] of obstacles)if(abs(x-a)<r&&abs(z-b)<r&&hypot(x-a,z-b)<r)return false;
    return true;
  }
  // A virtual guided lift, not the machinery or path of a physical elevator.
  function cameraPath(from,to,progress){
    const up=from.y<to.y;
    const a=up?from:to,b=up?to:from;
    const p=up?progress:1-progress;
    const sx=a.x<0?-1:1,sz=a.z<0?-1:1;
    const gap=hypot(abs(a.x)-18,abs(a.z)-18);
    const glide=smooth((gap-17)/17);
    const reach=.31+.063*glide;
    const approach=smooth(p/reach);
    // From the quay, clear the avenue of plane trees. From the plaza, skim
    // directly along the inclined pier instead of taking an aerial detour.
    const rise=glide*8.25;
    const ride=smooth((p-.075-.115*glide)/(.852-.115*glide));
    const y=mix(a.y+rise*smooth(p/.22),b.y,ride);
    const bend=radius(max(0,y-1.65)/s)*s;
    const inSquare=max(abs(a.x),abs(a.z))<18.4;
    const leadZ=abs(a.z)>=abs(a.x);
    const easing=inSquare?smooth((p/reach-.62)/.38):approach;
    let x=mix(a.x,sx*(bend+1.09),leadZ?easing:approach);
    let z=mix(a.z,sz*(bend+1.58),leadZ?approach:easing);
    const short=t=>t-Math.round(t/TAU)*TAU;
    // A visitor may have walked around the deck. Travel around its edge on
    // the way out instead of interpolating straight through the central core.
    if(p>.815){
      const f=smooth((p-.815)/.185),phi=Math.atan2(x,z);
      const angle=phi+short(Math.atan2(b.x,b.z)-phi)*f;
      const outer=mix(max(abs(x),abs(z)),max(abs(b.x),abs(b.z)),f);
      const r=outer/max(abs(sin(angle)),abs(cos(angle)));
      x=r*sin(angle);z=r*cos(angle);
    }
    const yaw=a.yaw+short(b.yaw-a.yaw)*smooth((p-.069)/.795);
    const pitch=mix(a.pitch,b.pitch,smooth((p-.097)/.58));
    return {x,y,z,yaw,pitch};
  }
  function update(t,dt,reduced){
    const k=reduced?0:t;
    if(reduced)night=lit?1:0;
    else night=clamp(night+(lit?1:-1)*dt*.38);
    uniform.dusk.value=smooth(night);uniform.clock.value=k;
    for(const {g,x,dir,rate} of boats){
      g.position.x=(((x+dir*rate*k+205)%410)+410)%410-205;
      g.rotation.z=.008*sin(k*1.24+x);
    }
    for(const {g,a,b,x,y,phase} of wings){
      g.position.x=((x+57+1.65*k)%114)-57;
      g.position.y=y+.78*sin(k*.53+phase);
      a.rotation.z=.48*sin(k*4.16+phase);b.rotation.z=-a.rotation.z;
    }
  }
  return {start,startPitch:pitch,spots,canWalk,ground:()=>onDeck?deck:0,
    get speed(){return onDeck?2.37:6.6;},cameraPath,update,
    arrive:spot=>{onDeck=spot?.journey==='lift';}
  };
}

