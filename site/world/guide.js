(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const places={
    song:{name:'清明上河图',url:'../song/?flight=cloud',local:true},
    nanning:{name:'网上南宁',kind:'广西 · 3D 城市游戏',cover:'featured-nanning.webp',alt:'南宁总部基地夜景，非游戏截图',
      note:'走近邕江，桥上的车灯正在一盏盏亮起。想亲自逛逛这座城？去「网上南宁」的游戏原站，在浏览器里探索立体街区。',
      url:'https://nanningol.com/',action:'进入游戏原站  ↗',direct:'进入游戏原站  ↗',
      credit:'南宁实景，非游戏截图。<a href="https://commons.wikimedia.org/wiki/File:总部基地夜间.jpg" target="_blank" rel="noopener noreferrer">MspreilsCN</a> 摄 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · 已裁切、转码'},
    yuanmingyuan:{name:'圆明园',kind:'北京 · 数字展览',cover:'featured-yuanmingyuan.webp',alt:'圆明园大水法遗址实景',
      note:'石柱之间，秋色正浓。从这座微缩遗址出发，去圆明园官方数字展览馆，看看从园中出土的文物，了解昔日园林。',
      url:'https://www.yuanmingyuanpark.cn/ts/szzlg/',action:'进入官方数字展览馆  ↗',direct:'进入官方展馆  ↗',
      credit:'大水法遗址实景。<a href="https://commons.wikimedia.org/wiki/File:Yuanmingyuan_Ruins_of_Dashuifa_202510.jpg" target="_blank" rel="noopener noreferrer">Air7538</a> 摄 · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 已裁切、转码'},
    tianmen:{name:'云上天门'},xian:{name:'西安 · 永宁门',short:'西安'},
    xiangshan:{name:'香山 · 许愿树',short:'香山'},eiffel:{name:'埃菲尔铁塔'},
    garden:{name:'大观园'},spring:{name:'2000 年春节',short:'千禧春节'},future:{name:'云海天港'}
  };
  for(const [id,p] of Object.entries(places))if(!p.url){
    Object.assign(p,{local:true,short:p.short||p.name,url:'../era/?site='+id+'&flight=cloud',
      cover:'era-'+id+(id==='spring'?'-real':'')+'.webp'});
  }
  function cross(id){
    const p=places[id];if(!p?.local)return;
    toggleDock(false);
    if(window.lvTravel)window.lvTravel(p.url);else location.assign(p.url);
  }
  const timeDialog=$('#time-dialog');
  const harborDetails={
    post:['纸船','往返邮局','集齐三枚印章，回邮局印一张明信片。'],
    tide:['海玻璃','收潮亭','轻触潮汐计，看红浮标带动刻度。'],
    echo:['小铜铃','回声塔','敲响塔上的铜铃，或用望远镜看海。']
  };
  const harbor=$('#harbor-detail'),dockMenu=$('#dock-menu'),dockPanel=$('#harbor-menu');
  function toggleDock(v){document.body.classList.toggle('dock-open',v);dockMenu.setAttribute('aria-expanded',String(v));}
  dockMenu.onclick=e=>{
    if(harbor.open)harbor.close();
    const open=!document.body.classList.contains('dock-open');toggleDock(open);
    if(open&&e.detail===0)dockPanel.querySelector('button:not(:disabled),a[href]')?.focus();
  };
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!document.body.classList.contains('dock-open')||document.querySelector('dialog[open]'))return;
    e.preventDefault();e.stopPropagation();toggleDock(false);dockMenu.focus();
  });

  let nextHarbor=null,lastLandmark=null,shelfOpen=false,scopeOpen=false,playing=false;
  const shelfToggle=$('#harbor-keepsakes'),download=$('#harbor-print');
  const play=$('#harbor-play'),scope=$('#harbor-scope'),next=$('#harbor-next'),sound=$('#harbor-sound');
  const marks=()=>window.lvPassport?.state().landmarks||{};
  const count=state=>Object.keys(harborDetails).filter(id=>state[id]).length;
  function syncShelf(){
    const id=lastLandmark;if(!id)return;
    const state=marks(),n=count(state),[item,title,hint]=harborDetails[id];
    const post=id==='post',echo=id==='echo',complete=n===3;
    const target=post?(state.tide?'echo':'tide'):id==='tide'?(state.echo?'post':'echo'):'post';
    const hasWorld=!!scene&&!failed;
    nextHarbor=hasWorld&&(!post||!complete)?target:null;
    next.textContent=nextHarbor?'去'+harborDetails[target][1]+' →':'继续漫游';
    next.hidden=scopeOpen||(post&&complete&&hasWorld);
    play.hidden=!hasWorld||scopeOpen||shelfOpen;
    play.textContent=post?(playing?'再放一艘':'放纸船'):echo?(playing?'再敲一次':'敲铜铃'):playing?'退回亭中':'看潮汐计';
    scope.hidden=!hasWorld||!echo;
    scope.textContent=scopeOpen?'收起望远镜':'望远镜';
    scope.setAttribute('aria-pressed',String(scopeOpen));
    sound.hidden=!hasWorld;
    shelfToggle.hidden=!post||!hasWorld||!scene.hasKeepsakes;
    shelfToggle.setAttribute('aria-pressed',String(shelfOpen));
    shelfToggle.textContent=shelfOpen||playing?'集章牌':'纪念架';
    download.hidden=!hasWorld||!post||!complete;
    $('#harbor-detail-pass').hidden=hasWorld;
    $('#harbor-detail-kicker').textContent=hasWorld&&state[id]?item+'已收藏  ·  '+n+' / 3':'';
    $('#harbor-detail-title').textContent=title;
    $('#harbor-detail-line').textContent=scopeOpen?'拖动镜头或按方向键环望':post&&complete?'印章已集齐，可以印明信片了':hint;
  }
  play.onclick=()=>{
    if(!scene||!harbor.open||scopeOpen)return;
    playing=lastLandmark==='tide'?!playing:true;scene.play(lastLandmark);
    syncShelf();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play.animate?.([{transform:'scale(.93)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:240});
  };
  scope.onclick=()=>{
    if(lastLandmark!=='echo'||!scene||!harbor.open)return;
    scopeOpen=!scopeOpen;playing=false;scene.play('scope');syncShelf();
  };
  shelfToggle.onclick=()=>{
    if(lastLandmark!=='post'||!scene||!harbor.open)return;
    shelfOpen=!playing&&!shelfOpen;playing=false;scene.inspectKeepsakes(shelfOpen);syncShelf();
  };
  download.onclick=async()=>{
    if(download.disabled||download.hidden)return;
    download.disabled=true;
    try{const m=await import('../assets/harbor-postcard.js?v=1');await m.downloadPostcard();}
    catch{window.lvPassport?.open();}
    finally{download.disabled=false;}
  };
  window.addEventListener('lvyou:passport-updated',e=>{
    syncShelf();
    if(e.detail?.kind==='landmark'&&e.detail.id===lastLandmark&&harbor.open&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#harbor-detail-kicker').animate?.([{opacity:0,transform:'scale(1.35)'},{opacity:1,transform:'scale(.92)',offset:.53},{opacity:1,transform:'scale(1)'}],{duration:360});
  });
  window.addEventListener('storage',e=>{if(e.key==='lvyou.passport.v1')syncShelf();});
  next.onclick=()=>{
    const to=nextHarbor;
    if(harbor.open)harbor.close();
    if(to)scene?.follow(to);
  };
  function openLandmark(id){
    if(!Object.hasOwn(harborDetails,id))return;
    lastLandmark=id;playing=scopeOpen=shelfOpen=false;
    toggleDock(false);harbor.dataset.landmark=id;syncShelf();
    if(!harbor.open)harbor.show();
  }
  harbor.addEventListener('close',()=>{if(!harbor.open)lastLandmark=null;});
  $('#harbor-detail-close').onclick=()=>harbor.close();
  $('#harbor-detail-pass').addEventListener('click',()=>{if(harbor.open)harbor.close();});
  function reached(id){
    if(places[id]?.local)return; // Only the loaded destination records the stamp.
    window.lvPassport?.arrive(id);
  }
  const openTime=()=>{
    if(timeDialog.open)return;
    const seen=window.lvTime?.visited()||[];
    $('#time-passport').textContent='本次旅程 · 已到 '+seen.length+' / '+(window.lvTime?.sites.length||0)+' 站';
    timeDialog.querySelectorAll('.timeline a').forEach(a=>a.classList.toggle('stamped',seen.includes(a.dataset.era)));
    // Hidden dialog covers must not compete with scene modules on arrival.
    for (const image of timeDialog.querySelectorAll('img[data-cover]')) {
      image.src=image.dataset.cover;
      image.removeAttribute('data-cover');
    }
    timeDialog.showModal();
  };
  $('#time-station').onclick=()=>{toggleDock(false);openTime();};
  $('#time-close').onclick=()=>timeDialog.close();
  timeDialog.onclick=e=>{if(e.target===timeDialog||(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.target.closest?.('.timeline a,[data-random]')))timeDialog.close()};
  const story=$('#story'),intro=$('#intro'),tip=$('#tip'),map=$('#map'), status=$('#status');
  const buttons=[...document.querySelectorAll('#guide button')];
  const launch=$('#launch'),actions=$('#actions');
  const getSite=()=>Object.hasOwn(places,new URL(location.href).searchParams.get('site'))?new URL(location.href).searchParams.get('site'):null;
  let scene=null,active=null,failed=false;
  function tell(id){
    const p=places[id];if(!p)return;
    if(p.local)return cross(id);
    reached(id);
    $('#cover').src='../assets/'+p.cover;$('#cover').alt=p.alt;
    for(const key of ['name','kind','note']) $('#'+key).textContent=p[key];
    $('#credit').innerHTML=p.credit;
    $('#go').href=p.url;$('#go').textContent=p.action;
    if(!story.open)story.showModal();
  }
  function select(id,overhead=false) {
    active=id;
    window.lvPassport?.focus(id&&!places[id]?.local?id:'base');
    document.body.classList.toggle('overhead',overhead);
    if(overhead)toggleDock(false);
    map.setAttribute('aria-pressed',String(overhead));
    map.setAttribute('aria-label',overhead?'继续漫游':'查看全景地图');
    $('#map span').textContent=overhead?'继续漫游':'全景地图';
    tip.hidden=!!id&&!overhead;
    tip.firstElementChild.textContent=overhead?'点地标到门前 · 亮点是你':'方向键行走 · 点灯标带路 · 穿门即达';
    tip.lastElementChild.textContent=overhead?'点地标到门前 · 亮点是你':'左侧摇杆 · 点灯标带路 · 穿门即达';
    intro.hidden=!id||overhead;
    actions.hidden=!id||overhead;
    const p=places[id];
    launch.hidden=!p?.url;
    if(p){
      intro.textContent=p.name+' · 介绍';
      intro.hidden=overhead||!!p.local;
      launch.href=p.url;
      launch.textContent=p.local?'进入 '+p.name+'  →':p.direct;
      if(p.local){launch.removeAttribute('target');launch.removeAttribute('rel');}
      else{launch.target='_blank';launch.rel='noopener noreferrer';}
    }
    for(const a of $('#guide').querySelectorAll('a'))a.toggleAttribute('aria-current',a.dataset.site===id&&!overhead);
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(!overhead&&b.dataset.site===id)));
    document.title=(id?places[id].name:'旅行基地')+' · 网上旅游 LVYOU.APP';
    const url=new URL(location.href);
    if(overhead)url.searchParams.set('view','map');else url.searchParams.delete('view');
    if(id)url.searchParams.set('site',id);else url.searchParams.delete('site');
    if(url.href!==location.href)history.replaceState(null,'',url);
  }
  function fallback(){
    failed=true;
    document.body.className='fallback';
    $('#markers').replaceChildren();
    $('#stage').replaceChildren();
    status.hidden=false;
    $('#status span').textContent='这是驿港的 3D 预览。当前设备无法漫游，仍可点下方景点查看介绍或进入原站。';
    intro.hidden=actions.hidden=true;
    const previewOnly=new URL(location.href).searchParams.get('view')==='map';
    const chosen=getSite();
    if(!previewOnly&&chosen){
      if(!places[chosen].local)tell(chosen);
      else{select(chosen);intro.hidden=true;}
    }
  }
  function visit(id){
    if(places[id]?.local||failed)return tell(id);
    if(!scene)return;
    if(id===active&&!document.body.classList.contains('overhead'))return tell(id);
    scene.jump(id);
  }
  buttons.forEach(b=>b.onclick=()=>{toggleDock(false);visit(b.dataset.site);});
  for(const b of document.querySelectorAll('[data-harbor]'))b.onclick=()=>{toggleDock(false);scene?scene.follow(b.dataset.harbor):openLandmark(b.dataset.harbor);};
  intro.onclick=()=>tell(active);
  $('#close').onclick=()=>story.close();
  story.onclick=e=>{if(e.target===story)story.close()};
  $('#reset').onclick=()=>scene?.jump(null);
  map.onclick=()=>scene?.overview();
  map.disabled=$('#reset').disabled=true;
  buttons.forEach(b=>b.disabled=true);
  // Only fetch the editor or journal after an explicit gesture, never as
  // part of the homepage or world render. No hidden scenes or visit pings.
  const dress=$('[data-lv-studio]'),book=$('[data-lv-journal]'),notice=$('#lv-notice');
  let pending=null,noticeTimer=0;
  function announce(message){
    clearTimeout(noticeTimer);notice.textContent=message;notice.hidden=false;
    noticeTimer=setTimeout(()=>notice.hidden=true,2900);
  }
  async function enter(btn){
    if(pending||$('dialog[open]:not(#harbor-detail)'))return;
    toggleDock(false);
    if(harbor.open)harbor.close();
    pending=btn;btn.setAttribute('aria-busy','true');notice.hidden=true;
    try{
      const open=btn===dress?(await import('../assets/traveler-studio.js?v=atelier2')).openStudio
        :(await import('../assets/traveler-journal.js?v=pack1')).openJournal;
      if(pending!==btn||document.hidden||$('dialog[open]')||document.documentElement.classList.contains('lv-fly-out'))return;
      scene?.pause();await open();
    }catch{
      if(pending===btn&&!$('dialog[open]')){
        if(btn===book&&window.lvPassport)window.lvPassport.open();
        else announce('「我的形象」暂时打不开，请稍后再试');
      }
    }finally{
      if(pending===btn){btn.removeAttribute('aria-busy');pending=null;}
    }
  }
  function cancelPending(){
    if(!pending)return;
    pending.removeAttribute('aria-busy');pending=null;
  }
  window.addEventListener('pagehide',cancelPending);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')cancelPending();});
  dress.onclick=()=>enter(dress);book.onclick=()=>enter(book);
  import('../assets/traveler-model.js?v=voyager1').then(({portrait})=>{
    const refresh=()=>{dress.querySelector('i').innerHTML=portrait();};
    refresh();window.addEventListener('lvyou:avatar',refresh);
    window.addEventListener('pageshow',refresh);
    window.addEventListener('storage',e=>{if(!e.key||e.key==='lvyou.avatar.v1')refresh();});
  }).catch(()=>{}); // retain the static hat in older/no-WebGL browsers
  const incoming=getSite();
  import('./harbor-world.js?v=voyager1').then(({createWorld})=>{
    scene=createWorld({places,select,visit,initial:incoming,fallback,openTime,openLandmark,onArrive:reached,
      onReady(){document.body.classList.add('ready');status.hidden=true;}
    });
  }).catch(e=>{console.warn('未能启动漫游。',e);fallback()}).finally(()=>{
    map.disabled=$('#reset').disabled=false;buttons.forEach(b=>b.disabled=false);
  });
})();
