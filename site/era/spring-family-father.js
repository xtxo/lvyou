// An original, modelled (not sprite or photograph) visitor's father, c. 2000.
export function makeFather(T,scene){
  const V=(x,y,z)=>new T.Vector3(x,y,z),sat=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=sat(x);return x*x*(3-2*x)};
  const TAU=2*Math.PI,pow=Math.pow,cos=Math.cos,sin=Math.sin;
  const pos={x:3.899,z:-3.766},yaw=-2.12;
  const family=new T.Group();family.name='父亲 · Father';family.position.set(pos.x,0,pos.z);family.rotation.y=yaw;family.scale.set(1.065,1.038,1);family.position.y=-.007;scene.add(family);
  function group(parent,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;}
  function texture(mode){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'),p=ctx.createImageData(128,128);
    let seed=27+mode;
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      let i=(128*y+x)*4,u=x/128,v=y/128;
      const r=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
      const k=mode===0?
        149+16*cos(23*TAU*u+1.65*cos(v*29*TAU))*cos(32*v*TAU)+15*cos(46*u*TAU)+12*cos(2*TAU*(v*4+u))+r*19:
        177+9*cos(TAU*(u*51+v*44))+8*cos(v*36*TAU)+7*cos((u*2-v*4)*TAU)+r*17;
      p.data[i]=k;p.data[i+1]=k*.994;p.data[i+2]=k*.981;p.data[i+3]=255;
    }
    ctx.putImageData(p,0,0);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
  }
  const material=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.87,...props});
  const knittedBump=texture(0),wovenBump=texture(1);
  const cardigan=material(0x5c666b,{map:knittedBump,bumpMap:knittedBump,bumpScale:.014,roughness:.96});
  const knitDark=material(0x343e44,{bumpMap:knittedBump,bumpScale:.015,roughness:.96});
  const shirt=material(0xa2a398,{bumpMap:wovenBump,bumpScale:.016});
  const pants=material(0x595958,{map:wovenBump,bumpMap:wovenBump,bumpScale:.018});
  const skin=material(0xffffff,{vertexColors:true,roughness:.78});
  const skinDetail=material(0xa87659,{roughness:.81});
  const innerEar=material(0x90624e,{roughness:.93});
  const hair=material(0x322b27,{roughness:.91,bumpMap:knittedBump,bumpScale:.006});
  const underhair=material(0x554338,{roughness:.92});
  const lid=material(0x80513c),eye=material(0x453931,{roughness:.64}),white=material(0x9f8b73,{roughness:.79}),lip=material(0x885747);
  const shoes=material(0x30322f,{roughness:.94,bumpMap:wovenBump,bumpScale:.023});
  const outsole=material(0x232322),seam=material(0x49433a),button=material(0x353334,{roughness:.64});
  const remoteMat=material(0x282b2b,{roughness:.66}),rubber=material(0x3f423e),red=material(0x794b45);
  const sphere=new T.SphereGeometry(1,16,12), smallSphere=new T.SphereGeometry(1,10,8), cube=new T.BoxGeometry(1,1,1);
  function mesh(parent,geo,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);
    o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
  }
  const ellip=(parent,m,x,y,z,sx,sy,sz,rx,ry,rz)=>mesh(parent,sphere,m,x,y,z,sx,sy,sz,rx,ry,rz);
  function detail(parent,m,x,y,z,sx,sy,sz,rx,ry,rz){const o=mesh(parent,smallSphere,m,x,y,z,sx,sy,sz,rx,ry,rz);o.castShadow=false;return o;}
  function box(parent,m,x,y,z,sx,sy,sz,rx,ry,rz){return mesh(parent,cube,m,x,y,z,sx,sy,sz,rx,ry,rz);}
  function geometry(coords,indices,uvs,col=null){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);
    if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();return g;
  }
  function skinTint(c,k){
    const C=new T.Color(c);
    C.multiplyScalar(k);
    return [C.r,C.g,C.b];
  }
  // Shoulder/waist and skull are sculpted as galleries of non-uniform sections.
  // Front/back and left/right can vary in depth and the helper lays UVs along the form.
  function skinShell(pro,N,sculpt,tint,R=1){
    const xyz=[],uv=[],ind=[],colors=tint?[]:null;
    for(let j=0;j<pro.length;j++)for(let i=0;i<=N;i++){
      const [y,rx,rz,z0]=pro[j],a=i/N*TAU;
      const p=sculpt(y,rx,rz,z0,a,j/(pro.length-1));
      xyz.push(...p);
      if(colors)colors.push(...tint(y,a,p));
      uv.push(i/N*R,j/(pro.length-1)*R);
      if(j&&i){
        const c=j*(N+1)+i,d=c-1,a=c-N-2,b=c-N-1;
        ind.push(a,b,c,a,c,d);
      }
    }
    return geometry(xyz,ind,uv,colors);
  }
  const torso=group(family,0,.768,-.040);
  const torsoShape=skinShell([
    [-.037,.075,.054,.011],[-.01,.165,.105,.025],[.025,.183,.108,.028],[.078,.186,.113,.026],
    [.155,.179,.119,.035],[.241,.176,.123,.026],[.321,.191,.122,.010],[.382,.224,.116,.011],
    [.422,.242,.099,.007],[.456,.217,.091,.003],[.479,.177,.078,.001],[.51,.077,.060,.003],[.527,.045,.038,.005]
  ],38,(y,r,d,z,a)=>{
    const f=cos(a),side=sin(a),w=.004*cos(a*5+y*71)*(.8+cos(y*61)*.2);
    return [side*(r+w),y,z+(d+w)*f+.009*sin(y*19)*(f>0?f:0)];
  },null,1.16);
  mesh(torso,torsoShape,cardigan);
  const hem=skinShell([[-.003,.171,.103,.023],[.020,.180,.114,.024],[.06,.187,.114,.028]],32,
    (y,r,d,z,a)=>[(r+.003*cos(a*20))*sin(a),y,z+d*cos(a)],null,1.1);
  mesh(torso,hem,knitDark);
  // V-neck and ribbed front welt follow the existing mesh (no flat image).
  const sh=geometry([-.077,.492,.071,.077,.492,.071,0,.315,.135,-.049,.470,.101,.048,.470,.102],[0,2,3,1,4,2,0,3,4,0,4,1],[0,1,1,1,.5,0,.22,.7,.78,.7]);
  sh.computeVertexNormals();
  const shirtInside=mesh(torso,sh,shirt);shirtInside.material.side=T.DoubleSide;
  const trunkTube=(parent,m,r,r0,points)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    return mesh(parent,new T.TubeGeometry(curve,Math.max(4,points.length*4),r,6,false),m);
  };
  for(const s of [-1,1]){
    trunkTube(torso,knitDark,.014,.015,[[s*.083,.495,.084],[s*.064,.447,.102],[s*.028,.385,.124],[s*.003,.323,.141]]);
    trunkTube(torso,knitDark,.005,.006,[[s*.181,.168,.094],[s*.139,.162,.121],[s*.081,.156,.145]]);
  }
  trunkTube(torso,knitDark,.009,.009,[[0,.321,.144],[0,.240,.15],[.004,.101,.151],[.003,.031,.140]]);
  for(const y of [.09,.164,.234,.306])detail(torso,button,.008,y,.145,.009,.009,.004);
  // Short collar and forearm show a small amount of lighter shirt fabric.
  const neckAmber=skinShell([[.450,.045,.039,-.005],[.477,.052,.047,-.004],[.515,.049,.047,.013],[.553,.053,.047,.025],[.575,.052,.047,.037]],24,
    (y,r,d,z,a)=>[r*sin(a),y,z+d*cos(a)],(y,a)=>skinTint(0xad795c,.85+.09*cos(a)),.9);
  mesh(torso,neckAmber,skin);
  function gaussian(x,w){return Math.exp(-pow(x/w,2))}
  const head=group(torso,0,.648,.030);
  const headProfile=[
    [-.116,.015,.032,.012],[-.105,.046,.052,.016],[-.087,.058,.062,.011],[-.069,.071,.071,.005],
    [-.052,.081,.076,.001],[-.033,.086,.081,-.002],[-.017,.089,.084,-.002],
    [.000,.091,.086,-.003],[.018,.091,.088,-.004],[.037,.090,.086,-.006],
    [.056,.088,.083,-.010],[.075,.080,.075,-.011],[.092,.065,.064,-.012],
    [.104,.050,.053,-.013],[.113,.030,.035,-.015],[.118,.004,.008,-.015]
  ];
  const hShape=skinShell(headProfile,54,(y,r,d,z,a)=>{
    let x=sin(a)*r,face=cos(a),zz=z+face*d;
    if(face>0){
      const bump=.011*gaussian(y-.012,.047)*gaussian(x,.020)+.025*gaussian(y+.027,.020)*gaussian(x,.016);
      const socket=.0075*gaussian(y-.007,.024)*gaussian(Math.abs(x)-.037,.016);
      const cheek=.0088*gaussian(y+.035,.029)*gaussian(Math.abs(x)-.050,.032);
      const lips=.0048*gaussian(y+.067,.013)*gaussian(x,.030);
      zz+=(bump+cheek+lips-socket)*face;
    }
    return [x,y,zz];
  },(y,a,p)=>{
    const cheek=gaussian(y+.037,.025)*gaussian(Math.abs(p[0])-.052,.021)*Math.max(0,cos(a));
    const shaved=1-.13*gaussian(y+.082,.028)*Math.max(0,cos(a));
    const r=skinTint(0xc99878,shaved*(.91+Math.sin(y*14)*.13));
    r[0]+=cheek*.064;
    return r;
  });
  mesh(head,hShape,skin);
  // A short side-part. Hairline varies continuously from temple to nape.
  const hairGeo=(()=>{
    const xyz=[],uv=[],idx=[],N=56,Q=15;
    for(let j=0;j<=Q;j++)for(let i=0;i<=N;i++){
      const a=i/N*TAU,t=j/Q;
      const front=Math.pow(Math.max(0,cos(a)),2.1);
      const side=Math.pow(Math.abs(sin(a)),4);
      const seam=-.055+.102*front+.038*side+.012*front*sin(a*4);
      const y=.124+(seam-.124)*Math.pow(t,1.52);
      let row=1;
      while(row<headProfile.length-1&&headProfile[row][0]<y)row++;
      const [y0,r0,d0,z0]=headProfile[row-1],[y1,r1,d1,z1]=headProfile[row];
      const f=sat((y-y0)/(y1-y0)),r=r0+(r1-r0)*f,d=d0+(d1-d0)*f,z=z0+(z1-z0)*f;
      const strand=.0011*cos(a*44+t*22)+.0014*cos(a*15+t*25);
      const lift=(.010+.004*front*sin(a+.8))*(1-ease((t-.67)/.35))+.005;
      xyz.push((r+lift+strand)*sin(a)-.004*(1-t),y+.009*(1-t),z+(d+lift+strand)*cos(a));
      uv.push(a/TAU,t);
      if(j&&i){const c=j*(N+1)+i;idx.push(c-N-2,c,c-N-1,c-N-2,c-1,c);}
    }
    return geometry(xyz,idx,uv);
  })();mesh(head,hairGeo,hair);
  for(const s of [-1,1]){
    detail(head,skinDetail,.087*s,-.021,-.006,.020,.031,.016,.15,0,.098*s);
    detail(head,innerEar,.100*s,-.022,.002,.007,.016,.008,-.18,0,.12*s);
    detail(head,skinDetail,.098*s,-.030,.007,.006,.011,.009);
    detail(head,underhair,.086*s,-.010,.033,.004,.028,.012,0,0,-.21*s);
    detail(head,white,.037*s,.001,.074,.018,.0056,.0061,.10,-.3*s,.05*s);
    detail(head,eye,.036*s,.0003,.0793,.0056,.0049,.002);
    trunkTube(head,lid,.0017,.002,[[s*.019,-.001,.079],[s*.033,.008,.079],[s*.049,.003,.075]]);
    trunkTube(head,underhair,.0022,.003,[[s*.019,.015,.085],[s*.033,.022,.083],[s*.056,.019,.067]]);
    detail(head,innerEar,.013*s,-.042,.092,.0042,.0028,.0042);
  }
  trunkTube(head,lip,.0022,.004,[[-.022,-.068,.074],[-.009,-.066,.080],[.004,-.066,.082],[.019,-.067,.077]]);
  // Use a continuous swept cloth mesh for each bent limb, elbow and knee.
  const limbGeo=(rings=16,sides=16)=>{
    const xyz=[],uv=[],idx=[];
    for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){
      xyz.push(0,0,0);uv.push(i/sides,j/rings);
      const k=j*(sides+1)+i;
      if(j&&i)idx.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1);
    }
    return {g:geometry(xyz,idx,uv),rings,sides};
  };
  const A=V(1,0,0);
  function deform(limb,points,profile){
    const {g,rings,sides}=limb,p=g.getAttribute('position'),curve=new T.CatmullRomCurve3(points.map(q=>V(...q)));
    for(let j=0;j<=rings;j++){
      const t=j/rings,k=t*(profile.length-1),l=Math.min(profile.length-2,Math.floor(k));
      const a=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
      const x=A.clone().addScaledVector(tangent,-A.dot(tangent)).normalize(),z=V(0,0,0).crossVectors(tangent,x).normalize();
      const w=profile[l]*(l+1-k)+profile[l+1]*(k-l);
      for(let i=0;i<=sides;i++){
        const th=i/sides*TAU;
        const rib=w*(1+.039*cos(th*5+t*19)+.021*cos(th*9-t*41))*(.94+.06*sin(t*32));
        const q=a.clone().addScaledVector(x,rib*cos(th)).addScaledVector(z,.89*rib*sin(th));
        p.setXYZ(j*(sides+1)+i,q.x,q.y,q.z);
      }
    }
    p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  }
  const bodyPants=skinShell([[.668,.094,.068,-.079],[.709,.170,.117,-.067],[.752,.190,.121,-.049],[.791,.181,.112,-.043],[.831,.159,.098,-.049]],
    26,(y,r,d,z,a)=>[r*sin(a),y,z+d*cos(a)],null,1.16);
  mesh(family,bodyPants,pants);
  for(const s of [-1,1]){
    const leg=limbGeo(22,19),asym=s<0?.044:-.027;
    deform(leg,[[s*.104,.752,-.066],[s*.119,.722,.085],[s*.148,.687,.299+asym],[s*.154,.628,.386+asym],[s*.162,.420,.389+asym],[s*.172,.277,.396+asym]],
      [.089,.117,.116,.103,.092,.076,.071,.058,.059,.045]);
    mesh(family,leg.g,pants);
    const shoe=group(family,s*.180,.233,.475+asym);shoe.rotation.y=s*.123;shoe.scale.set(.93,1,.91);
    const foot=skinShell([[-.051,.047,.132,.011],[-.035,.060,.143,.017],[.007,.064,.140,.019],[.038,.061,.131,.016],[.066,.050,.085,-.018],[.075,.041,.060,-.046]],
      20,(y,r,d,z,a)=>[r*sin(a)*(1+.084*cos(a)),y,z+d*cos(a)],null);
    mesh(shoe,foot,shoes);
    const bottom=skinShell([[-.059,.053,.140,.015],[-.049,.063,.145,.015],[-.036,.065,.146,.019]],20,(y,r,d,z,a)=>[r*sin(a),y,z+d*cos(a)],null);
    mesh(shoe,bottom,outsole);
    trunkTube(shoe,seam,.0034,.005,[[.051,.033,.044],[.021,.042,.081],[0,.041,.097],[-.024,.043,.086],[-.051,.033,.044]]);
  }
  // Sleeve and hand deform as a single pair of comfortable flexes; the hand
  // raises a proper IR handset instead of reaching implausibly across the room.
  const arms=[];
  for(const s of [-1,1]){
    const arm=limbGeo(15,16),cuff=limbGeo(7,13);
    mesh(torso,arm.g,cardigan);mesh(torso,cuff.g,knitDark);
    const hand=group(torso);hand.scale.setScalar(.94);
    const palm=skinShell([[-.020,.018,.016,0],[.005,.026,.019,.005],[.034,.035,.020,.018],[.063,.033,.019,.023],[.076,.023,.018,.024]],
      16,(y,r,d,z,a)=>[r*sin(a),y,z+d*cos(a)],(y,a)=>skinTint(0xb48768,.89+.1*cos(a)));
    mesh(hand,palm,skin);
    for(let k=0;k<4;k++){
      const x=(k-1.5)*.0148,y=.078+(1-Math.abs(k-1.35)/2)*.009;
      detail(hand,skinDetail,x,y,.032,.0105,.032-k*.002,.012,s>0?.42:.31,(k-1.5)*.07,(k-1.5)*.11);
    }
    const thumb=group(hand,-s*.034,.041,.03);
    detail(thumb,skinDetail,0,.013,0,.010,.030,.012,.48,0,s*.65);
    if(s===1){
      const handset=group(hand,0,.045,.040);
      const shell=skinShell([[-.055,.019,.003,-.009],[-.052,.024,.008,-.007],[.050,.024,.008,-.007],[.055,.021,.003,-.009]],
        24,(y,r,d,z,a)=>[r*Math.sign(sin(a))*pow(Math.abs(sin(a)),.45),y,z+d*Math.sign(cos(a))*pow(Math.abs(cos(a)),.5)],null);
      mesh(handset,shell,remoteMat);
      for(let j=0;j<5;j++)for(let k=-1;k<=1;k++)detail(handset,j===4&&k===-1?red:rubber,k*.012,j*.013-.025,.003,.0043,.004,.003);
      detail(handset,red,.017,.049,-.002,.003,.004,.003);
    }
    arms.push({s,arm,cuff,hand,thumb});
  }
  // Batch nearby facial features, trim, hems and handset buttons by material.
  // Reusing geometry for deforming sleeves would break their independent rigs.
  const dynamic=new Set(arms.flatMap(a=>[a.arm.g,a.cuff.g]));
  function mergeStatic(node){
    const map=new Map();
    for(const c of [...node.children]){
      if(c.isGroup)mergeStatic(c);
      if(!c.isMesh||dynamic.has(c.geometry))continue;
      const key=c.material.uuid+String(c.castShadow);
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(c);
    }
    for(const children of map.values()){
      if(children.length<2)continue;
      const pp=[],nn=[],uu=[],idx=[],cc=[];
      let k=0;
      for(const child of children){
        child.updateMatrix();const g=child.geometry.clone().applyMatrix4(child.matrix);
        const {position:p,normal:n,uv:u,color:c}=g.attributes;
        pp.push(...p.array);nn.push(...n.array);uu.push(...u.array);
        if(c)cc.push(...c.array);
        for(const i of g.index?.array??Array.from({length:p.count},(_,i)=>i))idx.push(i+k);
        k+=p.count;g.dispose();node.remove(child);
      }
      const g=geometry(pp,idx,uu,cc.length?cc:null);
      g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));
      const o=mesh(node,g,children[0].material);o.castShadow=children[0].castShadow;
    }
  }
  mergeStatic(family);
  let last=0,actionAt=-20,prevT=-1;
  function channel(at=last){actionAt=Number.isFinite(at)?at:last;}
  function update(t,_dt,still){
    last=t;
    if(still&&prevT===0)return;
    const elapsed=t-actionAt;
    const reach=still?0:ease(elapsed/.61)*(1-ease((elapsed-.82)/.67));
    const breath=still?0:sin(t*1.47);
    torso.position.z=-.040+reach*.104;
    torso.rotation.x=.065+reach*.235+breath*.008;
    torso.rotation.z=.036-reach*.022+breath*.008;
    head.rotation.y=-.095+.063*(still?0:sin(t*.81))+.23*reach;
    head.rotation.x=.032- .119*reach+.018*(still?0:sin(t*.92));
    // Mesh cloth moves at 28 Hz; face and chest follow continuous transforms.
    const step=still?0:Math.floor(t*28);
    if(step===prevT)return;
    prevT=step;
    for(const {s,arm,cuff,hand,thumb} of arms){
      const active=s===1?reach:0;
      const shoulder=[s*.203,.397,.024];
      const bend=[s*(.251-.014*active),.178+.055*active,.074+.115*active];
      const wrist=[s*(.169-.026*active),.097+.186*active,.351+.095*active+breath*.003];
      const trim=wrist.map((x,j)=>.17*bend[j]+x*.83);
      deform(arm,[shoulder,[s*.237,.308,.033],bend,trim],[.061,.076,.079,.069,.066,.056,.050,.039,.038]);
      deform(cuff,[trim,wrist],[.039,.039,.036]);
      hand.position.fromArray(wrist);hand.rotation.set(1.17-active*.34,s*.11-active*.053,s*.30-active*.115);
      const press=still?0:ease((elapsed-.55)/.081)*(1-ease((elapsed-.654)/.093));
      thumb.rotation.x=.34+press*.47;
    }
  }
  update(0,0,true);
  return {update,channel,obstacle:[3.16,4.26,-4.381,-3.375]};
}

