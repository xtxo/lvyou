// Shared, local-only audio preference. Missing/blocked storage means sound on by default.
const key='lvyou:scene-sound';
function read(){
  try{return localStorage.getItem(key)!=='off';}catch{return true;}
}
let enabled=read();
const listeners=new Set();
export const isSoundEnabled=()=>enabled;
function apply(on){
  if(enabled===on)return;
  enabled=on;
  for(const listener of listeners)listener(on);
}
export function setSoundEnabled(on){
  try{localStorage.setItem(key,on?'on':'off');}catch{}
  apply(Boolean(on));
}
export function watchSound(listener){
  listeners.add(listener);listener(enabled);
  return ()=>listeners.delete(listener);
}
addEventListener('storage',event=>{
  if(event.key===key||event.key===null)apply(read());
});
// Mouse pointerdown, touch/pen pointerup and touchend cover native activation.
// Skip the sound controls themselves: their click handler applies the new intent.
export function onAudioGesture(callback){
  const handle=e=>{
    if(!enabled||!e.isTrusted||document.hidden||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if((e.type==='pointerdown'&&e.pointerType!=='mouse')||(e.type==='pointerup'&&e.pointerType==='mouse'))return;
    if(e.composedPath().some(n=>n?.hasAttribute?.('data-lv-audio')))return;
    callback(e);
  };
  for(const type of ['pointerdown','pointerup','touchend','keydown','click'])
    addEventListener(type,handle,{capture:true,passive:true});
}
