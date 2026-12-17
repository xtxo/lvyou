(() => {
  const globe=document.getElementById('globe');
  // One source of truth for card links, pin labels and the "random stop" route.
  const places=Array.from(document.querySelectorAll('.card[data-place]'),link=>{
    const data=link.dataset;
    return {
      id:data.place, city:link.querySelector('h3').textContent, url:link.getAttribute('href'),
      lat:Number(data.lat), lon:Number(data.lon), side:Number(data.side), row:Number(data.row), era:data.era
    };
  });
  const count=document.querySelector('.nav-dest small');
  if(count)count.textContent=String(document.querySelectorAll('#destinations .card[data-place]').length).padStart(2,'0');
  function visit(i){
    const p=places[i],url=p?.url||'./world/';
    if(typeof window.lvTravel==='function')window.lvTravel(url,p?.city||'网上旅游');
    else location.assign(url);
  }
  try{
    window.createTravelGlobe(globe,places,visit);
  }catch{
    globe.classList.add('no-texture');
    // Keep the native globe portal when the interactive renderer is unavailable.
  }

  // Paint the distant mountains and star field once per viewport change, not per frame.
  const sky=document.getElementById('sky'),ctx=sky.getContext('2d');
  if(!ctx)return;
  let paintedSize;
  function paint(){
    const w=sky.clientWidth,h=sky.clientHeight,scale=Math.min(1.65,devicePixelRatio,2450/w);
    const key=w+"/"+h+"/"+scale; if(!w||!h||key===paintedSize)return; paintedSize=key;
    sky.width=Math.round(w*scale);sky.height=Math.round(h*scale);ctx.scale(scale,scale);
    let seed=5179;
    const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<w*h/2100;i++){
      const x=rand()*w,y=rand()*h*.82,r=.25+rand()**3*1.11;
      ctx.globalAlpha=.2+rand()*.65;ctx.fillStyle=i%6?'#c9e4ff':'#fff8cf';
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      if(i%17===0){
        ctx.globalAlpha*=.54;ctx.fillRect(x-.3,y-4,.6,8);ctx.fillRect(x-3.5,y-.35,7,.7);
      }
    }
    ctx.globalAlpha=1;
    const compact=w<=790, sunset=(compact?.1:.42)*w;
    const mist=ctx.createRadialGradient(sunset,.81*h,2,sunset,.81*h,h*.36);
    mist.addColorStop(0,'#ffd19476');mist.addColorStop(.37,'#8fbace3b');mist.addColorStop(1,'#7bb9f400');
    ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
    const levels=['#487093','#2a5279','#183c60','#0c2643','#06142b'];
    // Fractal paper-cut silhouettes. Every layer has its own skyline and atmospheric haze.
    for(let l=0;l<levels.length;l++){
      const peaks=new Float32Array(w+1),amplitude=(compact?.085:.096)*h;
      let amp=amplitude,span=172+l*71;
      for(let oct=0;oct<8&&span>=2;oct++,span*=.47,amp*=.55){
        let start=rand(),end=rand(),pos=rand()*span;
        for(let x=0;x<=w;x++){
          if(pos>=span){pos-=span;start=end;end=rand()}
          peaks[x]+=amp*(start+(end-start)*pos/span-.48);pos++;
        }
      }
      const horizon=.797*h+l*.046*h;
      const range=ctx.createLinearGradient(0,horizon-amplitude,0,horizon+amplitude);
      range.addColorStop(0,levels[l]);range.addColorStop(1,l<3?'#5484a1':'#132d4b');
      ctx.fillStyle=range;
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w;x++){
        const k=x/w, shoulder=Math.max(0,Math.cos((k-.4)*12));
        const fade=.32;
        const delta=(.5-Math.abs(.5-k))*h*fade;
        const y=horizon-.073*h+delta+peaks[x]-(!compact?shoulder:0)*.081*h;
        ctx.lineTo(x,y);
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
    }
    if(!compact){
      // A tiny lit pavilion on the middle ridge hints at the Song river town.
      const floor=.89*h;
      ctx.save();ctx.translate(sunset,floor);ctx.scale(h/685,h/685);
      ctx.fillStyle='#0b233e';
      ctx.beginPath();ctx.moveTo(-167,85);ctx.lineTo(-83,12);ctx.lineTo(-34,-2);ctx.lineTo(-18,-6);ctx.lineTo(23,-4);ctx.lineTo(66,10);ctx.lineTo(154,85);ctx.fill();
      for(let i=0;i<3;i++){
        const b=-5-13*i, half=18-3*i;
        ctx.fillStyle='#0a213c';ctx.fillRect(-half,b-9,half*2,10);
        ctx.beginPath();ctx.moveTo(-half-9,b-13);ctx.quadraticCurveTo(-half-7,b-7,-half+2,b-12);
        ctx.lineTo(-2,b-20);ctx.lineTo(2,b-20);ctx.lineTo(half-2,b-12);
        ctx.quadraticCurveTo(half+7,b-7,half+9,b-13);ctx.lineTo(half+4,b-8);
        ctx.lineTo(-half-4,b-8);ctx.closePath();ctx.fill();
        ctx.fillStyle='#f9c784';for(let x=-half+3;x<half-1;x+=5)ctx.fillRect(x,b-7,2,3);
      }
      ctx.fillStyle='#0a213c';ctx.fillRect(-.85,-56,1.7,9);ctx.restore();
    }
  }
  paint();
  if(window.ResizeObserver)new ResizeObserver(paint).observe(sky);
  else addEventListener('resize',paint);
})();

// Low-priority HTTP cache fill only: no hidden pages, script execution, WebGL,
// visitor registration, wishes, audio, or third-party requests. Keep these
// static URLs identical to their entry points, including release query strings.
(() => {
  'use strict';
  if(!window.fetch||!window.AbortController||!/^https?:$/.test(location.protocol))return;
  const globe=document.getElementById('globe');
  const shared=['assets/three.module.min.js','assets/three.core.min.js',
    'assets/traveler-avatar.js?v=looks5','assets/traveler-model.js?v=looks5',
    'assets/traveler-nav.css?v=looks4','assets/travel-passport.css?v=1',
    'assets/travel-passport.js?v=voyager2','assets/scene-sound.js?v=1'];
  const clouds=[1,2,3].map(i=>'assets/cumulus-'+i+'-v4.webp');
  const base=['world/guide.js?v=looks5','world/harbor-world.js?v=looks5',
    'world/world.css?v=xian-night1','world/harbor.css?v=step1',
    'world/base-landscape.js?v=trail1','world/base-landmarks.js?v=harbor4',
    'world/base-network.js?v=trail1','world/doorways.js?v=trail1',
    'world/island-play.js?v=step1','world/island.js?v=harbor1','world/scenes.js','world/tianmen.js'];
  const era=['assets/traveler-avatar.js?v=moonwalk1','era/scene-loader.js?v=moonwalk1','era/era.css?v=sound1'];
  const xiangshan=[...era,'era/xiangshan.js?v=opening3','era/xiangshan-wish.js?v=ritual1','era/xiangshan-wish.css?v=ritual1'];
  const xian=[...era,'era/xian.js?v=moonwalk1','era/xian-ui.js?v=moonwalk1','era/xian-night.js?v=moonwalk1',
    'era/xian-world-lantern.js?v=2','era/xian-lantern-ribbon.js?v=1','era/xian.css?v=hanging-blessing1','era/xian-climb.css?v=1','era/xian-lookout.js?v=moonwalk1','era/xian-lookout.css?v=moonwalk1'];
  const net=navigator.connection;
  const save=matchMedia('(prefers-reduced-data: reduce)');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  // A local 4G/Wi-Fi link does not imply a fast path to this origin.
  const slowStart=()=>{
    if(globe?.dataset.detailPending||window.lvHomeImages?.slow())return true;
    const entries=performance.getEntriesByType?.('resource')?.filter(e=>e.name.includes('/images/'))||[];
    return entries.some(e=>e.duration>1600);
  };
  function allowed(){
    return !document.hidden&&navigator.onLine!==false&&!save.matches&&!net?.saveData&&
      !['slow-2g','2g','3g'].includes(net?.effectiveType)&&!(net?.downlink>0&&net.downlink<1.6)&&
      !(net?.rtt>440)&&!(navigator.deviceMemory<2)&&!slowStart()&&
      !globe?.matches('.software-globe,.no-texture')&&!document.documentElement.classList.contains('lv-fly-out');
  }
  let route=base,timer=0,hover=0,started=false,running=false,bytes=0,errors=0;
  const done=new Set(),inflight=new Set();
  function pause(){
    clearTimeout(timer);timer=0;
    for(const c of inflight)c.abort();
  }
  async function warm(url){
    const c=new AbortController();inflight.add(c);done.add(url);
    const timeout=setTimeout(()=>c.abort(),5500);
    try{
      const response=await fetch(url,{priority:'low',mode:'same-origin',redirect:'error',signal:c.signal});
      if(!response.ok)throw Error('unavailable');
      bytes+=(await response.arrayBuffer()).byteLength;
    }catch{if(!c.signal.aborted||allowed())errors++}
    finally{clearTimeout(timeout);inflight.delete(c)}
  }
  function schedule(delay){
    if(!started||running||timer||!allowed()||bytes>=1450000||errors>=2)return;
    timer=setTimeout(()=>{
      timer=0;
      if(!allowed())return;
      running=true;
      const next=async()=>{
        if(!allowed()){running=false;return}
        const queue=[...new Set([...shared,...(reduce.matches?[]:clouds),...route,...base,...xiangshan,...xian])];
        const batch=queue.filter(u=>!done.has(u)).slice(0,2);
        if(!batch.length){running=false;return}
        await Promise.all(batch.map(warm));
        running=false;schedule(40);
      };
      if(window.requestIdleCallback)requestIdleCallback(next,{timeout:700});else next();
    },delay);
  }
  function onIntent(e){
    const target=e.target instanceof Element&&e.target.closest('#enter,#globe,.pin,.globe-walker,.nav-enter,#map-link,.card');
    if(!target)return;
    const id=target.dataset.place;
    const choice=id==='xiangshan'||target.matches('.place-xiangshan')?xiangshan:
      id==='xian'||target.matches('.place-xian')?xian:target.matches('.card,.pin')?null:base;
    if(!choice)return;
    clearTimeout(hover);
    const prefer=()=>{route=choice;clearTimeout(timer);timer=0;schedule(0)};
    if(e.type==='pointerover')hover=setTimeout(prefer,110);else prefer();
  }
  for(const event of ['pointerover','pointerdown','focusin'])document.addEventListener(event,onIntent,{passive:true});
  document.addEventListener('pointerout',()=>clearTimeout(hover),{passive:true});
  function resume(){if(allowed())schedule(650);else pause()}
  globe?.addEventListener('globe-settled',resume,{once:true});
  addEventListener('pagehide',pause);
  addEventListener('pageshow',e=>{if(e.persisted)resume()});
  document.addEventListener('visibilitychange',resume);
  net?.addEventListener?.('change',resume);
  save.addEventListener?.('change',resume);
  addEventListener('online',resume);addEventListener('offline',pause);
  addEventListener('load',()=>{
    // The home globe alone owns first paint; two frames keep decode out of the critical path.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      started=true; schedule(900);
    }));
  },{once:true});
})();

// Keep the walking globe sprite cheap. First visits use inline vector art;
// a returning traveller gets their own face after the globe's first paint.
// No Three.js, editor, remote images or visit event on this path.
(() => {
  const mask=document.querySelector('.walker-portrait');
  if(!mask)return;
  const avatarKey='lvyou.avatar.v1';
  let personalized=false;
  async function refresh(){
    try{
      if(!personalized&&!localStorage.getItem(avatarKey))return;
      const {loadLook,walkerHead,fabrics,silks,tones}=await import('./traveler-model.js?v=looks5');
      const look=loadLook(),sprite=mask.parentNode;
      for(const [token,value] of [['coat',fabrics[look.coat]],['skin',tones[look.skin]],['silk',silks[look.scarf]]])
        sprite.style.setProperty('--'+token,value);
      // This is a head slot in a walking rig, not a full photo frame.
      // Keep its original transform and let the rig alone draw clothes.
      const face=new DOMParser().parseFromString(walkerHead(look),'image/svg+xml').documentElement;
      if(face.localName!=='svg')return;
      mask.setAttribute('stroke','none');
      mask.setAttribute('stroke-linecap','round');
      mask.replaceChildren(...Array.from(face.children,node=>document.importNode(node,true)));
      personalized=true;
    }catch{/* Storage or a weak connection must not interrupt globe navigation. */}
  }
  addEventListener('pageshow',()=>requestAnimationFrame(()=>requestAnimationFrame(refresh)));
  addEventListener('storage',e=>{if(!e.key||e.key===avatarKey)refresh()});
})();
