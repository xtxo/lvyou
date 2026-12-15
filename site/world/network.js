// The dock layout is the single source of truth for the art, walkable surfaces
// and path finding. Coordinates refer to the water plane (X,Z), north = -Z.
import {Vector3,MathUtils} from '../assets/three.module.min.js';
const point=(x,z)=>new Vector3(x,0,z);
export function createNetwork(){
  const nodes={},edges=[],places=[],piazzas=[];
  function pier(id,x,z,radius){
    const n={id,pos:point(x,z),radius,links:[]};
    nodes[id]=n;
    if(radius)piazzas.push(n);
    return n;
  }
  function bridge(a,b,destination=null){
    const dir=b.pos.clone().sub(a.pos).normalize();
    const length=b.pos.distanceTo(a.pos);
    const path={a,b,length,dir,normal:point(-dir.z,dir.x),yaw:Math.atan2(-dir.x,-dir.z),destination};
    a.links.push({to:b,length,dir});
    b.links.push({to:a,length,dir:dir.clone().negate()});
    edges.push(path);
  }
  const origin=pier('hub',0,6,5.57);
  const junction=pier('junction',0,-15,3.5);
  bridge(origin,junction);
  for(const side of [-1,1]){
    const first=pier(side<0?'west':'east',side*17,-11,2.97);
    const bend=pier(side<0?'willow':'lantern',side*9,-20,2.94);
    bridge(origin,first);bridge(first,bend);bridge(bend,junction);
  }
  function site(id,from,x,z,landing,labelHeight,limit){
    const start=nodes[from],end=point(x,z);
    const dir=end.clone().sub(start.pos).normalize();
    const p={
      id,end,dir,landing,yaw:Math.atan2(-dir.x,-dir.z),
      anchor:new Vector3(x,labelHeight,z),
      point:end.clone().addScaledVector(dir,-landing)
    };
    const last=end.clone().addScaledVector(dir,limit);
    bridge(start,pier(id,last.x,last.z,0),p);places.push(p);
  }
  site('nanning','west',-24.5,-18.5,5.65,5.4,-4.98);
  site('tianmen','junction',0,-30,3.16,8.1,3.63);
  site('song','lantern',13,-31,3.15,6.15,-.65);
  site('yuanmingyuan','east',24.5,-18.5,5.65,5.05,-4.98);

  // The result is on one of the plazas or planks, never the open sea.
  function nearest(v){
    let best,dist=Infinity;
    function consider(p,edge,node){
      const d=p.distanceToSquared(v);
      if(d<dist){best={point:p,edge,node};dist=d}
    }
    for(const n of piazzas){
      const delta=point(v.x-n.pos.x,v.z-n.pos.z);
      const limit=n.radius-(n===origin?.85:.43);
      if(delta.length()<=limit)return {point:point(v.x,v.z),node:n};
      consider(delta.setLength(limit).add(n.pos),null,n);
    }
    for(const e of edges){
      const delta=v.clone().sub(e.a.pos);
      const along=MathUtils.clamp(delta.dot(e.dir),0,e.length);
      const half=e.b.id==='tianmen'&&along>e.length-5.78?.87:1.14;
      const cross=MathUtils.clamp(delta.dot(e.normal),-half,half);
      consider(e.a.pos.clone().addScaledVector(e.dir,along).addScaledVector(e.normal,cross),e);
    }
    return best;
  }
  // Tiny weighted graph (10 nodes). Each tap is routed from the visitor's
  // exact position, so crossing to the opposite loop never shortcuts the sea.
  function itinerary(start,end){
    const a=nearest(start),b=nearest(end);
    if((a.node&&a.node===b.node)||(a.edge&&a.edge===b.edge))return [b.point];
    const ends=r=>r.edge?[r.edge.a,r.edge.b]:[r.node];
    const costs=new Map(),prev=new Map(),pool=new Set(Object.values(nodes));
    for(const n of ends(a))costs.set(n,n.pos.distanceTo(a.point));
    while(pool.size){
      let first=null,low=Infinity;
      for(const n of pool)if(costs.get(n)<low){first=n;low=costs.get(n)}
      if(!first)break;
      pool.delete(first);
      for(const {to,length} of first.links){
        if(low+length<(costs.get(to)??Infinity)){prev.set(to,first);costs.set(to,low+length)}
      }
    }
    const total=n=>costs.get(n)+n.pos.distanceTo(b.point);
    let n=ends(b).sort((p,q)=>total(p)-total(q))[0];
    const steps=[b.point];
    while(n){if(steps[0].distanceTo(n.pos)>.02)steps.unshift(n.pos);n=prev.get(n)}
    if(steps.length>1&&steps[0].distanceTo(a.point)<.03)steps.shift();
    return steps;
  }
  return {hub:origin.pos,piazzas,places,edges,nearest,itinerary};
}
