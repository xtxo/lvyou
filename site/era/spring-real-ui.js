import {isSoundEnabled,setSoundEnabled,watchSound,onAudioGesture} from '../assets/scene-sound.js?v=1';
const root=document.querySelector('main'), row=root.querySelector('header nav'), detail=document.querySelector('#detail');
const src=new URL('../assets/spring-film-music.mp3',import.meta.url).href;
const songs=[
 ['把春天迎进来','1355602647058782'],['家和万事兴','1355602655056873'],
 ['钟点工','1355602648774802'],['今夜无眠','1355602610664395']
];
const button=document.createElement('button');button.id='spring-audio';button.setAttribute('data-lv-audio','');button.type='button';
const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M9 17V5l11-2v12M9 8l11-2M9 17c0 1.6-1.3 3-3 3s-3-.8-3-2 1.3-2.5 3-2.5c1 0 2 .5 3 1.5Zm11-2c0 1.6-1.3 3-3 3s-3-.8-3-2 1.3-2.5 3-2.5c1 0 2 .5 3 1.5Z');
icon.append(path);const text=document.createElement('span');button.append(icon,text);row.prepend(button);
const audio=new Audio();audio.preload='none';audio.src=src;audio.loop=true;audio.id='spring-track';root.append(audio);
const note=document.createElement('small');note.className='spring-music-note';note.role='status';row.after(note);
const link=document.createElement('a');link.id='spring-program';link.rel='noopener noreferrer';link.target='_blank';link.hidden=true;detail.querySelector('p').after(link);
let key=0,wanted=isSoundEnabled(),inside=false,ac,amp,filter,lastEffect=-Infinity,guarded=false;
function show(on){
  wanted=on;button.setAttribute('aria-pressed',String(on));
  button.setAttribute('aria-label',on?'关音乐':'开音乐：原创配乐《窗纸透着光》');
  text.textContent=on?'关音乐':'开音乐';
}
function volume(){
  const level=inside?.66:.31;
  if(amp&&filter){amp.gain.setTargetAtTime(level,ac.currentTime,.26);filter.frequency.setTargetAtTime(inside?4700:1350,ac.currentTime,.26);}
  else audio.volume=level;
}
function pause(){key++;guarded=false;audio.pause();ac?.suspend().catch(()=>{});}
async function play(gesture){
  if (!wanted||document.hidden||(!gesture&&guarded)) return;
  if (gesture&&!audio.paused&&ac?.state==='running') return;
  const request=++key;
  if(gesture && !ac && (window.AudioContext||window.webkitAudioContext)){
    try{
      ac=new (window.AudioContext||window.webkitAudioContext)();
      const f=ac.createBiquadFilter();f.type='lowpass';const a=ac.createGain();
      const source=ac.createMediaElementSource(audio);
      source.connect(f).connect(a).connect(ac.destination);filter=f;amp=a;audio.volume=1;
    }catch{/* Browser can still use the media element if WebAudio is unavailable. */}
  }
  guarded=true;
  try{
    volume();await Promise.all([ac?.resume(),audio.play()]);
    if(request===key)note.textContent='';
  }catch(error){
    if(request===key)note.textContent=error?.name==='NotAllowedError'?'点一下场景即可播放音乐':'音乐暂未播放，轻点重试';
  }finally{if(request===key)guarded=false;}
}
watchSound(on=>{
  show(on);
  if(!on){pause();note.textContent='';}
});
onAudioGesture(()=>{if(audio.paused||ac?.state!=='running')play(true);});
button.addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const on=!wanted;setSoundEnabled(on);if(on)play(true);
});
if(wanted)play(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(wanted)play(false);});
addEventListener('pagehide',pause);addEventListener('pageshow',e=>{if(e.persisted&&wanted&&!document.hidden)play(false);});
document.addEventListener('lvyou:spring-region',e=>{inside=e.detail===true;volume();});
function effect(kind){
  if(!wanted||!ac||ac.state!=='running'||document.hidden)return;
  const t=ac.currentTime;
  if(kind==='pop' && t-lastEffect<1.08)return;
  if(kind==='pop')lastEffect=t;
  const grain=(start,duration,peak,hz)=>{
    const n=Math.round(duration*ac.sampleRate),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.3);
    const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=b;
    f.type='lowpass';f.frequency.value=hz;g.gain.value=peak;
    src.connect(f).connect(g).connect(ac.destination);src.start(start);
  };
  if(kind==='pop'){for(let i=0;i<7;i++)grain(t+.020+.12*i+Math.random()*.031,.095,.20- .011*i,3500);}
  else if(kind==='door')grain(t,.28,.051,830);
  else if(kind==='fold')grain(t,.24,.048,1650);
  else if(kind==='switch')grain(t,.16,.056,3050);
}
document.addEventListener('lvyou:spring-sound',e=>effect(e.detail));
function updateChannel(i){const [title,id]=songs[i]||songs[0];link.href='https://tv.cctv.com/2009/11/11/VIDE'+id+'.shtml';link.textContent=title+' · 央视原片 ↗';}
updateChannel(0);
document.addEventListener('lvyou:spring-channel',e=>updateChannel(e.detail));
document.addEventListener('lvyou:spring-stop',e=>{link.hidden=e.detail!==3;});
link.addEventListener('click',pause);
