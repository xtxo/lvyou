/* Shared terrain geometry is the source of truth for both ground and walking. */
import {createEntrances} from './doorways.js?v=trail1';
import {Vector3} from '../assets/three.module.min.js';
import {BASE_LAND,BASE_BRIDGES,BASE_POINTS,BASE_BOUNDS,insidePolygon,terrainHeight} from './base-landscape.js?v=trail1';
import {LANDMARKS as PAVILIONS} from './base-landmarks.js?v=harbor4';
const V=(x,y,z)=>new Vector3(x,y,z);
const groundV=(x,z)=>V(x,terrainHeight(x,z),z);
const gridStep=1.35;
const epsilon=1e-7;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const sq=(x,z)=>x*x+z*z;
export const BASE_LANDMARKS=PAVILIONS;
const signs={
  nanning:[-32.9,-10.9,5.0],yuanmingyuan:[31.7,-12.5,4.9],tianmen:[0,-50.4,8],
  song:[24.35,-35.8,5.9]
};
export function createBaseNetwork(landmarks={},sceneryObstacles=[]){
  const solids=Object.values(BASE_LAND);
  const spanEdges=[];
  for(const {points,width} of Object.values(BASE_BRIDGES)){
    for(let i=1;i<points.length;i++)spanEdges.push([points[i-1],points[i],width/2-.36]);
  }
  function along(x,z,[ax,az],[bx,bz]){
    const u=clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/((bx-ax)**2+(bz-az)**2||1),0,1);
    return [ax+(bx-ax)*u,az+(bz-az)*u];
  }
  const [xmin,xmax,zmin,zmax]=BASE_BOUNDS;
  const points=Object.entries(signs).map(([id,[lx,lz,h]])=>{
    const [x,z]=BASE_POINTS[id],point=groundV(lx,lz),end=groundV(x,z);
    const dir=end.clone().sub(point).normalize(),yaw=Math.atan2(-dir.x,-dir.z);
    return {id,point,end,dir,yaw,anchor:V(x,h,z)};
  });
  const doors=createEntrances({Vector3},points);
  // Solid jambs flank the open passage. Do not use a circular obstacle
  // across the centre of a doorway: it stops the avatar before crossing.
  const posts=doors.flatMap(d=>d.id==='tianmen'?[]:[-1,1].map(side=>{
    const p=d.end.clone().addScaledVector(d.side,side*(d.arcade?1.31:2.22));
    return [p.x,p.z,d.arcade?.37:.54];
  }));
  const hub=groundV(...BASE_POINTS.hub);
  const time=groundV(...BASE_POINTS.time);
  const timeLanding=groundV(BASE_POINTS.time[0]+.1,BASE_POINTS.time[1]+4.4);
  function surface(x,z){
    if(x<xmin-.8||x>xmax+.8||z<zmin-.8||z>zmax+.8)return false;
    for(const l of solids)if(insidePolygon(x,z,l)){
      let wall=Infinity;
      for(let i=0;i<l.length;i++){const p=along(x,z,l[i],l[(i+1)%l.length]);wall=Math.min(wall,sq(x-p[0],z-p[1]));}
      if(wall>.28*.28)return true;
    }
    for(const [a,b,w] of spanEdges){const p=along(x,z,a,b);if(sq(x-p[0],z-p[1])<w*w)return true;}
    return false;
  }
  function canWalk(x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z)||!surface(x,z))return false;
    if(landmarks.blocked?.(x,z,.22))return false;
    for(const p of sceneryObstacles)if(sq(x-p[0],z-p[1])<((p[2]||0)+.29)**2)return false;
    for(const [px,pz,r] of posts)if(sq(x-px,z-pz)<r*r)return false;
    // Preserve public approaches around old models and the Tianmen corridor.
    for(const p of points){
      if(['nanning','yuanmingyuan'].includes(p.id)&&sq(x-p.end.x,z-p.end.z)<(p.id==='nanning'?3.05:2.9)**2)return false;
      if(p.id==='tianmen'&&Math.abs(x)>1.05&&Math.abs(x)<4.9&&z<p.end.z+4.4&&z>p.end.z-4.1)return false;
    }
    return true;
  }
  const width=Math.ceil((xmax-xmin)/gridStep)+1,height=Math.ceil((zmax-zmin)/gridStep)+1,capacity=width*height;
  const gs=new Uint8Array(capacity), links=new Uint8Array(capacity*9), gx=i=>xmin+(i%width)*gridStep,gz=i=>zmin+Math.floor(i/width)*gridStep;
  for(let i=0;i<capacity;i++)if(canWalk(gx(i),gz(i)))gs[i]=1;
  function segment(a,b) {
    const dx=b.x-a.x,dz=b.z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.29));
    for(let i=1;i<=n;i++)if(!canWalk(a.x+dx*i/n,a.z+dz*i/n))return false;
    return true;
  }
  function closestSlot(x,z,visible=null){
    const cx=clamp(Math.round((x-xmin)/gridStep),0,width-1),cz=clamp(Math.round((z-zmin)/gridStep),0,height-1);
    let best=-1,distance=Infinity;
    for(let radius=1;radius<=9;radius++){
      for(let a=Math.max(0,cx-radius);a<=Math.min(width-1,cx+radius);a++){
        for(let b=Math.max(0,cz-radius);b<=Math.min(height-1,cz+radius);b++){
          if(radius>1&&Math.max(Math.abs(a-cx),Math.abs(b-cz))!==radius)continue;
          const j=a+b*width;if(!gs[j])continue;
          const d=sq(gx(j)-x,gz(j)-z);
          if(d<distance&&(!visible||segment(visible,groundV(gx(j),gz(j))))){best=j;distance=d;}
        }
      }
      if(best>=0&&distance<((radius-.55)*gridStep)**2)break;
    }
    return best;
  }
  function nearest(v){
    if(canWalk(v.x,v.z))return {point:groundV(v.x,v.z)};
    const i=closestSlot(v.x,v.z);
    return {point:i>=0?groundV(gx(i),gz(i)):hub.clone(),snapped:true};
  }
  // A* only runs for a deliberate walk request. It never cuts water, walls or railing corners.
  function itinerary(from,to){
    const a=nearest(from).point,b=nearest(to).point;
    if(segment(a,b))return [b];
    const first=closestSlot(a.x,a.z,a),last=closestSlot(b.x,b.z,b);
    if(first<0||last<0)return [];
    const s=new Float32Array(capacity);s.fill(Infinity);s[first]=0;
    const prev=new Int32Array(capacity);prev.fill(-1);
    const closed=new Uint8Array(capacity);
    const heap=[];
    const metric=i=>Math.hypot(gx(i)-gx(last),gz(i)-gz(last));
    function enqueue(v,f){
      let j=heap.length;heap.push([v,f]);
      while(j){const p=(j-1)>>1;if(heap[p][1]<=f)break;heap[j]=heap[p];j=p;}heap[j]=[v,f];
    }
    function pop(){
      const v=heap[0],last=heap.pop();if(!heap.length)return v[0];
      let j=0;
      for(;;){let x=j*2+1;if(x>=heap.length)break;if(x+1<heap.length&&heap[x+1][1]<heap[x][1])x++;if(heap[x][1]>=last[1])break;heap[j]=heap[x];j=x;}
      heap[j]=last;return v[0];
    }
    enqueue(first,metric(first));
    while(heap.length){
      const i=pop();if(closed[i])continue;closed[i]=1;if(i===last)break;
      const ix=i%width,iz=Math.floor(i/width);
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dz)continue;const x=ix+dx,z=iz+dz;if(x<0||z<0||x>=width||z>=height)continue;
        const j=z*width+x;if(!gs[j]||closed[j])continue;
        const k=(dx+1)+(dz+1)*3;
        let ok=links[i*9+k];
        if(!ok){ok=segment(groundV(gx(i),gz(i)),groundV(gx(j),gz(j)))?1:2;links[i*9+k]=links[j*9+(8-k)]=ok;}
        if(ok!==1)continue;
        const cost=s[i]+gridStep*(dx&&dz?Math.SQRT2:1);
        if(cost+epsilon<s[j]){s[j]=cost;prev[j]=i;enqueue(j,cost+metric(j));}
      }
    }
    if(!closed[last])return [];
    const steps=[b];for(let i=last;i>=0;i=prev[i])steps.unshift(groundV(gx(i),gz(i)));
    const short=[];let anchor=a;
    for(let i=0;i<steps.length;){
      let furthest=i;
      for(let j=i+1;j<steps.length;j++){if(!segment(anchor,steps[j]))break;furthest=j}
      const p=steps[furthest];if(anchor.distanceToSquared(p)>.015)short.push(p);
      anchor=p;i=furthest+1;
    }
    return short;
  }
  function step(from,wanted){
    if(segment(from,wanted))return wanted;
    const x=groundV(wanted.x,from.z),z=groundV(from.x,wanted.z);
    const a=segment(from,x),b=segment(from,z);
    if(a&&b)return Math.abs(wanted.x-from.x)>Math.abs(wanted.z-from.z)?x:z;
    if(a)return x;if(b)return z;return from;
  }
  const models={hub,doors,places:points,time,timeLanding,bounds:BASE_BOUNDS,land:BASE_LAND,bridges:BASE_BRIDGES,landmarks:PAVILIONS,
    canWalk,segment,nearest,itinerary,step,height:terrainHeight};
  return models;
}
