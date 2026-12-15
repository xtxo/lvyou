(() => {
  'use strict';
  const root=document.documentElement;
  const current=new URL(location.href);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const parent=new URL('../',document.currentScript.src);
  const scriptDir=new URL('./',document.currentScript.src);
  const route=(u)=>u.origin===parent.origin && [parent.pathname,new URL('world/',parent).pathname,new URL('song/',parent).pathname,new URL('era/',parent).pathname].includes(u.pathname);
  let leaving=false, intro, cancelWait=()=>{}, fallbackTimer=0, primed=false;
  const names={nanning:'网上南宁',yuanmingyuan:'圆明园',tianmen:'云上天门'};
  function prime(){if(primed||reduced.matches)return;primed=true;for(let i=1;i<=3;i++){const img=new Image();img.src=new URL('vapor-'+i+'-v1.webp',scriptDir);}}
  function warm(e){const el=e.target instanceof Element?e.target.closest('a[href],.pin'):null;if(!el)return;if(el.matches('.pin')||route(new URL(el.href)))prime();}
  document.addEventListener('pointerover',warm,{passive:true});
  document.addEventListener('pointerdown',warm,{passive:true});
  document.addEventListener('focusin',warm);
  function title(url){
    if(url.pathname.endsWith('/era/'))return window.lvTime?.sites.find(s=>s.id===url.searchParams.get('site'))?.label||'时空漫游';
    if(url.pathname.endsWith('/song/'))return '穿越汴京 · 清明上河图';
    if(url.pathname.endsWith('/world/'))return names[url.searchParams.get('site') ]||'网上旅游 · 群岛';
    return '返回网上旅游';
  }
  function cloud(url,kind){
    const out=document.createElement('section');
    out.id='lv-flight';out.className=kind;out.dataset.scene=url.pathname.endsWith('/song/')?'song':url.pathname.endsWith('/era/')?(url.searchParams.get('site')||'world'):'world';
    out.setAttribute('aria-label','穿云过场');
    const paint=document.createElement('div');paint.className='lv-paint';paint.setAttribute('aria-hidden','true');
    for(const cls of ['lv-horizon','lv-concentric']){const d=document.createElement('div');d.className=cls;paint.append(d);}
    let i=0;
    for(const [x,y,r,s] of [[-37,-26,-14,1.02],[39,-22,15,1.04],[-31,39,14,1.16],[38,36,-13,1.2],[-9,21,-3,.82],[12,-37,1,.87]]){
      const layer=document.createElement('div');layer.className='lv-vapor';
      const im=document.createElement('img');im.src=new URL('vapor-'+(++i%3+1)+'-v1.webp',scriptDir);im.alt='';im.width=640;im.height=640;
      for(const [k,v] of [['sx',x+'vmax'],['sy',y+'vmax'],['r',r+'deg'],['s0',s],['phase',(-i*.63)+'s'],['period',(3.7+i*.43)+'s']])layer.style.setProperty('--'+k,v);
      layer.append(im);paint.append(layer);
    }
    const copy=document.createElement('div');copy.className='lv-cloud-copy';copy.setAttribute('role','status');
    for(const [cls,str] of [['lv-cloud-brand','网上旅游  /  LVYOU.APP'],['lv-cloud-title',title(url)],['lv-cloud-status',kind==='lv-in'?'正在加载目的地':'正在穿过云层']]){
      const d=document.createElement('div');d.className=cls;d.textContent=str;copy.append(d);
    }
    const meter=document.createElement('div');meter.className='lv-cloud-meter';meter.setAttribute('aria-hidden','true');meter.append(document.createElement('i'));copy.append(meter);
    const skip=document.createElement('button');skip.className='lv-skip';skip.type='button';skip.textContent='跳过过场';skip.hidden=true;
    skip.addEventListener('click',reveal);
    out.append(paint,copy,skip);return out;
  }
  function reveal(){
    if(!intro)return;
    cancelWait();clearTimeout(fallbackTimer);
    root.classList.remove('lv-incoming');
    const active=intro;intro=null;
    if(reduced.matches){active.remove();return}
    active.classList.add('lv-reveal');active.querySelector('button').hidden=true;
    setTimeout(()=>active.remove(),870);
  }
  window.lvTravel=(dest)=>{
    let target;
    try{target=new URL(dest,location.href)}catch{return}
    if(!route(target)){if(target.protocol==='https:'||target.protocol==='http:')location.assign(target.href);return}
    if(target.pathname===location.pathname&&target.search===location.search){return}
    if(leaving)return;
    if(reduced.matches){location.assign(target.href);return}
    reveal();leaving=true;prime();
    target.searchParams.set('flight','cloud');

    intro=cloud(target,'lv-out');document.body.append(intro);root.classList.add('lv-fly-out');
    setTimeout(()=>location.assign(target.href),595);
  };
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target instanceof Element?e.target.closest('a[href]'):null;
    if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self'||a.dataset.noFlight!==undefined)return;
    const t=new URL(a.href);
    if(!route(t)||(t.pathname===location.pathname&&(t.hash||t.search===location.search)))return;
    e.preventDefault();window.lvTravel(t.href);
  });
  window.addEventListener('pageshow',e=>{if(!e.persisted)return;leaving=false;root.classList.remove('lv-fly-out');reveal();});
  if(current.searchParams.get('flight')==='cloud'){
    const clean=new URL(current);clean.searchParams.delete('flight');history.replaceState(null,'',clean);
    if(!reduced.matches){
      intro=cloud(current,'lv-in');document.body.append(intro);
      root.classList.remove('lv-incoming');
      const began=performance.now();
      const isHome=current.pathname===parent.pathname;
      let showTimer=0;
      const ready=()=>{
        if(showTimer)return;
        const globe=document.querySelector('#globe');
        const homeReady=isHome&&(!globe||globe.classList.contains('no-texture')||
          !!globe.querySelector('canvas[width][height]'));
        if(homeReady||document.body.matches('.ready,.fallback,.lv-ready'))
          showTimer=setTimeout(reveal,Math.max(0,420-(performance.now()-began)));
      };
      const obs=new MutationObserver(ready);obs.observe(document.body,isHome?{subtree:true,attributes:true,attributeFilter:['class','width','height'],childList:true}:{attributes:true,attributeFilter:['class']});
      const skipTimer=setTimeout(()=>{const el=intro?.querySelector('button');if(el){el.hidden=false;intro.querySelector('.lv-cloud-status').textContent='目的地还在加载，你也可以先跳过过场';}},3500);
      cancelWait=()=>{obs.disconnect();clearTimeout(skipTimer);clearTimeout(showTimer);cancelWait=()=>{};};
      fallbackTimer=setTimeout(reveal,16000);ready();
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&intro&&!leaving)reveal();});
    }else root.classList.remove('lv-incoming');
  }
})();
