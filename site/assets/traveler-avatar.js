// One physical traveler: scene-local X/Z is both the feet anchor and the interact/collision position.
const {sin,cos,exp,abs,atan,atan2,max,min,hypot,PI}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const free=()=>true;

// Input arrives in *screen* axes. Integrate the differential equation rather
// than applying a fixed lerp/frame, so 30 Hz and 120 Hz see the same distance.
// No timer or residual motion survives a lost pointer, blur, lift or teleport.
export function createStride(){
  let vx=0,vz=0;
  function stop(){vx=vz=0;}
  function walk({x,z,yaw,forward=0,right=0,speed=3.8,dt,canWalk=free}){
    const f=sin(yaw),g=cos(yaw),power=hypot(forward,right);
    const gain=power>.035?speed*min(1,(power-.035)/.965)/power:0;
    const tx=(f*forward-g*right)*gain,tz=(g*forward+f*right)*gain;
    const sec=clamp(dt,0,.1);
    const tau=!gain ? .019 : vx*tx+vz*tz<0 ? .024 : .042;
    const mix=-Math.expm1(-sec/tau);
    let dx=tx*sec+(vx-tx)*tau*mix, dz=tz*sec+(vz-tz)*tau*mix;
    vx+=(tx-vx)*mix;vz+=(tz-vz)*mix;
    if(!gain&&vx*vx+vz*vz<.0001)stop();
    const nx=x,nz=z;
    // Reject blocked components individually, slide along the free tangent,
    // and sweep in short steps (a whole frame can cross a thin balustrade).
    const n=Math.ceil(hypot(dx,dz)/.035);
    if(n){
      dx/=n;dz/=n;
      for(let i=0;i<n;i++){
        if(dx&&canWalk(x+dx,z))x+=dx;else if(dx)vx=0;
        if(dz&&canWalk(x,z+dz))z+=dz;else if(dz)vz=0;
      }
    }
    return {x,z,dx:x-nx,dz:z-nz};
  }
  return {walk,stop};
}

// The body, the globe portrait and the atelier read the same local look.
// Keep all movement and camera collision logic independent of the outfit.
import {createFigure} from './traveler-model.js?v=looks5';
export {createFigure};

export function createTraveler(T,world,{id=''}={}){
  const {root,person,pose,rest}=createFigure(T,world,id);
  const stride=createStride(),look=new T.Vector3();
  let heading=NaN,target=NaN,dist=0,boom=NaN;
  function stop(){stride.stop();dist=0;rest();}
  function reset(){stop();heading=target=boom=NaN;}
  function walk(input){
    const leg=stride.walk(input);
    dist=hypot(leg.dx,leg.dz);
    if(dist>.00015)target=atan2(-leg.dx,-leg.dz);
    return leg;
  }
  function frame(cam,{x,z,y,yaw,pitch=0,dt=0,reduced=false,ride=false,camera=true,canWalk=free,ground=()=>y}){
    if(ride){root.visible=false;boom=NaN;return;}
    root.visible=true;
    const sec=clamp(dt,0,.1);
    if(!Number.isFinite(heading))heading=yaw+PI;
    if(!Number.isFinite(target))target=heading;
    const turn=atan2(sin(target-heading),cos(target-heading));
    heading+=turn*(1-exp(-sec*23));
    person.rotation.y=heading;
    const stair=id==='xian'&&y>.001&&y<7.449;
    const floor=id==='xian'?(stair ? .085 : y>=7.449 ? .035 : .005):.005;
    root.position.set(x,y+floor,z);
    // Level along sloping paths. Only the soft contact follows the ground;
    // traveler remains upright and the camera doesn't bob with a stride.
    const slope=clamp((ground(x,z+.09)-ground(x,z-.09))/.18,-.5,.5);
    pose(dist,sec,reduced,slope);dist=0;
    const normalDistance=id==='spring'?1.93:id==='xian'?2.84:2.61;
    const size=normalDistance*(id==='eiffel' ? .138 : .118);
    root.scale.setScalar(size);
    if(!camera)return;

    const dx=sin(yaw),dz=cos(yaw);
    // Aim remains parallel to the player's own heading. Keeping the small
    // figure on the right shoulder leaves the lantern and touch stick clear.
    const side=min(.194,cam.aspect*.265);
    const bx=-dx+side*dz,bz=-dz-side*dx;
    const inside=id==='spring'&&z<-.34;
    const outside=id==='spring'&&z>.34;
    const maxBoom=inside?1.52:normalDistance;
    const step=maxBoom/30;
    let d=0,hi=0;
    for(let n=1;n<=30;n++){
      const trial=step*n,sx=x+bx*trial,sz=z+bz*trial;
      if((inside&&sz>-.34)||(outside&&sz<.34)||!canWalk(sx,sz))break;
      const height=ground(sx,sz)-y;
      // Do not cut through a raised terrace on the opposite side of a rail.
      if(abs(height)>trial*.52+.25)break;
      hi=max(hi,height);d=trial;
    }
    if(d<maxBoom-.001)d=max(0,d-.055);
    // Collapse before a collision; extend with a critically short tail so a
    // post at the edge of the path cannot cause rapid zoom in/zoom out.
    boom=!Number.isFinite(boom)||boom>d?d:boom+(d-boom)*(1-exp(-sec*11));
    if(id==='xian'&&boom>.1){
      // The gate reserves a shoulder of camera space even beside a pillar.
      // Use all of it: collapsing the last part of the boom to zero aligned
      // the head and feet, and a steep look could then lose both offscreen.
      const lens=Math.tan(cam.fov*PI/360),feet=atan(.527*lens);
      const aim=clamp(pitch-.116,-.99,1.15);
      const h=clamp(boom*Math.tan(clamp(feet-aim,-.3,.83)),max(.55+.15*min(1,boom),hi+.36),1.97);
      const sizeNow=min(size,.1+.105*boom);
      const top=atan2(floor+sizeNow*2.1-h,boom)-atan(.66*lens);
      const bottom=atan2(floor-h,boom)+atan(.59*lens);
      const tilt=clamp(feet-atan2(h,boom),aim-.25,aim+.09);
      const angle=clamp(tilt,top,bottom);
      cam.position.set(x+bx*boom,y+h,z+bz*boom);
      look.set(cam.position.x+dx*cos(angle),cam.position.y+sin(angle),cam.position.z+dz*cos(angle));
      cam.lookAt(look);cam.updateMatrixWorld();
      root.scale.setScalar(sizeNow);
      return;
    }
    const reach=smooth((boom-.29)/1.02);
    // Let deliberate sky/ground looks naturally pan past the figure.
    const lens=Math.tan(cam.fov*PI/360),feet=atan(.527*lens);
    const aim=clamp(pitch-(id==='eiffel' ? .155 : .116),-.99,1.15);
    const h=clamp(boom*Math.tan(clamp(feet-aim,-.3,.83)),max(.70,hi+.36),1.97);
    const tilt=clamp(feet-atan2(h,boom),aim-.25,aim+.09);
    let angle=pitch+(tilt-pitch)*reach;
    const depth=boom*reach;
    cam.position.set(x+bx*depth,y+1.65+(h-1.65)*reach,z+bz*depth);
    let modelScale=min(size,(boom+.1)*.134);
    {
      // At the edge you are still on solid ground, but the camera has run
      // out of room behind you. Move over the shoulder and look down at the
      // same traveler instead of switching to an empty first-person view.
      const close=1-smooth((depth-.96)/1.05);
      if(close>0){
        const eye=cam.position.y-y;
        modelScale+=(size*.82-modelScale)*close;
        const track=atan2(floor+modelScale*.84-eye,Math.max(.001,depth))+.17+pitch*.15;
        angle+=(clamp(track,-1.48,1.15)-angle)*close;
      }
    }
    look.set(cam.position.x+dx*cos(angle),cam.position.y+sin(angle),cam.position.z+dz*cos(angle));
    cam.lookAt(look);cam.updateMatrixWorld();
    root.scale.setScalar(modelScale);
  }
  return {root,walk,frame,stop,reset};
}
