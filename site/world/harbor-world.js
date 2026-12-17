import * as T from '../assets/three.module.min.js';
import {buildPostSign,bellChime} from './island-play.js?v=step1';
import {createFigure} from '../assets/traveler-avatar.js?v=voyager1';
import {moonGate,batch} from './island.js?v=harbor1';
import {city,ruins} from './scenes.js';
import {createTianmen} from './tianmen.js';
import {approach,createCrossing,buildDoorways} from './doorways.js?v=trail1';
import * as coast from './base-landscape.js?v=trail1';
import {buildBaseLandmarks} from './base-landmarks.js?v=harbor4';
import {createBaseNetwork} from './base-network.js?v=trail1';
const $=s=>document.querySelector(s),V=(...xyz)=>new T.Vector3(...xyz);
const Y=V(0,1,0), clamp=T.MathUtils.clamp, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const labels={post:'往返邮局',tide:'收潮亭',echo:'回声塔',time:'时空站'};
const chapter={post:'邮局广场',tide:'西岸渡口',echo:'东岸灯塔',time:'时空站'};
const movement=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);

export function createWorld({places,select,visit,initial,fallback,openTime,openLandmark,onReady,onArrive}){
  const stage=$('#stage'),stick=$('#stick'),knob=$('#stick span'),story=$('#story'),timeDialog=$('#time-dialog'),stamp=$('#harbor-detail');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(59,1,.10,690);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer:coarse)');
  const pauseDynamic=()=>motion.matches||document.hidden;
  scene.fog=new T.FogExp2('#c7d5ca',.0074);
  scene.add(new T.HemisphereLight('#fcf2e0','#354e4c',1.5));
  const sun=new T.DirectionalLight('#fff1d7',2.12);sun.position.set(-35,49,32);scene.add(sun);
  const fill=new T.DirectionalLight('#bcdde4',.65);fill.position.set(24,11,-32);scene.add(fill);

  const landmarks=buildBaseLandmarks(T,scene);
  const postSign=buildPostSign(T,scene);
  const ring=bellChime($('#harbor-sound'));
  const actions={post:'放纸船',tide:'看潮汐计',echo:'敲钟望海'};
  // Look out to the gaff-rigged sailboat just south of the tower.
  const bearing=3.236,pitch=-.059;
  let scopeYaw=bearing,scopePitch=pitch,launchTime=0;
  const scopeView={eye:V(22.12,2.4,2.47),look:V()};
  const updateKeepsakes=()=>{
    const marks=window.lvPassport?.state().landmarks||{};
    postSign.paint(marks);
    for(const d of markerSpecs)d.pin.classList.toggle('stamped',!!marks[d.id]);
    landmarks.setKeepsakes?.(Object.fromEntries(['post','tide','echo'].map(id=>[id,!!marks[id]])));
    dirty=true;
  };
  const network=createBaseNetwork(landmarks,coast.BASE_LANDSCAPE_OBSTACLES||[]);
  const sea=coast.buildBaseLandscape(T,scene,network);
  const {hub,timeLanding,places:portals}=network;
  const models=[],portalAnimations=[];
  for(const p of portals){
    if(p.id==='song'){portalAnimations.push(moonGate(scene,p));continue;}
    if(p.id==='tianmen'){
      const art=createTianmen(T);art.position.copy(p.end);scene.add(art);batch(art);continue;
    }
    const art=(p.id==='nanning'?city:ruins)();art.g.position.copy(p.end);art.g.rotation.y=p.yaw;scene.add(art.g);batch(art.g);models.push(art);
  }
  const markerSpecs=Object.entries(network.landmarks).map(([id,m])=>({
    id,anchor:V(...m.anchor),point:V(...m.land),yaw:m.yaw,radius:m.radius,title:labels[id],kind:'landmark'
  }));
  const doors=network.doors,crossing=createCrossing(doors);
  const byDoor=new Map(doors.map(d=>[d.id,d]));
  const yardCenter=V(-15.79,0,-30.55);
  const waypoints=[...markerSpecs,
    {id:'time',anchor:V(network.time.x,4.1,network.time.z),point:timeLanding,yaw:0,radius:4.8,title:labels.time,kind:'station'},
    ...portals.map(p=>({...p,title:places[p.id].name,kind:'portal',radius:4.3})),
    ...doors.filter(d=>d.arcade).map(d=>({...d,title:places[d.id].short,kind:'portal',radius:1.77}))];
  const byId=new Map(waypoints.map(p=>[p.id,p]));
  // Two permanent stone fingers mark real west/east paths. At the compass the
  // same two station buttons use these anchors; later they use their buildings.
  const forks=new Map(),forkGroup=new T.Group();scene.add(forkGroup);
  const bronze=new T.MeshStandardMaterial({color:'#665b44',roughness:.76,metalness:.24});
  const rock=new T.MeshStandardMaterial({color:'#8b8c7d',roughness:.89});
  function forkPart(geometry,mat,x,y,z,rx=0,ry=0){
    const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,0);forkGroup.add(m);return m;
  }
  for(const [id,side,shade,glint] of [['tide',-1,'#507d75','#c5d8a9'],['echo',1,'#9e5947','#ffd893']]){
    const stone=new T.MeshStandardMaterial({color:shade,roughness:.78,emissive:shade,emissiveIntensity:.19});
    const pts=[[1.42,5.11],[2.65,4.46],[3.82,3.57],[4.76,2.63],[5.44,2.28]].map(([x,z])=>V(x*side,.066,z));
    const path=new T.CatmullRomCurve3(pts);
    for(const [offset,mat] of [[-.078,bronze],[.078,stone]]){
      const band=pts.map(p=>V(p.x+offset,p.y,p.z));
      forkPart(new T.TubeGeometry(new T.CatmullRomCurve3(band),24,mat===stone?.038:.025,5),mat,0,0,0);
    }
    const tri=new T.Shape();tri.moveTo(0,.48);tri.lineTo(-.32,-.25);tri.lineTo(0,-.11);tri.lineTo(.32,-.25);tri.closePath();
    const arrow=forkPart(new T.ShapeGeometry(tri),stone,5.53*side,.069,2.21,-Math.PI/2);
    arrow.rotation.z=-side*1.06;
    forkPart(new T.CylinderGeometry(.25,.34,.13,10),rock,3.35*side,.066,2.61);
    forkPart(new T.CylinderGeometry(.045,.075,.73,7),bronze,3.35*side,.44,2.61);
    forkPart(new T.BoxGeometry(.77,.38,.082),bronze,3.35*side,.87,2.61,-.13,-side*.32);
    forkPart(new T.BoxGeometry(.72,.32,.048),stone,3.35*side,.87,2.646,-.13,-side*.32);
    const spark=new T.MeshBasicMaterial({color:glint});
    forkPart(new T.SphereGeometry(.047,7,5),spark,3.35*side,1.09,2.61);
    const runners=[0,1].map(()=>forkPart(new T.SphereGeometry(.059,7,4),spark,0,.068,0));
    forks.set(id,{anchor:V(3.35*side,1.58,2.61),ray:V(3.35*side,.75,2.61),path,runners});
  }
  // Stones light only on the chosen route (including the bends through bridges).
  const trace=new T.InstancedMesh(new T.CircleGeometry(.112,9),
    new T.MeshBasicMaterial({color:'#edce91',transparent:true,opacity:.83,depthWrite:false}),76);
  trace.count=0;trace.frustumCulled=false;trace.renderOrder=1;scene.add(trace);
  const traceMat=new T.Matrix4().makeRotationX(-Math.PI/2);
  function traceRoute(points){
    let from=pos.clone(),n=0,left=1.7;
    for(const to of points){
      const len=from.distanceTo(to);if(len<.02){from.copy(to);continue;}
      for(;left<len&&n<76;left+=1.72){
        const p=V().lerpVectors(from,to,left/len);
        traceMat.setPosition(p.x,p.y+.091,p.z);trace.setMatrixAt(n++,traceMat);
      }
      left-=len;from.copy(to);if(n>=76)break;
    }
    trace.count=n;trace.instanceMatrix.needsUpdate=true;
  }

  const markers=$('#markers');
  const svgNS='http://www.w3.org/2000/svg';
  const lines=document.createElementNS(svgNS,'svg');lines.classList.add('harbor-leaders');lines.setAttribute('aria-hidden','true');markers.prepend(lines);
  // The three tiny brass badges use the same silhouettes as the post
  // office shelf. Strokes, not font emoji, so every device shows the icons.
  const badges={
    post:'M2 12 10 4 15 9 18 6 22 12 17 18H7Z M2 12 12 14 22 12 M10 4 12 14 15 9',
    tide:'M3 13 9 4 17 3 22 11 17 19 8 21Z M3 13 13 9 22 11 M13 9 17 3 M13 9 8 21',
    echo:'M4 16Q6 15 6 11Q6 5 12 5Q18 5 18 11Q18 15 20 16Z M10 19Q12 22 14 19 M12 5V2 M9 11Q9 9 11 8'
  };
  const leader=(d,on)=>{d.line.style.display=on?'':'none';};
  for(const d of waypoints){
    const marker=document.createElement('button');marker.type='button';marker.className='marker harbor-pin '+d.kind;
    marker.dataset.pin=d.id;
    const glyph=document.createElement('i');glyph.setAttribute('aria-hidden','true');glyph.textContent={post:'✉',tide:'≋',echo:'◉',time:'✧'}[d.id]||'◇';
    if(badges[d.id]){
      const svg=document.createElementNS(svgNS,'svg'),path=document.createElementNS(svgNS,'path');
      svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',badges[d.id]);
      svg.append(path);glyph.replaceChildren(svg);
    }
    marker.append(glyph,document.createTextNode(d.title));marker.hidden=true;
    if(actions[d.id]){
      const hint=document.createElement('span');hint.className='pin-verb';
      hint.textContent=d.id==='post'?'印明信片':d.id==='tide'?'观潮拾海玻璃':'敲钟望海';
      marker.append(hint);marker.title=d.title+' · '+hint.textContent;
    }
    marker.onclick=()=>follow(d.id);markers.append(marker);d.pin=marker;
    d.line=document.createElementNS(svgNS,'line');lines.append(d.line);leader(d,false);
  }
  const person=createFigure(T,scene,'base'),pos=person.root.position;
  person.person.position.y=.03;
  // A tiny compass rose is planted on the actual surface. No screen-space
  // cursor floating over the architecture, no tween or per-tap allocation.
  const targetRing=new T.Mesh(new T.RingGeometry(.91,1,36),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xffe2a0}));
  targetRing.rotation.x=-Math.PI*.5;targetRing.visible=false;scene.add(targetRing);
  const glints=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffebb3}),14);
  glints.visible=false;glints.frustumCulled=false;scene.add(glints);
  const shard=new T.Object3D();
  let beat=-10,salute=false,homeYaw=0;
  function mark(p,greeting=false){
    beat=time;salute=greeting;
    targetRing.position.copy(p);targetRing.position.y+=.105;
  }
  function pulse(){
    const age=time-beat,still=motion.matches;
    const lit=!wide&&!peek&&!departing&&(still?!!queue.length:age<(salute?1.18:.54)||!!queue.length);
    targetRing.visible=glints.visible=lit;
    if(!lit)return;
    const f=still?1:Math.min(1,age/.54);
    const radius=.44+.33*(1-(1-f)**3)+(still?0:.048*Math.sin(7*age));
    targetRing.scale.setScalar(radius);
    targetRing.material.opacity=queue.length?.87:.9*(1-f);
    const n=salute?14:4;
    for(let i=0;i<n;i++){
      const u=salute?Math.min(1,age/1.18+i%3*.04):0;
      const a=i*Math.PI*2/n+(salute?u*2:0);
      const length=radius*(salute?1.03+.28*Math.sin(u*3.14):1.12);
      const s=salute?.084*Math.sin(u*Math.PI):.116*(queue.length?1:1-f);
      shard.position.copy(targetRing.position);
      shard.position.x+=Math.sin(a)*length;shard.position.z+=Math.cos(a)*length;
      if(salute)shard.position.y+=u*(1.55+.14*(i%4));
      shard.scale.set(s*.62,s*(salute?1.68:.55),s*(salute?.62:1.22));
      shard.rotation.y=a;shard.updateMatrix();glints.setMatrixAt(i,shard.matrix);
    }
    glints.count=n;glints.instanceMatrix.needsUpdate=true;
  }
  function greet(){
    if(wide||peek||queue.length||departing||motion.matches)return;
    if(!salute)homeYaw=person.person.rotation.y;
    person.greet();mark(pos,true);dirty=true;
  }
  const desired=V(),target=V(),smoothTarget=V(),center=V(),mapCamera=V(),oneRay=new T.Raycaster(),floor=new T.Plane(Y,0);
  const dot=$('#you'),region=$('#harbor-region'),near=$('#harbor-near');
  let yaw=0,tilt=0,wide=false,active=null,dirty=true,alive=true,last=0,time=0,raf=0,
    width=0,height=0,top=78,bottom=125,queue=[],planned=null,drag,stickId,ready=false;
  let justArrived=null,firstNear=null,lastWithin=null,peek=null,departing=false;
  const animateDoors=buildDoorways(T,scene,doors,places,()=>{dirty=true;});
  const viewsByLandmark={
    post:{eye:V(4.17,1.53,-.79),look:V(4.17,1.38,-2.53)},
    boat:{eye:V(2.8,.90,-1.46),look:V(2.8,.356,-2.205)},
    tide:{eye:V(-22.47,2.34,8.06),look:V(-25.34,1.13,6.94)},
    meter:{eye:V(-23.73,1.57,7.26),look:V(-25.41,1.25,6.79)},
    echo:{eye:V(19.76,2.32,1.6),look:V(24.98,2.51,1.85)},
    bell:{eye:V(23.28,4.67,2.0),look:V(26.39,4.51,2.0)},
    scope:scopeView,
    keepsakes:{eye:V(4.26,2.14,.04),look:V(4.26,1.60,-3.02)}
  };
  function inspectKeepsakes(show){
    if(!['post','boat','keepsakes'].includes(peek))return;
    if(landmarks.keepsakeView){
      const {eye,look}=landmarks.keepsakeView;viewsByLandmark.keepsakes={eye:V(...eye),look:V(...look)};
    }
    updateKeepsakes();
    peek=show?'keepsakes':'post';
    if(motion.matches)snap(1);
    dirty=true;
  }
  function play(id){
    if(!peek)return;
    if(id==='post'){
      ring('boat');peek='boat';launchTime=time;landmarks.trigger('post',time);
    }else if(id==='tide'){
      ring('tide');peek=peek==='meter'?'tide':'meter';landmarks.trigger('tide',time);
    }else if(id==='echo'){
      peek='bell';landmarks.trigger('echo',time);ring();
    }else if(id==='scope'){
      ring('scope');if(peek==='scope')peek='echo';
      else{peek='scope';scopeYaw=bearing;scopePitch=pitch;}
    }
    document.body.classList.toggle('harbor-scope',peek==='scope');
    if(motion.matches)snap(1);dirty=true;
  }
  function panScope(dx,dy=0){
    if(peek!=='scope')return;
    scopeYaw=clamp(scopeYaw+dx,.82,3.94);
    scopePitch=clamp(scopePitch+dy,-.47,.37);
    dirty=true;
  }
  function clearPeek(close=true){
    if(peek===null)return;peek=null;document.body.classList.remove('harbor-inspect','harbor-scope');
    person.root.visible=true;if(close&&stamp?.open)stamp.close();dirty=true;
  }
  const keys=new Set(),joystick=new T.Vector2();
  const tall=()=>width/height<.77;
  const modal=()=>story.open||timeDialog.open||document.body.classList.contains('lvyou-dialog-open')||!!$('#lv-passport[open],#lv-journal[open],#lv-atelier[open]');
  const pause=()=>{crossing.clear();keys.clear();joystick.set(0,0);stickId=null;drag=null;knob.style.transform='';};
  const views=()=>{pathUI();if(!queue.length)trace.count=0;};
  const atFork=()=>!wide&&!peek&&!planned&&pos.distanceTo(hub)<8.1;
  const snap=a=>{followCamera(a);updatePins(true);};
  function pathUI(){
    const foot=$('#harbor-route');
    for(const d of waypoints)d.pin.classList.toggle('guiding',planned===d.id);
    if(foot){
      foot.hidden=!planned;
      foot.textContent=planned?'前往 '+(byId.get(planned)?.title||'标记点'):'';
    }
  }
  function refreshSize(){
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
    lines.setAttribute('viewBox','0 0 '+width+' '+height);
    cam.aspect=width/height;cam.fov=tall()?63:clamp(65-cam.aspect*5,52,60);
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,coarse.matches?1.36:1.55,Math.sqrt((coarse.matches?790000:1610000)/(width*height))));
    renderer.setSize(width,height,false);
    top=Math.min(height*.3,$('nav').getBoundingClientRect().bottom+13);
    bottom=Math.min(height*.28,Math.max(87,($('#tools').getBoundingClientRect().height||60)+27));
    const [ax,bx,az,bz]=network.bounds;center.set((ax+bx)*.5,0,(az+bz)*.5);
    const normal=tall()?V(0,.979,.205).normalize():V(0,.88,.48).normalize();
    const right=Y.clone().cross(normal).normalize(),up=normal.clone().cross(right).normalize();
    const fov=Math.tan(cam.fov*Math.PI/360);
    const horiz=fov*cam.aspect*(tall()?.85:.88),vert=fov*(tall()?.73:.74);
    let length=0;
    for(const x of [ax,bx])for(const z of [az,bz]){
      const t=V(x,0,z).sub(center);
      length=Math.max(length,t.dot(normal)+Math.max(Math.abs(t.dot(right))/horiz,Math.abs(t.dot(up))/vert));
    }
    mapCamera.copy(center).addScaledVector(normal,length+8);dirty=true;
  }
  function followCamera(amount){
    // A slightly wider lens inside the signpost keeps the three cubbies in
    // frame on narrow phones without seeing the back of the outdoor sign.
    if(peek==='scope'){
      scopeView.look.set(-Math.sin(scopeYaw),Math.tan(scopePitch),-Math.cos(scopeYaw)).multiplyScalar(18).add(scopeView.eye);
    }
    const postal=peek==='post'||peek==='boat';
    if(peek==='boat'){
      // Match the folded boat's 4.8 s launch in base-landmarks, not a static view of the empty channel.
      const x=2.8+(motion.matches?0:2.65*T.MathUtils.smootherstep(time-launchTime,0,4.8));
      viewsByLandmark.boat.eye.x=viewsByLandmark.boat.look.x=x;
    }
    let zoom=1;
    if(!wide)switch(peek){
      case 'scope':zoom=2.15;break;
      case 'post':zoom=Math.min(.57,cam.aspect*.535);break;
      case 'boat':zoom=Math.min(1,cam.aspect*.88);break;
      case 'keepsakes':zoom=Math.min(1,cam.aspect*.86);break;
      case 'tide':case 'bell':zoom=Math.min(1,cam.aspect*1.7);break;
      case 'echo':zoom=.77;break;
    }
    if(cam.zoom!==zoom){cam.zoom=zoom;cam.updateProjectionMatrix();}
    if(wide){desired.copy(mapCamera);target.copy(center);scene.fog.density=.00112;}
    else if(peek){const m=viewsByLandmark[peek];desired.copy(m.eye);target.copy(m.look);if(tall()&&!postal&&peek!=='scope')desired.y+=peek==='keepsakes'?.06:.13;scene.fog.density=.00625;}
    else {
      const tallScreen=tall(),fromHub=pos.distanceTo(hub),intro=clamp(1-fromHub/19,0,1);
      // Pull in at the semicircle so the arch silhouettes stay above the
      // traveller, and the opposite bank can't come between them and camera.
      const yard=clamp((15-pos.distanceTo(yardCenter))/6,0,1);
      const back=T.MathUtils.lerp((tallScreen?11.9:11.5)+intro*(tallScreen?6.1:5.4),tallScreen?6.5:6.3,yard);
      const rise=back*((tallScreen?.52:.49)+tilt*.52);
      const tx=Math.sin(yaw),tz=Math.cos(yaw);
      const corridor=clamp((3.4-Math.abs(pos.x))/1.4,0,1)*clamp((6.2-Math.abs(pos.z+7))/1.55,0,1);
      let boom=T.MathUtils.lerp(back,2.9,corridor);
      if(corridor>.42&&landmarks.blocked){
        for(let d=.40;d<boom;d+=.18){
          if(landmarks.blocked(pos.x+tx*d,pos.z+tz*d,.11)){boom=Math.max(.44,d-.23);break;}
        }
      }
      // A slightly stronger silhouette across the wide opening plaza. The
      // small indoor camera and portal framing keep their original metrics.
      person.root.scale.setScalar(1+.115*T.MathUtils.smoothstep(boom,8,16));
      const lift=T.MathUtils.lerp(rise,2.43,corridor);
      // When a post retracts the camera, shift its aim back toward the
      // traveler too. A fixed far target would drop them below the viewport.
      const close=1-T.MathUtils.smoothstep(boom,.50,2.75);
      const offset=T.MathUtils.lerp(T.MathUtils.lerp(1.4+intro*2.0,1.36,corridor),.11,close);
      let focusY=T.MathUtils.lerp(T.MathUtils.lerp(2.5+intro*1.3-tilt*2.7-.85*yard,1.30,corridor),.59,close);
      const framing=1-T.MathUtils.smoothstep(boom,2.9,4.15);
      if(framing){
        const margin=cam.fov*Math.PI/180*.418;
        const angle=Math.atan2(focusY-lift,boom+offset);
        const safelyFramed=clamp(angle,Math.atan2(1.69-lift,boom)-margin,Math.atan2(.08-lift,boom)+margin);
        focusY=T.MathUtils.lerp(focusY,lift+Math.tan(safelyFramed)*(boom+offset),framing);
      }
      desired.set(pos.x+tx*boom,lift+pos.y,pos.z+tz*boom);
      target.set(pos.x-tx*offset,pos.y+focusY,pos.z-tz*offset);
      scene.fog.density=.00625;
    }
    cam.position.lerp(desired,amount);smoothTarget.lerp(target,amount);cam.lookAt(smoothTarget);cam.updateMatrixWorld();
  }
  function state(id,overhead=wide,record=true){
    const wasWide=wide;active=id;wide=overhead;select(id,overhead);
    if(record&&ready&&wasWide&&!wide)onArrive?.(id||'base');
    if(dot)dot.hidden=!wide;if(near)near.hidden=wide||!firstNear||byDoor.has(firstNear);dirty=true;
  }
  function setPosition(at,heading=0){beat=-10;salute=false;person.rest();pos.copy(at);yaw=heading;tilt=0;person.person.rotation.y=yaw;snap(1);}
  function enterAt(id){
    const dest=byId.get(id);
    clearPeek();pause();queue=[];planned=null;views();
    if(dest&&dest.kind==='portal'){
      wide=false;setPosition(dest.point,dest.yaw);state(id,false);if(ready)onArrive?.(id);return;
    }
    const p=id==='time'?byId.get('time'):null;
    wide=false;setPosition(p?.point||hub,p?.yaw||0);state(null,false);if(ready&&!p)onArrive?.('base');
  }
  function showMap(record=true){
    clearPeek();pause();planned=null;queue=[];views();
    state(active,!wide,record);if(wide||motion.matches)snap(1);
  }
  function walkThrough(id){
    if(departing||!byDoor.has(id))return;
    departing=true;pause();queue=[];planned=justArrived=null;views();
    visit(id);
  }
  const motionLabel=id=>id==='tianmen'?'天门栈桥':places[id]?.name||chapter[id]||'潮汐驿港';
  function presentation(id){
    const d=byId.get(id);if(!d)return;
    if(d.kind==='landmark'){
      if(Number.isFinite(d.yaw))yaw=d.yaw;
      if(id==='tide')landmarks.trigger?.(id,time);
      document.body.classList.remove('harbor-scope');
      if(viewsByLandmark[id]){
        peek=id;person.root.visible=false;document.body.classList.add('harbor-inspect');
        if(motion.matches)snap(1);
      }
      window.lvPassport?.discover(id,true);
      openLandmark?.(id);
    }else if(d.kind==='station')openTime?.();
    else if(byDoor.has(id)){
      // Following a marker is guidance, not consent to leave. Face the arch;
      // forward will now lead the traveller across the threshold.
      yaw=d.yaw;tilt=0;person.person.rotation.y=yaw;crossing.clear();
      if(motion.matches)snap(1);
    }
    else {onArrive?.(id);visit(id);}
    dirty=true;
  }
  function walkTo(raw,id,inspect=true){
    const to=network.nearest(raw).point;
    const path=network.itinerary(pos,to);
    if(!path.length&&pos.distanceTo(to)>.5)return false;
    crossing.clear();queue=path.map(p=>p.clone());planned=id;justArrived=inspect?id:null;
    mark(to);traceRoute(queue);views();
    if(!queue.length){if(justArrived){const next=justArrived;justArrived=null;presentation(next);}planned=null;views();}
    dirty=true;return true;
  }
  function follow(id){
    const d=byId.get(id);if(!d)return;
    if(peek&&peek!==id)clearPeek();
    if(wide){ // the map is an optional direct access path, not a compulsory shortcut
      showMap(d.kind!=='portal');
      if(d.kind==='portal'){enterAt(id);if(!byDoor.has(id))presentation(id);return;}
      setPosition(d.point,d.yaw||0);state(null,false);presentation(id);return;
    }
    if(byDoor.has(id)){
      if(approach(pos,doors)?.id===id){walkThrough(id);return;}
    }else if(pos.distanceTo(d.point)<(d.kind==='landmark'?3.8:3.2)){presentation(id);return;}
    if(!walkTo(d.point,id))return;
    const direction=d.point.clone().sub(pos);
    if(direction.lengthSq()>4)yaw+=wrap(Math.atan2(-direction.x,-direction.z)-yaw)*.45;
  }
  function scanRegion(){
    const door=approach(pos,doors);
    let candidate=door?byId.get(door.id):null,dist=8;
    if(!door)for(const d of waypoints){
      if(byDoor.has(d.id))continue;
      const r=pos.distanceTo(d.point);
      if(r<Math.min(dist,d.kind==='portal'?5.0:5.8)){candidate=d;dist=r;}
    }
    if(candidate?.id!==firstNear){
      firstNear=candidate?.id||null;
      if(near){near.hidden=!candidate||wide||!!door;near.textContent=candidate?(candidate.kind==='landmark'?candidate.title+' · '+(candidate.id==='post'?'看集章牌':actions[candidate.id]):'进入 '+candidate.title):'';}

    }
    const district=door?'穿门即达 · '+places[door.id].name:firstNear?motionLabel(firstNear):pos.z< -17?'北岛栈桥':pos.x< -9?'西岸风廊':pos.x>9?'东岸石径':pos.z>4?'南岸 · 抵达':'潮汐广场';
    if(region&&region.textContent!==district)region.textContent=district;
    const id=candidate?.kind==='portal'?candidate.id:null;
    if(!wide&&active!==id)state(id,false);
    const qualifying=!wide&&id&&!door&&dist<3.3?id:null;
    if(qualifying!==lastWithin){lastWithin=qualifying;if(qualifying&&ready)onArrive?.(qualifying);}
  }
  function project(p){const n=p.clone().project(cam);return {x:(n.x+1)*width*.5,y:(1-n.y)*height*.5,z:n.z}}
  // Sky, cloth and tide animate at rest, but projected labels do not.
  // Skip sorting, collision search and layout reads for a static camera.
  const lastPinMatrix=new T.Matrix4(),lastProjection=new T.Matrix4();
  let pinState='';
  function updatePins(force=false){
    const state=[wide,peek,planned,active,width,height,firstNear,atFork(),pos.x,pos.z,ready].join(':');
    if(!force&&state===pinState&&lastPinMatrix.equals(cam.matrixWorld)&&lastProjection.equals(cam.projectionMatrix))return;
    lastPinMatrix.copy(cam.matrixWorld);lastProjection.copy(cam.projectionMatrix);pinState=state;
    if(wide&&dot){
      const q=project(pos);const x=clamp(q.x,16,width-16),y=clamp(q.y,top+15,height-bottom);
      dot.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
    }
    const used=[],fork=atFork();
    if(!wide&&!peek){
      // Keep the traveler's hat and boots clear even near a destination.
      const hat=project(pos.clone().add(V(0,1.72*person.root.scale.y,0))),shoe=project(pos);
      const h=Math.abs(shoe.y-hat.y);
      used.push({x:hat.x,y:(hat.y+shoe.y)/2,vertical:h*.5+23,half:Math.max(13,.28*h)});
    }
    if(!wide){const j=stick.getBoundingClientRect();if(j.width&&j.height)used.push({x:j.x+j.width/2,y:j.y+j.height/2,half:j.width/2+6,vertical:j.height/2+24});}
    if(wide){const q=project(pos);used.push({x:clamp(q.x,16,width-16),y:clamp(q.y,top+15,height-bottom),half:13});}
    const yardRange=pos.distanceTo(yardCenter);
    const priority=(p)=>pos.distanceTo(p.point)-(p.id===planned?25:0)-(p.id==='post'?4:0)
      -(wide&&!p.arcade?120:0)-(p.id===active?12:0);
    const sorted=waypoints.slice().sort((a,b)=>priority(a)-priority(b));
    for(const p of sorted){
      const shortcut=fork?forks.get(p.id):null;
      p.pin.classList.toggle('fork-pin',!!shortcut);
      const {x,y,z}=project(shortcut?.anchor||p.anchor),range=pos.distanceTo(p.point);leader(p,false);
      // Keep the main compass clear. In the station the brass plaques take
      // over from distant labels; the map still exposes every address.
      if(!wide&&((p.arcade&&(yardRange>21||yardRange<9.1))||
        (p.id==='time'&&yardRange<17)||(yardRange<10&&p.kind!=='portal'))){p.pin.hidden=true;continue;}
      if(peek||z<-.7||z>1||x<0||x>width||y<top-12||y>height-bottom+17||(!wide&&!shortcut&&range>52)){p.pin.hidden=true;continue;}
      const half=(width<=550?47:width<=1024?54:61)+(!wide&&p.kind==='landmark'?7:0),py=clamp(y-10,top+15,height-bottom-15);
      let chosen=null,score=Infinity;
      const mx=wide?180:42, my=wide?120:40,sx=wide?18:21,sy=wide?12:20;
      for(let dy=-my;dy<=my;dy+=sy)for(let dx=-mx;dx<=mx;dx+=sx){
        const xx=clamp(x+dx,half+2,width-half-2),yy=clamp(py+dy,top+13,height-bottom-15);
        const d=(yy-py)**2+(xx-x)**2*.92;
        if(d>=score||used.some(q=>Math.abs(q.x-xx)<half+q.half+3&&Math.abs(q.y-yy)<(q.vertical||(wide?40:46))))continue;
        chosen={x:xx,y:yy,half};score=d;
      }
      if(!chosen){p.pin.hidden=true;continue;}
      used.push(chosen);p.pin.hidden=false;
      p.pin.style.transform='translate('+Math.round(chosen.x)+'px,'+Math.round(chosen.y)+'px) translate(-50%,-50%)';
      if((wide||shortcut)&&Math.hypot(chosen.x-x,chosen.y-y)>(shortcut?11:17)){
        p.line.setAttribute('x1',x);p.line.setAttribute('y1',y);
        p.line.setAttribute('x2',chosen.x);p.line.setAttribute('y2',chosen.y);leader(p,true);
      }
    }
  }
  function move(dt){
    if(departing)return;
    let dx=joystick.x+(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0);
    let dz=joystick.y+(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0);
    const dir=V(dx,0,dz).applyAxisAngle(Y,yaw);
    const manual=dir.lengthSq()>.005;
    if(!manual)dir.set(0,0,0);
    if(manual&&peek)clearPeek();
    if(manual&&queue.length){queue=[];planned=null;justArrived=null;views();}
    const destination=queue[0];
    if(destination)dir.copy(destination).sub(pos);
    const mag=dir.length(),speed=dt*(destination?7.8:6.2)*(destination?1:Math.min(mag,1));
    let gained=0;
    if(mag>.001){
      const raw=pos.clone().addScaledVector(dir,Math.min(speed,mag)/mag);
      const next=network.step(pos,raw);
      if(next.distanceToSquared(pos)>.000003){
        gained=next.distanceTo(pos);
        if(salute){beat=-10;salute=false;}
        const angle=Math.atan2(-dir.x,-dir.z);
        const personYaw=person.person.rotation.y;
        person.person.rotation.y+=wrap(angle-personYaw)*(1-Math.exp(-dt*22));
        const crossingId=manual?crossing.step(pos,next,dir):null;
        pos.copy(next);
        if(crossingId){walkThrough(crossingId);return;}
      }else if(destination){queue=[];planned=null;justArrived=null;views();}
    }
    if(destination&&pos.distanceTo(destination)<.065){
      queue.shift();
      if(!queue.length){
        const id=justArrived;justArrived=null;planned=null;views();
        if(id)presentation(id);
      }
    }
    const hello=person.pose(gained,dt,motion.matches);
    if(salute){
      person.person.rotation.y=homeYaw+wrap(yaw+Math.PI-homeYaw)*hello;
      if(time-beat>1.35||motion.matches)salute=false;
    }
    scanRegion();
  }
  function click(x,y){
    const rect=stage.getBoundingClientRect();
    oneRay.setFromCamera(new T.Vector2((x-rect.x)/width*2-1,1-(y-rect.y)/height*2),cam);
    if(!wide&&!motion.matches&&!queue.length&&oneRay.intersectObject(person.person,true).length){greet();return;}
    if(!wide&&pos.distanceTo(byId.get('post').point)<9&&postSign.hit(oneRay)){follow('post');return;}
    let hit=null,dist=Infinity;
    for(const d of waypoints){
      // The old station's large hotspot must not swallow taps on the
      // individual doors once the visitor is standing in the plaza.
      if(!wide&&d.id==='time'&&pos.distanceTo(yardCenter)<17)continue;
      const v=oneRay.ray.intersectSphere(new T.Sphere(d.anchor.clone().add(V(0,d.arcade?-2.22:-1.1,0)),d.radius*.66),V());
      if(v&&v.distanceTo(cam.position)<dist){dist=v.distanceTo(cam.position);hit=d.id;}
    }
    if(atFork())for(const [id,f] of forks){
      const v=oneRay.ray.intersectSphere(new T.Sphere(f.ray,.52),V());
      if(v&&v.distanceTo(cam.position)<dist){dist=v.distanceTo(cam.position);hit=id;}
    }
    if(hit){follow(hit);return;}
    const pt=oneRay.ray.intersectPlane(floor,V());if(!pt)return;
    const to=network.nearest(pt);
    if(pt.distanceTo(to.point)>1.55)return;
    if(wide)showMap();
    walkTo(to.point,null,false);
  }
  function frame(now){
    if(!alive)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden||(ready&&modal())){last=now;return;}
    if(now-last<(coarse.matches?34:24)&&!dirty&&!keys.size&&stickId==null&&!drag&&!queue.length)return;
    const dt=Math.min(.09,((now-last)||16)*.001);last=now;
    if(!dirty&&pauseDynamic()&&!queue.length&&!keys.size&&stickId==null)return;
    dirty=false;
    if(!motion.matches)time+=dt;
    if(!wide)move(dt);
    followCamera(motion.matches?1:1-Math.exp(-dt*9));
    updatePins();
    try{
      if(typeof sea==='function')sea(time,cam,motion.matches);else sea?.update?.(time,cam,motion.matches);
      for(const m of models)m.tick(time);
      for(const f of portalAnimations)f(time);
      animateDoors(pos,time,!wide&&!peek,motion.matches);
      landmarks.update?.(time,dt,motion.matches);
      for(const {path,runners} of forks.values())for(const [i,r] of runners.entries()){
        r.visible=!motion.matches&&!wide&&!peek&&pos.distanceTo(hub)<11;
        if(r.visible){r.position.copy(path.getPoint((time*.50+i*.20)%1));r.position.y+=.025;}
      }
      pulse();
      renderer.render(scene,cam);
      if(typeof window.lvHarborFrame==='function'){
        const f=window.lvHarborFrame;window.lvHarborFrame=null;
        try{f({x:pos.x,z:pos.z,yaw,map:wide,scene:active,peek,keepsakes:landmarks.visibleKeepsakes?.(),route:planned,trace:trace.count,eye:cam.position.toArray()});}catch{}
      }
      if(!ready){ready=true;onReady?.();if(!wide)onArrive?.(initial||'base');}
    }catch(e){console.warn('驿港暂未打开',e);alive=false;cancelAnimationFrame(raf);pause();fallback();}
  }

  function changed(e){
    if(departing||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select')||modal())return;
    if(peek==='scope'&&e.code.startsWith('Arrow')){
      e.preventDefault();
      panScope(e.code==='ArrowLeft'?.084:e.code==='ArrowRight'?-.084:0,e.code==='ArrowUp'?.048:e.code==='ArrowDown'?-.048:0);
      return;
    }
    if(movement.has(e.code)){e.preventDefault();if(wide)showMap();keys.add(e.code);dirty=true;}
    if(e.repeat)return;
    if(e.code==='KeyM')showMap();
    if(e.code==='KeyQ'&&!e.repeat)greet();
    if(e.code==='Escape'&&wide)showMap();
    else if(e.code==='Escape'&&peek)clearPeek();
    if(e.code==='KeyE'&&!wide){
      if(peek)$('#harbor-play').click();
      else if(firstNear)follow(firstNear);
    }
  }
  window.addEventListener('keydown',changed);
  window.addEventListener('keyup',e=>{if(keys.delete(e.code))dirty=true;});
  window.addEventListener('blur',pause);
  window.addEventListener('resize',refreshSize);
  window.addEventListener('lvyou:passport-updated',updateKeepsakes);
  window.addEventListener('storage',e=>{if(!e.key||e.key==='lvyou.passport.v1')updateKeepsakes();});
  stamp?.addEventListener('close',()=>{if(!stamp.open)clearPeek(false);});
  for(const d of [story,timeDialog,stamp])d?.addEventListener('close',()=>{pause();dirty=true;});
  document.addEventListener('close',e=>{
    if(e.target.matches?.('#lv-passport,#lv-journal,#lv-atelier')){pause();dirty=true;}
  },true);
  window.addEventListener('lvyou:avatar',()=>{dirty=true;greet();});
  window.addEventListener('storage',e=>{if(!e.key||e.key==='lvyou.avatar.v1')dirty=true;});
  motion.addEventListener('change',()=>{dirty=true;});
  function resumeWalk(){
    departing=false;pause();crossing.clear();dirty=true;
  }
  window.addEventListener('pageshow',resumeWalk);
  window.addEventListener('lvyou:flight-cancelled',resumeWalk);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else dirty=true;});
  stage.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    stage.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt,mode:peek,dragged:false};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(Math.hypot(x,y)>5)drag.dragged=true;if(!drag.dragged||wide)return;
    if(drag.mode==='scope'&&peek==='scope'){
      panScope(-x*.0039,y*.0028);drag.x=e.clientX;drag.y=e.clientY;return;
    }
    if(peek)clearPeek();
    yaw=drag.yaw-x*.0052;tilt=clamp(drag.tilt+y*.0028,-.27,.53);dirty=true;
  };
  stage.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const {mode,dragged}=drag;drag=null;if(dragged)return;
    if(!mode){click(e.clientX,e.clientY);return;}
    if(mode!==peek)return;
    const u=e.clientX/width,v=e.clientY/height;
    if(peek==='post'){
      oneRay.setFromCamera(new T.Vector2(u*2-1,1-2*v),cam);
      const stop=postSign.hit(oneRay);
      if(stop==='post')$('#harbor-play').click();
      else if(stop)follow(stop);
      else if(v>.5&&u>.12&&u<.88)$('#harbor-keepsakes').click();
      else clearPeek();
    }else if(peek==='scope')panScope((.5-u)*.44,(.5-v)*.22);
    else if(peek==='keepsakes')$('#harbor-keepsakes').click();
    else if(peek==='echo'&&v>.52)$('#harbor-scope').click();
    else $('#harbor-play').click();
  };
  stage.onlostpointercapture=e=>{if(e.target===stage)drag=null;};stage.onpointercancel=()=>{drag=null;};
  stick.onpointerdown=e=>{if(stickId!==null&&stickId!==undefined)return;if(wide)showMap();stick.setPointerCapture(e.pointerId);stickId=e.pointerId;stick.onpointermove(e);};
  stick.onpointermove=e=>{if(stickId!==e.pointerId)return;
    const s=stick.getBoundingClientRect();
    joystick.set((e.clientX-s.x-s.width/2)/31,(e.clientY-s.y-s.height/2)/31).clampLength(0,1);
    knob.style.transform='translate('+joystick.x*27+'px,'+joystick.y*27+'px)';dirty=true;
  };
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId!==stickId)return;stickId=null;joystick.set(0,0);knob.style.transform='';dirty=true;};
  renderer.domElement.addEventListener('webglcontextlost',()=>{alive=false;cancelAnimationFrame(raf);pause();fallback();},{once:true});
  stage.replaceChildren(renderer.domElement);
  if(dot)dot.onclick=showMap;
  if(near)near.onclick=()=>firstNear&&follow(firstNear);
  refreshSize();updateKeepsakes();
  const url=new URL(location.href),returned=url.searchParams.get('return');
  enterAt(initial||(returned==='time'?'time':returned==='song'?'song':null));
  if(url.searchParams.get('view')==='map')showMap();
  requestAnimationFrame(frame);
  return {pause,jump:enterAt,overview:showMap,follow,inspectKeepsakes,play,panScope,hasKeepsakes:typeof landmarks.setKeepsakes==='function'};
}
