// Navigation follows actual playable geometry, rather than interpolating through
// market stalls or treating the big river as empty ground. Built on demand.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=(a,b,t)=>a+(b-a)*t;
const byPoint=(x,z)=>({x,z});

export function across(a,b,walk,step=.027){
  const n=Math.ceil(dist(a,b)/step);
  for(let i=0;i<=n;i++){
    const t=n?i/n:0;
    if(!walk(mix(a.x,b.x,t),mix(a.z,b.z,t)))return false;
  }
  return true;
}

export function walker(walk,bounds,junctions=[]){
  const {left,right,near,far}=bounds,step=.46;
  const cols=Math.ceil((right-left)/step)+1,rows=Math.ceil((far-near)/step)+1;
  const size=cols*rows;
  let open,points,graph;
  function viaJunctions(a,b){
    if(!junctions.length)return null;
    if(!graph){
      const lookup=new Map(junctions.map((v,i)=>[v.id,i]));
      graph=junctions.map(v=>(v.links||[]).flatMap(id=>{
        const key=lookup.get(id),to=junctions[key];
        return to&&across(v,to,walk,.021)?[[key,dist(v,to)]]:[];
      }));
    }
    const d=junctions.map(v=>across(a,v,walk,.021)?dist(a,v):Infinity),from=d.map(()=>-1);
    const done=new Uint8Array(junctions.length),approach=junctions.map(v=>across(v,b,walk,.021)?dist(v,b):Infinity);
    let near=-1,best=Infinity;
    for(;;){
      let slot=-1,win=Infinity;
      for(let i=0;i<d.length;i++)if(!done[i]&&d[i]<win){slot=i;win=d[i]}
      if(slot<0||win>=best)break;
      done[slot]=1;
      if(win+approach[slot]<best){best=win+approach[slot];near=slot}
      for(const [to,weight] of graph[slot])if(!done[to]&&win+weight<d[to]){d[to]=win+weight;from[to]=slot}
    }
    if(near<0)return null;
    const path=[byPoint(b.x,b.z)];
    for(let i=near;i>=0;i=from[i])path.push(byPoint(junctions[i].x,junctions[i].z));
    path.push(byPoint(a.x,a.z));
    return path.reverse().filter((v,i,p)=>!i||dist(v,p[i-1])>.0001);
  }
  function build(){
    if(open)return;
    points=Array.from({length:size},(_,i)=>byPoint(left+i%cols*step,near+Math.floor(i/cols)*step));
    open=points.map(p=>walk(p.x,p.z));
  }
  function candidates(anchor){
    const x=Math.round((anchor.x-left)/step),z=Math.round((anchor.z-near)/step),out=[];
    for(let oz=-4;oz<=4;oz++)for(let ox=-4;ox<=4;ox++){
      const gx=x+ox,gz=z+oz;
      if(gx<0||gx>=cols||gz<0||gz>=rows)continue;
      const key=gz*cols+gx,point=points[key];
      if(open[key]&&across(anchor,point,walk))out.push({key,d:dist(anchor,point)});
    }
    return out.sort((a,b)=>a.d-b.d).slice(0,8);
  }
  function find(a,b){
    if(!walk(a.x,a.z)||!walk(b.x,b.z))return null;
    if(across(a,b,walk))return [byPoint(a.x,a.z),byPoint(b.x,b.z)];
    const traced=viaJunctions(a,b);
    if(traced)return traced;
    build();
    const start=candidates(a),end=new Set(candidates(b).map(x=>x.key));
    if(!start.length||!end.size)return null;
    const available=new Set(),g=new Float32Array(size).fill(Infinity),links=new Int32Array(size).fill(-1);
    const f=new Float32Array(size).fill(Infinity),closed=new Uint8Array(size);
    for(const p of start){available.add(p.key);g[p.key]=p.d;f[p.key]=p.d+dist(points[p.key],b)}
    let last=-1;
    while(available.size){
      let cur=-1,min=Infinity;
      for(const k of available)if(f[k]<min){cur=k;min=f[k]}
      if(cur<0)break;
      available.delete(cur);closed[cur]=1;
      if(end.has(cur)){last=cur;break}
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        if(i===0&&j===0)continue;
        const xx=cur%cols+i,zz=Math.floor(cur/cols)+j;
        if(xx<0||xx>=cols||zz<0||zz>=rows)continue;
        const k=zz*cols+xx;
        if(!open[k]||closed[k]||!across(points[cur],points[k],walk,.026))continue;
        const next=g[cur]+dist(points[cur],points[k]);
        if(next>=g[k]-.0001)continue;
        g[k]=next;f[k]=next+dist(points[k],b);links[k]=cur;available.add(k);
      }
    }
    if(last<0)return null;
    const long=[byPoint(b.x,b.z)];
    for(let p=last;p>=0;p=links[p])long.push(points[p]);
    long.push(byPoint(a.x,a.z));long.reverse();
    const short=[long[0]];
    for(let i=0,j=2;j<=long.length;){
      if(j<long.length&&across(long[i],long[j],walk,.021)){j++;continue}
      const n=j-1;short.push(long[n]);i=n;j=n+2;
    }
    return short;
  }
  return {find};
}

export function travel(path){
  if(!path?.length)return null;
  const d=[0];
  for(let i=1;i<path.length;i++)d.push(d[i-1]+dist(path[i-1],path[i]));
  return {path,d,length:d.at(-1),at:0};
}

export function sampleTravel(p,offset){
  const t=Math.max(0,Math.min(offset,p.length));
  let k=p.d.findIndex(d=>d>=t);
  if(k<=0)k=1;
  const a=p.path[k-1],b=p.path[k],v=Math.max(.0001,p.d[k]-p.d[k-1]);
  const u=(t-p.d[k-1])/v;
  return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),yaw:Math.atan2(a.x-b.x,a.z-b.z)};
}
