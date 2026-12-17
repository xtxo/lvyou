// 汴水有声. All samples are made locally AFTER activation. No mic, audio files or poll timers.
import {isSoundEnabled, setSoundEnabled, watchSound, onAudioGesture} from '../assets/scene-sound.js?v=1';

const {PI,min,max,abs,sin,hypot}=Math;
const unit=x=>min(1,max(0,x));

function makeMixer(ctx){
  // Short mono grains, replayed with slight rate variations. The river and the
  // crowd each use two opposite, time-offset voices rather than a mono drone.
  const rate=14400, tau=2*PI, master=ctx.createGain();
  master.gain.value=0;
  master.connect(ctx.destination);
  const ambient=ctx.createGain();
  ambient.connect(master);
  let seed=12637;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const pick=(lo,hi)=>lo+(hi-lo)*random();
  function clip(sec){
    return ctx.createBuffer(1,Math.ceil(sec*rate),rate);
  }
  // Resonant band of noise; pass a negative decay for a slowly breathing bed.
  function brush(buf,at,len,amp,hz,damping,attack,decay){
    const data=buf.getChannelData(0),start=Math.floor(at*rate),n=min(data.length-start,Math.floor(len*rate));
    const f=2*sin(PI*hz/rate),rise=1/(attack*rate),r=decay>0?Math.exp(-1/(decay*rate)):1;
    let low=0,mid=0,env=amp,breath=1;
    for(let i=0;i<n;i++){
      low+=f*mid;
      mid+=f*(2*random()-1-low-damping*mid);
      if(decay<0&&i%64===0)breath=.75+.14*sin(i*.00018)+.1*sin(i*.00041);
      data[start+i]+=mid*env*breath*min(1,i*rise,(n-i)*rise);
      env*=r;
    }
  }
  function partial(buf,at,len,amp,hz,end,decay,attack=.003){
    const data=buf.getChannelData(0),start=Math.floor(at*rate),n=min(data.length-start,Math.floor(len*rate));
    const rise=1/(attack*rate),r=Math.exp(-1/(decay*rate));
    let phase=0;
    for(let i=0;i<n;i++){
      phase+=tau*(hz+(end-hz)*i/n)/rate;
      data[start+i]+=sin(phase)*amp*min(1,i*rise,(n-i)*rise);
      amp*=r;
    }
  }
  const river=clip(6.93),market=clip(8.71);
  brush(river,0,6.93,.083,235,.83,.08,-1);
  brush(river,0,6.93,.021,1250,1,.08,-1);
  for(let i=0;i<74;i++){
    const at=pick(.04,6.77),hz=pick(410,1720);
    partial(river,at,.082,pick(.002,.016),hz,hz*1.82,.017);
    brush(river,at,.14,.018,hz,.4,.025,.042);
  }
  // Non-verbal crowd: dozens of overlapping, irregular vowels with no words.
  brush(market,0,8.71,.064,296,.74,.1,-1);
  for(let i=0;i<138;i++){
    const at=pick(.03,8.22),hz=pick(202,574),len=pick(.16,.45);
    brush(market,at,len,pick(.0035,.010),hz,.083,.07,.25);
    brush(market,at,len,.002,hz*2.4,.18,.06,.19);
  }
  // Shoes have a heel and a separate toe. Only wood has a hollow plank resonance.
  function foot(wood){
    const b=clip(.32);
    brush(b,0,.11,.29,wood?660:930,.71,.002,.023);
    brush(b,.037,.12,wood?.079:.122,wood?1080:2100,.84,.009,.03);
    brush(b,0,.18,.61,wood?149:202,.47,.005,.043);
    if(wood){
      partial(b,0,.29,.102,178,151,.066);
      partial(b,.003,.23,.071,304,288,.048);
      partial(b,.038,.19,.036,425,417,.052);
    }else{
      brush(b,.026,.15,.06,2750,.83,.021,.05);
      for(let i=0;i<19;i++)brush(b,pick(.018,.13),.014,.076,pick(900,2140),.39,.001,.004);
    }
    return b;
  }
  const stone=foot(false),wood=foot(true),oar=clip(.84),tackle=clip(.84),cup=clip(.9);
  brush(oar,0,.62,.194,389,.61,.061,.17);
  brush(oar,.04,.61,.067,1490,.97,.064,.17);
  for(let i=0;i<23;i++){
    const hz=pick(320,1460);
    partial(oar,pick(.035,.58),.1,pick(.008,.033),hz,hz*1.78,.023);
  }
  // The mast's wooden pin and hemp tackle, followed by a short dry knock.
  for(let i=0;i<16;i++){
    const at=.018*i+.0008*i*i;
    brush(tackle,at,.076,.21,396+140*sin(i*.23),.105,.002,.018);
  }
  brush(tackle,.52,.23,.47,241,.2,.002,.056);
  partial(tackle,.52,.23,.112,147,119,.045);
  // A tea cup touches its saucer twice at the stalls, never in the river.
  for(const t of [0,.142]){
    brush(cup,t,.083,.12,1500,.4,.002,.021);
    for(const [f,a] of [[1089,.083],[1661,.053],[2757,.027]])partial(cup,t,.65,a,f,f,.138);
  }

  const live=new Set();
  function play(b,level,pan,speed=1,loop=false,offset=0){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=b;source.loop=loop;source.playbackRate.value=speed;
    gain.gain.value=level;
    source.connect(gain);
    if(ctx.createStereoPanner){
      const p=ctx.createStereoPanner();
      p.pan.value=pan;gain.connect(p);p.connect(loop?ambient:master);
    }else gain.connect(loop?ambient:master);
    if(!loop){live.add(source);source.onended=()=>live.delete(source)}
    source.start(0,offset);
    return gain.gain;
  }
  const water=[play(river,0,-.64,1,true),play(river,0,.64,.941,true,3.1)];
  const street=[play(market,0,-.49,1,true),play(market,0,.49,1.062,true,4.45)];
  let last=-10,next=4.76,footSide=1,prior=-1;
  return {
    master,ambient,
    setActive(on){
      const now=ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      if(on)master.gain.setTargetAtTime(.73,now,.064);
      else{
        // Set the intrinsic value too: suspend() can freeze the render clock
        // before the next quantum gets to consume a scheduled gain event.
        master.gain.value=0;
        master.gain.setValueAtTime(0,now);
        for(const s of live)s.stop();
        live.clear();
      }
    },
    walk(onBridge,pace){
      if(ctx.currentTime-last<.141)return;
      last=ctx.currentTime;
      play(onBridge?wood:stone,.75*(.45+.24*unit(pace/4.9)),.115*(footSide*=-1),pick(.915,1.067));
    },
    riverEvent(isMast,pan,nearness){
      if(nearness>.045)play(isMast?tackle:oar,(isMast?.43:.87)*nearness,pan,pick(.92,1.05));
    },
    mix(z,map){
      const now=ctx.currentTime;
      const land=map?.46:unit((abs(z)-2.4)/9.8);
      if(abs(prior-land)>.005){
        prior=land;
        for(const g of water)g.setTargetAtTime(.64-.52*land,now,.29);
        for(const g of street)g.setTargetAtTime(.135+.5*land,now,.34);
      }
      if(now>next){
        next=now+pick(5.9,12.7);
        if(land>.55)play(cup,.23*land,pick(-.83,.83),pick(.81,1.1));
      }
    }
  };
}

export function soundscape(scene,cam,button,{onVoiceState}={}){
  const Audio=window.AudioContext||window.webkitAudioContext;
  const silent={tick(){},dispose(){}};
  if(!Audio||!button)return silent;
  let ctx,mixer,disposed=false,away=false,armed=false,active=false,cycle=PI/2;
  let events=new WeakMap(),lastZ=0,overview=true;
  let voiced=null,voiceAmp=null,voicePan=null,pendingVoice=null,voiceToken=0,disclosed=false;
  const voiceCache=new Map();
  const canSpeak=(pending=false)=>active&&canPlay()&&ctx&&(pending?ctx.state!=='closed':ctx.state==='running');
  function markVoice(on){
    if(on===disclosed)return;
    disclosed=on;onVoiceState?.(on);
  }
  function stopVoice(){
    markVoice(false);voiceToken++;
    pendingVoice?.abort();pendingVoice=null;
    if(voiced){try{voiced.stop()}catch{}voiced=null}
    voiceAmp=voicePan=null;
    if(mixer&&ctx.state!=='closed'){
      const p=mixer.ambient.gain,t=ctx.currentTime;
      p.cancelScheduledValues(t);p.setTargetAtTime(1,t,.13);
    }
  }
  function voicePose(pan,gain){
    if(!canSpeak()||!voiced)return;
    const t=ctx.currentTime;
    voiceAmp?.setTargetAtTime(unit(gain),t,.095);
    voicePan?.setTargetAtTime(min(1,max(-1,pan)),t,.095);
  }
  async function voice(url,{pan=0,gain=.5}={}){
    if(!active||!canPlay()||!ctx||ctx.state==='closed')return false;
    const address=new URL(url,location.href);
    if(address.origin!==location.origin||!address.pathname.startsWith(new URL('./voices/',import.meta.url).pathname))return false;
    stopVoice();const token=voiceToken;
    try{
      let buffer=voiceCache.get(address.href);
      if(!buffer){
        const req=new AbortController();pendingVoice=req;
        const response=await fetch(address,{signal:req.signal,credentials:'omit'});
        if(!response.ok||token!==voiceToken)return false;
        const bytes=await response.arrayBuffer();
        if(token!==voiceToken)return false;
        buffer=await ctx.decodeAudioData(bytes);
        if(token!==voiceToken)return false;
        if(voiceCache.size>=8)voiceCache.delete(voiceCache.keys().next().value);
        voiceCache.set(address.href,buffer);
      }
      if(!canSpeak(true)||token!==voiceToken)return false;
      if(!canSpeak()){
        // An immediately replayed cached line may reach here before the
        // trusted gesture's resume finishes. Never wait indefinitely on
        // an unavailable device or start again after mute or navigation.
        let timer;
        try{
          await Promise.race([ctx.resume(),new Promise(resolve=>{timer=setTimeout(resolve,700)})]);
        }finally{clearTimeout(timer)}
      }
      if(!canSpeak()||token!==voiceToken)return false;
      pendingVoice=null;
      const src=ctx.createBufferSource(),amp=ctx.createGain();
      src.buffer=buffer;voiceAmp=amp.gain;voiceAmp.value=unit(gain);
      src.connect(amp);
      if(ctx.createStereoPanner){
        const stereo=ctx.createStereoPanner();
        voicePan=stereo.pan;voicePan.value=min(1,max(-1,pan));amp.connect(stereo);stereo.connect(mixer.master);
      }else amp.connect(mixer.master);
      const p=mixer.ambient.gain,t=ctx.currentTime;
      p.cancelScheduledValues(t);p.setTargetAtTime(.45,t,.083);
      voiced=src;
      src.onended=()=>{if(voiced===src){voiced=null;stopVoice()}};
      src.start();
      markVoice(true);
      return true;
    }catch{
      if(token===voiceToken)stopVoice();
      return false;
    }
  }
  const canPlay=()=>!disposed&&!away&&!document.hidden&&isSoundEnabled();
  function sync(){
    if(!ctx||disposed)return;
    const on=armed&&canPlay();
    if(on!==active){
      active=on;
      // Reduced-motion scenes can sleep indefinitely between input frames.
      // Never require another frame or a movement to hear an unlocked scene.
      if(on)mixer.mix(lastZ,overview);
      else {events=new WeakMap();stopVoice()}
      mixer.setActive(on);
    }
    if(on&&ctx.state!=='running')ctx.resume().catch(()=>{});
    if(!on&&ctx.state!=='closed')ctx.suspend().catch(()=>{});
  }
  function start(){
    if(!canPlay())return;
    if(!ctx){
      try{
        ctx=new Audio();
        mixer=makeMixer(ctx);
      }catch{
        // A locked-down or unsupported audio device must never break walking.
        ctx?.close().catch(()=>{});ctx=null;dispose();return;
      }
    }
    armed=true;sync();
  }
  function toggle(e){
    if(!e.isTrusted||disposed)return;
    setSoundEnabled(!isSoundEnabled());
    if(isSoundEnabled())start();
  }
  function hide(){away=true;sync()}
  function show(){away=false;sync()}
  function dispose(){
    if(disposed)return;
    off();hide();stopVoice();voiceCache.clear();disposed=true;
    button.hidden=true;button.removeEventListener('click',toggle);
    document.removeEventListener('visibilitychange',sync);
    window.removeEventListener('pagehide',hide);
    window.removeEventListener('pageshow',show);
    ctx?.close().catch(()=>{});ctx=mixer=null;
  }
  const off=watchSound(on=>{
    button.setAttribute('aria-pressed',String(on));
    button.title=on?'关闭音效':'打开音效';
    button.setAttribute('aria-label',button.title);
    sync();
  });
  button.hidden=false;
  button.addEventListener('click',toggle);
  onAudioGesture(start);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',hide);
  window.addEventListener('pageshow',show);
  function tick(pos,distance,dt,map,listener){
    // Follow the exact same small-step phase cap as traveler-avatar.js (song).
    cycle+=min(distance*2.42,16*min(dt,.1));
    const contact=cycle>=PI;
    if(contact)cycle-=PI;
    const z=listener?.z??(map?0:pos.z),x=listener?.x??(map?0:pos.x);
    lastZ=z;overview=!listener&&map;
    if(!active)return;
    if(contact&&!map&&!listener&&distance>.001)mixer.walk(abs(z)<7.6,distance/max(dt,.001));
    mixer.mix(z,overview);
    const q=cam.quaternion,rx=1-2*(q.y*q.y+q.z*q.z),rz=2*(q.x*q.z-q.w*q.y);
    for(const boat of scene.userData.songBoats||[]){
      const {stroke,mast}=boat.userData;
      let last=events.get(boat);
      if(!last||stroke<last.stroke||stroke>last.stroke+1){events.set(boat,{stroke,mast});continue}
      if(last.stroke!==stroke||last.mast!==mast){
        const dx=boat.position.x-x,dz=boat.position.z-z,r=hypot(dx,dz);
        const pan=(dx*rx+dz*rz)/max(4,r)*.88;
        mixer.riverEvent(last.mast!==mast,pan,1/(1+(r/5.6)**2));
        last.stroke=stroke;last.mast=mast;
      }
    }
  }
  return {tick,dispose,voice,stopVoice,voicePose,canSpeak};
}
