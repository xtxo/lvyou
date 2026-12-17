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
  let wallSeed=0;
  const noise=texture(256,256,(c,w,h)=>{
    const d=c.createImageData(w,h);
    for(let i=0;i<d.data.length;i+=4){for(let j=0;j<3;j++){const q=rnd();wallSeed=q*4294967296;d.data[i+j]=q*255;}d.data[i+3]=255}
    c.putImageData(d,0,0);
  });
  const stone=texture(512,256,(c,w,h)=>{
    c.fillStyle='#4d4d4d';c.fillRect(0,0,w,h);
    for(let y=0;y<8;y++){
      let l=y%2?-32:0;const end=w+l;
      for(let i=0;i<8;i++){
        const r=i===7?end:end-(7-i)*64+Math.round(20*rnd()-10);
        const tone=148+rnd()*65;
        for(const offset of [0,w]){
          const set=(n)=>{c.fillStyle='rgb('+n+','+n+','+n+')'};
          const x=l+offset;
          set(tone*.60);c.fillRect(x,y*32,r-l-.84,31.16);
          set(tone*1.24);c.fillRect(x,y*32,r-l-1.95,30);
          set(tone);c.fillRect(x+1.04,y*32+1.03,r-l-3.2,27.89);
          for(let j=0;j<75;j++){
            set(tone*(.72+rnd()*.51));
            c.fillRect(x+2+rnd()*(r-l-6),y*32+2+rnd()*26,rnd()*2.4,rnd()*1.5);
          }
          // Sparse, chipped arrises cut into the face, not a second decal.
          if((i+5*y)%9===3){
            const a=x+(r-l)*.61,b=y*32;
            c.beginPath();c.moveTo(a,b+1);c.lineTo(a-2,b+5);c.lineTo(a-1,b+8);
            c.lineTo(a-6,b+13);c.lineTo(a-7,b+19);c.lineTo(a-5,b+13);
            c.lineTo(a,b+8);c.lineTo(a-1,b+5);c.lineTo(a+1.6,b+1);
            set(tone*.54);c.fill();
          }
        }
        l=r;
      }
    }
    const data=c.getImageData(0,0,w,h),d=data.data;
    // Single mip chain: R = face tone, G = polish, B = intact surface.
    // Reuse the grain sample so city/lotus/lantern RNG stays unchanged.
    for(let i=0;i<d.length;i+=4){
      const t=d[i],grain=rnd()-.5,face=Math.min(1,Math.max(0,(t-94)/48+grain*.29));
      d[i]=t+grain*52;
      d[i+1]=face*(137+(179-t)*2.84+grain*126);
      d[i+2]=face*255;
    }
    c.putImageData(data,0,0);
  });
  // Put the original masonry bake back on the wall only. A single-channel
  // map is generated in memory; the newer paving keeps its own finish.
  const wallRnd=()=>((wallSeed=(Math.imul(wallSeed,1664525)+1013904223)>>>0)/4294967296);
  function wallLuma(w,h,paint){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    paint(ctx,w,h);
    const rgba=ctx.getImageData(0,0,w,h).data, red=new Uint8Array(w*h);
    // Canvas row 0 is the top, while WebGL data rows begin at the bottom.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)red[y*w+x]=rgba[((h-1-y)*w+x)*4];
    const tex=new T.DataTexture(red,w,h,T.RedFormat);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=2;
    tex.generateMipmaps=true;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  }
  const warmMasonry=wallLuma(512,256,(c,w,h)=>{
    c.fillStyle='#4d4d4d';c.fillRect(0,0,w,h);
    for(let y=0;y<8;y++){
      let l=y%2?-41:0;const k=70+8*(y%2);
      for(let i=0;i<8;i++){
        const r=i===7?w-(y%2?41:0):Math.min(l+k+Math.round(20*wallRnd()-14),w-(7-i)*48);
        const tone=144+wallRnd()*72;
        for(const offset of [0,w]){
          const set=(n)=>{c.fillStyle='rgb('+n+','+n+','+n+')'};
          const x=l+offset;
          set(tone*.52);c.fillRect(x,y*32,r-l-1.4,30.6);
          set(tone*1.23);c.fillRect(x,y*32,r-l-2.8,29);
          set(tone);c.fillRect(x+1.5,y*32+1.4,r-l-3.8,27.1);
          for(let j=0;j<75;j++){
            set(tone*(.72+wallRnd()*.51));
            c.fillRect(x+2+wallRnd()*(r-l-6),y*32+2+wallRnd()*26,wallRnd()*2.4,wallRnd()*1.5);
          }
        }
        l=r;
      }
    }
    const data=c.getImageData(0,0,w,h),d=data.data;
    for(let i=0;i<d.length;i+=4)d[i]=d[i]+(wallRnd()-.5)*56;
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
  const un={vista:u(0),now:u(0),delay:u(-1),salt:u(noise),bricks:u(stone),warmMasonry:u(warmMasonry),city:u(city),reflected:u(0)};
  function material(v,f,other={}){
    return new T.ShaderMaterial({uniforms:un,vertexShader:v,fragmentShader:f,toneMapped:false,...other});
  }
  // The opening portrait view sees a taller strip of sky. Set the lunar
  // bearing once per visit; it stays in the world on turns and in the moat.
  un.lunarDir=u((innerWidth<innerHeight*.82?
    new T.Vector3(innerWidth<360?-.295:-.274,.535,-1):new T.Vector3(-.082,.327,-1)).normalize());
  const sky=new T.Mesh(new T.SphereGeometry(310,44,20),material(`
    varying vec3 viewRay;
    void main(){viewRay=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}
  `,`
    varying vec3 viewRay; uniform sampler2D salt,city; uniform vec3 lunarDir; uniform float now,delay,vista;
    float n(vec2 p){return texture2D(salt,p/256.).g;}
    float cloud(vec2 p){return .56*n(p)+.24*n(p*2.03)+.13*n(p*4.17)+.07*n(p*9.1);}
    void main(){
      vec3 d=normalize(viewRay);
      float h=max(.0,d.y), a=atan(d.x,-d.z);
      vec3 moon=lunarDir;
      float dist=length(moon-d);
      float haze=exp(-6.*h),glow=exp(-7.*dist);
      vec3 col=mix(vec3(.022,.044,.116),vec3(.148,.297,.566),exp(-2.21*h));
      col=mix(col,vec3(.664,.427,.402),exp(-9.7*h)*(.75+.22*cos(3.*a)));
      col+=vec3(.024,.091,.175)*exp(-14.*abs(h-.164));
      col+=vec3(.147,.215,.258)*glow+vec3(.244,.225,.185)*exp(-21.*dist);
      vec2 s=vec2(a,asin(clamp(d.y,-1.,1.)))*132.;
      float star=step(.964,n(floor(s)+.5))*(1.-smoothstep(.013,.158,length(fract(s)-.5)));
      col+=star*.45*smoothstep(.145,.44,h)*smoothstep(.06,.31,dist);
      // Strata of high cirrus: a cold silver edge near the moon, thinning
      // to dusty rose along the horizon. No sky textures or cloud raymarch.
      vec2 p=vec2(d.x*13.-d.z*2.,h*62.+d.x*3.1)/(h+.46);
      p.x+=now*.024; p.y+=cloud(p*.096)*8.;
      float c=cloud(p),alpha=smoothstep(.413,.76,c)*smoothstep(.016,.12,h)*(1.-smoothstep(.57,.84,h));
      vec3 disc=vec3(1.028,.997,.883)-vec3(.139,.148,.14)*cloud(d.xy*66.);
      float edge=1.-smoothstep(.18,.32,abs(c-.51));
      vec3 veil=mix(vec3(.58,.367,.414),vec3(.183,.305,.483),smoothstep(.04,.27,h));
      col=mix(col,veil+.23*glow,alpha*.48);
      col+=vec3(.048,.074,.098)*edge*alpha*(.29+glow);
      col=mix(col,disc,1.-smoothstep(.033,.035,dist));
      if(vista>.5){
        // The panorama sees below the horizon. Soften the distant skyline
        // into atmosphere instead of stretching its bottom texel downward.
        float horizon=exp(-12.*abs(d.y+.01));
        vec3 dusk=mix(vec3(.28,.35,.52),vec3(.88,.53,.347),horizon);
        vec3 cityMask=texture2D(city,vec2(.5+a/6.283185,clamp(.69+d.y*7.,.015,.985))).rgb;
        vec3 distantView=mix(vec3(.51,.386,.424),vec3(.236,.255,.377),cityMask.r);
        distantView+=vec3(.52,.29,.108)*cityMask.g+vec3(.18,.37,.49)*cityMask.b;
        col=mix(col,dusk,.65*(1.-smoothstep(.02,.095,d.y)));
        col=mix(col,distantView,smoothstep(.01,.22,cityMask.r)*(1.-smoothstep(.017,.05,d.y)));
        col=mix(col,vec3(.235,.266,.394),1.-smoothstep(-.121,-.046,d.y));
      }else if(d.y<.25){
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
      float t=1.-exp(-.000052*d*d);
      return mix(c,vec3(.14,.212,.35)+vec3(.065,.031,.017)*exp(-.14*abs(p.y)),t);
    }
    vec3 wallFog(vec3 c,vec3 p){
      float d=distance(cameraPosition,p);
      float t=1.-exp(-.000058*d*d);
      return mix(c,vec3(.235,.253,.391)+vec3(.078,.039,.018)*exp(-.09*abs(p.y)),t);
    }
    float gateDepth(vec3 p){return min(abs(p.z),abs(p.z+34.));}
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
    uniform sampler2D bricks,warmMasonry; uniform vec3 lunarDir;
    varying vec2 uv0; varying vec3 tint; varying vec3 pt; varying float typeId;
    void main(){
      if(reflected>.5 && pt.y< -1.26)discard;
      vec3 N=normalize(cross(dFdx(pt),dFdy(pt)));
      float k=typeId;
      vec3 c=tint;
      vec2 uv=uv0;
      float w=wave(pt);
      if(k<.5){
        c*=.9+.16*noise(uv*1.71);
        c+=vec3(.096,.044,.016)*w;
        // Near-bank balustrade, a hand-rubbed rail between stone uprights.
        if(abs(pt.z-34.24)<.15 && pt.y<1.045 && pt.y>0.){
          float y=pt.y;
          float grain=noise(vec2(pt.x*7.,y*108.+pt.z*68.));
          float cap=max(0.,N.y);
          if(tint.r>1.35*tint.g){
            float edge=min(abs(y-.295),abs(y-.778));
            c*=.693+.44*grain;
            c+=vec3(.194,.142,.087)*(1.-smoothstep(.003,.017,edge));
          }else{
            c*=.697+.326*grain+.273*noise(uv*71.);
            c*=.76+.24*smoothstep(.014,.32,y);
          }
          c+=vec3(.089,.153,.222)*cap+vec3(.023,.029,.041)*grain;
        }
      }else if(k<1.5){
        // Lime mortar and aged blue brick; pools of uplighting on the stone.
        // Preserve brick proportions on the inside of the arch. Face
        // walls and their light pools retain the original UV coordinates.
        vec2 masonryUv=uv;
        float rise=pt.y-2.71;
        if(rise>0.&&rise<2.61&&abs(pt.x)<2.601&&gateDepth(pt)<4.){
          masonryUv=vec2(pt.z,2.71+2.6*atan(rise,abs(pt.x)));
        }
        vec2 tex=masonryUv*vec2(.227,.478);
        float g=texture2D(warmMasonry,tex).r;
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
        // Keep the original wall's neutral ashlar and broad amber pools,
        // without the new blue fill or highlight rolloff on top.
        gl_FragColor=vec4(wallFog(c,pt),1.);
        return;
      }else if(k<2.5){
        // Worn flags: broad dry bodies, narrow polish catches light only on
        // intact faces. Everything is anchored in metres, including the grain.
        vec3 flag=texture2D(bricks,uv*vec2(.134,.245)).rgb;
        float rub=noise(uv*vec2(1.7,.83));
        float grit=noise(uv*vec2(22.,19.));
        float polish=smoothstep(.26,.83,.46*flag.g+.36*rub+.18*grit)*flag.b;
        bool wall=pt.y>1.;
        bool plaza=!wall&&pt.z>34.;
        bool inside=!wall&&pt.z< -4.&&pt.z> -30.;
        bool crossWall=wall&&(pt.z>=-4.||pt.z<=-30.);
        bool towerSide=wall&&!crossWall;
        // In row space X crosses the street, Y runs along the lamps.
        vec2 a=crossWall||plaza?pt.zx:pt.xz;
        vec2 eye=crossWall||plaza?cameraPosition.zx:cameraPosition.xz;
        if(crossWall&&pt.z< -30.){a.x+=34.;eye.x+=34.;}
        // Match lantern offsets, spacings and first posts in xian.js.
        float s=crossWall?2.71:towerSide?22.645:inside?11.85:2.59;
        float across=plaza?35.9:(a.x<0.?-s:s);
        float pitch=plaza?14.24:6.;
        float phase=plaza?4.775:crossWall?13.:towerSide?-7.:inside?-8.96:0.;
        float y=plaza||crossWall?abs(a.y):a.y;
        float stripe=mod(y-phase+.5*pitch,pitch)-.5*pitch;
        float q=a.x-across;
        float wash=exp(-.23*(q*q+stripe*stripe));
        float halo=exp(-abs(q)*1.12)*(.07+rub*.13);
        c+=vec3(.736,.345,.126)*(wash*(.408+.37*w)+halo);
        if(!wall){
          float path=exp(-.081*pt.x*pt.x);
          float arch=exp(-.16*min(abs(pt.z),abs(pt.z+34.)));
          c+=vec3(.89,.42,.107)*arch*(.45*rub+.41)*path;
          c+=vec3(.16,.143,.109)*(1.-smoothstep(.034,.09,abs(abs(pt.x)-2.34)));
        }
        c*=(.36+.91*flag.r)*(.84+.32*rub-.09*polish);
        // Reproject the nearby lamp row into the floor plane, then soften
        // the reflected image along the direction to the eye (grazing lobe).
        vec2 ray=a-eye;
        float h=max(.16,cameraPosition.y-pt.y);
        float lh=inside?.69:2.90;
        float f=h/(lh+h);
        vec2 p=a+ray*lh/h;
        float axis=plaza?p.x-35.9:p.x-(p.x<0.?-s:s);
        float along=plaza||crossWall?abs(p.y):p.y;
        float nearest=mod(along-phase+.5*pitch,pitch)-.5*pitch;
        vec2 d=vec2(axis,plaza||crossWall?nearest*sign(p.y):nearest)*f;
        float side=dot(d,vec2(-ray.y,ray.x))*inversesqrt(dot(ray,ray)+.001);
        float sheen=1./(1.+dot(d,d)*1.42+side*side*(17.+76.*polish));
        if(inside){
          // Three high strings, broken along the joints on the court floor.
          vec2 at=a+ray*5.6/h;
          vec2 bulbs=vec2(clamp(floor(at.x*.5+.5)*2.,-14.,14.),clamp(floor((at.y+18.)*.1+.5)*10.-18.,-28.,-8.));
          vec2 flare=(at-bulbs)*vec2(19.,1.65)*(h/(h+5.6));
          sheen+=.42/(1.+dot(flare,flare));
        }
        float sky=1.-h*inversesqrt(dot(ray,ray)+h*h);
        c+=vec3(.05,.101,.164)*sky*sky*(.3+polish);
        c+=vec3(.96,.49,.146)*sheen*(.021+.495*polish)*(.8+.3*w);
        // Narrow contact shadow at the feet of the rampart lanterns.
        if(crossWall){
          vec2 post=vec2(abs(a.x)-3.283,stripe);
          c*=.63+.37*smoothstep(.1,.46,length(post));
        }
      }else if(k<3.5){
        // Backlit wooden fretwork, dark frames and highlighted paper panes.
        vec2 tile=fract(uv*vec2(6.,4.));
        vec2 border=min(tile,1.-tile);
        float ip=min(border.x,border.y);
        float bar=smoothstep(.018,.087,ip);
        float diamond=abs(abs(tile.x-.5)+abs(tile.y-.5)-.343);
        bar*=.58+.42*smoothstep(.008,.065,diamond);
        vec2 pane=uv-.5;
        float lamp=max(0.,1.-3.45*dot(pane,pane));
        vec3 paper=c*(.81+.31*lamp)+vec3(.11,.16,.073)*lamp+vec3(.113,.17,.1)*w;
        c=mix(vec3(.169,.071,.052),paper,bar);
      }else if(k<4.5){
        // Horizontal ribs, vertical silk seams, warm heart, darker red edges.
        float rib=.87+.13*cos(uv.y*144.5);
        float seam=.9+.10*smoothstep(.009,.105,abs(fract(uv.x*12.)-.5));
        float hot=pow(max(0.,1.-abs(.5-uv.y)*1.68),1.3);
        if(gateDepth(pt)<5.34&&pt.y<7.15){
          vec3 lantern=vec3(1.17,.22+.35*hot,.06+.14*hot)*rib*seam;
          lantern=lantern*tint*(1.+.23*w)+vec3(.074,.254,.122)*w;
          gl_FragColor=vec4(wallFog(lantern,pt),1.);
          return;
        }
        float silk=abs(dot(N,normalize(cameraPosition-pt)));
        hot*=.19+.81*silk;
        c=vec3(.996+.36*hot,.125+.595*hot,.042+.222*hot*hot)*rib*seam;
        c*=tint*(1.+.23*w); c+=vec3(.074,.254,.122)*w;
      }else if(k<5.5){
        // Roll tiles with alternating troughs and circular drip edges.
        float tooth=fract(uv.x*4.2);
        float seam=fract(uv.y*3.3);
        float ridge=.77+.30*pow(max(0.,sin(tooth*3.14159)),2.);
        c*=ridge*(.77+.23*smoothstep(.016,.121,seam));
        c+=vec3(.1,.134,.163)*smoothstep(.635,.85,tooth)*(1.-smoothstep(.82,.95,tooth));
        // Glazed ridge grazing the cool sky, versus warm rafter spill.
        float slope=max(dot(N,lunarDir),0.);
        c*=vec3(.68,.76,.88)+vec3(.31,.341,.37)*slope;
        c+=vec3(.221,.118,.045)*exp(-3.4*uv.y)+vec3(.176,.084,.023)*w;
      }else if(k<6.5){
        // Draw fine grain along the rails rather than across the doors.
        bool rail=pt.z>=6.&&pt.z<=34.&&pt.y<1.08;
        vec2 timber=(rail||(pt.y>7.6&&abs(pt.x)<11.))?uv:uv.yx;
        float bend=noise(timber*vec2(.92,7.4));
        float fibre=noise(timber*vec2(2.6,69.)+vec2(0.,bend*3.1));
        c*=.635+.274*bend+.31*fibre;
        c+=vec3(.118,.041,.01)*w;
      }else{
        c*=.91+.12*cos(uv.x*83.);
        c+=vec3(.245,.267,.155)*w;
        if(gateDepth(pt)<5.98&&pt.y<7.55){
          gl_FragColor=vec4(wallFog(c,pt),1.);
          return;
        }
      }
      // Analytic bounce and contact terms use the actual twin gate centers,
      // parapets and bridge. No moving light list or secondary scene pass.
      if((k>1.5 && k<2.5) || (k>5.5 && k<6.5)){
        float x=abs(pt.x),z=min(abs(pt.z),abs(pt.z+34.)),y=pt.y;
        float gate=1.-smoothstep(3.91,5.9,z);
        float arch=gate*(1.-smoothstep(2.56,3.27,x))*(1.-smoothstep(4.1,5.45,y));
        float sky=(1.-.91*arch)*(.27+.46*max(N.y,0.)+.42*max(0.,dot(N,lunarDir)));
        float bounce=.36*arch;
        float shade=1.;
        if(k>1.5 && k<2.5){
          float border=y>6.?(z<4.?abs(z-3.55):abs(x-23.5)):abs(z-4.);
          float wall=y>6.?1.:smoothstep(2.36,3.2,x);
          if(y<1. && pt.z>6. && pt.z<34.)border=abs(x-3.17);
          shade-=.34*wall*exp(-5.4*border);
          bounce+=wall*exp(-1.05*border)*.34;
          // Ground occlusion hugs the bases; the moon casts a diffuse,
          // tapered extension of the actual near-bank posts towards us.
          if(pt.z>34. && x>3.85){
            float dz=pt.z-34.24;
            float off=abs(mod(x-2.42,3.56)-1.78);
            float beamX=abs(pt.x-dz*lunarDir.x/lunarDir.z);
            float pen=abs(mod(beamX-2.42,3.56)-1.78);
            shade-=.41*exp(-7.8*length(vec2(off,dz)));
            shade-=.14*(1.-smoothstep(.05,.29+.15*max(0.,dz),pen))*(1.-smoothstep(.3,2.83,dz));
          }else if(y<.5 && pt.z< -8. && pt.z> -28.){
            vec2 foot=vec2(min(abs(x-11.85),abs(x-13.34)),mod(pt.z+11.96,6.)-3.);
            shade-=.44*exp(-4.75*length(foot));
          }
        }else if(y<7.45){
          vec2 d=vec2(x-4.72,y-5.45);
          bounce+=.83*gate/(1.+2.1*dot(d,d));
          shade-=.29*exp(-4.7*abs(y));
          shade-=.13*exp(-7.3*abs(y-7.02));
        }else{
          float post=abs(mod(x+2.,6.)-3.);
          float glow=(1.-smoothstep(3.7,5.,z))*smoothstep(11.,13.,x);
          bounce+=glow*.68/(1.+post*post*1.17);
          bounce+=.43*(1.-smoothstep(9.,11.,x))*gate;
        }
        // Approximate a linear irradiance sum in the existing gamma-2 palette.
        vec3 light=vec3(.62,.68,.78)+vec3(.212,.32,.46)*sky;
        light+=vec3(1.36,.60,.19)*bounce*(1.+.36*w);
        c*=shade*sqrt(light);
      }
      // Roll over-range paper and trim highlights off softly before 8-bit output.
      vec3 excess=max(c-.837,0.);
      c-=excess*excess/(excess+.163);
      gl_FragColor=vec4(fog(c,pt),1.);
    }
  `,{side:T.DoubleSide});
  function halos(lights){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(a=>a.slice(0,3)),3));
    g.setAttribute('diameter',new T.Float32BufferAttribute(lights.map(a=>a[3]),1));
    g.setAttribute('power',new T.Float32BufferAttribute(lights.map(a=>a[4]),1));
    const p=new T.Points(g,material(common+`
      attribute float diameter,power; varying float strength,wallLamp;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(diameter*520./max(.03,-v.z),4.,196.);
        strength=power*(1.+.61*wave(position))*smoothstep(.0,1.6,-v.z);
        wallLamp=step(gateDepth(position),5.98)*step(position.y,7.45);
      }
    `,`
      varying float strength,wallLamp;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float lens=max(.0,1.-d);
        gl_FragColor=wallLamp>.5?vec4(1.,.467,.112,strength*pow(lens,2.5)):
          vec4(1.,.532,.188,strength*lens*lens*(.51+.52*lens));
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
    // Continue the moat only when looking out from above. The walkable
    // scene keeps the original bank, waves, camera and reflection extent.
    const upperBounds=g.boundingBox.clone(),spread=2.35;
    upperBounds.min.x*=spread;upperBounds.max.x*=spread;
    g.computeBoundingSphere();
    g.boundingSphere.radius=Math.hypot(upperBounds.max.x,14);
    const surface=new T.Mesh(g,material(`
      uniform mat4 reflectionVP; uniform float vista;
      varying vec3 pt; varying vec4 reflectedPos;
      void main(){
        pt=position;
        if(vista>.5)pt.x*=${spread.toFixed(2)};
        reflectedPos=reflectionVP*vec4(pt,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
      }
    `,common+`
      uniform sampler2D mirrorMap; uniform float vista;
      varying vec3 pt; varying vec4 reflectedPos;
      void main(){
        vec2 uv=reflectedPos.xy/reflectedPos.w*.5+.5;
        vec2 p=pt.xz;
        float t=now;
        float a=noise(p*vec2(1.4,7.3)+vec2(.83*t,.03*t))-.5;
        float b=noise(p*vec2(3.7,15.)-vec2(.38*t,.43*t))-.5;
        float c=noise(p*vec2(.45,1.55)+t*.23)-.5;
        float m=a+.5*b+c*.28;
        uv+=vec2(.006*(a+b)+.009*c,.047*m+.007*sin(p.y*1.89+t*.93));
        vec3 r=texture2D(mirrorMap,clamp(uv,.002,.998)).rgb;
        vec3 r2=texture2D(mirrorMap,clamp(uv+vec2(.002*c,.018*a),.002,.998)).rgb;
        float fres=pow(1.-max(0.,normalize(cameraPosition-pt).y),4.);
        vec3 ripples=.72*r+.28*r2;
        vec3 col=mix(vec3(.017,.063,.106),vec3(.66,.84,1.)*ripples,.461+.488*fres);
        float gleam=ripples.r*ripples.r;
        col+=vec3(.951,.601,.278)*gleam*(.253+max(0.,m)*.73);
        col+=vec3(.18,.31,.43)*smoothstep(.44,.69,m)*(.53+fres);
        if(vista>.5)col=mix(col,vec3(.235,.266,.394),smoothstep(116.,260.,abs(p.x)));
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
      if(!frustum.setFromProjectionMatrix(vp).intersectsBox(un.vista.value>.5?upperBounds:g.boundingBox))return;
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

