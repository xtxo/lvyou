// Moon, atmosphere, wet stone and moat. All maps generated locally.
// Surface output goes directly through the same display-space palette on water and land.
export function night(T,scene,rnd){
  const u=x=>({value:x});
  function texture(w,h,paint){
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    const ctx=c.getContext('2d');paint(ctx,w,h);
    const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=2;
    return tex;
  }
  const noise=texture(256,256,(c,w,h)=>{
    const d=c.createImageData(w,h);
    for(let i=0;i<d.data.length;i+=4){for(let j=0;j<3;j++)d.data[i+j]=rnd()*255;d.data[i+3]=255}
    c.putImageData(d,0,0);
  });
  const stone=texture(512,256,(c,w,h)=>{
    c.fillStyle='#4d4d4d';c.fillRect(0,0,w,h);
    for(let y=0;y<8;y++){
      let l=y%2?-41:0;const k=70+8*(y%2);
      for(let i=0;i<8;i++){
        const r=i===7?w-(y%2?41:0):Math.min(l+k+Math.round(20*rnd()-14),w-(7-i)*48);
        const tone=144+rnd()*72;
        for(const offset of [0,w]){
          const set=(n)=>{c.fillStyle='rgb('+n+','+n+','+n+')'};
          const x=l+offset;
          set(tone*.52);c.fillRect(x,y*32,r-l-1.4,30.6);
          set(tone*1.23);c.fillRect(x,y*32,r-l-2.8,29);
          set(tone);c.fillRect(x+1.5,y*32+1.4,r-l-3.8,27.1);
          for(let j=0;j<75;j++){
            set(tone*(.72+rnd()*.51));
            c.fillRect(x+2+rnd()*(r-l-6),y*32+2+rnd()*26,rnd()*2.4,rnd()*1.5);
          }
        }
        l=r;
      }
    }
    const data=c.getImageData(0,0,w,h),d=data.data;
    for(let i=0;i<d.length;i+=4)d[i]=d[i]+(rnd()-.5)*56;
    c.putImageData(data,0,0);
  });
  const city=texture(2048,192,(c,w,h)=>{
    c.fillStyle='#000';c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){
      for(let x=0;x<w;){
        const a=x*2*Math.PI/w;
        const y=~~(96+16*i+10*Math.sin(a*8)+12*Math.sin(a*3)-rnd()*20-rnd()**10*47);
        let span=~~(4+10*rnd());if(y<63)span+=5;
        const gray=['#370000','#8b0000','#d60000'][i];c.fillStyle=gray;
        c.fillRect(x,y,span,h-y);if(rnd()<.4)c.fillRect(x+2,y-3,span-3,5);
        if(rnd()<.23)c.fillRect(x+2,y-8,1,8);
        for(let j=y+3;j<h;j+=3){
          for(let k=x+2;k<x+span-1;k+=3){
            if(rnd()<.58)continue;
            c.fillStyle=rnd()<.8?'#bea613':'#9c014f';c.fillRect(k,j,1.4,1);
          }
        }
        x+=span+~~(rnd()*4);
      }
    }
  });
  const un={now:u(0),delay:u(-1),salt:u(noise),bricks:u(stone),city:u(city),reflected:u(0)};
  function material(v,f,other={}){
    return new T.ShaderMaterial({uniforms:un,vertexShader:v,fragmentShader:f,toneMapped:false,...other});
  }
  const sky=new T.Mesh(new T.SphereGeometry(310,44,20),material(`
    varying vec3 viewRay;
    void main(){viewRay=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}
  `,`
    varying vec3 viewRay; uniform sampler2D salt,city; uniform float now,delay;
    float n(vec2 p){return texture2D(salt,p/256.).g;}
    float cloud(vec2 p){return .56*n(p)+.24*n(p*2.03)+.13*n(p*4.17)+.07*n(p*9.1);}
    void main(){
      vec3 d=normalize(viewRay);
      float h=max(.0,d.y), a=atan(d.x,-d.z), band=abs(d.y);
      vec3 moon=normalize(vec3(-.162,.516,-1.));
      float dist=length(moon-d);
      float haze=exp(-6.*h),glow=exp(-7.*dist);
      vec3 col=mix(vec3(.055,.088,.215),vec3(.189,.277,.497),exp(-2.4*h));
      col=mix(col,vec3(.734,.446,.415),exp(-10.*h)*(.83+.17*cos(3.*a)));
      col+=vec3(.03,.125,.23)*exp(-20.*abs(h-.175));
      col+=vec3(.18,.2,.2)*glow+vec3(.154,.139,.1)*exp(-23.*dist);
      vec2 s=vec2(a,asin(clamp(d.y,-1.,1.)))*132.;
      float star=step(.964,n(floor(s)+.5))*(1.-smoothstep(.013,.158,length(fract(s)-.5)));
      col+=star*.65*smoothstep(.16,.4,h);
      // Atmosphere with high brush-like striations and a softly marbled moon.
      vec2 p=vec2(d.x*12.-d.z*2.,h*73.+d.x*3.)/(h+.46);
      p.x+=now*.034; p.y+=cloud(p*.099)*9.;
      float c=cloud(p),alpha=smoothstep(.465,.73,c)*smoothstep(.02,.12,h)*(1.-smoothstep(.53,.85,h));
      float lunar=1.-smoothstep(.039,.041,dist);
      vec3 disc=vec3(1.08,1.,.835)-vec3(.098,.117,.121)*cloud(d.xy*53.);
      col=mix(col,disc,lunar);
      col=mix(col,mix(vec3(.64,.452,.515),vec3(.265,.37,.53),smoothstep(.04,.265,h)) + .07*glow,alpha*.37);
      if(d.y<.25){
        vec3 cityMask=texture2D(city,vec2(.5+a/6.283185,max(.006,.164+d.y*3.32))).rgb;
        vec3 distant=mix(vec3(.39,.342,.431),vec3(.106,.154,.263),cityMask.r);
        distant+=vec3(.89,.49,.163)*cityMask.g+vec3(.36,.735,.85)*cityMask.b;
        col=mix(col,distant,smoothstep(.01,.22,cityMask.r)*(1.-smoothstep(.215,.25,d.y)));
      }
      col+=vec3(.097,.046,.017)*haze*smoothstep(0.,2.,delay);
      gl_FragColor=vec4(col,1.);
    }
  `,{side:T.BackSide,depthWrite:false}));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const common=`
    uniform float delay,now,reflected;
    uniform sampler2D salt;
    float wave(vec3 p){
      float d=distance(p.xz,vec2(35.,1.));
      return smoothstep(.0,.7,delay-.038*d);
    }
    vec3 fog(vec3 c,vec3 p){
      float d=distance(cameraPosition,p);
      float t=1.-exp(-.000058*d*d);
      return mix(c,vec3(.235,.253,.391)+vec3(.078,.039,.018)*exp(-.09*abs(p.y)),t);
    }
    float noise(vec2 p){return texture2D(salt,p/256.).r;}
  `;
  const mat=material(`
    attribute vec3 pigment; attribute float surface;
    varying vec2 uv0; varying vec3 tint; varying vec3 pt; varying float typeId;
    void main(){
      pt=position;uv0=uv;tint=pigment;typeId=surface;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,common+`
    uniform sampler2D bricks;
    varying vec2 uv0; varying vec3 tint; varying vec3 pt; varying float typeId;
    void main(){
      if(reflected>.5 && pt.y< -1.26)discard;
      float k=typeId;
      vec3 c=tint;
      vec2 uv=uv0;
      float w=wave(pt);
      if(k<.5){
        c*=.9+.16*noise(uv*1.71);
        c+=vec3(.096,.044,.016)*w;
      }else if(k<1.5){
        // Lime mortar and aged blue brick; pools of uplighting on the stone.
        vec2 tex=uv*vec2(.227,.478);
        float g=texture2D(bricks,tex).r;
        float stain=noise(uv*vec2(.44,.24))+noise(uv*vec2(2.,.28))*.42;
        float x=mod(uv.x+2.75,5.5)-2.75;
        float high=max(0.,pt.y);
        float wash=exp(-2.9*abs(x)/(1.6+high*.65))*(.9*exp(-.17*high)+.28);
        float cap=exp(-2.8*abs(high-7.22));
        float arch=exp(-.6*abs(abs(pt.x)-3.25))*(1.-smoothstep(4.,7.,high));
        vec3 warm=vec3(.84,.386,.125);
        c+=warm*(.09+.155*w+(.55+.24*w)*wash+.48*cap+.4*arch)*smoothstep(-1.2,.15,pt.y);
        c*= (.43+.83*g)*(.73+.31*stain);
        c*=.65+.35*smoothstep(-1.21,.05,pt.y);
      }else if(k<2.5){
        // Sandstone paving; long amber reflections on damp flags.
        float g=texture2D(bricks,uv*vec2(.132,.212)).r;
        float court=step(pt.y,1.);
        vec2 a=court>.5?vec2(pt.x,pt.z):pt.zx;
        float s=court>.5?(pt.z>6.?3.04:11.8):2.92;
        float q=abs(abs(a.x)-s);
        float stripe=abs(mod(a.y+3.,6.)-3.);
        float wet=(.65*noise(uv*vec2(4.,.65))+.35*noise(uv*16.));
        float wash=exp(-.22*(q*q+stripe*stripe));
        float halo=exp(-q*1.12)*(.07+wet*.13);
        c+=vec3(.736,.345,.126)*(wash*(.51+.37*w)+halo);
        if(court>.5){
          float path=exp(-.081*pt.x*pt.x);
          float arch=exp(-.16*min(abs(pt.z),abs(pt.z+35.)));
          c+=vec3(.9,.42,.082)*arch*(.77*wet+.25)*path;
          c+=vec3(.18,.163,.135)*(1.-smoothstep(.03,.102,abs(abs(pt.x)-2.34)));
        }
        c*=(.39+.83*g)*(.66+.62*wet);
      }else if(k<3.5){
        // Backlit wooden fretwork, dark frames and highlighted paper panes.
        vec2 tile=fract(uv*vec2(6.,4.));
        vec2 border=min(tile,1.-tile);
        float ip=min(border.x,border.y);
        float bar=smoothstep(.018,.087,ip);
        float diamond=abs(abs(tile.x-.5)+abs(tile.y-.5)-.343);
        bar*=.58+.42*smoothstep(.008,.065,diamond);
        c=mix(vec3(.201,.088,.078),c+vec3(.15,.175,.12)*w,bar);
      }else if(k<4.5){
        // Horizontal ribs, vertical silk seams, warm heart, darker red edges.
        float rib=.87+.13*cos(uv.y*144.5);
        float seam=.9+.10*smoothstep(.009,.105,abs(fract(uv.x*12.)-.5));
        float hot=pow(max(0.,1.-abs(.5-uv.y)*1.68),1.3);
        c=vec3(1.17,.22+.35*hot,.06+.14*hot)*rib*seam;
        c*=tint*(1.+.23*w); c+=vec3(.074,.254,.122)*w;
      }else if(k<5.5){
        // Roll tiles with alternating troughs and circular drip edges.
        float tooth=fract(uv.x*4.2);
        float seam=fract(uv.y*3.3);
        float ridge=.77+.30*pow(max(0.,sin(tooth*3.14159)),2.);
        c*=ridge*(.77+.23*smoothstep(.016,.121,seam));
        c+=vec3(.1,.134,.163)*smoothstep(.635,.85,tooth)*(1.-smoothstep(.82,.95,tooth));
        c+=vec3(.176,.084,.023)*w;
      }else if(k<6.5){
        c*=.73+.35*noise(uv*vec2(3.,45.));
        c+=vec3(.118,.041,.01)*w;
      }else{
        c*=.91+.12*cos(uv.x*83.);
        c+=vec3(.245,.267,.155)*w;
      }
      gl_FragColor=vec4(fog(c,pt),1.);
    }
  `,{side:T.DoubleSide});
  function halos(lights){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(a=>a.slice(0,3)),3));
    g.setAttribute('diameter',new T.Float32BufferAttribute(lights.map(a=>a[3]),1));
    g.setAttribute('power',new T.Float32BufferAttribute(lights.map(a=>a[4]),1));
    const p=new T.Points(g,material(common+`
      attribute float diameter,power; varying float strength;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(diameter*520./max(.03,-v.z),4.,196.);
        strength=power*(1.+.61*wave(position))*smoothstep(.0,1.6,-v.z);
      }
    `,`
      varying float strength;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(1.,.467,.112,strength*pow(max(.0,1.-d),2.5));
      }
    `,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    p.renderOrder=4;scene.add(p);
  }
  // Reflect the actual gate and the moving lights in a half-resolution pass.
  // The moat never gets a camera of its own unless it is visible.
  function moat(){
    const mobile=matchMedia('(pointer: coarse)').matches;
    const rt=new T.WebGLRenderTarget(mobile?352:640,mobile?512:416,{depthBuffer:true});
    un.mirrorMap=u(rt.texture);un.reflectionVP=u(new T.Matrix4());
    const g=new T.PlaneGeometry(238,28); g.rotateX(-Math.PI/2);g.translate(0,-1.26,20);g.computeBoundingBox();
    const surface=new T.Mesh(g,material(`
      uniform mat4 reflectionVP;
      varying vec3 pt; varying vec4 reflectedPos;
      void main(){
        pt=position; reflectedPos=reflectionVP*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,common+`
      uniform sampler2D mirrorMap;
      varying vec3 pt; varying vec4 reflectedPos;
      void main(){
        vec2 uv=reflectedPos.xy/reflectedPos.w*.5+.5;
        vec2 p=pt.xz;
        float t=now;
        float a=noise(p*vec2(1.4,7.3)+vec2(.83*t,.03*t))-.5;
        float b=noise(p*vec2(3.7,15.)-vec2(.38*t,.43*t))-.5;
        float c=noise(p*vec2(.45,1.55)+t*.23)-.5;
        float m=a+.5*b+c*.28;
        uv+=vec2(.008*(a+b)+.014*c,.036*m+.008*sin(p.y*1.89+t*.93));
        vec3 r=texture2D(mirrorMap,clamp(uv,.002,.998)).rgb;
        vec3 r2=texture2D(mirrorMap,clamp(uv+vec2(.003*c,.003*a),.002,.998)).rgb;
        float fres=pow(1.-max(0.,normalize(cameraPosition-pt).y),4.);
        vec3 col=mix(vec3(.035,.097,.148),vec3(.67,.85,1.)*(.76*r+.24*r2),.48+.42*fres);
        col+=vec3(.84,.51,.277)*r.r*r.r*(.24+max(0.,m)*.48);
        col+=vec3(.18,.27,.36)*smoothstep(.33,.66,m)*(.62+fres);
        gl_FragColor=vec4(col,1.);
      }
    `));
    surface.renderOrder=1; scene.add(surface);
    const mirror=new T.PerspectiveCamera(), dir=new T.Vector3(), prev=new T.Matrix4();
    const frustum=new T.Frustum(),vp=new T.Matrix4();
    let last=-2, lastDelay=-2;
    surface.onBeforeRender=(r,world,camera)=>{
      if(!surface.visible||camera.position.y< -1.25)return;
      // A wide, thin plane's culling sphere reaches into the barbican even
      // when all the water is behind us. Avoid a second render on the stairs.
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      if(!frustum.setFromProjectionMatrix(vp).intersectsBox(g.boundingBox))return;
      const t=un.now.value,delay=un.delay.value;
      if(prev.equals(camera.matrixWorld)&&t-last<.33&&Math.abs(delay-lastDelay)<.095)return;
      last=t;lastDelay=delay;prev.copy(camera.matrixWorld);
      mirror.position.copy(camera.position);mirror.position.y=-2.52-camera.position.y;
      camera.getWorldDirection(dir);dir.y=-dir.y;
      mirror.up.set(0,-1,0);
      mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld();
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      un.reflectionVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const old=r.getRenderTarget();surface.visible=false;un.reflected.value=1;
      try{r.setRenderTarget(rt);r.render(world,mirror);}
      finally{r.setRenderTarget(old);un.reflected.value=0;surface.visible=true;}
    };
  }
  return {mat,un,common,texture,material,moat,halos};
}

