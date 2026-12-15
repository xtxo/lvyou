// A family album for 4 February 2000. These are new, illustrative stills.
// No historical film or recordings are embedded or fetched.
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = new URL('spring-film.css?v=2000v1', import.meta.url).href;
const styled = new Promise((resolve, reject) => {
  css.onload = resolve;
  css.onerror = reject;
});
document.head.append(css);

const shots = [
  ['yard','小院','雪后的小院，地上有红纸，屋里透出暖黄色的灯光。',.464,.574],
  ['room','堂屋','窗上贴着福字，家人围坐在面案旁，柜上有一台老彩电。',.512,.475],
  ['table','包饺子','一双手正把面皮捏出褶子，右手旁是盛着饺子的搪瓷盘。',.505,.512],
  ['tv','看春晚','厚厚的显像管彩电亮起来，旁边摆着一只花暖壶。',.584,.407],
];
const programs = [
  ['把春天迎进来','1355602647058782'],
  ['家和万事兴','1355602655056873'],
  ['钟点工','1355602648774802'],
  ['今夜无眠','1355602610664395']
];
const asset = name => new URL('../assets/spring-film-' + name, import.meta.url).href;
const cache = new Map();
function photo(i) {
  if(cache.has(i)) return cache.get(i);
  const p = new Promise((resolve,reject)=>{
    const img = new Image();
    img.alt = shots[i][2];
    img.draggable = false;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image unavailable'));
    img.src = asset(shots[i][0]+'.webp');
  });
  cache.set(i,p);
  p.catch(()=>cache.delete(i));
  return p;
}
photo(0);
await styled;
document.querySelector('link[href$="era.css"]')?.remove();
document.querySelector('meta[name="theme-color"]').content='#171410';
const main = $('main');
main.id = 'sf';
main.innerHTML = `
  <div class="sf-top">
    <a href="../world/?view=map" id="atlas">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m11 5-7 7 7 7M4 12h16"/></svg>返回基地
    </a>
    <a href="../" class="sf-home" aria-label="网上旅游 LVYOU.APP 首页">LVYOU.APP</a>
    <button id="sf-sound" type="button" aria-label="播放原创音乐《窗纸透着光》和环境音" aria-pressed="false" title="原创配乐《窗纸透着光》">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="6" cy="18.5" rx="3" ry="2.5"/><ellipse cx="17" cy="16.5" rx="3" ry="2.5"/></svg>
      <span>开音乐</span>
    </button>
    <button type="button" data-random aria-label="随机一站" title="随机一站">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2q3 0 5 4l3 5q2 3 5 3h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m3-5q2-3 5-3h3m-3-3 3 3-3 3"/></svg>
    </button>
    <button type="button" id="sf-clear" aria-label="隐藏界面，查看完整画幅" aria-pressed="false" title="查看完整画幅">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>
    </button>
  </div>
  <div class="sf-heading">
    <time datetime="2000-02-04">02 月 04 日<i></i>腊月廿九 · 除夕</time>
    <h1>2000 年春节</h1>
  </div>
  <section id="sf-window" aria-label="除夕家庭影像">
    <div id="sf-lens"></div>
    <canvas id="sf-weather" aria-hidden="true"></canvas>
    <div id="sf-frame"></div>
    <div id="sf-actions">
      <button type="button" data-in="yard" id="sf-pop" class="sf-point" data-xy=".265 .77">放鞭炮</button>
      <button type="button" data-in="yard" data-go="1" class="sf-point" data-xy=".612 .548">进屋过年</button>
      <button type="button" data-in="room" data-go="2" class="sf-point" data-xy=".327 .679">一起包饺子</button>
      <button type="button" data-in="room" data-go="3" class="sf-point" data-xy=".73 .333">看春晚</button>
      <button type="button" data-in="table" class="sf-point" id="sf-fold" data-xy=".422 .623">捏一只饺子</button>
      <a data-in="tv" id="sf-program" target="_blank" rel="noopener noreferrer">
        <small>春节联欢晚会</small><strong></strong><span>央视原片 ↗</span>
      </a>
      <button type="button" data-in="tv" class="sf-point" id="sf-next" data-xy=".657 .714">换个节目</button>
    </div>
    <p id="sf-caption" role="status" aria-atomic="true"></p>
    <button type="button" id="sf-retry" hidden>重新载入</button>
  </section>
  <nav id="sf-cuts" aria-label="除夕场景">${shots.map(([id,name],n)=>`
    <button type="button" data-go="${n}"><span>0${n+1}</span>${name}</button>`).join('')}
  </nav>
  <div class="sf-source">AI 影像复原 · 非历史原片</div>
  <audio id="sf-music" preload="none" loop src="${asset('music.mp3')}"></audio>
`;
const view = $('#sf-window'), lens = $('#sf-lens'), actions = $('#sf-actions');
const cuts = [...document.querySelectorAll('#sf-cuts button')];
const clear = $('#sf-clear'), notice = $('#sf-caption'), retry = $('#sf-retry');
const ctx = $('#sf-weather').getContext('2d');
const clamp = (v,l,h) => Math.max(l,Math.min(v,h));
let current = -1, sequence = 0, clean = false, channel = 0, busy = false;
let pic, box, captionTimer, pending = 0, tableTimer, tvTimer, loaded = false;
function caption(text,ms=2500) {
  clearTimeout(captionTimer);
  notice.textContent=text;
  if(ms) captionTimer=setTimeout(()=>{notice.textContent=''},ms);
}
function paintLabels() {
  if(!box) return;
  const {w,h,x,y,W,H} = box;
  const top = Math.max(25,$('.sf-top').getBoundingClientRect().bottom-view.getBoundingClientRect().top+22);
  const bottom = Math.min(h-24,$('#sf-cuts').getBoundingClientRect().top-view.getBoundingClientRect().top-26);
  for(const b of actions.querySelectorAll('.sf-point:not([hidden])')){
    const [u,v] = b.dataset.xy.split(' ').map(Number);
    const pad = b.offsetWidth/2+6;
    b.style.left=clamp(x+W*u,pad,w-pad)+'px';
    b.style.top=clamp(y+H*v,top,Math.min(bottom,h*.777))+'px';
  }
  const program = $('#sf-program');
  program.style.left=clamp(x+W*.594,87,w-87)+'px';
  program.style.top=clamp(y+H*.406,top+25,bottom-45)+'px';
}
function resize() {
  if(!pic)return;
  const w=view.clientWidth,h=view.clientHeight;
  const ratio=pic.naturalHeight?pic.naturalWidth/pic.naturalHeight:1.5;
  const W=(clean?Math.min:Math.max)(w,h*ratio), H=W/ratio;
  const [, , ,fx,fy]=shots[current];
  const x=clean?(w-W)/2:clamp(w*.5-W*fx,w-W,0);
  const y=clean?(h-H)/2:clamp(h*.5-H*fy,h-H,0);
  box={w,h,W,H,x,y};
  Object.assign(pic.parentElement.style,{width:W+'px',height:H+'px',left:x+'px',top:y+'px'});
  paintLabels();
  if(ctx){
    const dpr=Math.min(1.5,window.devicePixelRatio||1);
    ctx.canvas.width=Math.round(w*dpr);ctx.canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  draw();
}
new ResizeObserver(resize).observe(view);
addEventListener('resize',resize);
function setClean(v) {
  clean=v;
  main.classList.toggle('sf-clean',v);
  clear.setAttribute('aria-pressed',String(v));
  clear.setAttribute('aria-label',v?'恢复操作界面':'隐藏界面，查看完整画幅');
  clear.title=v?'恢复操作界面':'查看完整画幅';
  resize();
}
clear.onclick=()=>setClean(!clean);
view.onclick=e=>{if(!e.target.closest('a,button')&&current>=0)setClean(!clean)};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('#lv-flight:not(.lv-reveal)'))return;
  if(e.key==='Escape' && clean){setClean(false);return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    change((current+shots.length+(e.key==='ArrowLeft'?-1:1))%shots.length);
  }
});
const program = $('#sf-program');
function tune() {
  const [title,suffix] = programs[channel];
  program.href='https://tv.cctv.com/2009/11/11/VIDE'+suffix+'.shtml';
  program.querySelector('strong').textContent=title;
  program.setAttribute('aria-label','在央视网打开 2000 年春晚《'+title+'》原片（新窗口）');
  main.dataset.program=String(channel);
}
tune();

async function change(n){
  const token=++sequence;
  pending=n;retry.hidden=true;
  clearTimeout(tableTimer);clearTimeout(tvTimer);
  caption('');
  const wait=setTimeout(()=>{if(token===sequence)caption('正在载入…',0)},500);
  let img;
  try {
    img=await photo(n);
  } catch {
    if(token===sequence){
      caption('这幅影像没能载入。',0);
      retry.hidden=false;
      if(clean)setClean(false);
      document.body.classList.add('lv-ready');
    }
    return;
  } finally {clearTimeout(wait)}
  if(token!==sequence)return;
  const before=current;
  current=n;busy=false;
  const [id,name]=shots[n];
  main.dataset.shot=id;
  main.classList.remove('sf-sprinkle','sf-zap','sf-popping');
  sparks=[];popped=-1;
  caption('');
  const el=document.createElement('div');
  el.className='sf-photo';
  pic=img.cloneNode();
  el.append(pic);
  if(id==='tv'||id==='room'){
    const glass=document.createElement('div');
    glass.className='sf-crt sf-'+id;
    el.append(glass);
  }
  if(id==='table'){
    const flour=document.createElement('div');
    flour.className='sf-flour';
    for(let i=0;i<14;i++){
      const fleck=document.createElement('i');
      fleck.style.cssText='--x:'+(Math.random()*80-40)+'px;--y:'+(Math.random()*26-25)+'px;--d:'+Math.round(Math.random()*220)+'ms';
      flour.append(fleck);
    }
    el.append(flour);
  }
  const prev=lens.lastElementChild;
  lens.append(el);
  const lost=actions.contains(document.activeElement);
  for(const a of actions.children)a.hidden=a.dataset.in!==id;
  cuts.forEach((b,j)=>b.setAttribute('aria-current',n===j?'step':'false'));
  if(lost&&!clean)cuts[n].focus({preventScroll:true});
  resize();
  if(prev){
    if(!reduced.matches && before!==n){
      el.animate([{opacity:0,transform:'scale(1.035)'},{opacity:1,transform:'scale(1)'}],{duration:640,easing:'ease-out'});
      const center=n===1&&before===0?'61% 54%':n===3?'73% 35%':n===2?'35% 68%':'50% 50%';
      prev.style.transformOrigin=center;
      prev.animate([{transform:'scale(1)'},{transform:'scale(1.16)'}],{duration:700,easing:'ease-in-out',fill:'forwards'});
      setTimeout(()=>prev.remove(),725);
    }else prev.remove();
  }
  volume();
  if(before===0&&n===1)sound('door');
  if(n===3&&before!==3)sound('switch');
  if(!loaded){
    loaded=true;
    window.lvTime?.stamp('spring');
    document.body.classList.add('ready','lv-ready');
  }
  // Only fetch the next photo after the current view has painted.
  if(n<3&&!navigator.connection?.saveData)requestAnimationFrame(()=>photo(n+1).catch(()=>{}));
}
retry.onclick=()=>change(pending);
main.querySelectorAll('button[data-go]').forEach(el=>el.onclick=()=>change(Number(el.dataset.go)));

const music=$('#sf-music'), toggle=$('#sf-sound');
let wanted=false, ac, output, tone, operation=0;
function volume(){
  const levels=[.32,.63,.53,.76];
  const vol=levels[current]||.4;
  if(output){
    output.gain.setTargetAtTime(vol,ac.currentTime,.23);
    tone.frequency.setTargetAtTime(current===0?1500:current===3?7000:4200,ac.currentTime,.21);
  }else music.volume=vol;
}
function setSound(v){
  wanted=v;
  toggle.setAttribute('aria-pressed',String(v));
  toggle.setAttribute('aria-label',v?'关闭音乐与环境音':'播放原创音乐《窗纸透着光》和环境音');
  toggle.querySelector('span').textContent=v?'关音乐':'开音乐';
}
function hush(){
  operation++;music.pause();
  ac?.suspend().catch(()=>{});
}
async function unmute(user){
  const key=++operation;
  if(user && !ac){
    try{
      ac=new (window.AudioContext||window.webkitAudioContext)();
      const source=ac.createMediaElementSource(music);
      tone=ac.createBiquadFilter();tone.type='lowpass';
      output=ac.createGain();
      source.connect(tone).connect(output).connect(ac.destination);
      music.volume=1;
    }catch{ /* HTML audio alone remains usable. */ }
  }
  try{
    volume();
    await Promise.all([ac?.resume(),music.play()]);
  }catch{
    if(key===operation){
      hush();setSound(false);caption('音乐未能播放，点「开音乐」重试。');
    }
  }
}
toggle.onclick=()=>{
  setSound(!wanted);
  if(wanted)unmute(true);else hush();
};
function sound(kind){
  if(!wanted||!ac||ac.state!=='running'||document.hidden)return;
  // Original, brief foley from filtered noise and muted resonances.
  const ring=(freq,delay,gain,time,end=freq)=>{
    const t=ac.currentTime+delay;
    const o=ac.createOscillator(),g=ac.createGain();
    o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+time);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.004);
    g.gain.exponentialRampToValueAtTime(.0001,t+time);
    o.connect(g).connect(ac.destination);o.start(t);o.stop(t+time+.01);
  };
  const dust=(len,freq,peak)=>{
    const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate);
    const row=b.getChannelData(0);
    for(let j=0;j<row.length;j++)row[j]=(Math.random()*2-1)*((1-j/row.length)**3);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=b;f.type='lowpass';f.frequency.value=freq;g.gain.value=peak;
    s.connect(f).connect(g).connect(ac.destination);s.start();
  };
  if(kind==='pop'){dust(.114,3900,.239);ring(154,0,.046,.14,67)}
  if(kind==='switch'){dust(.148,4100,.078);ring(830,0,.025,.038,400)}
  if(kind==='door'){dust(.5,1350,.068);ring(194,0,.032,.42,240);ring(131,.32,.022,.15,80)}
  if(kind==='fold'){dust(.38,2300,.058);ring(1250,.51,.023,.34);ring(2020,.51,.012,.27)}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)hush();else if(wanted)unmute(false);
});
addEventListener('pagehide',hush);
addEventListener('pageshow',e=>{if(e.persisted&&wanted&&!document.hidden)unmute(false)});
program.addEventListener('click',()=>{if(wanted){setSound(false);hush()}});
$('#sf-next').onclick=()=>{
  channel=(channel+1)%programs.length;tune();
  sound('switch');
  clearTimeout(tvTimer);
  main.classList.remove('sf-zap');void program.offsetWidth;
  main.classList.add('sf-zap');
  tvTimer=setTimeout(()=>main.classList.remove('sf-zap'),680);
};
$('#sf-fold').onclick=()=>{
  if(busy)return;
  busy=true;
  sound('fold');
  main.classList.add('sf-sprinkle');
  caption('“捏紧点儿，别煮破了。”');
  tableTimer=setTimeout(()=>{
    main.classList.remove('sf-sprinkle');
    busy=false;
  },1800);
};

// Light, short-lived particles. No WebGL is needed for the album.
const snow=Array.from({length:46},()=>[Math.random(),Math.random(),Math.random()]);
let sparks=[],popped=-1,raf=0,previous=0,bursts=0;
function draw(now=performance.now()){
  cancelAnimationFrame(raf);
  if(!box||!ctx||document.hidden)return;
  const {w,h,W,H,x,y}=box;
  ctx.clearRect(0,0,w,h);
  if(current!==0||reduced.matches)return;
  if(!clean){
    for(const [a,b,z] of snow){
      const dx=(w*a+Math.cos(b+now*.00037)*9+now*.004*z)%w;
      const dy=(h*b+now*(.011+.027*z))%h;
      ctx.fillStyle='rgba(255,248,227,'+(.18+.35*z)+')';
      ctx.beginPath();ctx.arc(dx,dy,.45+z*.94,0,Math.PI*2);ctx.fill();
    }
  }
  if(popped>=0) {
    const age=now-popped;
    const tx=clamp(x+W*.27,34,w-34),ty=clamp(y+H*.86,h*.63,h*.866);
    if(age<1380&&age>bursts*130) {
      bursts++;
      sound('pop');
      const px=tx+Math.random()*30-15;
      const span=Math.min(W/950,1.5);
      for(let i=0;i<22;i++){
        sparks.push([now,px,(Math.random()-.5)*span*189,(44+Math.random()*162)*span,Math.random()]);
      }
    }
    sparks=sparks.filter(([t])=>now-t<610);
    ctx.globalCompositeOperation='lighter';
    for(const [t,sx,vx,vy,z] of sparks){
      const a=(now-t)/1000;
      const cy=ty-vy*a+260*a*a;
      if(cy>ty+9)continue;
      const size=z>.87?4:1.4;
      ctx.fillStyle='rgba(254,150,65,'+(.94-1.49*a)+')';
      ctx.fillRect(sx+vx*a,cy,size,size*(1.2+z));
    }
    const glow=ctx.createRadialGradient(tx,ty,0,tx,ty,98);
    glow.addColorStop(0,'rgba(255,175,73,'+(.35*clamp(1.44-age/1300,0,1))+')');
    glow.addColorStop(1,'rgba(255,143,38,0)');
    ctx.fillStyle=glow;ctx.fillRect(tx-100,ty-100,200,200);
    ctx.globalCompositeOperation='source-over';
    if(age>2050){popped=-1;main.classList.remove('sf-popping')}
  }
  if(!clean||popped>=0)raf=requestAnimationFrame(t=>{
    if(t-previous>33||popped>=0){previous=t;draw(t)}else raf=requestAnimationFrame(draw);
  });
}
$('#sf-pop').onclick=()=>{
  if(popped>=0)return;
  if(reduced.matches||!ctx){caption('噼里啪啦，过年啦！');sound('pop');return}
  popped=performance.now();bursts=0;
  main.classList.add('sf-popping');
  draw();
};
document.addEventListener('visibilitychange',()=>draw());
reduced.addEventListener('change',()=>{popped=-1;main.classList.remove('sf-popping');draw()});
change(0);
