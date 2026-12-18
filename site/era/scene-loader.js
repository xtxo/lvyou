(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const query=new URLSearchParams(location.search);
  const entries=window.lvTime?.sites||[];
  const info=entries.find(s=>s.id===query.get('site'))||entries.find(s=>s.id==='xiangshan')||entries[0];
  const stage=$('#stage'),status=$('#loading'),hud=$('#hud'),detail=$('#detail'),action=$('#interact'),stops=$('#stops');
  const stick=$('#stick'),reset=$('#reset'),markers=$('#markers');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)');
  let active=true,data,renderer,raf=0,journeyVeil=null;
  if(!info){status.hidden=true;$('#scene-fallback').hidden=false;document.body.classList.add('fallback');return}
  document.body.dataset.era=info.id;
  $('#eyebrow').textContent=info.era;$('#title').textContent=info.label;$('#subtitle').textContent=info.note;
  document.title=info.label+' · 网上旅游 LVYOU.APP';
  if(info.id==='spring'){
    const link=document.createElement('link');link.rel='stylesheet';link.href='./spring-real.css?v=1';document.head.append(link);
    import('./spring-real-ui.js?v=sound1').catch(e=>console.warn('春节配乐暂不可用',e));
    reset.textContent='回到院门';
    document.querySelector('meta[name="theme-color"]').content='#171613';
  }
  if(info.id==='xiangshan')import('./xiangshan-wish.js?v=ritual1').catch(e=>console.warn('许愿互动暂不可用',e));
  if(info.id==='eiffel'){
    const link=document.createElement('link');link.rel='stylesheet';link.href='./eiffel.css';document.head.append(link);
    import('./eiffel-ui.js').catch(e=>console.warn('巴黎标签暂不可用',e));
  }
  if(info.id==='tianmen'){
    reset.textContent='回到松风栈道';
    if(window.AudioContext||window.webkitAudioContext)import('../assets/scene-sound.js?v=1').then(({isSoundEnabled,setSoundEnabled,watchSound})=>{
      const b=document.createElement('button');b.type='button';b.className='tian-audio';b.id='tian-audio';
      b.setAttribute('data-lv-audio','');b.setAttribute('aria-label','风铃音效');
      b.addEventListener('click',e=>{if(e.isTrusted)setSoundEnabled(!isSoundEnabled());});
      watchSound(on=>{b.textContent=on?'音效开':'音效关';b.setAttribute('aria-pressed',String(on));});
      document.querySelector('main').append(b);
    }).catch(()=>{});
    document.querySelector('meta[name=theme-color]').content='#33494c';
  }
  if(info.id==='xian'){
    for(const file of ['./xian.css?v=seek1','./xian-climb.css?v=1','./xian-lookout.css?v=midturn2']){
      const link=document.createElement('link');link.rel='stylesheet';link.href=file;document.head.append(link);
    }
    journeyVeil=document.createElement('div');journeyVeil.id='xian-climb-veil';journeyVeil.setAttribute('aria-hidden','true');
    document.querySelector('main').append(journeyVeil);
    import('./xian-ui.js?v=seek1').catch(e=>console.warn('西安灯影暂不可用',e));
    reset.textContent='回到护城河';
    const source=document.createElement('a');
    source.href=info.source;source.target='_blank';source.rel='noopener noreferrer';
    source.textContent='西安城墙资料 ↗';source.className='xian-source';
    $('#scene-fallback').append(source.cloneNode(true));
    $('#detail-copy').parentElement.append(source);
  }
  function fallback(){
    if(!active)return;
    active=false;data?.lookout?.finish();clearTimeout(timer);cancelAnimationFrame(raf);renderer?.dispose();
    stage.replaceChildren();stage.style.backgroundImage='url("'+info.cover+'")';
    stage.setAttribute('role','img');stage.setAttribute('aria-label',info.label+'的三维场景截图');
    status.hidden=true;$('#scene-fallback').hidden=false;document.body.classList.remove('ready');document.body.classList.add('fallback');
    stick.hidden=true;reset.hidden=true;$('#lift-ui').hidden=true;document.body.classList.remove('lv-lifting','lv-xian-climb');if(journeyVeil)journeyVeil.style.opacity='0';markers.replaceChildren();stops.replaceChildren();
    $('#help').hidden=true;action.hidden=true;
    const captions=data?.spots||info.fallback.map(([label,description])=>({label,description}));
    for(const [i,s] of captions.entries()){
      const b=document.createElement('button');b.type='button';b.textContent=s.label;b.onclick=()=>{
        if(info.id==='eiffel'){
          const shot=new URL('../assets/'+(['era-eiffel.webp','eiffel-base.webp','eiffel-deck.webp'][i]||'era-eiffel.webp'),location.href);
          stage.style.backgroundImage='url("'+shot.href+'")';
        }
        if(info.id==='xian'){
          const shot=new URL('../assets/'+(['era-xian.webp','xian-court.webp','xian-rampart.webp'][i]||'era-xian.webp'),location.href);
          stage.style.backgroundImage='url("'+shot.href+'")';
        }
        explain(s,i,false);
      };
      stops.append(b);
    }
  }
  const timer=setTimeout(fallback,14000);
  const explain=(s,i,mayAct)=>{
    $('#detail-index').textContent=String(i+1).padStart(2,'0');
    $('#detail-title').textContent=s.label;
    $('#detail-copy').textContent=s.description;
    detail.hidden=false;action.hidden=!mayAct||typeof s.action!=='function';
    if(!action.hidden){
      action.textContent=s.actionLabel||'体验一下';
      action.onclick=()=>{try{s.action()}catch(e){console.warn('场景互动暂不可用',e)}};
      if(info.id==='eiffel'&&i===2)action.hidden=true;
    }
  };
  $('#dismiss').onclick=()=>{detail.hidden=true};
  Promise.all([import('../assets/three.module.min.js'),import('./'+info.file+(info.id==='xiangshan'?'?v=opening3':info.id==='eiffel'?'?v=traveler1':info.id==='spring'?'?v=traveler1':info.id==='xian'?'?v=seek1':info.id==='tianmen'?'?v=sound1':'')),import('../assets/traveler-avatar.js?v=moonwalk1')]).then(([T,mod,{createTraveler}])=>{
    if(!active)return;
    const r=renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
    const world=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.045,420);
    r.outputColorSpace=T.SRGBColorSpace;
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.24;
    data=mod.build(T,world);
    const traveler=createTraveler(T,world,{id:info.id});
    data.configureRenderer?.(r);
    if(!data.canWalk(data.start[0],data.start[1]))throw Error('Invalid start position');
    stage.append(r.domElement);
    r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true});
    const keys=new Set(),joy={x:0,y:0};
    const vec=new T.Vector3(),look=new T.Vector3(),projection=new T.Vector3(),front=new T.Vector3();
    const spans=data.spots.filter(s=>Number.isFinite(s.altitude)||data.canWalk(s.x,s.z));
    const menu=[],pins=[];
    const clamp=T.MathUtils.clamp;
    let [x,z,yaw]=data.start,pitch=data.startPitch??0,hx,yz,elapsed=0,previous=0;
    let drag=null,stickId=null,current=-1,ride=null;
    let quality=1,busy=0,lastScale=0;
    const lift=$('#lift-ui'),liftGauge=$('#lift-progress'),liftSkip=$('#lift-skip');
    function resize(){
      hx=Math.max(1,stage.clientWidth);yz=Math.max(1,stage.clientHeight);
      cam.aspect=hx/yz;const flightFov=data.walkFov?.(cam.aspect);cam.fov=Number.isFinite(flightFov)?flightFov:info.id==='eiffel'?82:cam.aspect<.9?(info.id==='spring'?73:68):57;cam.updateProjectionMatrix();
      const limit=info.id==='spring'?(coarse.matches?620000:1350000):info.id==='xian'?(coarse.matches?700000:1450000):1850000;
      r.setPixelRatio(Math.min(devicePixelRatio,(info.id==='spring'||info.id==='xian')?1.35:1.55,Math.sqrt(limit/(hx*yz)))*quality);
      r.setSize(hx,yz,false);
    }
    function cameraPose(f){
      cam.position.set(f.x,f.y,f.z);
      const flat=Math.cos(f.pitch);
      look.set(f.x+Math.sin(f.yaw)*flat,f.y+Math.sin(f.pitch),f.z+Math.cos(f.yaw)*flat);
      cam.lookAt(look);cam.updateMatrixWorld();
    }
    function pose(){return {x,z,y:data.ground(x,z)+1.65,yaw,pitch}}
    function endRide(){
      lift.hidden=true;document.body.classList.remove('lv-lifting','lv-xian-climb');
      if(journeyVeil)journeyVeil.style.opacity='0';
      if(ride){const before=ride;ride=null;commit(before.s,before.i,before.to);}
    }
    function camera(){
      if(!ride){cameraPose(pose());return;}
      const now=ride.wallClock?performance.now()/1000:elapsed;
      const target=clamp((now-ride.since)/ride.duration,0,1);
      // Keep several actual stair frames on slower renderers, but never trap
      // a visitor behind a slow animation. The skip control always works.
      const t=ride.wallClock&&now-ride.since<3.7?Math.min(target,(ride.progress??0)+.19):target;
      ride.progress=t;
      liftGauge.value=t;
      if(t>=1||reduce.matches){endRide();cameraPose(pose());return;}
      if(journeyVeil)journeyVeil.style.opacity=String(clamp(ride.veil?.(t)||0,0,1));
      const f=ride.sample(t);
      cameraPose(f&&[f.x,f.y,f.z,f.yaw,f.pitch].every(Number.isFinite)?f:ride.from);
    }
    function clearWalk(){traveler.stop();keys.clear();drag=null;stickId=null;joy.x=joy.y=0;stick.firstElementChild.style.transform=''}
    function commit(s,i,to){
      data.arrive?.(s,i);
      ({x,z,yaw,pitch}=to);
      clearWalk();traveler.reset();current=i;explain(s,i,true);
      menu.forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'));
      if(info.id==='eiffel')window.dispatchEvent(new CustomEvent('lvyou:eiffel-stop',{detail:{index:i}}));
      if(info.id==='spring')document.dispatchEvent(new CustomEvent('lvyou:spring-stop',{detail:i}));
      if(info.id==='xian')window.dispatchEvent(new CustomEvent('lvyou:xian-stop',{detail:{index:i}}));
    }
    function select(s,i){
      if(ride)return;
      const narrow=(info.id==='spring'||info.id==='xian')&&hx/yz<.7;
      const tx=(narrow?s.mobileX:undefined)??s.x,tz=(narrow?s.mobileZ:undefined)??s.z;
      const delta=Math.hypot(x-tx,z-tz);
      const from=pose(),to={x:tx,z:tz,y:(s.altitude??data.ground(tx,tz))+1.65,yaw:(narrow?s.mobileHeading:undefined)??s.heading??(delta>.15?Math.atan2(tx-x,tz-z):yaw),pitch:(narrow?s.mobilePitch:undefined)??s.pitch??0};
      if(info.id==='xian')window.dispatchEvent(new CustomEvent('lvyou:xian-journey',{detail:{kind:'select',index:i}}));
      const trip=!reduce.matches ? data.transition?.(from,to,s,i) : undefined;
      if(trip&&typeof trip.sample==='function'&&Number.isFinite(trip.duration)&&trip.duration>0){
        clearWalk();detail.hidden=true;
        ride={from,to,s,i,since:performance.now()/1000,wallClock:true,duration:trip.duration,sample:trip.sample,veil:trip.veil};
        lift.setAttribute('aria-label','登上西安城墙');
        lift.querySelector('small').textContent='YONGNING GATE';
        liftGauge.setAttribute('aria-label','登城进度');
        $('#lift-label').textContent=trip.label||'登上永宁门';liftGauge.value=0;
        lift.hidden=false;document.body.classList.add('lv-lifting','lv-xian-climb');
      }else if(!reduce.matches&&typeof data.cameraPath==='function'&&Math.abs(from.y-to.y)>7){
        clearWalk();detail.hidden=true;
        ride={from,to,s,i,since:elapsed,duration:4.5,sample:t=>data.cameraPath(from,to,t,s)};
        $('#lift-label').textContent=to.y>from.y?'前往二层观景台':'返回塔下';liftGauge.value=0;
        lift.hidden=false;document.body.classList.add('lv-lifting');
      }else commit(s,i,to);
    }
    // Use the very same playable landing, orientation and stair ride as the wall stop.
    // Don't synthetically click a UI control: the commit event starts the actual hunt.
    if(info.id==='xian'){
      window.addEventListener('lvyou:xian-guide-wall',()=>{
        if(!active||ride||data.lookout?.active||!spans[2])return;
        select(spans[2],2);
      });
      window.addEventListener('lvyou:xian-ground-kindled',clearWalk);
    }
    liftSkip.onclick=endRide;
    spans.forEach((s,i)=>{
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed','false');
      const n=document.createElement('small');n.textContent=String(i+1).padStart(2,'0');
      b.append(n,document.createTextNode(s.label));b.onclick=()=>select(s,i);stops.append(b);menu.push(b);
      const pin=document.createElement('button');pin.type='button';pin.hidden=true;pin.className='scene-pin';pin.textContent=s.label;pin.onclick=()=>select(s,i);markers.append(pin);pins.push(pin);
    });
    data.lookout?.mount({stops,blocked:()=>!!ride,stop:clearWalk});
    reset.onclick=()=>{
      ride=null;endRide();data.arrive?.(null,-1);
      if(info.id==='eiffel')window.dispatchEvent(new CustomEvent('lvyou:eiffel-stop',{detail:{index:-1}}));
      if(info.id==='spring')document.dispatchEvent(new CustomEvent('lvyou:spring-stop',{detail:-1}));
      if(info.id==='xian')window.dispatchEvent(new CustomEvent('lvyou:xian-stop',{detail:{index:-1}}));
      [x,z,yaw]=data.start;pitch=data.startPitch??0;current=-1;detail.hidden=true;clearWalk();traveler.reset();
      menu.forEach(b=>b.setAttribute('aria-pressed','false'));
    };
    function dragView(e){
      if(drag?.id!==e.pointerId)return;
      const k=e.pointerType==='touch'?.006:.0035;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      yaw-=dx*k;pitch=clamp(pitch+dy*k,-1.1,1.1);
      if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>8)drag.moved=true;
      drag.x=e.clientX;drag.y=e.clientY;
    }
    stage.addEventListener('pointerdown',e=>{if(ride||drag||e.button!==0)return;stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false}});
    stage.addEventListener('pointermove',dragView);
    let refreshHover=()=>{};
    if(typeof data.tap==='function'){
      const ray=new T.Raycaster(),point=new T.Vector2();
      let hoverPoint=null,lastHover=-Infinity;
      function aim(clientX,clientY){
        const rect=stage.getBoundingClientRect();
        point.set((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2);
        ray.setFromCamera(point,cam);
      }
      if(typeof data.hover==='function'){
        const forget=()=>{hoverPoint=null;stage.style.removeProperty('cursor')};
        stage.addEventListener('pointerleave',forget);
        stage.addEventListener('pointerdown',forget);
        stage.addEventListener('pointercancel',forget);
        stage.addEventListener('pointermove',e=>{
          if(!drag&&e.pointerType==='mouse')hoverPoint=[e.clientX,e.clientY];
        });
        refreshHover=t=>{
          if(!hoverPoint || t-lastHover<66)return;
          lastHover=t;
          const onCanvas=!ride&&!drag&&stage.contains(document.elementFromPoint(...hoverPoint));
          if(onCanvas)aim(...hoverPoint);
          const next=onCanvas&&data.hover(ray)?'pointer':'';
          if(stage.style.cursor!==next)stage.style.cursor=next;
        };
      }
      stage.addEventListener('pointerup',e=>{
        if(drag?.id!==e.pointerId||drag.moved||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>8)return;
        aim(e.clientX,e.clientY);
        const picked=data.tap(ray,{x:e.clientX,y:e.clientY,playerX:x,playerZ:z});
        if(info.id==='spring'&&Number.isInteger(picked)&&spans[picked])select(spans[picked],picked);
      });
    }
    addEventListener('lvyou:wish-open',clearWalk);
    $('[data-lv-passport]')?.addEventListener('click',clearWalk);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{
      // Touch starts on the canvas, then the stage explicitly takes capture.
      // The canvas's bubbled loss is unrelated to losing capture on the stage.
      if((type!=='lostpointercapture'||e.target===stage)&&drag?.id===e.pointerId)drag=null;
    });
    function joystick(e){
      if(e.pointerId!==stickId)return;
      const rect=stick.getBoundingClientRect();
      joy.x=(e.clientX-rect.left-rect.width*.5)/29;
      joy.y=(e.clientY-rect.top-rect.height*.5)/29;
      const m=Math.max(1,Math.hypot(joy.x,joy.y));joy.x/=m;joy.y/=m;
      stick.firstElementChild.style.transform='translate('+joy.x*23+'px,'+joy.y*23+'px)';
    }
    stick.onpointerdown=e=>{if(ride||stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e)};
    stick.onpointermove=joystick;
    stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===stickId){stickId=null;joy.x=joy.y=0;stick.firstElementChild.style.transform=''}};
    const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    const has=(...v)=>v.some(k=>keys.has(k))?1:0;
    addEventListener('keydown',e=>{
      if(data.lookout?.active||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]')||e.target?.closest?.('input,textarea,select'))return;
      if(ride){if(e.code==='Escape'&&!document.querySelector('#lv-flight'))endRide();if(movement.includes(e.code))e.preventDefault();return;}
      if(movement.includes(e.code)){e.preventDefault();keys.add(e.code)}
      if(e.code==='Escape'&&!document.querySelector('#lv-flight'))detail.hidden=true;
    });
    addEventListener('keyup',e=>keys.delete(e.code));
    addEventListener('blur',clearWalk);
    document.addEventListener('visibilitychange',()=>{previous=0;if(document.hidden)clearWalk()});
    addEventListener('resize',resize);
    function walk(dt){
      if(ride||data.lookout?.active)return;
      const forward=has('KeyW','ArrowUp')-has('KeyS','ArrowDown')-joy.y;
      const right=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+joy.x;
      const next=traveler.walk({x,z,yaw,forward,right,dt,speed:data.speed||3.8,canWalk:data.canWalk});
      x=next.x;z=next.z;
      if(current>=0&&Math.hypot(x-spans[current].x,z-spans[current].z)>3.3){
        detail.hidden=true;menu[current]?.setAttribute('aria-pressed','false');current=-1;
      }
    }
    function labels(){
      if(ride){for(const b of pins)b.hidden=true;return;}
      const avoid=[],small=hx<560;
      cam.getWorldDirection(front);
      for(let i=0;i<spans.length;i++){
        const s=spans[i],b=pins[i],distance=Math.hypot(s.x-x,s.z-z);
        if(info.id==='spring'&&((s.region==='out'&&z<-.5)||(s.region==='in'&&z>=-.5))){b.hidden=true;continue}
        if(s.marker)vec.set(...s.marker);else vec.set(s.x,(s.altitude??data.ground(s.x,s.z))+(s.pinHeight??1.8),s.z);
        projection.copy(vec).sub(cam.position);
        const ahead=projection.dot(front);
        projection.copy(vec).project(cam);
        const px=(projection.x+1)*.5*hx, py=(1-projection.y)*.5*yz;
        if(ahead<=0||distance<1.7||distance>35||Math.abs(projection.x)>.8||py<(small?195:150)||py>yz-160||avoid.some(a=>Math.abs(a[0]-px)<105&&Math.abs(a[1]-py)<40)){
          b.hidden=true;continue;
        }
        avoid.push([px,py]);b.hidden=false;b.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px) translate(-50%,-50%)';
      }
    }
    function draw(t){
      if(!active)return;
      if(document.hidden){previous=0;raf=requestAnimationFrame(draw);return}
      if(previous&&t-previous<13.5&&coarse.matches){raf=requestAnimationFrame(draw);return}
      const wall=previous?(t-previous)/1000:0;
      const dt=Math.min(wall,.085);previous=t;elapsed+=dt;
      // Favor input/camera cadence over extra pixels when a device repeatedly misses frames.
      if(document.body.classList.contains('ready')&&!ride&&coarse.matches&&t-lastScale>2400&&quality>.67){
        busy=wall>.045&&wall<.45?busy+1:Math.max(0,busy-.42);
        if(busy>=11){quality=quality===1?.84:.69;lastScale=t;busy=0;resize();}
      }
      try{
        walk(dt);camera();
        traveler.frame(cam,{x,z,y:data.ground(x,z),yaw,pitch,dt,reduced:reduce.matches,ride:!!ride,canWalk:data.canCamera||data.canWalk,ground:data.ground});
        if(data.lookout?.active)data.lookout.frame(cam,dt,reduce.matches);
        if(!ride)data.pose?.(x,z);data.update?.(elapsed,dt,reduce.matches,cam);r.render(world,cam);labels();refreshHover(t);
        if(info.id==='spring'&&window.lvSpringCapture){
          const cb=window.lvSpringCapture;window.lvSpringCapture=null;
          try{cb(r.domElement,{x,z,yaw,pitch})}catch(e){console.warn('春节截图暂不可用',e)}
        }
        if(info.id==='eiffel'&&window.lvEiffelCapture){
          const cb=window.lvEiffelCapture;window.lvEiffelCapture=null;
          try{cb(r.domElement)}catch(e){console.warn('明信片暂不可用',e)}
        }
        if(!document.body.classList.contains('ready')){
          clearTimeout(timer);status.hidden=true;stick.hidden=false;reset.hidden=false;document.body.classList.add('ready');window.lvTime?.stamp(info.id);
        }
      }catch(e){console.warn('场景绘制失败',e);fallback();return}
      raf=requestAnimationFrame(draw);
    }
    resize();raf=requestAnimationFrame(draw);
  }).catch(e=>{console.warn('时空漫游暂不可用',e);fallback()});
})();
