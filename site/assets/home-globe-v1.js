// Orthographic projection. The shader, 2D fallback and markers share camera angles.
(() => {
  const PI = Math.PI, rad = PI / 180, { sin, cos, abs, min, max, sqrt, atan2, asin } = Math;
  const clamp = (x, lo, hi) => min(hi, max(lo, x));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const motionOff=()=>reduced.matches;
  const vertex = 'attribute vec2 xy;varying vec2 uv;void main(){uv=xy;gl_Position=vec4(xy,0.,1.);}';
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D dayTex, nightTex, cloudTex;
    uniform vec3 camera;
    uniform float resolution;
    uniform vec2 detail;
    void main(){
      float l=length(uv);
      if(l>1.)discard;
      vec3 n=vec3(uv,sqrt(max(0.,1.-dot(uv,uv))));
      float lon=atan(n.x,n.z*camera.z-n.y*camera.y)+camera.x;
      float lat=asin(clamp(n.y*camera.z+n.z*camera.y,-1.,1.));
      vec2 st=vec2(fract(.5+lon/6.28318531),.5-lat/3.14159265);
      vec3 d=texture2D(dayTex,st).rgb;
      vec3 b=texture2D(nightTex,st).rgb*detail.x;
      float c=texture2D(cloudTex,st).r*detail.y;
      float sun=dot(n,normalize(vec3(-.65,.57,.085)));
      float light=smoothstep(-.24,.38,sun);
      float sea=smoothstep(.01,.12,d.b-d.g);
      vec3 morning=mix(d*vec3(.9,1.,1.11),vec3(.025,.18,.43),sea*.82);
      morning=mix(morning,vec3(.92,.988,1.),c*.88)*(.56+max(0.,sun)*.64);
      vec3 night=vec3(.007,.028,.125)+b*vec3(2.08,1.72,1.23)+d*vec3(.08,.16,.24);
      night+=c*vec3(.083,.135,.20);
      vec3 col=mix(night,morning,light);
      float rim=1.-n.z, halo=.5+.5*light;
      col+=halo*vec3(.10,.47,1.19)*pow(rim,2.9);
      col+=halo*vec3(.76,1.13,1.26)*pow(rim,13.);
      float a=1.-smoothstep(1.-2./resolution,1.,l);
      gl_FragColor=vec4(col*a,a);
    }`;

  function graphics(canvas, maps) {
    const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if (!gl) throw Error("Canvas fallback");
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
    const detail=uniform('detail'),levels=[0,0];
    function bind(i,image){
      gl.activeTexture(gl.TEXTURE0+i);
      if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    }
    maps.forEach((image,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,x,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      bind(i,image);
      gl.uniform1i(uniform(['dayTex','nightTex','cloudTex'][i]),i);
    });
    const draw=(lon,lat,size,busy)=>{
      const w=Math.round(min(size*(busy?1:devicePixelRatio),busy?520:1360));
      if(canvas.width!==w || canvas.height!==w) {canvas.width=canvas.height=w;gl.viewport(0,0,w,w);}
      gl.uniform1f(res,w);gl.uniform2f(detail,levels[0],levels[1]);
      gl.uniform3f(camera,lon,sin(lat),cos(lat));
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
    draw.texture=bind;
    draw.levels=levels;
    return draw;
  }

  // No WebGL on some mobile browsers and locked-down desktops. Render only on demand.
  function software(canvas,maps) {
    const scratch=document.createElement('canvas');
    const ctx=scratch.getContext('2d',{willReadFrequently:true});
    function pixels(img){
      if(!img)return null;
      scratch.width=1440;scratch.height=720;
      ctx.drawImage(img,0,0,1440,720);
      const data=ctx.getImageData(0,0,1440,720).data;
      scratch.width=0;
      return data;
    }
    const planes=maps.map(pixels),out=canvas.getContext('2d');
    const draw=(lon,lat,size,busy)=>{
      const [day,night,cloud]=planes;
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
          const a=clamp((-.69*x+.72*y+.08*z+.24)/.62,0,1);
          const rim=(1-z)**3*(a*.55+.45),c=cloud?cloud[j]*.82:0;
          for(let ch=0;ch<3;ch++) {
            const d=day[j+ch]*(1-c/255)+c;
            const b=(night?night[j+ch]*1.6:0)+day[j+ch]*(.09+.11*ch)+c*(.08+.08*ch);
            p[k+ch]=(1-a)*b+a*d+rim*(68+ch*112);
          }
          p[k+3]=255;
        }
      }
      out.putImageData(frame,0,0);
    };
    draw.texture=(i,image)=>{planes[i]=pixels(image)};
    return draw;
  }

  window.createTravelGlobe = function(el, places, go) {
    let canvas=el.querySelector('canvas');
    const arcs=el.querySelector('.routes'), pins=el.querySelector('.pins');
    const recenter=document.querySelector('#recenter'), guide=document.querySelector('#dragHint');
    const portal=el.querySelector('.globe-portal'), hint=guide.querySelector('.globe-hint');
    function showFirstFrame(){
      if(!w||!draw||el.hasAttribute('data-globe-drawn'))return;
      const focused=document.activeElement===portal;
      el.tabIndex=0;
      el.setAttribute('aria-label','交互地球，轻点或按回车进入世界，拖动或用方向键旋转，选择地标直达景点，或点击小旅人一起出发');
      el.setAttribute('aria-describedby','dragHint');
      hint.textContent='拖动旋转 · 点小旅人出发';
      el.dataset.globeDrawn='';
      if(portal)portal.hidden=true;
      if(focused)el.focus({preventScroll:true});
    }
    const plane=document.querySelector('#plane'), vapor=document.querySelector('#vapor');
    const svg=(parent,name,klass)=>{
      const node=document.createElementNS('http://www.w3.org/2000/svg',name);
      if(klass)node.setAttribute('class',klass);
      parent.appendChild(node);
      return node;
    };
    const trace=svg(arcs,'path','trace');
    let active=0,swiped=false;
    const walker=el.querySelector('.globe-walker');
    const trail=walker?svg(arcs,'path','hiker-route'):null;
    const crumbs=walker?Array.from({length:5},()=>svg(arcs,'circle','hiker-step')):[];
    let walkTime=3240,rest=false;
    if(walker){
      walker.onpointerenter=e=>{if(e.pointerType==='mouse')rest=true};
      walker.onpointerleave=()=>{rest=false};
      walker.onfocus=()=>walkAt();
      walker.onblur=()=>{rest=false};
      walker.onclick=e=>{if(swiped&&e.detail!==0){e.preventDefault();return}go()};
    }
    const markers=places.map((place,i)=>{
      const b=document.createElement('button');
      b.className='pin place-'+place.id+(place.era?' era-pin':'');b.type='button';
      b.setAttribute('aria-label','前往'+place.city);
      const label=document.createElement('span');label.textContent=place.city;
      b.append(label);pins.append(b);
      b.onclick=e=>{
        // Browsers may synthesize a click after a captured swipe. Do not eat keyboard activation.
        if(swiped&&e.detail!==0){e.preventDefault();return}
        go(i);
      };
      const g=svg(arcs,'g',place.era?'era-route':undefined),line=svg(g,'path'),dot=svg(g,'circle'),pulse=svg(g,'circle','pulse');
      b.onpointerenter=b.onfocus=()=>highlight(i);
      b.onpointerleave=b.onblur=()=>highlight(0);
      return {b,g,line,dot,pulse};
    });
    function highlight(index) {
      active=index;
      markers.forEach(({b,g,pulse},i)=>{
        b.classList.toggle('current',i===active);
        g.classList.toggle('chosen',i===active);
        pulse.style.display=i===active?'':'none';
      });
    }
    highlight(0);
    const homeLon=109*rad,homeLat=16.8*rad;
    let lon=homeLon,lat=homeLat,w=0,draw,softwareOnly=false,drag,away=false,center=null,hover=false;
    let isVisible=true,raf=0,prev=0,orbitTime=0,earthTime=0;
    const point=(p,longitude=lon,latitude=lat)=>{
      const dy=p.lat*rad,dx=p.lon*rad-longitude,h=cos(dy)*cos(dx);
      return {x:(1+cos(dy)*sin(dx))*w/2,y:(1-sin(dy)*cos(latitude)+h*sin(latitude))*w/2,z:h*cos(latitude)+sin(dy)*sin(latitude)};
    };
    // Walk the southern arc, clear of the two lowest destination labels.
    function wander(t){
      return point({lon:75+68*t,lat:-48+2*sin(t*2*PI+.45)});
    }
    function walkAt(projectRoute=false){
      if(!walker||!w)return;
      if(projectRoute){
        const path=[];
      for(let j=0;j<=30;j++){
        const p=wander(j/30);
        if(p.z<.10){path.push('');continue}
        path.push((!path.length||path.at(-1)===''?'M':'L')+p.x.toFixed(1)+','+p.y.toFixed(1));
      }
        trail.setAttribute('d',path.join(' '));
      }
      const round=walkTime/15800,cell=Math.floor(round),forward=cell%2===0;
      const q=round-cell,margin=.075;
      const soft=q<margin?q*q/(margin*2):q>1-margin?1-margin-(1-q)*(1-q)/(margin*2):q-margin/2;
      const t=clamp(soft/(1-margin),0,1),ratio=forward?t:1-t;
      const p=wander(ratio);
      if(walker.hidden!==(p.z<=.13))walker.hidden=p.z<=.13;
      if(walker.hidden){crumbs.forEach(c=>c.setAttribute('opacity','0'));return}
      const grounded=motionOff()||rest||drag||document.activeElement===walker||q<.019||q>.981;
      const phase=walkTime*.0080;
      const lean=clamp((p.x-w/2)/(w/2)*37,-28,28)+(forward?4:-4);
      const scale=.77+.23*p.z;
      walker.style.transform='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px) scale('+scale.toFixed(3)+') translate(-50%,-98%)';
      walker.style.setProperty('--lean',lean.toFixed(2)+'deg');
      walker.style.setProperty('--facing',forward?1:-1);
      walker.style.setProperty('--stride',(grounded?0:sin(phase)*33)+'deg');
      walker.style.setProperty('--bob',(grounded?0:-abs(sin(phase))*(w<350?1.7:2.5))+'px');
      const step=Math.floor(walkTime/478);
      crumbs.forEach((c,j)=>{
        const at=(step-j-1)*478/15800,cycle=Math.floor(at),s=at-cycle;
        const g=clamp((s-.04)/.92,0,1);
        const mark=wander(cycle%2===0?g:1-g);
        c.setAttribute('cx',mark.x);c.setAttribute('cy',mark.y+(j%2?1.7:-1.7));
        c.setAttribute('r',Math.max(.8,2.05-j*.23));
        c.setAttribute('opacity',mark.z>.14&&!motionOff()?(.65-j*.10).toFixed(2):'0');
      });
    }
    function layer() {
      // Project real coordinates; fan out the nameplates so China stays tappable at phone sizes.
      const pts=places.map(p=>point(p)),anchor={lat:31,lon:112};
      const origin=away||center?point(anchor):point(anchor,homeLon,homeLat);
      const cx=clamp(origin.x,.405*w,.595*w),cy=clamp(origin.y,.31*w,.71*w);
      const dx=min(.257*w,130),dy=max(23,.092*w);
      for(let i=0;i<pts.length;i++){
        const {x,y,z}=pts[i],{b,g,line,dot,pulse}=markers[i],{side,row}=places[i];
        if(b.hidden!==(z<=.03)){
          b.hidden=z<=.03;
          g.style.display=b.hidden?'none':'';
        }
        if(b.hidden)continue;
        const xx=cx+side*dx, yy=cy+row*dy;
        const pos='translate('+xx.toFixed(2)+'px,'+yy.toFixed(2)+'px)';
        if(markers[i].pos!==pos){b.style.transform=pos;markers[i].pos=pos}
        line.setAttribute('d','M'+x+' '+y+'L'+xx+' '+yy);
        for(const c of [dot,pulse]){
          c.setAttribute('cx',x);c.setAttribute('cy',y);
          c.setAttribute('r',c===dot?min(4,w*.01):min(11,w*.03));
        }
      }
      const start=pts[0];
      const route=start.z<.12 || away?'':'M'+start.x+','+start.y+'Q'+(.81*w)+','+(.43*w)+' '+(.875*w)+','+(.825*w);
      trace.setAttribute('d',route);
      walkAt(true);
    }
    function paint(busy=false){if(w){if(draw){draw(lon,lat,w,busy);showFirstFrame()}layer()}}
    function planeAt(t){
      // Split the orbit in two so the plane and contrail disappear behind Earth.
      const a=.46-t*.00031, x=val=>500+675*cos(val), y=val=>500+210*sin(val);
      const px=x(a),py=y(a), angle=atan2(-210*cos(a),675*sin(a))/rad;
      const back=sin(a)<0;
      const svg=el.parentNode.querySelector(back?'.orbit.back':'.orbit.front');
      if(plane.parentNode!==svg)svg.append(vapor,plane);
      plane.setAttribute('transform','translate('+px+' '+py+') rotate('+angle+') scale('+(w<350?1.32:1)+')');
      vapor.setAttribute('d','M'+x(a+.28)+' '+y(a+.28)+'A675 210 0 0 0 '+px+' '+py);
    }
    const canMove=()=>isVisible&&!document.hidden&&!motionOff()&&!document.documentElement.classList.contains('lv-fly-out');
    // Both lighting layers share the existing 30fps loop. Never add a second RAF
    // or leave a half-faded texture when animation pauses or a tab is hidden.
    const fades=[null,null];
    function updateDetails(now,instant=false){
      if(!draw?.levels)return false;
      let dirty=false;
      for(let i=0;i<fades.length;i++){
        if(fades[i]===null)continue;
        draw.levels[i]=instant?1:clamp((now-fades[i])/320,0,1);
        if(draw.levels[i]===1)fades[i]=null;
        dirty=true;
      }
      return dirty;
    }
    function idle(now){
      raf=0;
      if(!canMove())return;
      const dt=prev?now-prev:42;
      if(dt>=32){
        prev=now;
        const dirty=updateDetails(now);
        orbitTime+=min(80,dt);planeAt(orbitTime);
        if(!drag&&!rest&&document.activeElement!==walker)walkTime+=min(80,dt);
        if(center){
          const f=clamp((now-center.time)/center.duration,0,1);
          const t=f*f*(3-2*f);
          lon=center.lon+center.delta*t;lat=center.lat+(homeLat-center.lat)*t;
          if(f===1)center=null;
          paint(f!==1);
        }else if(draw&&!softwareOnly&&!away&&!drag&&!hover&&!el.contains(document.activeElement)){
          earthTime+=min(80,dt);
          lon=homeLon+.16*sin(.00029*earthTime);
          lat=homeLat+.042*sin(.00036*earthTime);
          paint();
        }else{
          if(dirty&&w)draw(lon,lat,w,!!drag);
          walkAt();
        }
      }
      raf=requestAnimationFrame(idle);
    }
    function playback(){
      if(raf)cancelAnimationFrame(raf);
      raf=0;prev=0;
      document.body.classList.toggle('paused',!canMove());
      if(!canMove()&&updateDetails(performance.now(),true)&&w)draw(lon,lat,w,!!drag);
      if(w)walkAt();
      if(canMove())raf=requestAnimationFrame(idle);
      else if(center&&motionOff())home();
    }
    function setAway(v){away=v;recenter.hidden=!v;guide.hidden=v}
    function home(){
      drag=null;center=null;el.classList.remove('dragging');setAway(false);
      earthTime=0;walkTime=3240;
      if(!canMove()){
        lon=homeLon;lat=homeLat;paint();
      }else{
        const delta=atan2(sin(homeLon-lon),cos(homeLon-lon));
        center={lon,lat,delta,time:performance.now(),duration:min(905,310+275*abs(delta))};
      }
    }
    recenter.onclick=()=>{home();el.focus({preventScroll:true})};
    el.addEventListener('pointerenter',e=>{hover=e.pointerType==='mouse'});
    el.addEventListener('pointerleave',()=>{hover=false});
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||!w||!el.hasAttribute('data-globe-drawn'))return;
      if(center){center=null;setAway(true)}
      const pin=e.target.closest('.pin,.globe-walker');
      swiped=false;
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,lon,lat,moved:false,pin};
      // Preserve native button clicks on tap; all captured moves bubble through the globe.
      (pin||el).setPointerCapture(e.pointerId);
    });
    let paintDrag=0;
    el.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&Math.hypot(dx,dy)<6)return;
      swiped=drag.moved=true;el.classList.add('dragging');
      lon=drag.lon-dx*3.25/w;lat=clamp(drag.lat+dy*3.25/w,-1.48,1.48);
      if(!away)setAway(true);
      if(!paintDrag)paintDrag=requestAnimationFrame(()=>{paintDrag=0;paint(true)});
    });
    function end(e){
      if(!drag||drag.id!==e.pointerId)return;
      const tap=!drag.pin&&!drag.moved&&e.type==='pointerup';
      drag=null;el.classList.remove('dragging');
      if(paintDrag){cancelAnimationFrame(paintDrag);paintDrag=0}
      if(away)paint();
      if(tap){
        // Clicking the geographic dot should work just like clicking its label.
        const rect=el.getBoundingClientRect();
        let closest,dist=min(13,w*.036);
        places.forEach((place,i)=>{
          const p=point(place),delta=Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y);
          if(p.z>.03&&delta<dist){closest=i;dist=delta}
        });
        go(closest);
      }
    }
    for(const evt of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(evt,end);
    el.addEventListener('keydown',e=>{
      if(e.target!==el)return;
      if(e.key==='Home'){e.preventDefault();home();return}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();go();return}
      const delta={ArrowUp:[0,.25],ArrowDown:[0,-.25],ArrowRight:[.35,0],ArrowLeft:[-.35,0]}[e.key];
      if(!delta)return;
      e.preventDefault();center=null;
      lon+=delta[0];lat=clamp(lat+delta[1],-1.48,1.48);setAway(true);paint();
    });
    let dpr=0;
    const layout=()=>{
      const width=el.clientWidth;
      if(w===width&&dpr===devicePixelRatio)return;
      w=width; dpr=devicePixelRatio; paint(); planeAt(orbitTime);
    };
    layout();
    if(window.ResizeObserver)new ResizeObserver(layout).observe(el);
    else addEventListener('resize',layout);
    if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{isVisible=entry.isIntersecting;playback()}).observe(el);
    if(reduced.addEventListener)reduced.addEventListener('change',playback);
    else reduced.addListener(playback);
    document.addEventListener('visibilitychange',playback);
    addEventListener('pageshow',e=>{if(e.persisted)playback()});
    new MutationObserver(playback).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    playback();
    // Stream optional textures without rebuilding the GL program or moving the player.
    // The map and controls remain usable even if a lighting layer times out.
    const loadImage=(src,priority)=>new Promise((resolve,reject)=>{
      const img=new Image();img.fetchPriority=priority;
      img.onload=()=>resolve(img);img.onerror=reject;img.src=src;
    });
    const loadMap=(key,priority)=>loadImage('./images/'+key+'.webp',priority);
    // Explicit homepage network test only. Never fetch cross-origin HTML,
    // code, the poster, the day map or covers through this transport.
    const mirrors=Object.freeze({
      night:['a79393bb3e1cbf12-night.webp',84188],
      clouds:['49998fcae1b2fcfb-clouds.webp',157564],
    });
    const cnEnabled=()=>{
      const type=navigator.connection?.effectiveType;
      return location.protocol==='https:'&&
        el.hasAttribute('data-globe-drawn')&&!document.hidden&&navigator.onLine!==false&&
        !['slow-2g','2g'].includes(type)&&typeof AbortController==='function'&&typeof fetch==='function';
    };
    async function loadCN(key){
      const [name,bytes]=mirrors[key],guard=new AbortController();
      const budget=1100;
      let timer,url;
      try{
        const attempt=async()=>{
          const response=await fetch('https://lvyouimg.xcx.la/v1/'+name,{
            credentials:'omit',mode:'cors',referrerPolicy:'no-referrer',redirect:'error',
            priority:'low',signal:guard.signal
          });
          if(!response.ok||!/^image\/webp(?:$|;)/i.test(response.headers.get('Content-Type')||''))throw Error('image transport');
          const blob=await response.blob();
          if(guard.signal.aborted||blob.size!==bytes)throw Error('image body');
          url=URL.createObjectURL(blob);
          return loadImage(url,'low');
        };
        const deadline=new Promise((_,reject)=>{
          timer=setTimeout(()=>{guard.abort();reject(Error('image transport slow'))},budget);
        });
        return await Promise.race([attempt(),deadline]);
      }finally{
        clearTimeout(timer);
        if(url)URL.revokeObjectURL(url);
      }
    }

    el.dataset.detailPending='1';
    loadMap('earth','high').then(async day=>{
      const maps=[day,null,null];
      const simple=()=>{
        softwareOnly=true;el.classList.add('software-globe');
        const fresh=canvas.cloneNode();
        canvas.replaceWith(fresh);canvas=fresh;
        draw=software(canvas,maps);paint();
      };
      try {
        draw=graphics(canvas,maps);
        canvas.addEventListener('webglcontextlost',simple,{once:true});paint();
      }catch{simple()}
      if(navigator.connection?.saveData||matchMedia('(prefers-reduced-data: reduce)').matches)return;
      const choices=new URLSearchParams(location.search).getAll('img');
      const optIn=choices.length===1&&choices[0]==='cn';
      if(optIn&&navigator.onLine===false)return;
      const tryMirror=optIn&&cnEnabled();
      const detail=async (key,i)=>{
        let image,source='origin';
        if(tryMirror){
          try{image=await loadCN(key);source='cn'}catch{/* use same-origin once below */}
        }
        if(!image){
          if(tryMirror&&navigator.onLine===false)return;
          image=await loadMap(key,'low');
        }
        // This local indicator is for verification; no analytics or reporting.
        if(tryMirror)el.setAttribute('data-image-'+key,source);
        maps[i]=image;
        draw.texture(i,image);
        if(softwareOnly){paint();return}
        fades[i-1]=performance.now();
        if(!canMove()){updateDetails(performance.now(),true);paint()}
      };
      await Promise.allSettled([detail('night',1),detail('clouds',2)]);
    }).catch(()=>{el.classList.add('no-texture');hint.textContent='点地球进入世界'}).finally(()=>{
      delete el.dataset.detailPending;el.dispatchEvent(new Event('globe-settled'));
    });
  };
})();
