import * as T from '../assets/three.module.min.js';
import {landscape,traveler} from './island.js';
const $=s=>document.querySelector(s),vec=(...p)=>new T.Vector3(...p);
const clamp=T.MathUtils.clamp;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
import {createNetwork} from './network.js';
import {timeGate} from './time-yard.js';
export function createWorld({places,select,visit,initial,fallback,openTime}){
  const stage=$('#stage'),stick=$('#stick'),knob=$('#stick span'),dialog=$('#story');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.07,430),r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  stage.append(r.domElement);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const network=createNetwork();
  const {hub,places:paths,nearest,itinerary}=network;
  for(const p of paths){
    const pin=document.createElement(p.id==='song'?'a':'button');
    if(p.id==='song')pin.href=places.song.url;
    else pin.onclick=()=>visit(p.id);
    pin.className='marker';pin.dataset.pin=p.id;pin.textContent=places[p.id].name;
    pin.hidden=true;$('#markers').append(pin);p.pin=pin;
  }
  const portalZ=hub.z-4.0,portalX=hub.x;
  const animateGate=timeGate(T,scene,portalX,portalZ);
  const portalPin=document.createElement('button');portalPin.className='marker';portalPin.type='button';portalPin.dataset.pin='time';portalPin.textContent='时空站';portalPin.setAttribute('aria-haspopup','dialog');portalPin.onclick=openTime;portalPin.hidden=true;$('#markers').append(portalPin);
  const portalPoint={id:'time',anchor:vec(portalX,4.0,portalZ),pin:portalPin};
  const marks=paths.concat(portalPoint);
  const gateTarget=new T.Sphere(vec(portalX,1.74,portalZ),1.84);
  const timeDialog=$('#time-dialog');
  timeDialog.addEventListener('close',()=>{dirty=true;stop()});
  const byId=id=>paths.find(p=>p.id===id);
  scene.fog=new T.FogExp2('#ffd3b0',.0118);
  scene.add(new T.HemisphereLight('#ffebd8','#739ca9',1.48));
  const sun=new T.DirectionalLight('#ffdfaf',2.1);sun.position.set(-8,11,6);scene.add(sun);
  const fill=new T.DirectionalLight('#9bdcff',1.13);fill.position.set(8,6,-9);scene.add(fill);
  const animateWorld=landscape(scene,network),actor=traveler(scene),pos=actor.root.position;
  const keys=new Set(),joy=new T.Vector2(),ray=new T.Raycaster(),floor=new T.Plane(vec(0,1,0),0);
  let width=0,height=0,yaw=0,tilt=0,map=false,active=null,drag=null,joystick=null,cruise=[],planned=null;
  let alive=true,dirty=true,last=0,time=0,walkAmount=0;
  // Camera values are eased separately from navigation so that jumps never
  // leave a visitor in the water, including with reduced motion enabled.
  const target=vec(),desired=vec(),look=vec(),up=vec(0,1,0);
  // Fit the whole archipelago, not just its centre. Portrait devices look
  // from the west so the longest dimension runs vertically. The asymmetric
  // padding reserves room for the header, destination labels and bottom tray.
  const atlas=vec(),centre=vec(),beacon=$('#you');
  let topInset=72,bottomInset=145;
  function fit(){
    const narrow=cam.aspect<.8;
    const target=narrow?vec(1,0,-11.35):vec(0,0,-10.35);
    const normal=narrow?vec(-.32,.947,0):vec(0,.835,.55);
    const right=up.clone().cross(normal).normalize();
    const sky=normal.clone().cross(right).normalize();
    const tan=Math.tan(cam.fov*Math.PI/360);
    const left=tan*cam.aspect*(1-Math.min(26,width*.06)*2/width);
    const top=tan*(1-2*Math.min(topInset+47,height*.26)/height);
    const bottom=tan*(1-2*Math.min(bottomInset-8,height*.27)/height);
    let distance=0;
    const include=q=>{
      const delta=q.clone().sub(target),z=delta.dot(normal),x=delta.dot(right),y=delta.dot(sky);
      distance=Math.max(distance,z+Math.abs(x)/left,z+y/top,z-y/bottom);
    };
    for(const p of paths){
      const extent=p.id==='song'?4.2:7.2;
      for(let i=0;i<12;i++){
        const angle=i*Math.PI/6;
        include(vec(p.end.x+extent*Math.cos(angle),0,p.end.z+4.6*Math.sin(angle)));
      }
      include(p.anchor);
    }
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6;
      include(vec(hub.x+5.7*Math.cos(angle),0,hub.z+5.7*Math.sin(angle)));
    }
    centre.copy(target);atlas.copy(target).addScaledVector(normal,distance);
  }
  function state(id,overhead){
    active=id;map=overhead;select(id,map);beacon.hidden=!map;dirty=true;
  }
  function resize(){
    width=stage.clientWidth;height=stage.clientHeight;
    cam.aspect=width/height;
    cam.fov=cam.aspect<.75?56:cam.aspect>2?58:clamp(68-cam.aspect*11.5,49,57);
    topInset=$('nav').getBoundingClientRect().bottom+10;
    bottomInset=height-$('#guide').getBoundingClientRect().top+(height<=510?14:53);
    cam.updateProjectionMatrix();fit();
    r.setPixelRatio(Math.min(devicePixelRatio,1.55,Math.sqrt(2000000/(width*height))));
    r.setSize(width,height,false);dirty=true;
  }
  function stop(){
    joystick=null;joy.set(0,0);knob.style.transform='';keys.clear();drag=null;
  }
  function jump(id){
    stop();cruise=[];planned=null;
    const p=byId(id);pos.copy(p?p.point:hub);yaw=p?.yaw??0;tilt=0;
    actor.person.rotation.y=yaw;state(id,false);camera(1);
  }
  function overview(){
    stop();planned=null;cruise=[];state(active,!map);if(!map||reduce)camera(1);
  }
  function lookout(){
    jump('tianmen');
    const p=byId('tianmen');
    cruise=[p.end.clone().addScaledVector(p.dir,3.42)];planned='lookout';
    if(reduce){pos.copy(cruise[0]);cruise=[];planned=null;yaw=Math.PI;actor.person.rotation.y=yaw;camera(1)}
  }
  function camera(a){
    const portrait=cam.aspect<.82;
    if(map){
      desired.copy(atlas);target.copy(centre);
    }else{
      const p=byId(active),dist=pos.distanceTo(hub);
      const near=clamp((dist-3)/10,0,1);
      const start=portrait?13.3:clamp(36/cam.aspect-6.2,12.3,17.4);
      const landing=p?.id==='tianmen'?(portrait?12.2:9.8):(portrait?9.2:8.6);
      const back=start+(landing-start)*near;
      const rise=back*((portrait?.495:.45)+tilt*.65);
      const focus=back*(.21+tilt*.85-.059*near-(p?.id==='tianmen'?(portrait?.007:.034):0));
      const dx=Math.sin(yaw),dz=Math.cos(yaw);
      desired.set(pos.x+dx*back,rise,pos.z+dz*back);
      target.set(pos.x,rise-focus,pos.z);
    }
    cam.position.lerp(desired,a);look.lerp(target,a);cam.lookAt(look);cam.updateMatrixWorld();
    scene.fog.density=map? .0017 : .0118;
  }
  function labels(){
    const used=[];
    if(map){
      const self=pos.clone().project(cam);
      const x=clamp((self.x+1)*width*.5,17,width-17),y=clamp((1-self.y)*height*.5,topInset+18,height-bottomInset);
      beacon.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';
      used.push({x,y,w:16,h:16});
    }
    for(const p of marks){
      const q=p.anchor.clone().project(cam),x=(q.x+1)*width*.5,y=(1-q.y)*height*.5;
      const visible=!active||map;
      const gutter=p.id==='song'?44:0;
      if(!visible||q.z<0||q.z>=1||x< -gutter||x>width+gutter||y<0||y>=height-bottomInset+35){
        p.pin.hidden=true;
        continue;
      }
      const compact=width<=620||height<=510;
      const half=compact?(p.id==='song'?55:48):(p.id==='song'?69:60);
      const low=topInset+21,high=Math.max(low,height-bottomInset-20);
      const offset=map&&height<=510&&['nanning','yuanmingyuan'].includes(p.id)?-6:compact?33:45;
      const py=clamp(y-offset,low,high);
      const padding=half+6;
      let score=Infinity,candidate;
      // Spatial search prevents overlaps on small screens and on narrow
      // aspect ratios; a leader still points back to the actual monument.
      for(const dx of (map?[0,-36,36,-68,68,-98,98]:[0,-28,28])){
        for(const dy of (map?[0,-48,48,-92,92,-136,136]:[0,-48,48])){
          const px=clamp(x+dx,padding,width-padding),yy=clamp(py+dy,low,high);
          const weight=(yy-py)**2+1.25*(px-x)**2+(dy>0?320:0);
          if(weight>=score||used.some(b=>Math.abs(b.x-px)<half+b.w+4&&Math.abs(b.y-yy)<b.h+24))continue;
          candidate={x:px,y:yy,w:half,h:20};score=weight;
        }
      }
      if(!candidate){p.pin.hidden=true;continue}
      used.push(candidate);
      const ox=x-candidate.x,oy=y-candidate.y;
      p.pin.hidden=false;
      p.pin.style.transform='translate('+Math.round(candidate.x)+'px,'+Math.round(candidate.y)+'px) translate(-50%,-50%)';
      p.pin.style.setProperty('--ray-angle',Math.atan2(-ox,oy)+'rad');
      p.pin.style.setProperty('--ray-length',Math.min(130,Math.hypot(ox,oy))+'px');
    }
  }
  function walk(dt) {
    let x=joy.x+(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0);
    let z=joy.y+(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0);
    const direction=vec(x,0,z).applyAxisAngle(up,yaw);
    if(direction.lengthSq()>.001){cruise=[];planned=null}
    const dest=cruise[0];
    if(dest)direction.copy(dest).sub(pos);
    const amount=direction.length(),speed=dt*(dest?7.7:6.8)*(dest?1:Math.min(amount,1));
    if(amount>.001){
      const expected=pos.clone().addScaledVector(direction,Math.min(amount,speed)/amount);
      const {point,edge}=nearest(expected);
      const route=edge?.destination;
      if(point.distanceToSquared(pos)>.000005){
        const facing=Math.atan2(-direction.x,-direction.z);
        actor.person.rotation.y+=wrap(facing-actor.person.rotation.y)*Math.min(1,dt*16);
        if(!reduce)walkAmount=Math.min(1,walkAmount+dt*10);
        pos.copy(point);
        const id=route&&pos.distanceTo(route.point)<(route.id==='tianmen'?7.4:3.3)?route.id:null;
        if(id!==active)state(id,false);
      }else if(dest)cruise=[];
    }
    if(dest&&pos.distanceTo(dest)<.06){
      cruise.shift();
      if(!cruise.length&&planned==='lookout'){
        yaw=Math.PI;actor.person.rotation.y=yaw;planned=null;camera(1);
      }
    }
    if(!amount)walkAmount=Math.max(0,walkAmount-dt*11);
    actor.root.position.y=active==='tianmen'&&pos.z< -26.1?.05:0;
    actor.animate(time,walkAmount);
  }
  function click(x,y){
    ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),cam);
    let nearestHit=null,dist=Infinity;
    for(const p of paths){
      const centre=p.end.clone().add(vec(0,1.45,0)),hit=ray.ray.intersectSphere(new T.Sphere(centre,4.7),vec());
      if(hit&&hit.distanceTo(cam.position)<dist){nearestHit=p;dist=hit.distanceTo(cam.position)}
    }
    const gateHit=ray.ray.intersectSphere(gateTarget,vec());
    if(gateHit&&gateHit.distanceTo(cam.position)<dist){openTime();return}
    if(nearestHit){visit(nearestHit.id);return}
    const pt=ray.ray.intersectPlane(floor,vec());
    if(!pt)return;
    if(map&&pt.distanceTo(hub)<5.6){jump(null);return}
    const to=nearest(pt);
    if(pt.distanceTo(to.point)>1.25)return;
    if(map)overview();
    cruise=itinerary(pos,to.point);
    planned=null;
  }
  function redraw(now){
    if(!alive)return;
    requestAnimationFrame(redraw);
    if(document.hidden||dialog.open||timeDialog.open){last=now;return}
    if(now-last<31&&!dirty)return;
    const dt=Math.min(.08,(now-last)*.001);
    last=now;
    if(!dirty&&reduce&&keys.size===0&&!joystick&&!cruise.length)return;
    dirty=false;
    if(!reduce)time+=dt;
    if(!map)walk(dt);
    camera(reduce?1:1-Math.exp(-dt*12));
    labels();animateWorld(time,cam);animateGate(time);r.render(scene,cam);
  }
  const movement=['KeyW','KeyS','KeyA','KeyD','ArrowDown','ArrowRight','ArrowLeft','ArrowUp'];
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||dialog.open||timeDialog.open)return;
    if(movement.includes(e.code)){e.preventDefault();if(map)overview();keys.add(e.code)}
    if(e.repeat)return;
    if(e.code==='KeyM')overview();
    if(e.code==='Escape'){if(map)overview();else jump(null)}
    if(e.code==='KeyE'&&!map){if(active)visit(active);else if(Math.hypot(pos.x-portalX,pos.z-portalZ)<3.1)openTime()}
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',stop);addEventListener('resize',resize);
  dialog.addEventListener('close',()=>{stop();dirty=true});
  stage.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt,moved:false};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    if(!drag.moved||map)return;
    yaw=drag.yaw-dx*.006;tilt=clamp(drag.tilt+dy*.0024,-.28,.73);dirty=true;
  };
  stage.onpointerup=e=>{if(drag?.id===e.pointerId){const tap=!drag.moved;drag=null;if(tap)click(e.clientX,e.clientY)}};
  stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null};
  stick.onpointerdown=e=>{if(joystick!==null)return;joystick=e.pointerId;stick.setPointerCapture(joystick);stick.onpointermove(e)};
  stick.onpointermove=e=>{
    if(joystick!==e.pointerId)return;
    const rect=stick.getBoundingClientRect();
    joy.set((e.clientX-rect.x-rect.width*.5)/31,(e.clientY-rect.y-rect.height*.5)/31).clampLength(0,1);
    knob.style.transform='translate('+joy.x*31+'px,'+joy.y*31+'px)';
  };
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=()=>{joystick=null;joy.set(0,0);knob.style.transform=''};
  r.domElement.addEventListener('webglcontextlost',()=>{alive=false;stop();fallback()},{once:true});
  beacon.onclick=overview;
  const openMap=new URL(location.href).searchParams.get('view')==='map';
  resize();jump(initial);
  if(openMap)overview();
  camera(1);redraw(performance.now());
  return {jump,overview,lookout};
}
