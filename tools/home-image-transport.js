(() => {
  'use strict';
  // Always start the initial poster from HTML, not from an image server.
  // Only the built-in WebPs represented below qualify for domestic routing.
  const manifest=__LVYOU_HOME_IMAGE_MANIFEST__;
  const host='https://lvyouimg.xcx.la/v1/';
  const dayPath='images/earth.webp';
  const off=new URLSearchParams(location.search).getAll('img').includes('origin');
  const homeDomain=location.hostname==='lvyou.app'||location.hostname==='www.lvyou.app';
  const enabled=homeDomain&&location.protocol==='https:'&&!off&&navigator.onLine!==false&&
    !navigator.connection?.saveData&&!matchMedia('(prefers-reduced-data: reduce)').matches&&
    !document.hidden&&typeof fetch==='function'&&typeof AbortController==='function';
  const load=(src,priority)=>{
    const image=new Image();
    image.fetchPriority=priority;
    return new Promise((resolve,reject)=>{
      image.onload=()=>resolve(image);image.onerror=reject;image.src=src;
    });
  };
  const original=(key,priority)=>load('/'+key,priority);
  async function mirror(key,priority){
    const item=manifest[key];
    if(!item)throw Error('Not a built-in homepage image');
    const controller=new AbortController(),budget=1100;
    let timer,url,kept=false;
    try{
      const attempt=async()=>{
        const resp=await fetch(host+item[0],{
          mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
          priority,signal:controller.signal
        });
        const size=resp.headers.get('Content-Length');
        if(!resp.ok||!/^image\/webp(?:$|;)/i.test(resp.headers.get('Content-Type')||'')||
          (size!==null&&Number(size)!==item[1]))throw Error('Unexpected type or length');
        const blob=await resp.blob();
        if(controller.signal.aborted||blob.size!==item[1])throw Error('Unexpected image body');
        url=URL.createObjectURL(blob);
        return load(url,priority);
      };
      const deadline=new Promise((_,reject)=>{
        timer=setTimeout(()=>{controller.abort();reject(Error('Image budget elapsed'))},budget);
      });
      const image=await Promise.race([attempt(),deadline]);
      kept=true;
      return {image,release:()=>URL.revokeObjectURL(url)};
    }finally{
      clearTimeout(timer);
      if(url&&!kept)URL.revokeObjectURL(url);
    }
  }
  // Probe only once using a required asset. If DNS/TLS/coverage fails, covers
  // and weather go straight back to their source without retrying that host.
  const start=performance.now();
  let slow=false;
  const probe=enabled?mirror(dayPath,'high').catch(()=>{slow=true;return null}):Promise.resolve(null);
  const eligible=async()=>!!await probe&&navigator.onLine!==false&&
    !document.hidden&&!navigator.connection?.saveData;
  let coverTurn,day;
  function afterInitialPaint(){
    // Coalesce visible cards on fresh connections. A slow first renderer
    // can briefly monopolize the browser; don't spend image deadlines there.
    if(!coverTurn)coverTurn=new Promise(resolve=>{
      const go=()=>{clearTimeout(timeout);resolve()};
      const timeout=setTimeout(go,160);
      requestAnimationFrame(()=>requestAnimationFrame(go));
    });
    return coverTurn;
  }
  function dayMap(){
    if(!day)day=probe.then(native=>{
      if(native){native.release();native.image.dataset.transport='cn';return native.image}
      return original(dayPath,'high');
    }).then(image=>{
      slow=slow||performance.now()-start>1600;
      return image;
    });
    return day;
  }
  // Same-origin control remains early, without a second URL or preload.
  dayMap().catch(()=>{});
  window.lvHomeImages=Object.freeze({
    slow:()=>slow,
    async map(name,priority) {
      const key='images/'+name+'.webp';
      if(key===dayPath)return dayMap();
      if(await eligible())try{const native=await mirror(key,priority);native.release();native.image.dataset.transport='cn';return native.image}catch{}
      return original(key,priority);
    },
    async cover(el){
      const key=el.dataset.homeSource;
      if(!key||!manifest[key]||el.dataset.homeStarted)return;
      el.dataset.homeStarted='1';
      if(await eligible())try{
        await afterInitialPaint();
        if(document.hidden)throw Error('Page hidden');
        const native=await mirror(key,'low');
        for(const att of el.attributes)if(att.name!=='src')native.image.setAttribute(att.name,att.value);
        native.image.dataset.transport='cn';
        // Keep the object URL usable for native Open/Save Image for this page's
        // lifetime. Browsers release these ten objects when the document exits.
        el.replaceWith(native.image);
        return;
      }catch{}
      el.dataset.transport='origin';
      el.src='/'+key;
    }
  });
})();
