// Orthographic projection. The shader, 2D fallback and markers share camera angles.
(() => {
  const PI = Math.PI, rad = PI / 180, { sin, cos, abs, min, max, sqrt, atan2, asin } = Math;
  const clamp = (x, lo, hi) => min(hi, max(lo, x));
  const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vertex = 'attribute vec2 xy;varying vec2 uv;void main(){uv=xy;gl_Position=vec4(xy,0.,1.);}';
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D dayTex, nightTex, cloudTex;
    uniform vec3 camera;
    uniform float resolution;
    void main(){
      float l=length(uv);
      if(l>1.)discard;
      vec3 n=vec3(uv,sqrt(max(0.,1.-dot(uv,uv))));
      float lon=atan(n.x,n.z*camera.z-n.y*camera.y)+camera.x;
      float lat=asin(clamp(n.y*camera.z+n.z*camera.y,-1.,1.));
      vec2 st=vec2(fract(.5+lon/6.28318531),.5-lat/3.14159265);
      vec3 d=texture2D(dayTex,st).rgb;
      vec3 b=texture2D(nightTex,st).rgb;
      float c=texture2D(cloudTex,st).r;
      float sun=dot(n,normalize(vec3(-.69,.77,-.12)));
      float light=smoothstep(-.24,.38,sun);
      float sea=smoothstep(.01,.12,d.b-d.g);
      vec3 morning=mix(d*vec3(.9,1.,1.11),vec3(.015,.20,.40),sea*.82);
      morning=mix(morning,vec3(.92,.988,1.),c*.88)*(.56+max(0.,sun)*.64);
      vec3 night=vec3(.006,.026,.067)+b*vec3(1.92,1.54,1.18)+d*vec3(.08,.16,.24);
      night+=c*vec3(.083,.135,.20);
      vec3 col=mix(night,morning,light);
      float rim=1.-n.z, halo=.5+.5*light;
      col+=halo*vec3(.11,.43,1.)*pow(rim,2.9);
      col+=halo*vec3(.66,1.01,1.)*pow(rim,13.);
      float a=1.-smoothstep(1.-2./resolution,1.,l);
      gl_FragColor=vec4(col*a,a);
    }`;

  function graphics(canvas, maps) {
    const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if (!gl) return software(canvas,maps);
    const program=gl.createProgram();
    function attach(kind,src) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      gl.attachShader(program,shader); gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex); attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('WebGL unsupported');
    gl.useProgram(program);
    const xy=gl.getAttribLocation(program,'xy');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(xy); gl.vertexAttribPointer(xy,2,gl.FLOAT,false,0,0);
    const uniform=name=>gl.getUniformLocation(program,name);
    const camera=uniform('camera'),res=uniform('resolution');
    maps.forEach((image,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,x,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.uniform1i(uniform(['dayTex','nightTex','cloudTex'][i]),i);
    });
    return (lon,lat,size,busy)=>{
      const w=Math.round(min(size*(busy?1:devicePixelRatio),busy?520:1360));
      if(canvas.width!==w || canvas.height!==w) {canvas.width=canvas.height=w;gl.viewport(0,0,w,w);}
      gl.uniform1f(res,w);
      gl.uniform3f(camera,lon,sin(lat),cos(lat));
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  // No WebGL on some mobile browsers and locked-down desktops. Render only on demand.
  function software(canvas,maps) {
    const scratch=document.createElement('canvas');
    scratch.width=1440;scratch.height=720;
    const ctx=scratch.getContext('2d',{willReadFrequently:true});
    const [day,night,cloud]=maps.map(img=>{
      ctx.drawImage(img,0,0,1440,720);
      return ctx.getImageData(0,0,1440,720).data;
    });
    scratch.width=0;
    const out=canvas.getContext('2d');
    return (lon,lat,size,busy)=>{
      const w=Math.ceil(min(size*devicePixelRatio,busy?234:760));
      if(canvas.width!==w||canvas.height!==w) canvas.width=canvas.height=w;
      const frame=out.createImageData(w,w), p=frame.data, sl=sin(lat),cl=cos(lat);
      for(let row=0;row<w;row++){
        const y=1-(2*row+1)/w;
        for(let col=0;col<w;col++) {
          const x=(2*col+1)/w-1,r2=x*x+y*y;
          if(r2>=1) continue;
          const z=sqrt(1-r2);
          const u=(3600+(lon+atan2(x,z*cl-y*sl))*720/PI)%1440|0;
          const v=clamp(360-asin(clamp(y*cl+z*sl,-1,1))*720/PI,0,719)|0;
          const j=(v*1440+u)*4,k=(row*w+col)*4;
          const a=clamp((-.69*x+.77*y-.12*z+.24)/.62,0,1);
          const rim=(1-z)**3*(a*.55+.45),c=cloud[j]*.82;
          for(let ch=0;ch<3;ch++) {
            const d=day[j+ch]*(1-c/255)+c;
            const b=night[j+ch]*1.6+day[j+ch]*(.09+.11*ch)+c*(.08+.08*ch);
            p[k+ch]=(1-a)*b+a*d+rim*(68+ch*112);
          }
          p[k+3]=255;
        }
      }
      out.putImageData(frame,0,0);
    };
  }

  window.createTravelGlobe = function (el,places,select) {
    let canvas=el.querySelector('canvas');
    const arcs=el.querySelector('.routes'), pins=el.querySelector('.pins');
    const recenter=document.querySelector('#recenter');
    const guide=document.querySelector('#dragHint');
    const markers=places.map((city,i)=>{
      const b=document.createElement('button');
      b.className='pin'; b.ariaLabel='定位到'+city.city;
      const label=document.createElement('span'); label.textContent=city.city;
      b.append(label); pins.append(b); b.hidden=true;
      b.onclick=()=>select(i,b.dataset.cluster==='yes');
      return b;
    });
    let lon=0,lat=0,w=0,draw,raf,chosen=0,pointer,changed=false;
    const point=p=>{
      const dy=p.lat*rad,dx=p.lon*rad-lon;
      const h=cos(dy)*cos(dx);
      return {x:(1+cos(dy)*sin(dx))*w/2,y:(1-sin(dy)*cos(lat)+h*sin(lat))*w/2,z:h*cos(lat)+sin(dy)*sin(lat)};
    };
    function layer(busy) {
      if(!w) return;
      const pts=places.map(point), p=pts[chosen], taken=[], routes=[], close=w<400;
      const order=[chosen,...places.map((_,i)=>i).filter(i=>i!==chosen).sort((i,j)=>pts[j].z-pts[i].z)];
      for(const i of order) {
        const b=markers[i],t=pts[i],active=chosen===i;
        const china=places[i].region==='china';
        const cluster=china && places[chosen].region!=='china';
        const visible=t.z>.025 && !taken.some(a=>(china&&a.china)||Math.hypot(t.x-a.x,t.y-a.y)<(close?31:35));
        b.hidden=!visible;
        if(!visible) continue;
        t.china=china;taken.push(t);
        const cityLabel=cluster?'中国':places[i].city;
        if(b.firstChild.textContent!==cityLabel)b.firstChild.textContent=cityLabel;
        b.dataset.cluster=cluster?'yes':'no';
        b.ariaLabel=active?'漫游'+cityLabel:cluster?'查看中国的城市':'定位到'+cityLabel;
        b.classList.toggle('current',active);
        b.classList.toggle('flip',t.x>w*.79);
        b.setAttribute('aria-pressed',String(active));
        b.style.transform='translate('+t.x+'px,'+t.y+'px)';
        const label=active||(!busy&&!taken.some(a=>a!==t&&abs(a.y-t.y)<28&&abs(a.x-t.x)<60));
        b.classList.toggle('labelled',label);
        if(active||p.z<=.025||routes.length>=3)continue;
        const dist=Math.hypot(t.x-p.x,t.y-p.y);
        if(dist<w*.23) continue;
        const lift=min(.24*w,dist*.45);
        const cx=(p.x+t.x)*.5+(t.y-p.y)*lift/dist;
        const cy=(p.y+t.y)*.5-abs(p.x-t.x)*lift/dist;
        routes.push('M'+p.x+' '+p.y+' Q'+cx+' '+cy+' '+t.x+' '+t.y);
      }
      [...arcs.children].forEach((path,i)=>path.setAttribute('d',routes[i]||''));
    }
    const paint=(busy=false)=>{if(w>0){if(draw)draw(lon,lat,w,busy); layer(busy)}};
    function setAway(away){
      changed=away;recenter.hidden=!away;guide.hidden=away;
    }
    function fly(i,instant=false){
      cancelAnimationFrame(raf); pointer=null;el.classList.remove('dragging');chosen=i;
      const city=places[i];
      setAway(false);
      const targetLat=clamp(city.lat*.63,-40,40)*rad;
      const delta=city.lon*rad-lon-.08;
      const dx=atan2(sin(delta),cos(delta)),dy=targetLat-lat;
      const startLon=lon,startLat=lat, t0=performance.now(),duration=min(950,290+430*Math.hypot(dx,dy));
      const step=now=>{
        const t=instant||motionOff()?1:clamp((now-t0)/duration,0,1),f=t*t*(3-2*t);
        lon=startLon+dx*f;lat=startLat+dy*f;
        paint(t<1);
        if(t<1)raf=requestAnimationFrame(step);
      };
      step(t0);
    }
    recenter.onclick=()=>{fly(chosen);el.focus({preventScroll:true})};
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest('button')||!w)return;
      cancelAnimationFrame(raf);
      pointer={x:e.clientX,y:e.clientY,id:e.pointerId,lon,lat};
      el.setPointerCapture(e.pointerId); el.classList.add('dragging');
    });
    el.addEventListener('pointermove',e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(!changed && abs(dx)+abs(dy)<4)return;
      lon=pointer.lon-dx*3.25/w;lat=clamp(pointer.lat+dy*3.25/w,-1.48,1.48);
      setAway(true);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>paint(true));
    });
    el.addEventListener('lostpointercapture',e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      pointer=null;el.classList.remove('dragging');cancelAnimationFrame(raf);paint();
    });
    el.addEventListener('keydown',e=>{
      if(e.target!==el)return;
      if(e.key==='Home'){e.preventDefault();fly(chosen);return}
      const delta={ArrowUp:[0,.25],ArrowDown:[0,-.25],ArrowRight:[.35,0],ArrowLeft:[-.35,0]}[e.key];
      if(!delta)return;
      e.preventDefault();cancelAnimationFrame(raf);
      lon+=delta[0];lat=clamp(lat+delta[1],-1.48,1.48);setAway(true);paint();
    });
    const layout=()=>{w=el.clientWidth;paint()};
    fly(0,true);layout();
    if(window.ResizeObserver)new ResizeObserver(layout).observe(el);
    else addEventListener('resize',layout);
    Promise.all(['earth','night','clouds'].map(key=>new Promise((resolve,reject)=>{
      const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src='./images/'+key+'.webp';
    }))).then(maps=>{
      const simple=()=>{
        const fresh=canvas.cloneNode();
        canvas.replaceWith(fresh);canvas=fresh;
        draw=software(canvas,maps);paint();
      };
      try {
        draw=graphics(canvas,maps);
        canvas.addEventListener('webglcontextlost',simple,{once:true});paint();
      } catch {simple()}
    }).catch(()=>{el.classList.add('no-texture');guide.textContent='地图示意 · 点选城市'});
    return fly;
  };
})();
