'use strict';
(() => {
  const $=s=>document.querySelector(s);
  const stage=$('#stage'),stick=$('#stick'),knob=$('#stick i'),overview=$('#overview'),stops=Array.from(document.querySelectorAll('[data-stop]'));
  const chapters=[
    ['河埠市集','茶幌下的早市开张了。穿过摊铺，沿石路上桥。',12.46],
    ['虹桥','桥上行人赶集，桥下篷船过汴河。拖动向两边看。',.13],
    ['汴京城门','穿过对岸的酒旗和茶摊，城楼就在眼前。',-10.51]
  ];
  let current=-1,choose,active=true;
  function caption(id){
    if(id===current)return;
    current=id;
    const row=chapters[id]||['汴河两岸','沿着汴河，从早市走过虹桥，去城门下看看。'];
    $('#chapter h2').textContent=row[0];$('#chapter p').textContent=row[1];
    stops.forEach((n,i)=>n.setAttribute('aria-pressed',String(id===i)));
    overview.setAttribute('aria-pressed',String(id===-1));
    $('#overview span').textContent=id===-1?'步行':'全景';
  }
  function fallback(){
    if(!active)return;
    active=false;
    document.body.classList.remove('ready');document.body.classList.add('fallback');
    stage.replaceChildren();stage.setAttribute('role','img');stage.setAttribute('aria-label','汴河上船只从木拱桥下驶过，两岸茶肆沿河铺开。');
    const texts=['河埠临水，货从船上卸下，由挑夫送上岸。沿街茶坊酒肆，商旅在此歇脚。','木拱桥高出河面，桥下不立桥墩，给运货的船只留出一道水路。','从汴河望向城区，商铺渐密，人马穿过城门，街市从河边延伸到城内。'];
    choose=id=>{caption(id);$('#chapter p').textContent=texts[id]};
    choose(0);$('#chapter h2').textContent='图文导览 · 河埠市集';
  }
  stops.forEach((n,i)=>n.addEventListener('click',()=>choose?.(i)));
  const timeout=setTimeout(fallback,14000);
  Promise.all([import('./river.js'),import('../assets/traveler-avatar.js?v=step1')]).then(async ([{makeTown,height},{createStride,createFigure}])=>{
    if(!active)return;
    const T=await import('../assets/three.module.min.js');
    if(!active)return;
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.066,202);
    const r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
    stage.append(r.domElement);
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
    r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tickTown=makeTown(scene,cam),actor=createFigure(T,scene,'song'),pos=actor.root.position;
    pos.set(0,0,chapters[0][2]);
    const keys=new Set(),joy=new T.Vector2(),stride=createStride(),clamp=T.MathUtils.clamp,focus=new T.Vector3(),target=focus.clone(),eye=focus.clone();
    let width=0,heightPx=0,yaw=0,angle=0,tilt=0,map=true,dirty=true,drag=null,stickId=null,dest=null;
    let last=0,elapsed=0,quality=1,samples=0,slow=0,coast=false;
    const canWalk=(x,z)=>x>=-1.278&&x<=1.278&&z>=-19.3&&z<=18.76;
    const stopFor=z=>z>6.6?0:z< -6.6?2:1;
    function resize(){
      width=stage.clientWidth;heightPx=stage.clientHeight;
      cam.aspect=width/heightPx;
      cam.updateProjectionMatrix();
      const narrow=width<760||heightPx<480;
      r.setPixelRatio(Math.min(devicePixelRatio,narrow?1.28:1.5,Math.sqrt((narrow?940000:1638400)/(width*heightPx)))*quality);
      r.setSize(width,heightPx,false);dirty=true;
    }
    function reset(){
      keys.clear();joy.set(0,0);stride.stop();coast=false;drag=null;stickId=null;knob.style.transform='';
    }
    function switchMode(){
      if(!active)return;
      reset();dest=null;map=!map;angle=0;tilt=0;yaw=0;dirty=true;
      caption(map?-1:stopFor(pos.z));
    }
    overview.onclick=switchMode;
    choose=id=>{
      reset();map=false;angle=0;tilt=0;yaw=0;dirty=true;caption(id);
      const end=chapters[id][2];
      if(reduce||Math.abs(end-pos.z)+Math.abs(pos.x)<.03){pos.set(0,height(end),end);dest=null;actor.person.rotation.y=0;return}
      dest={from:pos.clone(),end,age:0,total:.76+Math.abs(end-pos.z)*.049};
    };
    const accepted=['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    addEventListener('keydown',e=>{
      if(!active||e.ctrlKey||e.metaKey||e.altKey)return;
      if(['KeyM','Escape'].includes(e.code)&&!e.repeat){
        if(!map||e.code==='KeyM')switchMode();
      }
      if(accepted.includes(e.code)){e.preventDefault();keys.add(e.code);dirty=true}
    });
    addEventListener('keyup',e=>keys.delete(e.code));
    addEventListener('blur',reset);
    document.addEventListener('visibilitychange',()=>{reset();last=0;dirty=true});
    addEventListener('resize',resize);
    stage.onpointerdown=e=>{
      if(drag||!active||e.button!==0)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(map)angle-=dx*.0055;else yaw-=dx*.0065;
      tilt=clamp(tilt+dy*.005,-.89,1.32);
      drag.x=e.clientX;drag.y=e.clientY;dirty=true;
    };
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
    function slide(e){
      if(e.pointerId!==stickId)return;
      const b=stick.getBoundingClientRect(),r=b.width*.293;
      joy.set((e.clientX-b.x-b.width*.5)/r,(e.clientY-b.y-b.height*.5)/r).clampLength(0,1);
      knob.style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)';dirty=true;
    }
    stick.onpointerdown=e=>{
      if(stickId!=null)return;
      stickId=e.pointerId;stick.setPointerCapture(stickId);slide(e);
    };
    stick.onpointermove=slide;
    stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
      if(stickId!==e.pointerId)return;stickId=null;joy.set(0,0);knob.style.transform='';
    };
    function control(dt,wall){
      const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
      let x=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+joy.x;
      let z=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')+joy.y;
      const mag=Math.hypot(x,z);
      const input=mag>.063;
      if(input||coast){
        if(map){map=false;yaw=0;tilt=0}
        dest=null;
        const next=stride.walk({x:pos.x,z:pos.z,yaw:yaw+Math.PI,
          forward:input?-z:0,right:input?x:0,dt,speed:4.859,canWalk});
        const earned=Math.hypot(next.dx,next.dz);
        coast=earned>.0004;
        if(coast){
          const angle=Math.atan2(-next.dx,-next.dz);
          const turn=angle-actor.person.rotation.y;
          actor.person.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduce?1:1-Math.exp(-dt*24));
        }
        pos.set(next.x,height(next.z),next.z);
        caption(stopFor(pos.z));dirty=true;
      }else if(dest){
        dest.age+=Math.min(.32,wall);
        const f=Math.min(1,dest.age/dest.total),ease=f*f*(3-2*f);
        const zz=dest.from.z+(dest.end-dest.from.z)*ease;
        pos.set(dest.from.x*(1-ease),height(zz),zz);
        actor.person.rotation.y=dest.end>dest.from.z?Math.PI:0;
        dirty=true;
        if(f===1){dest=null;actor.person.rotation.y=0}
      }
    }
    function aim(dt,snap){
      let fov;
      if(map){
        const a=(cam.aspect<.8?.371:.912)+angle;
        const dist=cam.aspect<.8?22.2:cam.aspect>2?22:17.9;
        eye.set(Math.sin(a)*dist,(cam.aspect<.8?13.3:8.72)+tilt*4.09,Math.cos(a)*dist);
        target.set(0,cam.aspect<.8?-.42:.14,0);
        fov=cam.aspect<.8?59:cam.aspect>2?48:48;
      }else{
        const c=Math.cos(yaw),s=Math.sin(yaw),arm=cam.aspect<.8?6.44:6.372;
        const side=Math.abs(s)>.001?(2.37-Math.sign(s)*pos.x)/Math.abs(s):arm;
        // Keep the walk camera between the market stalls whenever the river ends.
        const towardsBank=Math.sign(c)*pos.z;
        const bound=Math.abs(c)>.001?(20.68-towardsBank)/Math.abs(c):arm;
        const short=Math.max(.65,Math.min(arm,bound,Math.abs(pos.z+c*arm)>7.16?side:arm));
        const close=1-T.MathUtils.smoothstep(short,.68,3.71);
        const lead=T.MathUtils.lerp(1.76,.08,close);
        const aimY=T.MathUtils.lerp(1.289,.69,close);
        eye.set(pos.x+s*short,pos.y+2.64+tilt*1.52+Math.max(0,height(pos.z+c*short)-pos.y)*.71,pos.z+c*short);
        target.set(pos.x-s*lead,pos.y+aimY,pos.z-c*lead);
        fov=cam.aspect<.8?65:62;
      }
      const t=snap||reduce?1:1-Math.exp(-dt*6.82);
      cam.position.lerp(eye,t);focus.lerp(target,t);
      cam.fov+=(fov-cam.fov)*t;cam.updateProjectionMatrix();cam.lookAt(focus);
    }
    function draw(now){
      if(!active)return;
      if(document.hidden){requestAnimationFrame(draw);return}
      const init=last===0,wall=init?0:(now-last)*.001,dt=Math.min(.126,wall);
      if(!init&&!dirty&&!keys.size&&!dest&&!joy.lengthSq()&&!coast&&(reduce||dt<(quality<1?.056:.032))){
        requestAnimationFrame(draw);return;
      }
      // Ignore setup and isolated frame stalls. Downshift at most once, until reload.
      if(!reduce&&!init&&quality===1&&++samples>3){
        slow=wall>.078?slow+1:Math.max(0,slow-1);
        if(slow>=5){quality=.71;resize()}
      }
      last=now;
      elapsed+=dt;
      const oldX=pos.x,oldZ=pos.z;
      control(dt,wall);aim(dt,init);
      actor.pose(Math.hypot(pos.x-oldX,pos.z-oldZ),dt,reduce,(height(pos.z+.04)-height(pos.z-.04))/.08);
      tickTown(reduce?0:elapsed);
      r.render(scene,cam);dirty=false;
      if(!document.body.classList.contains('ready')){
        clearTimeout(timeout);document.body.classList.add('ready');
      }
      requestAnimationFrame(draw);
    }
    resize(); draw(performance.now());
  }).catch(fallback);
})();
