(() => {
  const root=new URL('../',document.currentScript.src);
  const sites=Object.freeze([
    {id:'tianmen',label:'云上天门',era:'湘西山巅 · 原创山景',mark:'门',note:'沿松风栈道走进山门，到另一侧看群峰浮出云海。受张家界天门山启发的原创想象场景，并非实景复原。',file:'tianmen.js',coverFile:'tianmen-cover-home.webp',fallback:[['松风栈道','朱栏沿山而上，远处的石门正好框住落日。'],['天门洞','走进岩壁下方，看飞鸟掠过云海。'],['听云台','穿过山门，到栈道尽头看群峰浮出云海。']]},
    {id:'xian',label:'西安 · 永宁门',era:'陕西西安 · 城墙夜游',mark:'安',note:'过护城河，穿瓮城，上城墙看一眼长安夜色。原创三维演绎，非实景复原。',file:'xian.js',fallback:[['护城河','从吊桥上看灯影落在水面。'],['瓮城','穿过箭楼，抬头看相叠的屋檐。'],['城墙上','登城回望，暖灯映着深蓝的夜。']],source:'https://qjxq.xa.gov.cn/zjqj/gyqj/tsqj/5df21c5565cbd81235fc1efa.html'},
    {id:'xiangshan',label:'香山 · 红叶有信',era:'北京西山 · 深秋',mark:'愿',note:'沿着红叶山径走一走，把一个愿望留给秋风。原创场景，非实景复原。',file:'xiangshan.js',fallback:[['许愿树','给秋风留一张红签。下方的许愿按钮不用开启 3D 也能用。'],['香炉峰','香炉峰是香山的主峰，俗称鬼见愁。园内红叶的代表树种是黄栌。']]},
    {id:'eiffel',label:'埃菲尔铁塔',era:'法国 · 巴黎',mark:'塔',note:'从塞纳河岸登塔，等巴黎亮灯。',file:'eiffel.js',fallback:[['塞纳河岸','在塞纳河对岸回望铁塔。1889 年，铁塔为巴黎世界博览会而建。'],['塔下广场','四条铁脚围出约 125 米见方的基座。'],['二层观景台','二层距地约 115 米。看晚霞落下，桥和两岸的窗灯渐渐亮起。']]},
    {id:'garden',label:'大观园',era:'书中 · 红楼梦',mark:'梦',note:'越过月桥，在竹影里找一找潇湘馆。文学意象，非历史复原。',file:'garden.js',fallback:[['月桥','水面把拱桥折成一轮月。越过桥才看见深处的檐角。'],['潇湘馆','竹影落在白墙上，院子清幽，是《红楼梦》中林黛玉居住的地方。']]},
    {id:'spring',label:'2000 年春节',era:'02 月 04 日 · 腊月廿九 · 除夕',mark:'年',note:'跨过门槛，回到 2000 年的北方小院。',file:'spring-real-world.js',fallback:[['院里','雪泥里还留着碎红纸。'],['屋里','门口有霜，台灯是暖的；电视对面还摆着没包完的饺子。'],['电视机','老电视已经亮了，那晚的开场是《把春天迎进来》。']]},
    {id:'future',label:'云海天港',era:'公元 2186 年 · 想象未来',mark:'未',note:'到云层之上等一艘鲸形渡船。原创科幻场景。',file:'future.js',fallback:[['云上栈桥','走过悬空栈桥，云从脚底慢慢流过去。'],['鲸舟码头','鲸形渡船穿出云层，在天港靠岸。']]}
  ].map(s=>Object.freeze({...s,url:new URL('era/?site='+s.id,root).href,cover:new URL('assets/'+(s.coverFile||('era-'+s.id+(s.id==='spring'?'-real':'')+'.webp')),root).href})));
  function visited(){
    try{
      const saved=JSON.parse(sessionStorage.getItem('lv-era-stamps')||'[]');
      if(Array.isArray(saved))return sites.filter(s=>saved.includes(s.id)).map(s=>s.id);
    }catch{}
    return [];
  }
  function stamp(id){
    if(!sites.some(s=>s.id===id))return;
    try{sessionStorage.setItem('lv-era-stamps',JSON.stringify([...new Set(visited().concat(id))]))}catch{}
  }
  function choose(){
    let last='';
    try{last=sessionStorage.getItem('lv-last-stop')||''}catch{}
    const current=new URL(location.href).searchParams.get('site');
    const list=sites.filter(s=>s.id!==(current||last));
    const seen=visited(),unseen=list.filter(s=>!seen.includes(s.id));
    const pick=unseen.length?unseen:list;
    return pick[Math.floor(Math.random()*pick.length)]||sites[0];
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
    const el=e.target instanceof Element?e.target.closest('[data-random]'):null;
    if(!el)return;
    e.preventDefault();
    const stop=choose();
    if(window.lvTravel)window.lvTravel(stop.url);else location.assign(stop.url);
  });
  const here=new URL(location.href);
  if(here.pathname===new URL('era/',root).pathname){
    const id=here.searchParams.get('site');
    if(sites.some(s=>s.id===id)){try{sessionStorage.setItem('lv-last-stop',id)}catch{}}
  }
  window.lvTime=Object.freeze({sites,choose,stamp,visited});
})();
