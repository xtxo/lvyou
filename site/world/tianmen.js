// 云上天门 · an imagined mountain pass, sculpted in local coordinates.
// North is -Z. The plank trail runs through the opening at walk height.
export function createTianmen(T) {
  const root = new T.Group();
  root.name = '云上天门';
  let seed = 22676;
  const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  const P=[], C=[], TAU=2*Math.PI, V=(...a)=>new T.Vector3(...a);
  const tint=(hex,k=1)=>new T.Color(hex).multiplyScalar(k);
  function tri(a,b,c,col) {
    P.push(...a,...b,...c);
    for(let i=0;i<3;i++) C.push(col.r,col.g,col.b);
  }
  function quad(a,b,c,d,col) {tri(a,b,c,col); tri(a,c,d,col)}
  function strip(r,s,col,variation=.03) {
    r.forEach((a,i)=>{
      const j=(i+1)%r.length;
      quad(a,r[j],s[j],s[i],tint(col,1+(rand()-.5)*variation));
    });
  }
  function cap(p,col) {for(let i=2;i<p.length;i++)tri(p[0],p[i-1],p[i],tint(col))}
  function ring(x,y,z,w,d,n=8,rot=0) {
    return Array.from({length:n},(_,i)=>[x+Math.cos(rot+i*TAU/n)*w,y,z+Math.sin(rot+i*TAU/n)*d]);
  }
  function stump(x,y,z,w,h,d,ratio,col,n=7,rot=0) {
    const a=ring(x,y,z,w,d,n,rot), b=ring(x,y+h,z,w*ratio,d*ratio,n,rot);
    strip(a,b,col,.13);cap(a,col);cap(b,col);
  }
  function box(x,y,z,w,h,d,col){
    const a=[[x-w*.5,y,z-d*.5],[x+w*.5,y,z-d*.5],[x+w*.5,y,z+d*.5],[x-w*.5,y,z+d*.5]];
    const b=a.map(([u,v,w])=>[u,v+h,w]);
    strip(a,b,col);cap(a,col);cap(b,col);
  }
  const stone=0x557575, dark=0x335461, grass=0x82ad52, pine=0x186155;
  const red=0xce4228, beam=0x924132, gold=0xffbd56;
  function tree(x,y,z,h,amber=false){
    const a=rand()*TAU;
    stump(x,y,z,.052*h,h*.80,.052*h,.55,0x6a4736,5,a);
    const green=amber?[0xda5c22,0xef8b31,0xfabe42]:[0x15564b,0x288262,0x59a45c];
    for(let i=0;i<3;i++){
      const w=h*(.36-i*.075);
      stump(x+.045*h*Math.sin(a+i),y+h*(.31+i*.2),z,w,h*.345,w*.83,.18,green[i],6,a+.6*i);
    }
  }

  // A single tunneled ridge, not a billboard: rough hewn facets wrap around
  // the vault so the opening also reads from the reverse and above.
  const inner=[[-1.76,-.2],[-1.57,1.2],[-1.72,2.65],[-1.34,3.91],[-1.06,4.65],[-.52,5.12],
    [.17,5.32],[.82,4.95],[1.23,4.56],[1.4,3.83],[1.68,3.47],[1.64,2.55],[1.83,1.4],[1.95,-.2]];
  const outer=[[-4.6,-.2],[-4.37,2.1],[-4.19,4.06],[-3.42,5.83],[-2.52,6.18],[-1.99,6.64],
    [-.48,6.95],[.66,6.85],[1.53,6.59],[2.21,6.14],[2.89,5.92],[3.62,5.26],[4.1,3.24],[4.55,-.2]];
  const center=-1.85;
  function section(i){
    const [x,y]=inner[i], [u,v]=outer[i], ri=rand()*.2, ro=rand()*.36;
    const q=(t,z)=>[x+(u-x)*t,y+(v-y)*t,center+z];
    return [q(0,-.7-ri),q(0,.51+ri),q(.09,.84+ri),q(.30,1.07+ro),
      q(.75,1.24+ri),q(.94,.98+ro),q(1,.68),q(1,-.75),q(.78,-1.37),q(.25,-1.31),q(.08,-1.18)];
  }
  let prev=section(0);
  const shades=[0x284451,0x3d6065,0x5d8180,0x79908a,0x7c9488,0x90a389,stone,stone,0x6e8684,stone,dark];
  for(let i=1;i<inner.length;i++){
    const next=section(i);
    for(let j=0;j<prev.length;j++){
      const k=(j+1)%prev.length;
      const moss=(i>2&&i<12&&j>=5&&j<=7);
      const col=tint(moss?(j===6?grass:0x548955):shades[j],.88+.24*rand());
      quad(prev[j],prev[k],next[k],next[j],col);
    }
    prev=next;
  }
  function crag(x,z,w,d,h,top=grass,base=stone,foot=-.18) {
    const n=8, r=rand(), drift=w*(rand()-.5)*.41;
    const outline=ring(0,0,0,w,d,n,r).map(([u,_,v])=>[u*(.88+rand()*.2),v*(.9+rand()*.17)]);
    let old;
    for(const [t,scale,col] of [[0,1.12,base],[.27,1,base],[.73,.88,base],[.94,.83,base],[.985,.76,0x4c8055],[1,.63,top]]){
      const ring=outline.map(([u,v])=>[x+drift*t+u*scale*(.93+.12*rand()),foot+(h-foot)*t,z+v*scale]);
      if(old)strip(old,ring,col,.32);
      old=ring;
    }
    cap(old,top);
  }
  const pinnacles=[
    [-6.79,-4.48,.93,.97,4.08],[-5.2,-4.81,1.12,1.01,5.45],[-4.35,-4.07,.75,1.09,4.23],
    [3.76,-4.74,1.07,.84,4.58],[5.57,-4.82,1.12,1.22,6.03],[6.92,-4.08,.8,.9,4.97],
    [-6.31,-1.57,1.19,1.21,2.4],[-5.01,-2.14,1.48,1.22,3.52],[-3.82,-1.78,.83,1.04,5.54],
    [3.27,-1.91,1.18,1.4,5.42],[4.2,-1.37,.98,1.05,4.18],[5.65,-1.49,1.39,1.58,2.75],
    [6.77,-1.65,.93,1.2,2.03],[-4.1,-.35,.96,.81,2.43],[-3.01,-.48,.82,.68,3.92],
    [-2.45,-.37,.45,.59,2.6],[2.54,-.48,.49,.8,3.51],[3.11,-.32,.68,.79,2.15],
    [-5.32,.09,1.28,1.12,.84],[-3.74,.33,.94,.91,1.16],[4.79,.45,1.61,1.13,.85],
    [6.04,.42,1,1,.62],[2.74,.36,.54,.7,.58],[-2.58,.29,.64,.79,.52]
  ];
  pinnacles.forEach(([x,z,w,d,h],i)=>{
    crag(x,z,w,d,h,i<6?0x79aa80:grass,i<6?0x6b8f90:tint(stone,.76+rand()*.36));
    if(i!==11 && i!==20) tree(x,h-.06,z,.45+rand()*.69,i%5===3);
    if(w>1&&i!==11)tree(x-w*.36,h-.09,z+.19,.55+rand()*.4);
  });
  for(const [x,h,s] of [[-2.86,6.02,.65],[-2.45,6.15,1.02],[-1.36,6.72,.55],[-.58,6.87,.84],[.45,6.76,.63],[.97,6.68,.49],[1.65,6.4,.83],[2.29,6.02,.67]])
    tree(x,h,-2.04+rand()*.49,s,x===.97);
  // Chinese lookout with swept roof corners and warm lanterns.
  function pavilion(x,y,z){
    stump(x,y-.11,z,1.09,.18,1.09,.93,0xbcaa81,6);
    const corners=ring(x,y,z,.7,.7,6);
    for(const [a,_,b] of corners){
      stump(a,y,b,.054,.98,.054,.89,red,6);
      stump(a,y+.78,b,.088,.11,.088,1,gold,6);
    }
    for(const [scale,base] of [[1,.97],[.65,1.45]]){
      const eave=ring(x,y+base,z,1.22*scale,1.22*scale,6);
      const layers=[];
      eave.forEach(([a,b,c],i)=>{
        let [u,v,w]=eave[(i+1)%6];
        layers.push([a,b+.15*scale,c],[(u+a)/2,b,(w+c)/2]);
      });
      const contract=(f,h,s=0)=>layers.map(([a,b,c])=>[x+f*(a-x),y+base+h+(b-y-base)*s,z+f*(c-z)]);
      const lower=contract(.95,-.09,1), shoulder=contract(.54,.16,.12), tip=contract(.27,.47);
      cap(lower,beam);strip(lower,layers,gold);strip(layers,shoulder,0x245864);
      strip(shoulder,tip,0x256b73);cap(tip,0x27596b);
    }
    stump(x,y+1.91,z,.12,.36,.12,.08,gold,6);
    for(const dx of [-.83,.83])stump(x+dx,y+.62,z+.56,.113,.24,.113,.96,0xff5726,7);
  }
  pavilion(5.63,2.75,-1.49);
  for(let i=0;i<30;i++){
    const x=(rand()>.5?1:-1)*(1.93+rand()*5.3);
    const z=.45+rand()*.93, w=.15+rand()*.32;
    stump(x,-.08,z,w,.16+rand()*.31,w*.81,.57,i%6===2?0xf69630:0x76a54a,6);
  }

  // Walkable, level causeway and landing. All the handrails sit outside
  // the 2.3-unit lane; the foreground is open for free movement.
  for(let i=0;i<33;i++) {
    const z=3.75-i*.259;
    box(0,.008,z,i<8?3.92:2.46,.035,.246,tint(0xd79b59,.88+.19*rand()));
  }
  for(const side of [-1,1]){
    for(const [x,z,length,num] of [[1.22,-4.5,6.27,7],[1.92,1.79,2.02,2]]) {
      for(let i=0;i<=num;i++){
        const u=side*x,v=z+i*length/num;
        box(u,0,v,.081,.49,.081,beam);
        box(u,.49,v,.113,.061,.113,gold);
        if(i===num&&x>1.5 || i===4){
          stump(u,.54,v,.044,.45,.044,1,beam,6);
          stump(u,.91,v,.108,.24,.108,1,0xffb642,6);
          stump(u,1.15,v,.17,.11,.17,.23,0x375d5a,6);
        }
      }
      box(x*side,.365,z+length/2,.083,.074,length,red);
      box(x*side,.14,z+length/2,.055,.053,length,beam);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh);
  return root;
}
