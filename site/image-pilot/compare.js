const lvPilotSources = {"night":{"label":"地球夜景","source":"images/night.webp","path":"/v1/a79393bb3e1cbf12-night.webp","bytes":84188},"clouds":{"label":"地球云层","source":"images/clouds.webp","path":"/v1/49998fcae1b2fcfb-clouds.webp","bytes":157564},"era-xiangshan":{"label":"香山封面","source":"assets/era-xiangshan.webp","path":"/v1/9abb9d9e88693db0-era-xiangshan.webp","bytes":98036},"era-xian":{"label":"西安封面","source":"assets/era-xian.webp","path":"/v1/67d708c5b5fc6f26-era-xian.webp","bytes":82528},"era-eiffel":{"label":"巴黎封面","source":"assets/era-eiffel.webp","path":"/v1/462fa47e87d40f7e-era-eiffel.webp","bytes":66626}};
(() => {
  'use strict';
  const domain='https://lvyouimg.xcx.la';
  const assets=lvPilotSources, keys=Object.keys(assets), byId=id=>document.getElementById(id);
  const mode=new URLSearchParams(location.search).get('img')==='cn'?'cn':'origin';
  byId('pilot-'+mode).setAttribute('aria-current','page');
  const status=byId('pilot-status'), earth=byId('pilot-earth'), total=byId('pilot-total'), lines=byId('pilot-results');
  const covers=new Map([...document.querySelectorAll('[data-image-trial]')].map(x=>[x.dataset.imageTrial,x]));
  const results=new Map(), resolver=new Map(), pending=new Map();
  const reducedData=matchMedia('(prefers-reduced-data: reduce)');
  let started=false,t0=0;
  for(const key of keys)pending.set(key,new Promise(r=>resolver.set(key,r)));
  const time=ms=>(ms/1000).toFixed(2)+' 秒';
  const safeMirror=()=>!navigator.connection?.saveData&&!reducedData.matches&&navigator.onLine!==false;
  const drawLine=(entry)=>{
    const li=document.createElement('li');
    li.textContent=assets[entry.key].label+' · '+(entry.error?'加载失败':(entry.source==='cn'?'国内图床':'原站')+' · '+time(entry.ms))+(entry.retried?'（国内图床未成功，改用原站）':'');
    return li;
  };
  function done(key,result){
    results.set(key,result);
    resolver.get(key)(result.image);
    if(result.image&&covers.has(key)){
      const old=covers.get(key),img=result.image;
      img.alt=old.alt;img.width=old.width;img.height=old.height;
      img.className=old.className;old.replaceWith(img);
    }
    lines.replaceChildren(...keys.filter(k=>results.has(k)).map(k=>drawLine(results.get(k))));
    if(results.size===keys.length){
      const all=[...results.values()], success=all.filter(x=>!x.error), cn=success.filter(x=>x.source==='cn').length;
      total.textContent=time(performance.now()-t0);
      status.textContent=success.length+' / 5 张已读出。'+(mode==='cn'?cn+' 张来自国内图床，'+(success.length-cn)+' 张来自原站。':'全部走原站。')+(success.length<keys.length?' 有图未成功，请稍后重测。':'');
    }
  }
  async function from(key,mirrored){
    const obj=assets[key], u=mirrored?domain+obj.path:'/'+obj.source;
    const controller=new AbortController(), expire=setTimeout(()=>controller.abort(),mirrored?1600:8500);
    let blob;
    try{
      const r=await fetch(u,{mode:mirrored?'cors':'same-origin',credentials:'omit',referrerPolicy:'no-referrer',priority:'low',redirect:'error',signal:controller.signal});
      if(!r.ok||r.headers.get('Content-Type')?.split(';')[0]!=='image/webp')return null;
      blob=await r.blob();
      if(blob.size!==obj.bytes)return null;
    }catch{return null}finally{clearTimeout(expire)}
    const uri=URL.createObjectURL(blob), image=new Image();
    try{
      image.src=uri;
      await image.decode();
      return image;
    }catch{return null}finally{URL.revokeObjectURL(uri)}
  }
  async function one(key,allow){
    const now=performance.now();
    const mirror=allow&&safeMirror();
    try{
      let image=mirror?await from(key,true):null;
      const goodMirror=!!image;
      if(!image)image=await from(key,false);
      done(key,{key,image,source:goodMirror?'cn':'origin',error:!image,retried:mirror&&!goodMirror,ms:performance.now()-now});
      return goodMirror;
    }catch{
      done(key,{key,image:null,error:true,retried:mirror,ms:performance.now()-now});
      return false;
    }
  }
  function start(globeReady){
    if(started)return;
    started=true;
    earth.textContent=globeReady?time(performance.now()):'未能画出（仍可选景点）';
    if(!safeMirror()||!window.AbortController||!window.fetch||!URL.createObjectURL){
      status.textContent=navigator.onLine===false?'网络未连接，未启动五图测速。':'已开启省流量，或这个浏览器不支持测速。未下载五张测试图片。';
      for(const complete of resolver.values())complete(null);
      return;
    }
    status.textContent=mode==='cn'?'正在测试国内图床…':'正在测试原站图片…';
    // Paint is ready before either origin may start optional image network transfer.
    requestAnimationFrame(()=>requestAnimationFrame(async()=>{
      t0=performance.now();
      // A single initial request tests mirror readiness. Match the 1+4 shape in both modes.
      const good=await one('night',mode==='cn');
      await Promise.allSettled(keys.slice(1).map(key=>one(key,good)));
    }));
  }
  window.lvImagePilot=Object.freeze({start,image:key=>pending.get(key)||Promise.resolve(null)});
})();
