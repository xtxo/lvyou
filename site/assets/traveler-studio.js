// Lazy-loaded only when entering the dressing room. Never create another
// scene renderer at page load. The editor owns a draft until the stamp is pressed.
import {createFigure,loadLook,saveLook,sanitizeLook,patterns,portrait,faceShapes,tuningDefaults,tones,inks,fabrics,silks} from './traveler-model.js?v=looks4';

const marks={
  clear:'M6 6l12 12M6 18L18 6',
  save:'M4 12l5 5L20 6',
  dice:'M9 3h6q6 0 6 6v6q0 6-6 6H9q-6 0-6-6V9q0-6 6-6M8 8h.2m7.6 0h.2m-4.1 4h.2M8 16h.2m7.6 0h.2',
  undo:'M4 3v6h6M5 8a8.5 8.5 0 1 1-.2 8',
  spin:'M8 6c-9 2-8 9 4 9 10 0 13-6 4-9M10 11l4 4-4 4',
  plus:'M5 10a6 6 0 1 1 12 0 6 6 0 0 1-12 0m10.5 4.5L21 20M8 10h6m-3-3v6',
  minus:'M5 10a6 6 0 1 1 12 0 6 6 0 0 1-12 0m10.5 4.5L21 20M8 10h6',
  preset:'M5 5h14a2 2 0 0 1 2 2v12H3V7q0-2 2-2M9 5V3h6v2M7 5v14M17 5v14M10 11h4',
  face:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 10v1m6-1v1m-6 3q3 4 6 0',
  hair:'M4 16C2 8 5 4 10 4Q14 1 19 7Q22 9 20 16L18 13Q18 22 12 21Q6 22 6 13ZM5 12Q10 12 13 7Q14 10 19 12',
  coat:'M8 4Q12 10 16 4L22 8L20 13L17 12V21H7V12L4 13L2 8ZM9 4L12 8L15 4'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+marks[k]+'"/></svg>';
const tabs=[['preset','旅人'],['face','面部'],['hair','发型'],['coat','穿搭']];
const groups={
  skin:['肤色',['杏仁','瓷白','麦芽','焦糖','深棕'],tones],
  face:['脸型',faceShapes.map(item=>item.name)],
  eyes:['眼睛',['星瞳','灵动','英气','月牙']],
  smile:['嘴型',['微笑','开怀','俏皮']],
  hair:['发型',['碎发','齐刘海','短发','双丸子']],
  ink:['发色',['栗棕','墨黑','赤茶','蜜糖','银杏','苍蓝'],inks],
  hat:['头饰',['发夹','画家帽','风镜','草帽']],
  coat:['外套',['柿橙','松绿','海蓝','莓红','明黄','丁香'],fabrics],
  scarf:['围巾',['湖绿','枫红','琥珀','米白','梅紫','夜蓝'],silks]
};
const slices=[[],['face','skin','eyes','smile'],['hair','ink','hat'],['coat','scarf','hat']];
const tuning={
  faceWidth:['脸宽','偏窄','偏宽'],
  faceLength:['脸长','偏短','偏长'],
  chinWidth:['下巴宽度','偏尖','偏宽']
};
const tuneKeys=Object.keys(tuning);
const isTuned=draft=>tuneKeys.some(key=>draft[key]!==tuningDefaults[key]);
const landscape='<svg class="sky" viewBox="0 0 420 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+
  '<defs><linearGradient id="air" x2="0" y2="1"><stop stop-color="#3d919a"/><stop offset=".5" stop-color="#9ed8ce"/><stop offset=".75" stop-color="#f7e0ab"/><stop offset="1" stop-color="#7ab7b1"/></linearGradient>'+
  '<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#67b1ac"/><stop offset="1" stop-color="#1f777e"/></linearGradient></defs>'+
  '<path fill="url(#air)" d="M0 0H420V400H0Z"/><circle fill="#fff1cb" opacity=".86" cx="210" cy="177" r="109"/>'+
  '<circle cx="210" cy="177" r="119" fill="none" stroke="#fff6cc" stroke-width=".6" opacity=".65"/>'+
  '<path fill="#fff4d7" opacity=".68" d="M-5 181h117q-3-7-27-8Q69 148 48 164Q21 157 10 175H-5ZM280 157h112q-11-9-27-8Q352 130 333 145Q309 139 300 151Z"/>'+
  '<path fill="#78ac9d" d="M0 182q39 5 67 30l34-29 58 48 45-23 39 19 78-60 29 26 33-26 37 29v74H0"/>'+
  '<path fill="#458888" d="M0 171l37 24 37 15 11 11 18-2 33 25 72 5 95-23 29-18 21 2 50-38 17-5v108H0Z"/>'+
  '<path fill="url(#sea)" d="M0 246H420V400H0Z"/><path fill="#265f66" d="M0 223l63 10 48 20-79 6-32 10ZM420 205l-58 26-21 3-41 11 61 7 59 8"/>'+
  '<g fill="none" stroke="#f8efbe" stroke-linecap="round" opacity=".62"><path d="M49 273h18m6 0h41m15 6h20m181-21h30m-20 5h41m-73 25h33m8-3h17m-277 9h31M87 281h5m245 35h25m-339-9h18"/>'+
  '<path stroke="#25565a" stroke-width="1.7" d="M87 134q6-1 9 4 0-5 8-9m-47-12q6-1 9 5 0-4 7-6m241-25q6-2 10 4 1-4 8-5"/></g>'+
  '<path fill="#fff0bd" d="M346 272l12-21v21h-12m14 0v-13l7 13Zm-17 2h27l-5 4h-17Z"/></svg>';

function gallery(root,getDraft){
  let figure,viewer,renderer,camera,raf=0,last=0,drag=null,spin=-.18,desired=-.18,zoom=0,target=0,closed=false;
  const holder=root.querySelector('.vista'),frame=root.querySelector('.stage');
  const zoomBtn=root.querySelector('[data-act=zoom]'),turn=root.querySelector('[data-act=turn]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let width=0,height=0,needsSize=true,still=false,dirty=true,pending=false,greet=false;
  function request(){
    dirty=true;
    if(!closed&&(figure||still)&&!raf)raf=requestAnimationFrame(loop);
  }
  function resize(){
    needsSize=true;request();
  }
  function loop(now){
    raf=0;if(closed||document.hidden)return;
    if(still){if(pending){pending=false;fallback()}return}
    if(!figure)return;
    if(needsSize){
      const w=frame.clientWidth,h=frame.clientHeight;
      if(w&&h&&(w!==width||h!==height))renderer.setSize(w,h,false);
      width=w;height=h;needsSize=false;
    }
    if(!width||!height)return;
    if(pending){figure.setLook(getDraft());if(greet)figure.greet();pending=greet=false;}
    const dt=Math.min(.075,(now-last)/1000);
    const snap=motion.matches||drag;
    if(!snap&&!dirty&&dt<.031){raf=requestAnimationFrame(loop);return}
    last=now;
    spin+=(desired-spin)*(snap?1:1-Math.exp(-dt*13));
    zoom+=(target-zoom)*(motion.matches?1:1-Math.exp(-dt*11));
    const a=width/height,view=Math.max(1.25/a,2.38-zoom*1.06);
    const h=.775+zoom*.47;
    camera.top=view/2;camera.bottom=-view/2;
    camera.left=-a*view/2;camera.right=a*view/2;camera.updateProjectionMatrix();
    camera.position.set(0,h+.83,-6.5);
    camera.lookAt(0,h,0);
    figure.person.rotation.y=spin;
    figure.pose(0,dt,motion.matches);
    renderer.render(viewer,camera);dirty=false;
    if(!motion.matches&&!still)raf=requestAnimationFrame(loop);
  }
  function fallback(){
    if(closed)return;
    cancelAnimationFrame(raf);raf=0;
    still=true;holder.innerHTML=portrait(getDraft());
    holder.classList.add('still');zoomBtn.hidden=true;turn.hidden=true;
  }
  const resizeWatch=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  resizeWatch?.observe(frame);window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',request);
  motion.addEventListener?.('change', request);
  function stop(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(Math.abs(e.clientX-drag.x)<5&&e.type==='pointerup')figure?.greet();
    drag=null;request();
  }
  holder.addEventListener('pointerdown',e=>{
    if(drag||!figure||e.button!==0)return;
    holder.setPointerCapture(e.pointerId);
    drag={x:e.clientX,dir:spin,id:e.pointerId};
  });
  holder.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    desired=drag.dir+(e.clientX-drag.x)*Math.PI*2/frame.clientWidth;request();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])holder.addEventListener(event,stop);
  function closeUp(on){
    target=on?1:0;
    desired=-.04;
    zoomBtn.innerHTML=icon(target?'minus':'plus');
    zoomBtn.setAttribute('aria-label',target?'看全身':'看脸部');
    frame.classList.toggle('close-up',!!target);
    request();
  }
  zoomBtn.onclick=()=>closeUp(!target);
  turn.onclick=()=>{desired+=Math.PI/2;request()};
  import('./three.module.min.js').then(T=>{
    if(closed)return;
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
    if(!ctx){fallback();return}
    canvas.addEventListener('webglcontextlost',fallback,{once:true});
    renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
    viewer=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
    figure=createFigure(T,viewer,'studio',{preview:true,look:getDraft()});
    holder.replaceChildren(canvas);resize();
    figure.greet();request();
  }).catch(fallback);
  return {
    update(hello){
      pending=true;greet||=hello;request();
    },
    closeUp,
    dispose(){
      closed=true;resizeWatch?.disconnect();window.removeEventListener('resize',resize);cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange',request);
      motion.removeEventListener?.('change',request);
      figure?.dispose();renderer?.dispose();renderer?.forceContextLoss();
    }
  };
}

let active=null;
export function openStudio(){
  if(active?.open||document.body.classList.contains('lvyou-dialog-open'))return;
  const previous=document.activeElement;
  const dialog=document.createElement('dialog');
  dialog.id='lv-atelier';dialog.setAttribute('aria-label','我的形象');
  dialog.style.cssText='border:0;padding:0;margin:auto;max-width:none;max-height:none;width:max-content;height:max-content;overflow:hidden;background:transparent;color:#173f45;border-radius:24px;box-shadow:0 30px 90px #001d2980;';
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
  let tab=0,draft=loadLook(),history=[],disposed=false;
  const $=s=>root.querySelector(s);
  root.innerHTML='<link rel="stylesheet" href="'+new URL('./traveler-studio.css?v=looks4',import.meta.url).href+'">'+
  '<div class="room" style="visibility:hidden"><div class="stage">'+landscape+
    '<div class="brand"><small>LVYOU.APP</small><strong>我的形象</strong></div>'+
    '<div class="plinth"></div><div class="vista"></div>'+
    '<button class="corner" data-act="zoom" aria-label="看脸部">'+icon('plus')+'</button>'+
    '<button class="turn" data-act="turn" aria-label="旋转旅人">'+icon('spin')+'<span>拖动旋转</span></button>'+
  '</div><section><div class="tabs" role="group" aria-label="装扮类别">'+
    tabs.map(([k,label],i)=>'<button type="button" data-tab="'+i+'">'+icon(k)+label+'</button>').join('')+
    '</div><div class="editor"></div>'+
    '<div class="actions"><button aria-label="撤销" title="撤销" data-act="undo" disabled>'+icon('undo')+'</button>'+
    '<button data-act="dice" aria-label="随机搭配">'+icon('dice')+'随机</button>'+
    '<button class="save" data-act="save">'+icon('save')+'保存装扮</button></div>'+
  '</section><button class="close" data-act="exit" aria-label="取消装扮">'+icon('clear')+'</button></div>';
  const panel=$('.editor'),undo=$('[data-act=undo]'),sheet=$('link');
  // All controls are marked up locally. No user text is ever interpolated.
  const group=k=>{
    const [name,list,swatches]=groups[k];
    return '<div class="line '+(swatches?'palette':k==='face'?'contours':k==='hair'||k==='hat'?'faces':'')+'"><b>'+name+'</b><div role="group" aria-label="'+name+'">'+list.map((label,i)=>{
      const attr='data-pick="'+k+'" data-value="'+i+'" aria-label="'+label+'" title="'+label+'"';
      if(k==='face')return '<button '+attr+'><svg aria-hidden="true" viewBox="13 9 74 72"><path d="'+faceShapes[i].line+'"/></svg>'+label+'</button>';
      if(swatches)return '<button '+attr+'><i style="--pigment:'+swatches[i]+'"></i></button>';
      if(k==='hat'||k==='hair'){
        const look={...draft,[k]:i};
        if(k==='hair')look.hat=0;
        return '<button '+attr+'>'+portrait(look)+'<em>'+label+'</em></button>';
      }
      return '<button '+attr+'>'+label+'</button>';
    }).join('')+'</div></div>';
  };
  const tuneHTML='<div class="face-tuning" role="group" aria-label="脸型微调">'+
    '<div class="tune-head"><b>脸型微调</b><button type="button" data-act="reset-face">恢复默认</button></div>'+
    '<div class="tune-sliders">'+tuneKeys.map(k=>{
      const label=tuning[k][0];
      return '<label><span>'+label+'</span><output aria-hidden="true" data-readout="'+k+'"></output>'+
        '<input type="range" min="0" max="100" step="1" aria-label="'+label+'" data-morph="'+k+'"></label>';
    }).join('')+'</div></div>';
  function reflectSlider(input){
    const key=input.dataset.morph,v=draft[key];
    if(input.valueAsNumber!==v)input.value=v;
    if(!Object.hasOwn(tuning,key))return;
    const delta=v-tuningDefaults[key];
    root.querySelector('[data-readout="'+key+'"]').value=delta>0?'+'+delta:delta<0?'−'+Math.abs(delta):'0';
    input.setAttribute('aria-valuetext',delta?tuning[key][delta<0?1:2]+' '+Math.abs(delta):'默认');
  }
  function reflectReset(){
    const reset=$('[data-act=reset-face]');
    if(reset)reset.disabled=!isTuned(draft);
  }
  function draw(){
    root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tab===tab)));
    if(!tab){
      panel.innerHTML='<div class="templates">'+patterns.map(({name,look},i)=>
        '<button data-key="'+i+'" aria-label="'+name+'"><span>'+portrait(look)+'</span><strong>'+name+'</strong></button>').join('')+'</div>';
    }else{
      panel.innerHTML=slices[tab].map(k=>group(k)+(k==='face'?tuneHTML:'')).join('')+(tab===1?'<div class="morph">'+
        [['space','眼距'],['size','眼睛大小']].map(([k,label])=>'<label>'+label+'<input aria-label="'+label+'" type="range" min="0" max="100" value="'+draft[k]+'" data-morph="'+k+'"></label>').join('')+'</div>':'');
    }
    reflect();
  }
  function reflect(){
    undo.disabled=!history.length;
    for(const b of root.querySelectorAll('[data-pick]')){
      const {pick,value}=b.dataset;
      b.setAttribute('aria-pressed',String(draft[pick]===+value));
      if(pick==='hair'||pick==='hat'){
        const look={...draft,[pick]:+value};
        if(pick==='hair')look.hat=0;
        b.querySelector('svg').outerHTML=portrait(look);
      }
    }
    for(const b of root.querySelectorAll('[data-key]')){
      const look=sanitizeLook(patterns[+b.dataset.key].look);
      b.setAttribute('aria-pressed',String(Object.keys(look).every(k=>look[k]===draft[k])));
    }
    for(const el of root.querySelectorAll('[data-morph]'))reflectSlider(el);
    reflectReset();
  }
  function remember(){history.push({...draft});if(history.length>36)history.shift()}
  let adjusting=null;
  function settle(){adjusting=null}
  root.addEventListener('input',e=>{
    const k=e.target.dataset.morph;
    if(!k)return;
    if(adjusting!==k){remember();adjusting=k}
    draft[k]=e.target.valueAsNumber;undo.disabled=false;
    reflectSlider(e.target);reflectReset();stage.update(false);
  });
  root.addEventListener('change',settle);
  root.addEventListener('focusout',settle);
  root.addEventListener('pointercancel',settle);
  function finish(){
    if(disposed)return;disposed=true;
    stage.dispose();active=null;
    dialog.remove();document.body.classList.remove('lvyou-dialog-open');
    if(previous?.isConnected)previous.focus({preventScroll:true});
  }
  const close=()=>{dialog.close();finish()};
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn||btn.disabled)return;
    const {tab:next,key,pick,value,act}=btn.dataset;
    if(next!==undefined){
      tab=+next;panel.scrollTop=0;stage.closeUp(tab===1||tab===2);draw();return;
    }
    if(act==='exit'){close();return}
    if(act==='save'){
      const persisted=saveLook(draft);
      if(!persisted){
        btn.textContent='仅本次生效 · 关闭';
        btn.dataset.act='exit';return;
      }
      close();return;
    }
    if(act==='undo'){
      if(!history.length)return;
      draft=history.pop();
    }else if(act==='reset-face'){
      if(!isTuned(draft))return;
      remember();Object.assign(draft,tuningDefaults);
    }else if(act==='dice'){
      remember();
      for(const [k,g] of Object.entries(groups))draft[k]=Math.floor(Math.random()*g[1].length);
      draft.space=35+Math.floor(Math.random()*31);draft.size=35+Math.floor(Math.random()*31);
    }else if(key!==undefined){
      remember();draft=sanitizeLook(patterns[+key].look);stage.closeUp(false);
    }else if(pick){
      if(draft[pick]===+value)return;
      remember();draft[pick]=+value;
    }else return;
    reflect();stage.update(!pick);
  });
  dialog.addEventListener('close',finish);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  for(const kind of ['keydown','keyup','pointerdown','pointerup','click','wheel']){
    dialog.addEventListener(kind,e=>e.stopPropagation());
  }
  sheet.onload=()=>{$('.room').style.visibility='';$('.close').focus({preventScroll:true})};
  sheet.onerror=()=>{
    // Remain reachable if this style asset is unavailable on a poor connection.
    $('.room').innerHTML='<button data-act="exit" style="padding:22px;background:#fffef3;border:none">暂时无法打开「我的形象」，点此返回</button>';
    $('.room').style.visibility='';
  };
  draw();
  const stage=gallery(root,()=>draft);
  dialog.append(host);
  const shade=document.createElement('style');
  shade.textContent='#lv-atelier::backdrop{background:rgba(5,29,35,.65);backdrop-filter:blur(5px)}';
  dialog.append(shade);
  document.body.append(dialog);
  try{dialog.showModal()}catch{finish();return}
  active=dialog;document.body.classList.add('lvyou-dialog-open');
  return dialog;
}
