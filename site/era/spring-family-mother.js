// The person in the existing left chair is individually sculpted geometry.
// Local X is her left/right, +Z faces the cutting board; units are metres.
export function makeMother(T,scene){
  const frame=new T.Group();frame.name='堂屋 · 妈妈';
  frame.position.set(-4.04,0,-3.213);frame.rotation.y=1.459;
  scene.add(frame);
  let seed=20000204;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ru=(a,b)=>a+(b-a)*rnd(), tau=2*Math.PI,V=(...a)=>new T.Vector3(...a);
  const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.83,...opts});
  function canvas(w,h=w){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function texture(c,col=true,repeat=false){
    const m=new T.CanvasTexture(c);m.colorSpace=col?T.SRGBColorSpace:T.NoColorSpace;
    if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping;
    m.anisotropy=4;return m;
  }
  function cotton(){
    const c=canvas(512),g=c.getContext('2d'),im=g.createImageData(512,512);
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const v=(rnd()-.5)*11+Math.sin(x*.91)*2.4+Math.sin(y*2.2)*1.9+Math.sin((x+y)*.051)*2.3;
      const k=(y*512+x)*4;im.data[k]=76+v;im.data[k+1]=49+v*.88;im.data[k+2]=48+v*.9;im.data[k+3]=255;
    }
    g.putImageData(im,0,0);
    for(let i=0;i<13;i++)for(let j=0;j<11;j++){
      const x=(j+.5+(i%2)*.23)*512/11,y=(i+.5)*512/13,r=ru(3.5,8.4),a=ru(0,tau);
      g.save();g.translate(x,y);g.rotate(a);
      g.fillStyle='#817d60';
      g.beginPath();g.ellipse(-r*.66,r*.64,r*.77,r*.23,-.48,0,tau);g.fill();
      g.beginPath();g.ellipse(r*.81,.15*r,r*.60,r*.25,-.71,0,tau);g.fill();
      for(let k=0;k<5;k++){
        const a2=k*tau/5;
        g.fillStyle=k%2?'#9b756d':'#896462';g.beginPath();
        g.ellipse(Math.cos(a2)*r*.42,Math.sin(a2)*r*.41,r*.49,r*.24,a2,0,tau);g.fill();
      }
      g.fillStyle='#a58b74';g.beginPath();g.arc(0,0,r*.22,0,tau);g.fill();
      g.restore();
    }
    for(let i=0;i<512;i+=45){
      g.strokeStyle='rgba(37,27,25,.30)';g.lineWidth=1.2;g.beginPath();g.moveTo(i,0);
      for(let j=1;j<=45;j++)g.lineTo(i+Math.sin(j*.56)*1.3,j*12);
      g.stroke();
    }
    return {paint:texture(c,true,true),bump:texture(c,false,true)};
  }
  const fabric=cotton();
  const coat=mat('#d7c9bf',{map:fabric.paint,bumpMap:fabric.bump,bumpScale:.0085,roughness:.94});
  const binding=mat('#4c3635',{roughness:.94});
  const lining=mat('#5d4b41');
  const pants=mat('#343331',{roughness:.95});
  const shoes=mat('#292723',{roughness:.86});
  const skinNoise=canvas(128),sg=skinNoise.getContext('2d');
  const sim=sg.createImageData(128,128);
  for(let i=0;i<sim.data.length;i+=4){
    const v=ru(124,150);
    sim.data[i]=sim.data[i+1]=sim.data[i+2]=v;sim.data[i+3]=255;
  }
  sg.putImageData(sim,0,0);
  const pores=texture(skinNoise,false,true);
  const skin=mat('#9a755e',{roughness:.79,bumpMap:pores,bumpScale:.0012,vertexColors:true});
  const hand=mat('#a58169',{roughness:.82,bumpMap:pores,bumpScale:.0019});
  const nailMat=mat('#b99782',{roughness:.65});
  const softPink=mat('#896855',{roughness:.78});
  const shadowPink=mat('#534037');
  const lip=mat('#785548',{roughness:.84});
  const pupil=mat('#38342b');
  const lid=mat('#95715e');
  const whiteEye=mat('#968b7d');
  const brow=mat('#342c28');
  const dough=mat('#d6c4a0',{roughness:.89,bumpMap:pores,bumpScale:.007});
  const hair=mat('#37312e',{roughness:.63,vertexColors:true});
  const hairline=mat('#4c4039',{roughness:.84});
  const darkHair=mat('#2f2927',{roughness:.65});
  const brass=mat('#74614c',{metalness:.4,roughness:.60});
  const orb=new T.SphereGeometry(1,16,11);
  const detail=new T.SphereGeometry(1,10,7);
  function place(g,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,parent=frame){
    const q=new T.Mesh(g,m);q.position.set(x,y,z);q.scale.set(sx,sy,sz);q.rotation.set(rx,ry,rz,'YXZ');parent.add(q);return q;
  }
  function bean(m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,parent=frame,g=orb){
    return place(g,m,x,y,z,sx,sy,sz,rx,ry,rz,parent);
  }
  function group(x,y,z,parent=frame){
    const q=new T.Group();q.position.set(x,y,z);parent.add(q);return q;
  }
  function loft(rows,N=24,wrinkle=0,paint,steps=5){
    // Catmull-Rom interpolation on the sculpted y/width/depth landmarks.
    const curves=[],cols=rows[0].length,arr=[],uv=[],ix=[],colors=[];
    for(let j=0;j<cols;j+=2){
      const ps=rows.map(a=>V(a[j],a[j+1]||0,0));
      curves.push(new T.CatmullRomCurve3(ps,false,'catmullrom',.44));
    }
    const L=(rows.length-1)*steps;
    for(let i=0;i<=L;i++){
      const p=curves.map(c=>c.getPoint(i/L));const [y,w]=p[0].toArray();
      const [front,back]=p[1].toArray(),[cz,cx]=p[2].toArray();
      for(let j=0;j<=N;j++){
        const a=j/N*tau,sy=Math.cos(a),sx=Math.sin(a);
        const fold=wrinkle*Math.sin(i*.489+a*5)*Math.sin(a*2+i*.88)
          +wrinkle*.27*Math.cos(i*.914+a*14);
        const z=cz+sy*(Math.max(.0008,sy>=0?front:back)+fold),x=cx+sx*(Math.max(.0007,w)+fold);
        arr.push(x,y,z);uv.push(j/N,i/L);
        if(paint)colors.push(...paint(x,y,z,sy,i/L).toArray());
      }
    }
    for(let i=0;i<L;i++)for(let j=0;j<N;j++){
      const a=i*(N+1)+j,b=a+N+1;ix.push(a,a+1,b,b,a+1,b+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(paint)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(ix);g.computeVertexNormals();return g;
  }
  function pathTube(p,r,m,parent=frame,n=12,rad=7){
    const curve=new T.CatmullRomCurve3(p.map(a=>V(...a)));
    return place(new T.TubeGeometry(curve,n,r,rad,false),m,0,0,0,1,1,1,0,0,0,parent);
  }
  // Seated trousers taper towards cloth shoes. Thigh and calf coordinates
  // follow a bent leg around the tabletop, visible from below.
  const up=V(0,1,0),ref=V(1,0,0);
  function wand(N,L){
    const g=new T.BufferGeometry(),P=new Float32Array((L+1)*(N+1)*3),U=[],I=[];
    g.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));
    for(let i=0;i<=L;i++)for(let j=0;j<=N;j++)U.push(j/N,i/L);
    for(let i=0;i<L;i++)for(let j=0;j<N;j++){
      const a=i*(N+1)+j,b=a+N+1;I.push(a,a+1,b,b,a+1,b+1);
    }g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
    return {g,N,L};
  }
  function fit(s,p,r,w){
    const {g,N,L}=s,pa=g.attributes.position;
    const curve=new T.CatmullRomCurve3(p.map(a=>V(...a)),false,'catmullrom',.45);
    for(let i=0;i<=L;i++){
      const k=i/L,pos=curve.getPoint(k),tg=curve.getTangent(k);
      const A=ref.clone().addScaledVector(tg,-ref.dot(tg)).normalize();
      const B=V().crossVectors(tg,A).normalize();
      const q=k*(r.length-1), j=Math.min(r.length-2,Math.floor(q));
      const h=T.MathUtils.lerp(r[j],r[j+1],q-j);
      for(let a=0;a<=N;a++){
        const rad=a/N*tau,fold=w*h*Math.sin(k*36+rad*4)*Math.sin(rad*2+k*23);
        const m=pos.clone().addScaledVector(A,(h+fold)*Math.cos(rad))
          .addScaledVector(B,(h*.89+fold)*Math.sin(rad));
        pa.setXYZ(i*(N+1)+a,m.x,m.y,m.z);
      }
    }
    pa.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  for(const s of [-1,1]){
    const leg=wand(18,25);
    fit(leg,[[s*.104,.734,-.055],[s*.112,.731,.119],[s*.13,.692,.306],
      [s*.134,.613,.35],[s*.135,.449,.316],[s*.136,.278,.298]],
      [.096,.119,.109,.089,.065,.054],.13);
    place(leg.g,pants,0,0,0);
    bean(shoes,s*.139,.238,.355,.066,.057,.136,.022,s*.12);
    bean(shoes,s*.139,.194,.364,.069,.015,.135,0,s*.12);
  }
  // The coat deforms slightly with her forward posture; a side placket,
  // piping and collar stay with the torso rather than painted on the skin.
  const torso=loft([
    [.708,.132,.091,.097,.025,0],
    [.747,.184,.109,.124,.026,0],
    [.866,.179,.108,.107,.031,0],
    [.991,.157,.105,.099,.052,0],
    [1.127,.173,.117,.115,.082,0],
    [1.243,.194,.119,.117,.123,0],
    [1.327,.202,.100,.095,.149,0],
    [1.377,.160,.080,.075,.155,0],
    [1.401,.078,.061,.049,.171,0],
    [1.414,.050,.035,.035,.173,0]
  ],42,.0038,null,5);
  place(torso,coat,0,0,0);
  pathTube([[.004,.754,.137],[.001,.954,.155],[-.013,1.126,.202],[-.024,1.269,.234],[-.027,1.349,.244]],.0062,binding);
  pathTube([[-.08,1.389,.179],[-.059,1.406,.221],[.002,1.409,.243],[.055,1.410,.217],[.080,1.389,.177]],.014,binding);
  pathTube([[-.065,1.377,.235],[-.091,1.334,.229],[-.115,1.297,.207]],.007,lining);
  pathTube([[.055,1.383,.234],[.078,1.346,.23],[.097,1.31,.215]],.007,lining);
  for(let j=0;j<4;j++)bean(brass,-.022,.969+.106*j,.158+.025*j,.006,.007,.005,0,0,0,frame,detail);
  // Narrow neck and a head sculpted from anatomical cross sections: jaw,
  // cheeks, cranium and an asymmetrical hairline, at normal adult scale.
  const skinBase=new T.Color('#fff7ee'),pink=new T.Color('#c68f84');
  const head=group(.006,1.413,.18);
  const feature=group(0,.045,.017,head);
  head.rotation.set(.146,.025,.046,'YXZ');
  const sculpt = (x,y,z,f,k)=>{
    const c=skinBase.clone();
    const a=Math.exp(-((Math.abs(x)-.047)**2/.00045+(y-.089)**2/.00063))*Math.max(0,f);
    return c.lerp(pink,a*.29).multiplyScalar(.965+rnd()*.071);
  };
  const neck=loft([
    [-.048,.046,.043,.037,0,0],[-.018,.043,.041,.043,-.001,0],
    [.034,.042,.052,.043,.003,0],[.061,.047,.060,.043,.008,0]
  ],28,0,sculpt);
  place(neck,skin,0,0,0,1,1,1,0,0,0,head);
  const skull=loft([
    [.017,.003,.007,.005,.036,.003],
    [.021,.027,.029,.030,.029,.000],
    [.035,.045,.036,.046,.021,0],
    [.056,.058,.046,.062,.014,.001],
    [.082,.072,.055,.079,.011,.001],
    [.108,.077,.062,.084,.008,0],
    [.130,.075,.063,.086,.004,-.001],
    [.151,.071,.059,.086,.001,-.001],
    [.175,.063,.052,.080,-.002,-.002],
    [.194,.041,.040,.061,-.004,-.001],
    [.205,.003,.005,.007,-.012,0]
  ],44,.00045,sculpt,4);
  place(skull,skin,0,0,0,1,1,1,0,0,0,feature);
  const faceTone=mat('#98745f',{roughness:.8,bumpMap:pores,bumpScale:.0011});
  // Nose silhouette and recessed nostrils. Eyes are small dark insets, not
  // foreground spheres; from the low camera only shallow pale sclera is visible.
  bean(faceTone,.001,.106,.072,.010,.025,.014,-.24,0,0,feature);
  bean(faceTone,.002,.087,.082,.013,.010,.011,-.06,0,0,feature);
  for(const s of [-1,1]){
    bean(faceTone,s*.010,.085,.075,.0079,.0073,.010,0,0,s*.075,feature,detail);
    bean(shadowPink,s*.009,.0809,.082,.0039,.0018,.003,0,0,s*.15,feature,detail);
    bean(faceTone,s*.073,.094,.001,.009,.019,.012,0,s*.13,-s*.11,feature);
    bean(softPink,s*.078,.092,.008,.0037,.011,.006,0,s*.09,-s*.10,feature,detail);
    const p=s*.034;
    bean(lid,p,.1136,.0619,.016,.0060,.0064,-.11,s*.23,s*-.092,feature);
    bean(whiteEye,p,.1122,.0668,.0118,.0022,.0032,-.18,s*.20,s*-.064,feature);
    bean(pupil,p-.001,.1122,.0687,.0033,.0024,.0014,0,s*.15,0,feature,detail);
    pathTube([[p-.012,.113,.066],[p-.004,.1161,.0705],[p+.008,.1144,.0685],[p+.013,.1126,.0658]],.00094,shadowPink,feature,8,4);
    pathTube([[p-.013,.129,.065],[p-.002,.1336,.069],[p+.008,.1317,.066],[p+.016,.128,.060]],.00179,brow,feature,10,5);
    // A couple of subtle strands near her temple, away from the eyes.
    bean(darkHair,s*.069,.130,-.013,.010,.020,.030,0,s*.07,-s*.12,feature);
  }
  pathTube([[-.017,.060,.059],[-.009,.061,.064],[.003,.0607,.067],[.012,.0601,.065],[.018,.059,.059]],.0022,lip,feature,14,6);
  bean(lip,.001,.0573,.064,.013,.0021,.003,-.06,0,0,feature,detail);
  bean(faceTone,0,.043,.056,.020,.010,.009,-.08,0,0,feature);
  function scalp(){
    const g=new T.BufferGeometry(),p=[],u=[],ix=[],cs=[],N=58,L=30;
    for(let i=0;i<=L;i++){
      let v=i/L;
      for(let j=0;j<=N;j++){
        const a=j/N*tau,ca=Math.cos(a),sa=Math.sin(a);
        const hairline=(ca>0?1.29-.249*ca+.048*Math.sin(a*2):1.93-.224*ca)+.07*Math.exp(-30*(sa+.41)**2)*Math.max(0,ca);
        const b=.012+v*hairline,wig=.0009*Math.sin(65*a+4*b)+.0017*Math.sin(22*a+6*b);
        p.push((.081+wig)*sa*Math.sin(b)-.0018,.138+(.081+.65*wig)*Math.cos(b),-.010+(.089+wig)*ca*Math.sin(b));
        u.push(j/N,v);
        const col=.77+.15*Math.sin(26*a+b*4)+.071*Math.sin(a*49+b*7)+ru(-.025,.025);
        cs.push(col,col*.977,col*.949);
      }
    }
    for(let i=0;i<L;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;ix.push(a,b,a+1,b,b+1,a+1)}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  place(scalp(),hair,0,0,0,1,1,1,0,0,0,feature);
  bean(darkHair,.002,.108,-.090,.049,.035,.041,.26,0,.16,feature);
  bean(darkHair,.004,.089,-.117,.039,.035,.039,.19,0,.19,feature);
  for(let j=0;j<8;j++){
    const x=ru(-.035,.009),z=ru(-.120,-.113),yy=ru(.081,.12);
    pathTube([[x-.002,yy-.015,z],[x+.002,yy-.002,z-.009],[x+.016,yy+.012,z-.005]],.00079,hairline,feature,8,4);
  }
  // Two small, smooth hand rigs; the fingers curl towards a dough crescent, so
  // only short sections of each phalanx are visible above the tabletop.
  function makeHand(sign){
    const mesh=group(0,0,0);
    bean(hand,0,.018,.036,.035,.015,.047,-.105,0,-sign*.038,mesh);
    bean(hand,.0006,.021,.008,.026,.011,.030,0,0,0,mesh);
    for(let j=0;j<4;j++){
      const x=sign*(-.024+j*.014),ln=[.070,.078,.075,.062][j],d=[.0082,.0086,.0083,.0073][j],z=.050+(j===0?-.006:0);
      const q=[
        [x,.017,z],[x,.023,z+.16*ln],
        [x+sign*.003,.020,z+.38*ln],
        [x+sign*.005,.006,z+.57*ln],
        [x+sign*.008,-.003,z+.59*ln]
      ];
      pathTube(q,d,hand,mesh,10,8);
      bean(hand,q[4][0],q[4][1],q[4][2],d*.97,d*.92,d,0,0,0,mesh,detail);
      bean(nailMat,q[4][0],q[4][1]+d*.57,q[4][2]+.001,d*.51,.0024,d*.84,-.19,0,0,mesh,detail);
    }
    pathTube([[-sign*.024,.022,.037],[-sign*.044,.029,.057],[-sign*.044,.025,.076],[-sign*.033,.015,.084]],.0097,hand,mesh,12,8);
    bean(hand,-sign*.033,.016,.084,.009,.010,.011,0,0,0,mesh,detail);
    return mesh;
  }
  const hands=[makeHand(-1),makeHand(1)];
  const arm=[wand(18,27),wand(18,27)];
  for(const a of arm)place(a.g,coat,0,0,0).frustumCulled=false;
  const cuff=[wand(16,7),wand(16,7)];
  for(const c of cuff)place(c.g,binding,0,0,0).frustumCulled=false;
  const shaped=loft([
    [0,.029,.027,.022,0,0],[.011,.038,.037,.026,0,0],
    [.023,.037,.022,.016,.009,0],[.039,.029,.007,.006,.014,0]
  ],26,.0016,null,4);
  const doughHeld=place(shaped,dough,0,0,0,1,1,1,0,0,0);
  let last=-1,action=-100;
  function pose(t,still){
    const a=still?0:.5+.5*Math.sin(t*1.33), b=still?0:Math.sin(t*.89+.81),age=t-action;
    const act=age>0&&age<1.45?Math.sin(Math.PI*age/1.45)**2:0;
    const drift=.008*a+.003*b,lift=.006*b+.024*act;
    head.rotation.x=.28+.039*a+.037*act;
    head.rotation.z=.038+.029*b;
    // Original origin requires every elbow to stay above or beside the table
    // edge and the hands match the rounded dough. No skeleton dependencies.
    for(let i=0;i<2;i++){
      const s=i*2-1,ext=i===0?.026:0,wx=s*(.073+.019*a-.016*act)+.049,wy=1.142+lift+(i===0?.013:0),wz=.658+drift+ext;
      const elbow=[s*(.211+(i===0?.007:.016)),1.107+(i===0?.014:0)+lift*.47,.360+ext+drift];
      fit(arm[i],[[s*.160,1.321,.151],[s*.207,1.271,.186],
        [s*.235,1.119,.264+ext],elbow,[s*.154+.035,1.123+lift*.8,.526+ext+drift],[wx,wy,wz]],
        [.077,.080,.067,.056,.047,.031],.085);
      fit(cuff[i],[[wx+s*.016,wy-.012,wz-.028],[wx+s*.007,wy-.006,wz-.010],[wx,wy,wz+.003]],
        [.033,.034,.029],.025);
      const h=hands[i];
      h.position.set(wx,wy,wz);h.rotation.set(-.41+.13*a,s*-.56+s*.17*act,s*.06,'YXZ');
    }
    doughHeld.position.set(.059+a*.007,1.158+lift,.732+drift);
    doughHeld.rotation.set(.66+.15*a,-.15,.18+b*.086);
  }
  // Merge the stationary seam, fingers and feature pieces by material inside
  // their local rig. The late pose can still rotate an entire hand or head.
  const active=new Set([...arm,...cuff].map(a=>a.g).concat(shaped));
  function compact(parent){
    const parts=new Map();
    for(const mesh of parent.children){
      if(mesh.isGroup){compact(mesh);continue}
      if(!mesh.isMesh||active.has(mesh.geometry))continue;
      if(!parts.has(mesh.material))parts.set(mesh.material,[]);
      parts.get(mesh.material).push(mesh);
    }
    const normalM=new T.Matrix3(),v=V(),n=V();
    for(const [m,meshes] of parts){
      if(meshes.length<2)continue;
      const pos=[],norm=[],uv=[],col=[];
      for(const mesh of meshes){
        mesh.updateMatrix();normalM.getNormalMatrix(mesh.matrix);
        const g=mesh.geometry,{position:P,normal:N,uv:U,color:C}=g.attributes,I=g.index;
        for(let k=0,l=I?I.count:P.count;k<l;k++){
          const i=I?I.getX(k):k;v.fromBufferAttribute(P,i).applyMatrix4(mesh.matrix);
          n.fromBufferAttribute(N,i).applyMatrix3(normalM).normalize();
          pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);uv.push(U.getX(i),U.getY(i));
          if(m.vertexColors)col.push(C?.getX(i)??1,C?.getY(i)??1,C?.getZ(i)??1);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      parent.remove(...meshes);parent.add(new T.Mesh(g,m));
    }
  }
  compact(frame);pose(0,true);
  return {
    update(t,dt,still=false){
      const slot=still?-1:Math.floor(t*18);
      if(slot===last)return;
      last=slot;pose(t,still);
    },
    fold(t){action=Number.isFinite(t)?t:-100;}
  };
}
