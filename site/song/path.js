'use strict';
(() => {
  const $=s=>document.querySelector(s);
  const stage=$('#stage'),stick=$('#stick'),knob=$('#stick i'),overview=$('#overview');
  const sail=$('#sail'),stops=Array.from(document.querySelectorAll('[data-stop]'));
  const chapters=[
    ['河埠市集','茶幌迎风，沿石路上桥。',12.46],
    ['虹桥','桥上看行人，桥下听桨声。',.13],
    ['汴京城门','酒旗尽处，城门初开。',-10.51]
  ];
  let current=-1,choose,active=true,sound,market,dismissNew;
  const voiceCorner=$('#song-voice-corner'),voiceDialogue=$('#song-voice-dialogue');
  function markVoice(on){
    const reading=$('#song-dialogue').open;
    voiceCorner.hidden=!(on&&!reading);
    voiceDialogue.hidden=!(on&&reading);
  }
  function caption(id){
    if(id===current)return;
    current=id;
    const row=chapters[id]||['汴河两岸','沿河走到柳桥，再从城门进汴京。'];
    $('#chapter h2').textContent=row[0];$('#chapter p').textContent=row[1];
    stops.forEach((n,i)=>n.setAttribute('aria-pressed',String(id===i)));
    overview.setAttribute('aria-pressed',String(id===-1));
    $('#overview span').textContent=id===-1?'步行':'全景';
    document.body.classList.toggle('on-foot',id!==-1);
    if(active)document.body.classList.toggle('has-sail',!(sail.hidden=id!==1&&id!==-1));
  }
  function fallback(){
    if(!active)return;
    clearTimeout(timeout);active=false;market?.dispose();sound?.dispose();markVoice(false);dismissNew?.();
    document.body.classList.remove('ready','has-sail','afloat');document.body.classList.add('fallback');
    stage.replaceChildren();stage.setAttribute('role','img');
    const texts=['河埠临水，货从船上卸下，由挑夫送上岸。沿街茶坊酒肆，商旅在此歇脚。','木拱桥高出河面，桥下不立桥墩。漕船进桥洞前，船工要先放下桅杆。','从汴河望向城区，商铺渐密，人马穿过城门，街市从河边延伸到城内。'];
    // Actual views from this build. No still is fetched in the WebGL path.
    const alts=['桥头的蒸饼摊和鲜果摊，摊后可见虹桥和城门。','汴河上船只从木拱桥下驶过，两岸茶肆沿河铺开。','汴京城门两侧商家挂起灯笼，砖拱后露出木车和街巷。'];
    choose=id=>{
      caption(id);document.body.dataset.guide=id;
      stage.setAttribute('aria-label',alts[id]);
      $('#chapter h2').textContent='图文导览 · '+chapters[id][0];
      $('#chapter p').textContent=texts[id];
    };
    choose(1);
  }
  stops.forEach((n,i)=>n.addEventListener('click',()=>choose?.(i)));
  const timeout=setTimeout(fallback,14000);
  // The optional audio layer must never be able to hold the scene hostage.
  const soundModule=import('./sound.js?v=bian-quiet1').catch(()=>null);
  const loadPeople=import('./market.js?v=bian-quiet1').catch(()=>({marketPeople:[],runMarket:()=>null}));
  Promise.all([import('./river.js?v=bian-quiet1'),import('../assets/traveler-avatar.js?v=voyager1'),import('../assets/three.module.min.js'),
    import('./lanes.js?v=bian-quiet1'),import('./navigate.js?v=bian-quiet1'),import('./encounter.js?v=bian-quiet1'),loadPeople]
  ).then(([{makeTown,height},{createStride,createFigure},T,lanes,nav,ui,people])=>{
    if(!active)return;
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.066,202);
    // Save the multisample framebuffer on small-memory/low-core devices. This
    // decision stays in this tab and is independent of reduced motion.
    const lean=navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=4;
    const canvas=document.createElement('canvas');
    const device={antialias:!lean,alpha:false,powerPreference:lean?'default':'high-performance'};
    const context=canvas.getContext('webgl2',device);
    if(!context){fallback();return}
    const r=new T.WebGLRenderer({canvas,context,...device});
    r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
    stage.append(r.domElement);
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
    r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tickTown=makeTown(scene,cam,r),actor=createFigure(T,scene,'song'),pos=actor.root.position;
    pos.set(0,0,chapters[0][2]);
    const stations=chapters.map(([label,caption,z],i)=>({id:['market','bridge','gate'][i],label,caption,x:0,z,heading:0}));
    const extraBase=stations.length;
    for(const s of lanes.stations){stations.push(s);chapters.push([s.label,s.caption,s.z])}
    const keys=new Set(),joy=new T.Vector2(),stride=createStride(),{clamp,smoothstep:smooth,lerp}=T.MathUtils;
    const focus=new T.Vector3(),target=focus.clone(),eye=focus.clone(),pick=focus.clone();
    let width=0,heightPx=0,yaw=0,angle=0,tilt=0,map=true,dirty=true,drag=null,stickId=null,dest=null;
    let last=0,elapsed=0,quality=1,samples=0,slow=0,coast=false;
    let passage=null,sailing=null,offset=1.29,hello=null;
    const canWalk=(x,z)=>lanes.oldAxis(x,z)||lanes.walkE(x,z);
    const ground=(x,z)=>lanes.groundE(x,z)??(Math.abs(x)<3.17?height(z):0);
    const stopFor=(x,z)=>x>lanes.WILLOW_X-2.8&&Math.abs(z)<lanes.WILLOW_LANDING+.6?extraBase+1:
      x>5.15?extraBase:z< -24.75?extraBase+2:z>6.6?0:z< -6.6?2:1;
    const footpath=nav.walker(canWalk,{left:-6.08,right:42.92,near:-34.02,far:19.44},lanes.joints);
    const chartLinks=lanes.joints;
    const callout=$('#song-heard');let heardTimer=0,showTalk,showChart,stopWatching;
    function clearCall(){
      clearTimeout(heardTimer);heardTimer=0;callout.hidden=true;
    }
    function audioState(){
      market?.tick({x:pos.x,z:pos.z,map,sailing:!!sailing,dialogue:!!showTalk?.active||!!showChart?.active||!!$('dialog[open]')});
    }
    const cast=people.marketPeople.map(n=>{
      const at=scene.getObjectByName('song-npc-'+n.id)?.position;
      return at?{...n,x:at.x,y:at.y,z:at.z}:n;
    });
    showTalk=ui.panel({T,cam,stage,people:cast,position:()=>pos,ground,
      onEnter(){reset();dest=null;clearCall();document.body.classList.add('song-talking');dirty=true},
      onExit(){document.body.classList.remove('song-talking');dirty=true;audioState()},
      emit(id,line){audioState();market?.speak(id,line)},stop(){market?.stop()},
      isBlocked:()=>map||!!sailing||!!dest||!!passage||!!showChart?.active
    });
    showChart=ui.chart({stations,links:chartLinks,position:()=>pos,walking:()=>!map&&!sailing,
      onSelect:i=>choose(i),
      onEnter(){reset();dest=null;clearCall();market?.stop();dirty=true},
      onExit(){dirty=true;audioState()}
    });
    dismissNew=()=>{clearCall();stopWatching?.();showTalk.close();showChart.close();$('#song-encounter').hidden=true;$('#song-chart-open').hidden=true};
    $('#song-chart-open').hidden=false;
    showTalk.showKeys(!matchMedia('(pointer:coarse)').matches);
    const boats=scene.userData.songBoats?.filter(g=>g.userData.hero)||[];
    const audioPoint={x:0,z:0};
    const setSailButton=()=>{
      sail.hidden=!boats.length||!(map||current===1);
      document.body.classList.toggle('has-sail',!sail.hidden);
      document.body.classList.toggle('afloat',!!sailing);
      overview.querySelector('span').textContent=map&&!sailing?'步行':'全景';
      overview.setAttribute('aria-pressed',String(map&&!sailing));
      sail.setAttribute('aria-pressed',String(!!sailing));
      const page=reduce&&sailing?['看收桅','穿过桥洞','看升桅'][sailing.page]:null;
      sail.title=page?page+' (B)':sailing?'离开船边 (B)':'随舟看虹桥 (B)';
      sail.querySelector('span').textContent=page||(sailing?(map?'回看全景':'回到桥上'):'随舟过桥');
    };
    setSailButton();
    function resize(){
      if(!active)return;
      width=stage.clientWidth;heightPx=stage.clientHeight;
      cam.aspect=width/Math.max(1,heightPx);
      cam.updateProjectionMatrix();
      const narrow=width<760||heightPx<480;
      const pixels=lean?801000:narrow?940000:1638400;
      r.setPixelRatio(Math.min(devicePixelRatio,narrow?1.28:1.5,Math.sqrt(pixels/(width*heightPx)))*quality);
      r.setSize(width,heightPx,false);dirty=true;
    }
    function reset(){
      keys.clear();joy.set(0,0);stride.stop();coast=false;drag=null;stickId=null;knob.style.transform='';
      if(hello){actor.person.rotation.y=hello.start;hello=null}
    }
    function setBoat(boat){
      // When the chosen boat is in the same field of view, glide from sky to
      // water. From the opposite bank, cut instead of flying through buildings.
      passage=null;
      if(boat){
        reset();dest=null;clearCall();market?.stop();
        const incoming=-boat.position.x*boat.userData.songWake.dir;
        const phase=boat===boats[1]?2.9/.94:0;
        if(reduce||incoming<7.33||incoming>13.5)offset=phase-elapsed;
        else if(map&&cam.position.x*boat.userData.songWake.dir< -11&&Math.abs(cam.position.z)<13.5)
          passage={from:cam.position.clone(),to:focus.clone(),fov:cam.fov,t:0,dive:true};
        sailing={boat,dx:0,dy:0,page:0};
      }else sailing=null;
      dirty=true;last=0;setSailButton();
    }
    function board(boat){
      if(!active||sail.hidden)return;
      if(sailing){
        if(reduce&&sailing.page<3){
          // No involuntary motion: let the visitor turn the scroll one still
          // at a time instead of losing the lowering, crossing and raising.
          offset=(sailing.boat===boats[1]?2.9/.94:0)+[4.32,13.72,23.08][sailing.page++];
          sailing.dx=sailing.dy=0;setSailButton();dirty=true;
        }else setBoat(null);
        return;
      }
      const approaching=boats.find(g=>{
        const d=-g.position.x*g.userData.songWake.dir;
        return d>7.33&&d<13.5;
      });
      setBoat(boat||approaching||boats[0]);
    }
    sail.onclick=()=>board();
    function transition(){
      if(sailing){setBoat(null);return}
      passage=reduce?null:{from:cam.position.clone(),to:focus.clone(),fov:cam.fov,t:0};
    }
    function switchMode(){
      if(!active)return;
      if(sailing){setBoat(null);if(map)return}
      transition();reset();dest=null;map=!map;angle=0;tilt=0;yaw=0;dirty=true;
      caption(map?-1:stopFor(pos.x,pos.z));
      if(!map)showChart.mark(stopFor(pos.x,pos.z));
      clearCall();audioState();
    }
    overview.onclick=switchMode;
    choose=id=>{
      const at=stations[id];
      if(!at||!canWalk(at.x,at.z))return;
      if(map||sailing)transition();
      reset();map=false;angle=0;tilt=0;dirty=true;clearCall();caption(id);
      const finish=()=>{
        pos.set(at.x,ground(at.x,at.z),at.z);dest=null;
        yaw=at.heading||0;actor.person.rotation.y=yaw;showChart.mark(id);
      };
      if(reduce||Math.hypot(at.x-pos.x,at.z-pos.z)<.08){finish();return}
      const run=nav.travel(footpath.find(pos,at));
      if(!run||run.length<.03){caption(stopFor(pos.x,pos.z));return}
      dest={...run,finish};
      if(passage)yaw=nav.sampleTravel(dest,.2).yaw;
    };
    function greet(){
      if(!reduce&&!map&&!dest&&!sailing&&!coast&&!passage&&!hello){
        hello={start:actor.person.rotation.y,t:0};actor.greet();dirty=true;
      }
    }
    const accepted=['KeyA','KeyD','KeyS','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    addEventListener('keydown',e=>{
      if(!active||e.ctrlKey||e.metaKey||e.altKey||$('dialog[open]'))return;
      if(!e.repeat){
        if(e.code==='Escape'&&sailing)setBoat(null);
        else if(e.code==='KeyM'||(e.code==='Escape'&&!map))switchMode();
        else if(e.code==='KeyB')board();
        else if(e.code==='KeyQ')greet();
        else if(e.code==='KeyG'&&!sailing){e.preventDefault();showChart.show()}
        else if(e.code==='KeyE'){e.preventDefault();showTalk.open(showTalk.nearby())}
      }
      if(accepted.includes(e.code)){e.preventDefault();keys.add(e.code);dirty=true}
    });
    addEventListener('keyup',e=>keys.delete(e.code));
    addEventListener('blur',reset);
    // The same traveller can have been dressed in another tab or on the page we came back from.
    for(const ev of ['lvyou:avatar','storage','pageshow'])window.addEventListener(ev,()=>{dirty=true;});
    document.addEventListener('visibilitychange',()=>{reset();last=0;dirty=true});
    $('[data-lv-passport]').addEventListener('click',()=>{reset();clearCall();market?.stop();dirty=true;setTimeout(audioState,0)});
    addEventListener('resize',resize);
    stage.onpointerdown=e=>{
      if(drag||!active||e.button!==0)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag.travel+=Math.hypot(dx,dy);
      if(sailing){
        sailing.dx=clamp(sailing.dx-dx*.008,-1.02,1.02);
        sailing.dy=clamp(sailing.dy+dy*.006,-.45,.64);
      }else{
        if(map)angle-=dx*.0055;else yaw-=dx*.0065;
        tilt=clamp(tilt+dy*.005,-.89,1.32);
      }
      drag.x=e.clientX;drag.y=e.clientY;dirty=true;
    };
    function near(e,p,h,w){
      pick.copy(p);pick.y+=h;pick.project(cam);
      const x=(1+pick.x)*width*.5,y=(1-pick.y)*heightPx*.5;
      return pick.z>0&&pick.z<1&&Math.hypot((e.clientX-x)/w,e.clientY-y)<Math.max(27,heightPx*.081);
    }
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
      if(e.pointerId!==drag?.id)return;
      const tap=drag.travel<6&&e.type==='pointerup';drag=null;
      if(!tap||passage||sailing)return;
      const npc=!map&&showTalk.nearby();
      if(npc&&near(e,new T.Vector3(npc.x,npc.y??ground(npc.x,npc.z),npc.z),1.15,.8)){showTalk.open(npc);return}
      if(!map&&near(e,pos,.92,.7))greet();
      else if(map){
        const boat=boats.find(b=>Math.abs(b.position.x)>3.7&&near(e,b.position,.77,1.6));
        if(boat)board(boat);
      }
    };
    function slide(e){
      if(e.pointerId!==stickId)return;
      const b=stick.getBoundingClientRect(),r=b.width*.293;
      joy.set((e.clientX-b.x-b.width*.5)/r,(e.clientY-b.y-b.height*.5)/r).clampLength(0,1);
      knob.style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)';dirty=true;
    }
    stick.onpointerdown=e=>{
      if(stickId!=null||!active)return;
      stickId=e.pointerId;stick.setPointerCapture(stickId);slide(e);
    };
    stick.onpointermove=slide;
    stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
      if(stickId!==e.pointerId)return;stickId=null;joy.set(0,0);knob.style.transform='';
    };
    function control(dt,wall){
      if(showTalk.active||showChart.active){coast=false;return}
      const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
      const x=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+joy.x;
      const z=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')+joy.y;
      const input=Math.hypot(x,z)>.063;
      if(input||coast){
        if(sailing)setBoat(null);
        if(map){map=false;yaw=0;tilt=0}
        if(hello){actor.person.rotation.y=hello.start;hello=null}
        passage=null;dest=null;
        const next=stride.walk({x:pos.x,z:pos.z,yaw:yaw+Math.PI,
          forward:input?-z:0,right:input?x:0,dt,speed:4.859,canWalk});
        const earned=Math.hypot(next.dx,next.dz);
        coast=earned>.0004;
        if(coast){
          const turn=Math.atan2(-next.dx,-next.dz)-actor.person.rotation.y;
          actor.person.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduce?1:1-Math.exp(-dt*24));
        }
        pos.set(next.x,ground(next.x,next.z),next.z);
        const where=stopFor(pos.x,pos.z);caption(where);showChart.mark(where);dirty=true;
      }else if(dest){
        const step=5.54*Math.min(.22,wall);
        const mark=nav.sampleTravel(dest,Math.min(dest.length,dest.at+step));
        dest.at=Math.min(dest.length,dest.at+step);
        pos.set(mark.x,ground(mark.x,mark.z),mark.z);
        actor.person.rotation.y=mark.yaw;
        const q=mark.yaw-yaw;
        yaw+=Math.atan2(Math.sin(q),Math.cos(q))*(1-Math.exp(-4.6*Math.max(dt,.03)));
        dirty=true;
        if(dest.at>=dest.length-.0002)dest.finish();
      }else if(hello){
        hello.t+=dt;
        const turn=yaw+Math.PI-hello.start;
        actor.person.rotation.y=hello.start+Math.atan2(Math.sin(turn),Math.cos(turn))*smooth(hello.t,0,.22)*(1-smooth(hello.t,.84,1.25));
        if(hello.t>1.25)hello=null;
      }
    }
    // Keep the traveller's toes clear of the HUD, without shaving off the
    // gate's eaves. The bank curve controls pitch as well as boom length.
    const parasols=[[-2.868,-2.576],[2.868,2.486],[-2.868,4.836]];
    function familiarView(){
      const c=Math.cos(yaw),s=Math.sin(yaw);
      const market=(1-smooth(cam.aspect,.46,.8))*smooth(c,.64,.96)*
        smooth(pos.z,7.6,11.51)*(1-smooth(pos.z,13.1,16.8));
      const arm=(cam.aspect<.8?6.44:6.372)+market*2.92;
      const lane=smooth(Math.sign(s)*pos.x,.48,1.15)*smooth(Math.abs(s),.38,.71);
      const arch=smooth(Math.abs(pos.z),16.4,18.6);
      const side=Math.abs(s)>.001?(2.485-lane*(.36+arch*.1)-Math.sign(s)*pos.x)/Math.abs(s):arm;
      const towardsBank=Math.sign(c)*pos.z;
      const gateway=1-smooth(Math.abs(pos.x+s*arm),1.44,2.01);
      const mouth=(c>0?21.63:20.63)+gateway*4.38;
      const bound=Math.abs(c)>.001?(mouth-towardsBank)/Math.abs(c):arm;
      const xz=Math.abs(pos.z+c*arm),waterfront=Math.max(xz,Math.abs(pos.z)*.88);
      const stall=smooth(waterfront,3.92,6.94);
      let short=Math.max(.88,Math.min(arm,bound,lerp(arm,Math.min(side,arm),stall)));
      // Pull the boom forward in a smooth arc *before* the canopy clips the traveller.
      for(const [px,pz] of parasols){
        const x=px-pos.x,z=pz-pos.z,d=x*s+z*c;
        if(d<0||d>=short+1.4)continue;
        const w=(1-smooth(Math.abs(x*c-z*s),.66,1.62))*(1-smooth(d-short,.32,1.4));
        short=lerp(short,Math.min(short,Math.max(.759,d-.956)),w);
      }
      // The sightline ends just inside the stalls with a wide shoulder lens.
      // Keep the player's hat clear of foreground awnings even at lane edges.
      const close=1-smooth(short,1.04,3.78);
      const scale=.535+.465*smooth(short,.87,2.6);
      actor.root.scale.setScalar(scale);
      const gate=smooth(-pos.z*c,6.82,10.4)*(1-close);
      const channel=smooth(Math.abs(s),.39,.92)*(1-stall);
      const z=pos.z+c*short;
      const lift=Math.max(0,height(z)-pos.y-.45)*(.73-.71*gate);
      let high=2.7+tilt*1.7+lift+channel*1.25-close*.45;
      // Sample along the segment, not just its ends, at the foot of the arch.
      for(let i=1;i<=5;i++){
        const u=i*.2,ground=height(lerp(pos.z,z,u));
        high=Math.max(high,(ground+.36-pos.y-.55*(1-u))/u);
      }
      // At an edge, glance just above hats rather than through the stallholder.
      high=lerp(Math.max(1.42,high),1.91+tilt*.09+lane*(.62+arch*.64),close);
      if(Math.abs(z)>(z>0?21.63:20.63)){
        high=Math.min(high,lerp(3.08,high,1-smooth(Math.abs(z),z>0?21.63:20.63,z>0?22.15:21.15)));
      }
      const lead=lerp(1.65,.17,close);
      const aims=lerp(1.25+.98*gate+.13*channel,.87*scale,close);
      const fov=lerp((cam.aspect<.8?65:61)+gate*8+market*10,79-lane*(13+arch*7),close);
      // Keep the foot line invariant even when the camera backs up to a wall.
      const footLine=Math.atan2(high,short)-Math.atan((heightPx<600?.345:.485)*Math.tan(fov*Math.PI/360));
      const hatLine=Math.atan2(high-1.78*scale,short)+Math.atan(.703*Math.tan(fov*Math.PI/360));
      const pitch=Math.min(hatLine,Math.max(footLine,Math.atan2(high-aims,short+lead)));
      const focusHeight=high-(short+lead)*Math.tan(pitch);
      eye.set(pos.x+s*short,pos.y+high,z);
      target.set(pos.x-s*lead,pos.y+focusHeight,pos.z-c*lead);
      return fov;
    }
    function walkingView(){
      const edge=Math.max(smooth(Math.abs(pos.x),1.16,2.22),smooth(-pos.z,18.7,21.15));
      if(edge<.001)return familiarView();
      let oldFov,oldEye,oldTarget,oldScale;
      if(edge<.999){
        oldFov=familiarView();oldEye=eye.clone();oldTarget=target.clone();oldScale=actor.root.scale.x;
      }
      const s=Math.sin(yaw),c=Math.cos(yaw);
      const wide=cam.aspect<.8?4.95:4.67;
      let boom=wide;
      // From the crown of the willow bridge the open water is safe for the
      // camera boom. Pull back over the railing for a proper downstream vista.
      const riverReveal=(1-smooth(Math.abs(pos.x-lanes.WILLOW_X),.47,.93))*
        (1-smooth(Math.abs(pos.z),4.3,6.05))*smooth(Math.abs(s),.49,.93);
      const street=pos.z< -19.8&&pos.z> -25.66;
      // Stay inside the lane at wheel/market height. Closing to the shoulder
      // instead of intersecting shop fronts also keeps the traveller in view.
      for(let t=.83;t<boom;t+=.23){
        const x=pos.x+s*t,z=pos.z+c*t;
        if(!canWalk(x,z)){boom=Math.max(.98,t-.21);break}
      }
      boom=lerp(boom,wide,riverReveal);
      const close=1-smooth(boom,1.16,3.47);
      const scale=1-.436*close;
      const z=pos.z+c*boom,x=pos.x+s*boom;
      let high=(street?2.24:2.83)+tilt*(street?.44:1.33)-close*.87+riverReveal*.48;
      const lip=ground(x,z)-pos.y;
      for(let i=1;i<=7;i++){
        const u=i/7,y=ground(lerp(pos.x,x,u),lerp(pos.z,z,u));
        high=Math.max(high,(y+.29-pos.y-.57*(1-u))/u);
      }
      high=Math.max(1.22,high,lip+.24);
      const lead=lerp(1.35,.19,close),fov=lerp(cam.aspect<.8?65:61.5,78,close);
      const aimY=lerp(1.34,.89*scale,close);
      const feet=Math.atan2(high,boom)-Math.atan((heightPx<600?.355:.479)*Math.tan(fov*Math.PI/360));
      const hat=Math.atan2(high-1.75*scale,boom)+Math.atan(.705*Math.tan(fov*Math.PI/360));
      const p=Math.min(hat,Math.max(feet,Math.atan2(high-aimY,boom+lead)));
      eye.set(x,pos.y+high,z);target.set(pos.x-s*lead,pos.y+high-(boom+lead)*Math.tan(p),pos.z-c*lead);
      if(oldEye&&oldTarget){eye.lerp(oldEye,1-edge);target.lerp(oldTarget,1-edge)}
      actor.root.scale.setScalar(oldScale===undefined?scale:lerp(oldScale,scale,edge));
      return oldFov===undefined?fov:lerp(oldFov,fov,edge);
    }
    function mapView(){
      const narrow=cam.aspect<.8;
      const a=(narrow?1.07:1.086)+angle;
      const dist=narrow?23.6:cam.aspect>2?21.7:20.96;
      const x=Math.sin(a)*dist,z=Math.cos(a)*dist;
      // Lift above the eaves only when the orbit crosses a row of shops.
      const roof=smooth(Math.abs(x),1.5,4.0)*smooth(Math.abs(z),7.5,12);
      const low=Math.max(4.5,Math.abs(z)*.83);
      eye.set(x,Math.max((narrow?13.77:8.64)+tilt*4.09,lerp(4.7,low,roof)),z);
      target.set(narrow?1.4:1.72,narrow?.26:.17,narrow?.42:.92);
      return narrow?59:cam.aspect>2?48:48.5;
    }
    function canalView(){
      const boat=sailing.boat,dir=boat.userData.songWake.dir;
      const {x,z}=boat.position,fore=x*dir;
      const stern=x-dir*(cam.aspect<.8?8.4:7.35);
      const under=1-smooth(Math.abs(stern),3.7,7.95);
      const roll=reduce?0:Math.sin(elapsed*1.618)*.048;
      // This is a real shot through the arch: stay inside its centre channel
      // below the cross-beams and just outside of either vessel's oar sweep.
      const half=1-smooth(Math.abs(x),1.75,6.08);
      const bank=Math.sign(z);
      eye.set(stern,.97+roll-1.07*under,bank*(3.83-.84*under));
      target.set(x+dir*.51,.34+.46*(1-boat.userData.fold)-.36*half,z);
      const distance=target.distanceTo(eye);
      target.z+=sailing.dx*distance*dir;target.y+=sailing.dy*distance;
      audioPoint.x=x;audioPoint.z=z;
      if(fore>15.2&&!reduce)setBoat(null);
      return cam.aspect<.8?61:54;
    }
    function aim(dt){
      if(map||sailing)actor.root.scale.setScalar(1);
      const fov=sailing?canalView():map?mapView():walkingView();
      if(passage){
        passage.t+=dt;
        const a=smooth(passage.t,0,passage.dive?.82:.91);
        cam.position.lerpVectors(passage.from,eye,a);
        cam.position.y+=(passage.dive?.41:5.72)*Math.sin(a*Math.PI);
        focus.lerpVectors(passage.to,target,a);
        cam.fov=lerp(passage.fov,fov,a);
        if(a===1)passage=null;
      }else{
        cam.position.copy(eye);focus.copy(target);cam.fov=fov;
      }
      cam.updateProjectionMatrix();cam.lookAt(focus);
    }
    let frameDelta=0;
    const beforeWater=()=>aim(frameDelta);
    function draw(now){
      if(!active)return;
      if(document.hidden){requestAnimationFrame(draw);return}
      const init=last===0,wall=init?0:Math.max(0,(now-last)*.001),dt=Math.min(.126,wall);
      if(!init&&!dirty&&!keys.size&&!dest&&!joy.lengthSq()&&!coast&&!passage&&!hello&&(reduce||dt<(quality<1?.056:.032))){
        requestAnimationFrame(draw);return;
      }
      // Never let one slow decode knock down detail, especially on phones.
      if(!reduce&&!init&&quality===1&&++samples>3){
        slow=wall>.078?slow+1:Math.max(0,slow-1);
        if(slow>=5){quality=.76;resize()}
      }
      last=now;
      if(!reduce)elapsed+=Math.min(.29,wall);
      const oldX=pos.x,oldZ=pos.z;
      if(wall>.132&&(keys.size||joy.lengthSq())&&!dest&&!sailing){
        const sec=Math.min(.25,wall),steps=Math.ceil(sec/.09);
        for(let i=0;i<steps;i++)control(sec/steps,sec/steps);
      }else control(dt,wall);
      const distance=Math.hypot(pos.x-oldX,pos.z-oldZ);
      actor.pose(distance,dt,reduce,(ground(pos.x,pos.z+.04)-ground(pos.x,pos.z-.04))/.08);
      frameDelta=Math.min(.22,wall);
      tickTown(elapsed,elapsed+offset,beforeWater);
      sound?.tick(pos,distance,dt,map,sailing?audioPoint:null);
      audioState();
      showTalk.update();
      r.render(scene,cam);dirty=false;
      if(!document.body.classList.contains('ready')){
        clearTimeout(timeout);document.body.classList.add('ready');
      }
      requestAnimationFrame(draw);
    }
    resize();draw(performance.now());
    soundModule.then(module=>{
      if(!active||!module)return;
      sound=module.soundscape(scene,cam,$('#song-sound'),{onVoiceState:markVoice});
      market=people.runMarket(scene,cam,sound,{onCall(n,text,duration=2550){
        if(!active||map||sailing||showTalk?.active||showChart?.active)return;
        clearCall();callout.textContent=text;callout.hidden=false;
        heardTimer=setTimeout(clearCall,duration);
      }});
      if(sound?.voice)import('../assets/scene-sound.js?v=1').then(({watchSound})=>{
        if(active)stopWatching=watchSound(on=>{$('#song-talk-again').hidden=!on;if(!on)clearCall()});
      }).catch(()=>{});
      audioState();
    }).catch(()=>{$('#song-sound').hidden=true});
  }).catch(fallback);
})();
