(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const places={
    song:{name:'清明上河图',url:'../song/',direct:'穿越北宋  →'},
    nanning:{name:'网上南宁',kind:'广西 · 3D 城市游戏',cover:'featured-nanning.webp',alt:'南宁总部基地夜景，非游戏截图',
      note:'走近邕江，桥上的车灯正在一盏盏亮起。想亲自逛逛这座城？去「网上南宁」的游戏原站，在浏览器里探索立体街区。',
      url:'https://nanningol.com/',action:'进入游戏原站  ↗',direct:'进入游戏原站  ↗',
      credit:'南宁实景，非游戏截图。<a href="https://commons.wikimedia.org/wiki/File:总部基地夜间.jpg" target="_blank" rel="noopener noreferrer">MspreilsCN</a> 摄 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · 已裁切、转码'},
    yuanmingyuan:{name:'圆明园',kind:'北京 · 数字展览',cover:'featured-yuanmingyuan.webp',alt:'圆明园大水法遗址实景',
      note:'石柱之间，秋色正浓。从这座微缩遗址出发，去圆明园官方数字展览馆，看看从园中出土的文物，了解昔日园林。',
      url:'https://www.yuanmingyuanpark.cn/ts/szzlg/',action:'进入官方数字展览馆  ↗',direct:'进入官方展馆  ↗',
      credit:'大水法遗址实景。<a href="https://commons.wikimedia.org/wiki/File:Yuanmingyuan_Ruins_of_Dashuifa_202510.jpg" target="_blank" rel="noopener noreferrer">Air7538</a> 摄 · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 已裁切、转码'},
    tianmen:{name:'云上天门',kind:'网上旅游 · 原创漫游',cover:'tianmen-cover.webp',alt:'云上天门原创三维场景',
      note:'沿朱红栈道走进山门，在另一侧的观景台回望旅行基地。拖动画面，可以从不同角度看夕阳和山顶的小亭子。',
      credit:'受张家界天门山启发的原创想象场景，并非实景复原。'}
  };
  const timeDialog=$('#time-dialog');
  const harborDetails={
    post:['01 · 往返邮局','寄一封给旅途尽头的信','船沿着灯漂走。走西岸，还能收一枚潮水印章。'],
    tide:['02 · 收潮亭','留一眼给潮水','潮尺在动。从木亭往东望，远处是回声塔。'],
    echo:['03 · 回声塔','沿着海风回头看','转动望远镜，回望走过的驿港。海上亮着的那处，是邮局。']
  };
  const harbor=$('#harbor-detail'),dockMenu=$('#dock-menu'),dockPanel=$('#harbor-menu');
  function toggleDock(v){document.body.classList.toggle('dock-open',v);dockMenu.setAttribute('aria-expanded',String(v));}
  dockMenu.onclick=e=>{
    const open=!document.body.classList.contains('dock-open');toggleDock(open);
    if(open&&e.detail===0)dockPanel.querySelector('button:not(:disabled),a[href]')?.focus();
  };
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!document.body.classList.contains('dock-open')||document.querySelector('dialog[open]'))return;
    e.preventDefault();e.stopPropagation();toggleDock(false);dockMenu.focus();
  });
  const pointers=Object.freeze({post:['tide','去收潮亭'],tide:['echo','去回声塔'],echo:['post','回往返邮局']});
  let nextHarbor=null,lastLandmark=null,shelfOpen=false;
  const shelfToggle=$('#harbor-keepsakes'),download=$('#harbor-print');
  const headings=['kicker','title','line'];
  function labelCard(data){headings.forEach((key,i)=>$('#harbor-detail-'+key).textContent=data[i]);}
  function shelfData(){
    const stamps=window.lvPassport?.state().landmarks||{};
    const n=['post','tide','echo'].filter(id=>stamps[id]).length;
    labelCard(['往返邮局 · 私人纪念架','从路上带回来的',n===3?'纸船、海玻璃、小铜铃。刚好够印一张明信片。':n===2?'还有一格。等你从下一站带东西回来。':n===1?'这一件归你的旅程。其余两格可以慢慢填。':'沿着港边走一圈，再来看看。']);
    download.hidden=n!==3;
    $('#harbor-next').textContent='继续漫游';
  }
  shelfToggle.onclick=()=>{
    if(lastLandmark!=='post')return;
    shelfOpen=!shelfOpen;scene?.inspectKeepsakes(shelfOpen);
    shelfToggle.setAttribute('aria-pressed',String(shelfOpen));
    shelfToggle.textContent=shelfOpen?'看纸船':'纪念架';
    if(shelfOpen)shelfData();else{labelCard(harborDetails.post);download.hidden=true;$('#harbor-next').textContent=pointers.post[1]+' →';}
  };
  download.onclick=async()=>{
    if(download.disabled||download.hidden)return;
    download.disabled=true;
    try{const m=await import('../assets/harbor-postcard.js?v=1');await m.downloadPostcard();}
    catch{window.lvPassport?.open();}
    finally{download.disabled=false;}
  };
  function syncShelf(){if(shelfOpen&&harbor.open)shelfData();}
  window.addEventListener('lvyou:passport-updated',syncShelf);
  window.addEventListener('storage',e=>{if(e.key==='lvyou.passport.v1')syncShelf();});
  $('#harbor-next').onclick=()=>{if(harbor.open)harbor.close();if(!shelfOpen&&nextHarbor)scene?.follow(nextHarbor)};
  function openLandmark(id){
    const data=harborDetails[id];if(!data)return;
    lastLandmark=id;shelfOpen=false;download.hidden=true;labelCard(data);
    shelfToggle.hidden=id!=='post'||!scene?.hasKeepsakes;
    shelfToggle.setAttribute('aria-pressed','false');shelfToggle.textContent='纪念架';
    const next=pointers[id];nextHarbor=next?.[0];
    $('#harbor-next').textContent=(next?.[1]||'继续走')+' →';
    if(!harbor.open)harbor.show();
  }
  $('#harbor-detail-close').onclick=()=>harbor.close();
  $('#harbor-detail-pass').addEventListener('click',()=>{if(harbor.open)harbor.close();});
  function reached(id){
    if(id==='song')return; // the real article scene records its own readiness.
    window.lvPassport?.arrive(id);
  }
  const openTime=()=>{
    if(timeDialog.open)return;
    const seen=window.lvTime?.visited()||[];
    $('#time-passport').textContent='本次旅程 · 已到 '+seen.length+' / '+(window.lvTime?.sites.length||0)+' 站';
    timeDialog.querySelectorAll('.timeline a').forEach(a=>a.classList.toggle('stamped',seen.includes(a.dataset.era)));
    timeDialog.showModal();
  };
  $('#time-station').onclick=()=>{toggleDock(false);openTime();};
  $('#time-close').onclick=()=>timeDialog.close();
  timeDialog.onclick=e=>{if(e.target===timeDialog||(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.target.closest?.('.timeline a,[data-random]')))timeDialog.close()};
  const story=$('#story'),intro=$('#intro'),tip=$('#tip'),map=$('#map'), status=$('#status');
  const buttons=[...document.querySelectorAll('#guide button')];
  const launch=$('#launch'),peak=$('#peak'),actions=$('#actions');
  const getSite=()=>Object.hasOwn(places,new URL(location.href).searchParams.get('site'))?new URL(location.href).searchParams.get('site'):null;
  let scene=null,active=null,opened=null,failed=false;
  function tell(id){
    const p=places[id];if(!p)return;
    if(id==='song')return $('#guide a[data-site="song"]').click();
    opened=id;reached(id);
    $('#cover').src='../assets/'+p.cover;$('#cover').alt=p.alt;
    for(const key of ['name','kind','note']) $('#'+key).textContent=p[key];
    $('#credit').innerHTML=p.credit;
    $('#go').hidden=!p.url;
    if(p.url){ $('#go').href=p.url; $('#go').textContent=p.action; }
    $('#look').hidden=!!p.url||failed;
    if(failed&&!p.url)$('#note').textContent='这是网上旅游原创的山间栈道。当前设备无法开启 3D 漫游，请在支持 WebGL 2 的浏览器中打开体验。';
    if(!story.open)story.showModal();
  }
  function select(id,overhead=false) {
    active=id;
    window.lvPassport?.focus(id&&id!=='song'?id:'base');
    document.body.classList.toggle('overhead',overhead);
    if(overhead)toggleDock(false);
    map.setAttribute('aria-pressed',String(overhead));
    map.setAttribute('aria-label',overhead?'继续漫游':'查看全景地图');
    $('#map span').textContent=overhead?'继续漫游':'全景地图';
    tip.hidden=!!id&&!overhead;
    tip.firstElementChild.textContent=overhead?'点地标预览或直达 · 亮点是你':'WASD / 方向键行走 · 拖动环顾 · 点灯标沿路走';
    tip.lastElementChild.textContent=overhead?'点地标直达 · 亮点是你':'左侧摇杆 · 拖动环顾 · 点灯标沿路走';
    intro.hidden=!id||overhead;
    actions.hidden=!id||overhead;
    const p=places[id];
    launch.hidden=!p?.url;
    peak.hidden=id!=='tianmen';
    if(id){
      intro.textContent=p.name+' · 介绍';
      if(id==='song')intro.hidden=true;
    }
    if(p?.url){
      launch.href=p.url;
      launch.textContent=id==='song'?'清明上河图 · '+p.direct:p.direct;
      if(id==='song'){launch.removeAttribute('target');launch.removeAttribute('rel')}
      else{launch.target='_blank';launch.rel='noopener noreferrer'}
    }
    $('#guide a').toggleAttribute('aria-current',id==='song'&&!overhead);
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
    if(!previewOnly&&chosen&&chosen!=='song')tell(chosen);
  }
  function visit(id){
    if(id==='song'||failed)return tell(id);
    if(!scene)return;
    if(id===active&&!document.body.classList.contains('overhead'))return tell(id);
    scene.jump(id);
  }
  buttons.forEach(b=>b.onclick=()=>{toggleDock(false);visit(b.dataset.site);});
  for(const b of document.querySelectorAll('[data-harbor]'))b.onclick=()=>{toggleDock(false);scene?scene.follow(b.dataset.harbor):openLandmark(b.dataset.harbor);};
  peak.onclick=()=>scene?.lookout();
  intro.onclick=()=>tell(active);
  $('#close').onclick=()=>story.close();
  story.onclick=e=>{if(e.target===story)story.close()};
  $('#look').onclick=()=>{story.close();if(opened==='tianmen')scene?.lookout()};
  $('#reset').onclick=()=>scene?.jump(null);
  map.onclick=()=>scene?.overview();
  map.disabled=$('#reset').disabled=true;
  buttons.forEach(b=>b.disabled=true);
  const incoming=getSite();
  import('./harbor-world.js?v=harbor4').then(({createWorld})=>{
    scene=createWorld({places,select,visit,initial:incoming,fallback,openTime,openLandmark,onArrive:reached,
      onReady(){document.body.classList.add('ready');status.hidden=true;}
    });
  }).catch(e=>{console.warn('未能启动漫游。',e);fallback()}).finally(()=>{
    map.disabled=$('#reset').disabled=false;buttons.forEach(b=>b.disabled=false);
  });
})();
