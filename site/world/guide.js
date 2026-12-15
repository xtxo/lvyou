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
  const openTime=()=>{
    if(timeDialog.open)return;
    const seen=window.lvTime?.visited()||[];
    $('#time-passport').textContent='本次旅程 · 已到 '+seen.length+' / '+(window.lvTime?.sites.length||0)+' 站';
    timeDialog.querySelectorAll('.timeline a').forEach(a=>a.classList.toggle('stamped',seen.includes(a.dataset.era)));
    timeDialog.showModal();
  };
  $('#time-station').onclick=openTime;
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
    opened=id;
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
    document.body.classList.toggle('overhead',overhead);
    map.setAttribute('aria-pressed',String(overhead));
    $('#map span').textContent=overhead?'继续漫游':'全景地图';
    tip.hidden=!!id&&!overhead;
    tip.firstElementChild.textContent=overhead?'点击地标直达　·　点栈道自动行走　·　亮点是你':'方向键 / WASD 行走　·　拖动环顾　·　点击景点直达';
    tip.lastElementChild.textContent=overhead?'点地标直达 · 点栈道行走 · 亮点是你':'左侧摇杆行走 · 拖动环顾 · 轻点景点直达';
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
    $('#status span').textContent='暂时无法开启 3D 漫游。点击下方景点，仍可查看介绍和原站。';
    intro.hidden=actions.hidden=true;
    if(getSite()&&getSite()!=='song')tell(getSite());
  }
  function visit(id){
    if(id==='song'||failed)return tell(id);
    if(!scene)return;
    if(id===active&&!document.body.classList.contains('overhead'))return tell(id);
    scene.jump(id);
  }
  buttons.forEach(b=>b.onclick=()=>visit(b.dataset.site));
  peak.onclick=()=>scene?.lookout();
  intro.onclick=()=>tell(active);
  $('#close').onclick=()=>story.close();
  story.onclick=e=>{if(e.target===story)story.close()};
  $('#look').onclick=()=>{story.close();if(opened==='tianmen')scene?.lookout()};
  $('#reset').onclick=()=>scene?.jump(null);
  map.onclick=()=>scene?.overview();
  map.disabled=$('#reset').disabled=true;
  buttons.forEach(b=>b.disabled=true);
  import('./world.js?v=era1').then(({createWorld})=>{
    scene=createWorld({places,select,visit,initial:getSite(),fallback,openTime});
    document.body.classList.add('ready');status.hidden=true;
  }).catch(e=>{console.warn('未能启动漫游。',e);fallback()}).finally(()=>{
    map.disabled=$('#reset').disabled=false;buttons.forEach(b=>b.disabled=false);
  });
})();
