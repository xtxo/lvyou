const ink='http://www.w3.org/2000/svg';
const $=s=>document.querySelector(s);
const make=(tag,text)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
};
const makeSvg=(tag,attrs)=>{
  const n=document.createElementNS(ink,tag);
  for(const [p,v] of Object.entries(attrs))n.setAttribute(p,String(v));
  return n;
};
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));

// Only visible, nearby people get an in-world affordance. The markup is built
// with textContent and the options don't depend on an online chat model.
export function panel({T,cam,stage,people,position,ground,onEnter,onExit,emit,stop,isBlocked}){
  const spot=$('#song-encounter'),name=spot.querySelector('span');
  const label=spot.querySelector('kbd'),box=$('#song-dialogue');
  const title=box.querySelector('h2'),role=$('#song-role'),spoken=$('#song-line');
  const choices=$('#song-choices'),again=$('#song-talk-again'),leave=$('#song-talk-close');
  let person=null,target=null,line='',lastClip='greet',before=null;
  const projection=new T.Vector3(),eye=new T.Vector3();
  const showText=(s,clip)=>{
    line=s;spoken.textContent=s;lastClip=clip;
    spoken.classList.remove('fresh');
    requestAnimationFrame(()=>{if(box.open&&spoken.textContent===line)spoken.classList.add('fresh')});
    emit(person?.id,clip);
  };
  function find({visibleOnly=false}={}){
    let best=null,bestD=Infinity;
    if(isBlocked()||box.open)return null;
    const p=position();
    for(const n of people){
      const d=distance(p,n);
      if(d>n.range||d>=bestD)continue;
      eye.set(n.x,(n.y??ground(n.x,n.z))+(n.pinHeight??2.02),n.z);
      projection.copy(eye).project(cam);
      const valid=projection.z>-1&&projection.z<1&&Math.abs(projection.x)<.91&&projection.y>-.55&&projection.y<.82;
      if(visibleOnly&&!valid)continue;
      best={npc:n,x:projection.x,y:projection.y,valid};bestD=d;
    }
    return best;
  }
  function update(){
    const next=find({visibleOnly:true});
    if(!next){
      spot.hidden=true;target=null;return;
    }
    const bound=stage.getBoundingClientRect();
    let x=(1+next.x)*.5*bound.width+bound.left;
    let y=(1-next.y)*.5*bound.height+bound.top;
    x=clamp(x,66,bound.width-66);y=clamp(y,120,Math.max(124,bound.height-208));
    spot.style.setProperty('--tag-x',Math.round(x)+'px');spot.style.setProperty('--tag-y',Math.round(y)+'px');
    if(next.npc!==target){target=next.npc;name.textContent=target.name;spot.setAttribute('aria-label','和'+target.name+'交谈')}
    spot.hidden=false;
  }
  function open(n){
    if(!n||box.open||isBlocked()||distance(n,position())>n.range+.09)return false;
    before=document.activeElement;person=n;
    spot.hidden=true;title.textContent=n.name;role.textContent=n.title;
    choices.replaceChildren();
    for(const [i,c] of n.choices.entries()){
      const b=make('button');b.type='button';b.append(make('b',String(i+1).padStart(2,'0')),make('span',c.label));
      b.addEventListener('click',()=>{
        if(person!==n||!box.open)return;
        for(const sib of choices.children)sib.setAttribute('aria-pressed',String(sib===b));
        showText(c.reply,c.id);
      });
      b.setAttribute('aria-pressed','false');choices.append(b);
    }
    box.showModal();onEnter(n);showText(n.greet,'greet');leave.focus({preventScroll:true});return true;
  }
  function close(){
    if(!box.open)return;
    box.close();
  }
  box.addEventListener('close',()=>{
    stop();person=null;onExit();update();
    if(before instanceof HTMLElement&&before.isConnected&&!before.hidden&&before!==document.body)before.focus({preventScroll:true});
    before=null;
  });
  box.addEventListener('cancel',e=>{e.preventDefault();close()});
  box.addEventListener('click',e=>{if(e.target===box)close()});
  spot.addEventListener('click',()=>open(target));
  leave.addEventListener('click',close);
  again.addEventListener('click',()=>emit(person?.id,lastClip));
  return {update,close,open,nearby:()=>find()?.npc,showKeys(v){label.hidden=!v},get active(){return box.open}};
}

export function chart({stations,links,position,walking,onSelect,onEnter,onExit}){
  const modal=$('#song-chart'),open=$('#song-chart-open'),close=$('#song-chart-close');
  const paper=$('#song-chart-paper'),list=$('#song-chart-list'),linksSvg=$('#song-chart-traces'),positionDot=$('#song-chart-dot');
  // Coordinate transform shared by links, station pins and player location.
  const point=(x,z)=>({x:52+(x+8)*7.05,y:44+(z+37)*5.15});
  const anchors=new Map(links.map(a=>[a.id,a]));
  const plotted=new Set();
  anchors.forEach(a=>{
    for(const id of a.links||[]){
      const b=anchors.get(id),pair=[a.id,id].sort().join('|');
      if(!b||plotted.has(pair))continue;
      plotted.add(pair);const p=point(a.x,a.z),q=point(b.x,b.z);
      linksSvg.append(makeSvg('path',{d:'M'+p.x.toFixed(2)+' '+p.y.toFixed(2)+'L'+q.x.toFixed(2)+' '+q.y.toFixed(2)}));
    }
  });
  const seen=new Set(),pinButtons=[];
  function choose(i){modal.close();onSelect(i)}
  stations.forEach((s,i)=>{
    const p=point(s.x,s.z);
    const pin=make('button',String(i+1));pin.type='button';pin.className='chart-pin';
    pin.setAttribute('aria-label','前往'+s.label);
    pin.style.left=(p.x/470*100)+'%';pin.style.top=(p.y/360*100)+'%';
    pin.addEventListener('click',()=>choose(i));
    paper.append(pin);
    const b=make('button');b.type='button';b.append(make('b',String(i+1).padStart(2,'0')),make('span',s.label));
    b.addEventListener('click',()=>choose(i));list.append(b);pinButtons.push([pin,b]);
  });
  function show(){
    if(modal.open)return;
    const p=position(),at=point(p.x,p.z);
    positionDot.setAttribute('cx',at.x);positionDot.setAttribute('cy',at.y);
    positionDot.setAttribute('opacity',walking()?1:0);
    onEnter();modal.showModal();close.focus({preventScroll:true});
  }
  open.addEventListener('click',show);close.addEventListener('click',()=>modal.close());
  modal.addEventListener('cancel',e=>{e.preventDefault();modal.close()});
  modal.addEventListener('close',onExit);
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
  return {show,close:()=>{if(modal.open)modal.close()},mark:i=>{
    if(seen.has(i)||!pinButtons[i])return;
    seen.add(i);pinButtons[i].forEach(p=>p.classList.add('seen'));
  },get active(){return modal.open}};
}
