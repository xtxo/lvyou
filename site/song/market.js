// Original short conversations for the Bian River. Fictional characters,
// written for this scene, not quoted from the painting or any game.
export const marketPeople=[
  {
    id:'tea',name:'刘茶婆',title:'河埠茶摊',x:2.44,y:0,z:11.18,range:2.9,
    greet:'客官，歇歇脚，来碗热茶吧。',
    choices:[
      {id:'brew',label:'这茶怎么点？',reply:'茶末调匀，注些开水，再打出一层白沫。'},
      {id:'bridge',label:'柳桥怎么走？',reply:'沿河往东，出了市口，柳树下那座便是柳桥。'}
    ],
    calls:[['tea','热茶来喽！蒸饼出笼！'],['buns','新蒸的饼！又热又香！']]
  },
  {
    id:'boat',name:'周船工',title:'南岸河埠',x:15.65,y:0,z:8.61,range:2.65,
    greet:'慢些，台阶滑。若等船，来这边站。',
    choices:[
      {id:'mast',label:'漕船为何要收桅？',reply:'桥洞低，把桅杆放倒才过得去。'},
      {id:'cargo',label:'船里装着什么？',reply:'船上装的是米。今早就送进城。'}
    ],
    calls:[]
  },
  {
    id:'story',name:'何说书',title:'城里说书院',x:1.14,y:0,z:-32.05,range:2.7,
    greet:'诸位且留步！今儿说一段虹桥边的旧事。',
    choices:[
      {id:'ending',label:'后来怎样了？',reply:'岸上抛缆，船工齐力，才把船送进桥洞。'},
      {id:'walk',label:'附近还有何热闹？',reply:'沿街慢走，转过弯便是一处热闹。'}
    ],
    calls:[['story','诸位且留步！且听我说一段！']]
  }
];

const voiceUrl=(id,clip)=>new URL('./voices/'+id+'-'+clip+'.m4a?v=2',import.meta.url).href;
const names=new Map(marketPeople.map(n=>[n.id,n]));
// Keep the lossless source samples intact. Level-match at playback only.
const mimoTea=new URL('./voices/tea-call-tea-mimo.flac?v=1',import.meta.url).href;
const mimoLevel=.5559;

// Real source positions come from the scenery module, with known fallbacks
// for 3D preparation/QA. One global voice channel, but characters are spatial.
// No audio requested by overview, camera transitions, sailing, prewarm or mute.
export function runMarket(scene,cam,sound,{onCall}={}){
  if(!sound?.voice)return {tick(){},speak(){},stop(){},dispose(){}};
  const anchors=marketPeople.map(p=>[p,scene.getObjectByName('song-npc-'+p.id)?.position||p]);
  let state={map:true},timer=0,near=null,voiceOwner=null,nextAt=0,dead=false,serial=0,poseAt=0,voiceScale=1;
  const turns=new Map();
  const safe=s=>!dead&&!s.map&&!s.sailing&&!document.hidden;
  const volume=d=>.57/(1+(d/4.4)**2);
  const clear=()=>{if(timer)clearTimeout(timer);timer=0};
  function stop(){
    serial++;voiceOwner=null;voiceScale=1;sound.stopVoice();clear();
  }
  function bounds(p){
    const dx=p.x-state.x,dz=p.z-state.z,d=Math.hypot(dx,dz),q=cam.quaternion;
    const rightX=1-2*(q.y*q.y+q.z*q.z),rightZ=2*(q.x*q.z-q.w*q.y);
    return [Math.min(1,Math.max(-1,(dx*rightX+dz*rightZ)/Math.max(2,d)))*.76,d];
  }
  function mostAudible(){
    let best=null,dist=8.4;
    for(const [n,p] of anchors){
      if(!n.calls.length)continue;
      const d=Math.hypot(p.x-state.x,p.z-state.z);
      if(d<dist){best=n;dist=d}
    }
    return best;
  }
  function schedule(){
    if(timer||!safe(state)||state.dialogue||!near)return;
    timer=setTimeout(handleCall,Math.max(140,nextAt-performance.now()));
  }
  async function handleCall(){
    timer=0;
    if(!safe(state)||state.dialogue||!near)return;
    if(!sound.canSpeak()){nextAt=performance.now()+2250;schedule();return}
    const n=near,p=anchors.find(a=>a[0]===n)[1];
    const [pan,dist]=bounds(p),turn=turns.get(n.id)||0,[clip,text]=n.calls[turn%n.calls.length];
    const oldUrl=voiceUrl(n.id,'call-'+clip),mimo=n.id==='tea'&&clip==='tea';
    turns.set(n.id,turn+1);
    const gain=volume(dist),token=++serial;
    voiceOwner=n.id;voiceScale=mimo?mimoLevel:1;
    nextAt=performance.now()+15300+Math.random()*7000;
    let started=await sound.voice(mimo?mimoTea:oldUrl,{pan,gain:gain*voiceScale});
    let duration=mimo?3900:2550;
    if(!started&&mimo&&token===serial&&safe(state)&&!state.dialogue&&sound.canSpeak()){
      // Preserve a locally available voice for browsers that cannot decode FLAC.
      voiceScale=1;duration=2550;
      started=await sound.voice(oldUrl,{pan,gain});
    }
    if(started&&token===serial&&safe(state)&&!state.dialogue)onCall?.(n,text,duration);
    schedule();
  }
  function tick(next){
    state=next;
    if(!safe(next)){
      near=null;
      if(voiceOwner||timer)stop();
      return;
    }
    if(next.dialogue){clear();return;}
    if(voiceOwner&&performance.now()>=poseAt){
      poseAt=performance.now()+60;
      const [pan,dist]=bounds(anchors.find(a=>a[0].id===voiceOwner)[1]);
      sound.voicePose(pan,volume(dist)*voiceScale);
    }
    const nearest=mostAudible();
    if(nearest!==near){
      near=nearest;
      if(!near||voiceOwner&&voiceOwner!==near.id)stop();
      nextAt=Math.max(nextAt,performance.now()+950);
    }
    schedule();
  }
  function speak(id,clip='greet'){
    const n=names.get(id);
    stop();nextAt=performance.now()+12000;
    if(!n||!safe(state)||!sound.canSpeak(true)||
        (clip!=='greet'&&!n.choices.some(c=>c.id===clip)))return;
    voiceOwner=id;
    const [pan]=bounds(anchors.find(a=>a[0]===n)[1]);
    return sound.voice(voiceUrl(id,clip),{pan:pan*.53,gain:.76});
  }
  function visibility(){
    if(document.hidden)stop();
    else if(near){nextAt=performance.now()+1900;schedule()}
  }
  document.addEventListener('visibilitychange',visibility);
  function dispose(){dead=true;stop();document.removeEventListener('visibilitychange',visibility)}
  return {tick,speak,stop,dispose};
}
