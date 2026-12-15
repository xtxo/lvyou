// 香山 • 秋日寄愿  |  An imagined overlook above the Fragrant Hills.
// Round smoke-tree leaves, the violet ridge pavilion and the seven eaves of
// Zhaomiao's glazed pagoda inform this vignette. Not a geographic reconstruction.
// All textures, architecture and motion are generated here; no external files.
export function build(T, scene) {
  const { PI, sin, cos, min, max, abs, pow, hypot } = Math;
  const TAU=PI*2, V=(x,y,z)=>new T.Vector3(x,y,z);
  let state=0x57a328;
  const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const R=(lo,hi)=>lo+(hi-lo)*r(), choose=a=>a[r()*a.length|0];
  const mobile=matchMedia('(pointer:coarse)').matches;
  const plain=new T.MeshBasicMaterial({toneMapped:false,side:T.DoubleSide});
  const lit=new T.MeshLambertMaterial({toneMapped:false,side:T.DoubleSide});
  const skyColor=0x427095;
  scene.background=new T.Color(skyColor);
  scene.fog=new T.FogExp2(0xffdbb2,.012);
  scene.add(new T.HemisphereLight(0xffedd8,0xd4abce,1.59));
  const key=new T.DirectionalLight(0xffcf96,2.58);key.position.set(7,6,-4);scene.add(key);
  const rim=new T.DirectionalLight(0xffe3ba,.66);rim.position.set(-1,3,4);scene.add(rim);

  function painted(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  function oval(c,x,y,w,h,a,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill();
  }
  function gradient(c,x1,y1,x2,y2,stops){
    const g=c.createLinearGradient(x1,y1,x2,y2);for(const [t,col] of stops)g.addColorStop(t,col);return g;
  }
  function mesh(g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o;
  }
  // Circular panorama painted as increasingly warm, lower, more broken ridges.
  // A vertical cylinder preserves the line of the horizon even at the FOV edges.
  const sunAngle=.154, sunHeight=.101;
  const skyMap=painted(mobile?2048:4096,mobile?512:1024,(c,w,h)=>{
    c.scale(w/4096,h/1024);w=4096;h=1024;
    const S=w/TAU,Y=610,X=w*.5+sunAngle*S,sy=Y-sunHeight*S;
    c.fillStyle=gradient(c,0,0,0,Y+130,[[0,'#427095'],[.34,'#87b5c3'],[.56,'#f7cca3'],[.75,'#fff0c4'],[1,'#eeb986']]);c.fillRect(0,0,w,h);
    const air=c.createRadialGradient(X,sy,0,X,sy,300);
    air.addColorStop(0,'#fffac0');air.addColorStop(.32,'#ffdf98ac');air.addColorStop(1,'#ffba8000');
    c.fillStyle=air;c.fillRect(0,0,w,h);
    // Long streaks of apricot cloud, finely broken at the edge.
    for(let i=0;i<110;i++){
      const x=r()*w,y=R(185,540),a=R(25,180);
      for(let k=0;k<15;k++){
        const b=R(-1,1);
        oval(c,x+b*a,y+7*b+sin(5*b)*2,R(10,a*.53),R(.65,5)*(1-b*b),.025,k%3?'#fff8cd20':'#ffad9820');
      }
    }
    oval(c,X,sy,29,29,0,'#fffdf0');
    const layers=[['#b499a0','#fee3ba',493,50],['#a78386','#ffddad',533,42],['#926770','#ffc58c',562,37],['#984d41','#f8b064',606,45],['#683d37','#dc6138',661,55]];
    layers.forEach(([top,base,y,amp],layer)=>{
      let phase=layer*13.71;
      const line=x=>{
        const a=(x-w*.5)/S,b=a-sunAngle;
        return y-amp*(.46*cos(a*5+phase)+.26*sin(a*9-phase)+.16*cos(a*17-.7*phase)+.09*cos(a*29+phase)+.08*sin(a*47+phase)+.045*cos(103*a)+.031*sin(167*a))+max(0,1-abs(b)*3.3)*84;
      };
      const g=gradient(c,0,y-amp,0,y+130,[[0,top],[1,base]]);
      c.fillStyle=g;c.beginPath();c.moveTo(-5,h);for(let x=-5;x<=w+5;x+=2)c.lineTo(x,line(x)+R(-2,2));c.lineTo(w+5,h);c.fill();
      if(layer>1)for(let i=0;i<4800;i++){
        const x=r()*w, yy=line(x)+r()**2*85;
        oval(c,x,yy, R(1,3)*layer,R(1,3)*layer,0,choose(['#7b474421','#fffbb928','#5d3a4728','#ff97442d']));
      }
    });
    // Birds on a shallow arc, just left of the sun.
    c.lineWidth=1.25;c.strokeStyle='#8d574a';
    for(let i=0;i<8;i++){
      const x=X-290+i*28,y=sy-47-abs(i-4)*8+R(-8,8),s=R(2,7);
      c.beginPath();c.moveTo(x-s,y-2);c.quadraticCurveTo(x-1,y-3,x,y);c.quadraticCurveTo(x+2,y-5,x+s,y-3);c.stroke();
    }
  });
  // Three's cylinder starts at +z. Flip the horizontal UV so the scene opens to -z.
  const skyGeo=new T.CylinderGeometry(160,160,160*TAU/4,128,1,true);
  for(let i=0;i<skyGeo.attributes.uv.count;i++)skyGeo.attributes.uv.setX(i,1-skyGeo.attributes.uv.getX(i));
  const sky=mesh(skyGeo,new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,toneMapped:false,fog:false,depthWrite:false}),0,1.65+98*TAU*160/4096,0);
  sky.renderOrder=-10;

  // Repeated props are batched. Baked, directional vertex colour on the freely
  // drawn branches and roof planes keeps tiny details legible on a phone.
  const shapes={
    box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(1,0),
    pole:new T.CylinderGeometry(1,1,1,8),ring:new T.CylinderGeometry(1,1,1,32),
    ball:new T.SphereGeometry(1,8,6), oct:new T.CylinderGeometry(1,1,1,8,1,false,PI/8),
    finial:new T.CylinderGeometry(.08,1,1,8),leaf:new T.OctahedronGeometry(1,0)
  };
  const temp=new T.Object3D(),batches=new Map(),up=V(0,1,0);
  function stamp(kind,color,x,y,z,sx,sy,sz,yaw=0,roll=0,pitch=0,glow=false,Q){
    const id=kind+(glow?'G':'');let batch=batches.get(id);
    if(!batch)batches.set(id,batch={kind,glow,run:[]});
    temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);
    if(Q)temp.quaternion.copy(Q);else temp.rotation.set(pitch,yaw,roll,'YXZ');
    temp.updateMatrix();batch.run.push([temp.matrix.clone(),color]);
  }
  const box=(...a)=>stamp('box',...a);
  function rod(a,b,radius,col,round=false){
    const v=b.clone().sub(a),p=a.clone().lerp(b,.5);
    stamp(round?'pole':'box',col,p.x,p.y,p.z,radius,v.length(),radius,0,0,0,false,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  const points=[],colors=[];
  function tri(a,b,c,tint,shade=1){
    const col=new T.Color(tint).multiplyScalar(shade);
    points.push(...a.toArray(),...b.toArray(),...c.toArray());
    for(let n=0;n<3;n++)colors.push(col.r,col.g,col.b);
  }
  function quad(a,b,c,d,col,shade=1){tri(a,b,c,col,shade);tri(a,c,d,col,shade)}
  const ink=0x463337, charcoal=0x233742, jade=0x236060, brass=0xebae55, vermilion=0xb63222;
  // Loop of pale stone below the branches, with shadows painted into the paving.
  const flag=painted(mobile?1024:1536,mobile?1024:1536,(c,w,h)=>{
    const u=w/30;
    c.fillStyle='#9c6946';c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);c.scale(u,u);
    c.fillStyle='#80604d';c.fillRect(-12,-7,24,20);
    for(let k=-12;k<23;k++){
      const z=k*.57;
      for(let x=-13+(k%2)*.55;x<13;x+=1.12){
        const onPath=abs(x+.56)<1.55 || hypot(x+.56,z+.28)<4.85 || (z<0&&z>-5);
        c.fillStyle=choose(onPath?['#d9ad7e','#ddb98b','#c69266','#d1a178','#dbad87']:['#c58f62','#ba835d','#9f6a4f','#b98355']);
        c.fillRect(x+.009,z+.009,1.10,.553);
        c.fillStyle='#ffe6ab92';c.fillRect(x+.01,z+.01,1.095,.013);
      }
    }
    for(let i=0;i<5300;i++){
      const x=R(-14,14),z=R(-8,13);
      oval(c,x,z,R(.002,.051),R(.002,.018),R(-1,1),choose(['#42181228','#fff1ca21']));
    }
    function shade(x,z,a,b,opacity){
      c.save();c.translate(x,z);c.scale(a,b);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(36,21,44,'+opacity+')');g.addColorStop(1,'#2b1c3a00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    for(let i=0;i<130;i++){
      const x=R(-5,4),z=R(-4,4);shade(x-2.7,z+4,1.65,1.3,R(.06,.27));
    }
    shade(-1,.4,3,2.3,.68);shade(-7,-3,4,3,.65);
    for(let k=1;k<12;k++)shade(-.6-k*.17,k*.35,.57,.61,.37);
    for(const side of [-1,1])for(let i=0;i<5;i++)shade(side*R(7,11),R(1,10),5,5,.53);
    for(let i=0;i<1100;i++)shade(R(-7,4),R(-1,8),R(.04,.28),R(.04,.23),R(.09,.23));
    // Golden circles trace the edge of the tree well.
    c.strokeStyle='#f8c978';c.lineWidth=.034;
    for(const a of [1.94,2,4.18]){c.beginPath();c.arc(-.56,0,a,0,TAU);c.stroke();}
  });
  const floor=mesh(new T.PlaneGeometry(30,30),new T.MeshBasicMaterial({map:flag,toneMapped:false}),0,0,0);
  floor.rotation.x=-PI/2;
  stamp('ring',0x7b5242,-.56,.05,0,1.64,.14,1.64);
  stamp('ring',0xb28b64,-.56,.175,0,1.7,.15,1.7);
  stamp('ring',0x633922,-.56,.253,0,1.51,.03,1.51);
  for(let i=0;i<40;i++){
    const a=i*TAU/40;
    box(choose([0xc4926e,0xcfa880,0xd7ad89]),-.56+sin(a)*1.64,.29,cos(a)*1.64,.248,.12,.22,a);
  }
  for(let i=0;i<1000;i++){
    const a=r()*TAU,k=i<620?R(1.75,6):R(2,11);
    stamp('leaf',choose([0xf5ad45,0xe85a31,0xac2118,0xd1441c,0xffba33,0x941913]),-.56+k*sin(a),R(.009,.024),k*cos(a),R(.024,.059),.009,R(.045,.083),r()*PI,0,0,true);
  }

  function roof(x,y,z,n,outer,inner,rise,trim,layer){
    const unit=TAU/n,at=(a,d,h)=>V(x+d*sin(a),y+h,z+d*cos(a));
    function point(k,i,j){
      const a=(k-.5)*unit,b=a+unit,d=inner+(outer-inner)*j;
      const p=at(a,d,rise*(1-j)**2).lerp(at(b,d,rise*(1-j)**2),i);
      p.y+=outer*.11*(2*i-1)**4*j**3;return p;
    }
    for(let k=0;k<n;k++){
      for(let i=0;i<8;i++){
        for(let j=0;j<4;j++){
          const q=point(k,i/8,j/4),q2=point(k,(i+1)/8,j/4),q3=point(k,(i+1)/8,(j+1)/4),q4=point(k,i/8,(j+1)/4);
          quad(q,q2,q3,q4,trim,.7+.31*sin(unit*k)+j*.091+(i%2)*.16);
          if(i===0)rod(q,q4,outer*.018,brass,true);
          if(j===3){
            rod(q3,q4,outer*.028,charcoal,true);
            if(layer===0)rod(q3.clone().add(V(0,-.081,0)),q4.clone().add(V(0,-.081,0)),.012,brass,true);
          }
        }
      }
      const a=(k-.5)*unit,b=point(k,0,1);
      rod(b,at(a,outer*1.056,outer*.195),.035,brass,true);
      rod(b,b.clone().add(V(0,-.17,0)),.009,brass,true);
      stamp('finial',brass,b.x,b.y-.209,b.z,.076,.146,.076);
    }
  }
  // The distant octagonal tower: seven stacked eaves and 8 × 7 corner bells.
  const tx=15,tz=-22;
  stamp('oct',0xb57038,tx,-1,tz,2.37,3.1,2.37);
  for(let i=0;i<7;i++){
    const rad=1.9-i*.12,y=2.84+i*1.14;
    stamp('oct',0xf6be66,tx,y-(i?.64:1.54),tz,rad*.63,i?1.26:3.1,rad*.63);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      box(0x623127,tx+rad*.588*sin(a),y-.45,tz+rad*.588*cos(a),.27,.51,.06,a);
    }
    stamp('oct',0xbe5330,tx,y-.17,tz,rad*.75,.12,rad*.75);
    roof(tx,y,tz,8,rad,i===6?.16:rad*.49,i===6?.88:.48,0x386965,i+1);
  }
  stamp('finial',brass,tx,11.26,tz,.19,1.18,.19);
  const px=-8.3,pz=-3;
  stamp('oct',0xe0b48e,px,.07,pz,2.42,.17,2.42);
  for(let k=0;k<8;k++){
    const a=(k+.5)*PI/4,post=(y,d=1.88)=>V(px+sin(a)*d,y,pz+cos(a)*d);
    const p=post(0);
    stamp('pole',vermilion,p.x,1.64,p.z,.113,3,.113);
    for(const y of [.28,2.85,3.12])stamp('pole',y<1?0xe3aa70:brass,p.x,y,p.z,.154,.107,.154);
    const b=a-PI/4,q=V(px+sin(b)*1.88,3,pz+cos(b)*1.88);
    rod(post(3),q,.21,0xad371f);
    rod(post(2.89),q.clone().add(V(0,-.11,0)),.035,brass);
    rod(post(2.8),q.clone().add(V(0,-.2,0)),.112,jade);
    if(k===4||k===6||k===5){
      rod(post(.65),q.clone().setY(.65),.12,vermilion);
      rod(post(.43),q.clone().setY(.43),.27,0x892c26);
    }
  }
  stamp('oct',charcoal,px,3.2,pz,1.98,.22,1.98);
  roof(px,3.25,pz,8,2.98,.10,1.95,charcoal,0);
  stamp('ball',brass,px,5.25,pz,.19,.25,.19);stamp('finial',brass,px,5.54,pz,.095,.451,.095);
  function lantern(x,y,z,s){
    stamp('ball',0xed391d,x,y,z,s*.18,s*.24,s*.18,0,0,0,true);
    for(let n of [-1,1])stamp('pole',brass,x,y+.209*n*s,z,.105*s,.055*s,.105*s);
    stamp('pole',vermilion,x,y-.331*s,z,.042*s,.2*s,.042*s);
  }
  for(let k=0;k<8;k++){
    const a=(k+.5)*PI/4,x=px+2.49*sin(a),z=pz+2.49*cos(a);
    rod(V(x,3.43,z),V(x,2.89,z),.01,brass,true);lantern(x,2.64,z,1);
  }
  // Framed view from the terrace. Stone rail, low red crossbar and pebble edge.
  function fence(x,z,x2,z2,n){
    for(let k=0;k<=n;k++){
      const u=k/n,xx=x+(x2-x)*u,zz=z+(z2-z)*u;
      box(0xb88160,xx,.43,zz,.20,.80,.20);box(0xe0b98b,xx,.77,zz,.24,.105,.24);
      stamp('ball',0xe7b183,xx,.892,zz,.082,.123,.082);
      if(k){
        for(let h of [.21,.62])rod(V(xx,h,zz),V(xx-(x2-x)/n,h,zz-(z2-z)/n),.11,h<.4?0xbf8052:0x8c3826);
      }
    }
  }
  fence(-11.5,-6,11.5,-6,14);fence(-11.5,-6,-11.5,11,10);fence(11.5,-6,11.5,11,10);fence(-11.5,11,11.5,11,14);
  for(let n=0;n<144;n++){
    const a=n/144*TAU,d=R(14,24),x=sin(a)*d,z=cos(a)*d;
    stamp('rock',choose([0x73312d,0xaa3920,0x943027,0xe37220,0x6e4729]),x,R(-4.1,-3.5),z,R(1.3,3.2),R(2,3.48),R(1.3,3.2),a);
  }

  // Each smoke-tree tuft is an original cutout of round, overlapping leaves;
  // behind the bright edge lie plum shadows and a few sunlit ochre leaves.
  const foliage=painted(1024,1024,(c,w,h)=>{
    const palettes=[
      ['#661524','#95242b','#b92525','#dc3221','#f35627','#ff8a37'],
      ['#682426','#a3371d','#d95a1b','#ed7a15','#ff9e1c','#ffcf50'],
      ['#66152a','#7d1b2b','#9d1c29','#be231f','#ed3b1b','#ff6634'],
      ['#16282e','#243c36','#3a4a30','#555724','#897626','#d49527']
    ];
    for(let k=0;k<4;k++){
      const xo=(k%2)*512+256,yo=(k>>1)*512+256,pal=palettes[k];
      for(let i=0;i<86;i++){
        const a=i*2.39996,d=pow(r(),.61)*195,x=cos(a)*d,y=sin(a)*d*.84;
        for(let j=0;j<26;j++){
          const xx=x+R(-39,39),yy=y+R(-39,39);
          const index=min(5,max(0,Math.floor((xx*.15-yy)*.011+R(.45,4.4))));
          oval(c,xo+xx,yo+yy,R(3,11),R(3,11),R(-1,1),pal[index]);
        }
      }
    }
  });
  const tuftGeom=new T.PlaneGeometry();
  const columns=[[],[],[],[]];
  function tuft(x,y,z,sx,sy,yaw,roll,k){
    temp.position.set(x,y,z);temp.scale.set(sx,sy,1);temp.rotation.set(R(-.4,.48),yaw,roll,'YXZ');
    temp.updateMatrix();columns[k].push(temp.matrix.clone());
  }
  function crown(x,y,z,radius,type=0,n=7){
    for(let i=0;i<n;i++){
      const a=i*2.399+.27*cos(x*1.5+z),d=R(.0,.6)*radius;
      tuft(x+d*sin(a),y+R(-.28,.28)*radius,z+d*cos(a),R(1.55,2.3)*radius,R(1.25,1.75)*radius,a,R(-.65,.65),i===n-1&&type===0?1:type);
    }
  }
  for(let k=0;k<104;k++){
    const a=k*TAU/104,d=R(15,27),x=sin(a)*d,z=cos(a)*d;
    const size=R(1.3,3.25),y=R(-.7,z<0?.01:2.3);
    crown(x,y,z,size,choose([0,0,2,1,3]),3);
  }
  for(const [x,z,height,color] of [[-10,3,4.1,0],[9,-2,3.55,1],[8,5.65,5,2],[-6,8.4,4.9,1],[5.5,9.75,4.3,0],[-11,9.5,6,3],[10.5,10.4,5,1]]){
    stamp('finial',ink,x,height*.53,z,.246,height*1.17,.246);
    for(let n=0;n<11;n++){
      const a=n*2.39,d=R(.65,2.65),p=V(x+d*sin(a),height+R(-1,1.16),z+d*cos(a));
      rod(V(x,height*.51,z),p,.063,ink,true);
      crown(p.x,p.y,p.z,R(.89,1.49),n%4?color:choose([0,1,2]),3);
    }
  }

  // Tapered, twisting limbs. Parallel transport keeps the flutes continuous.
  const branchPaths=[];
  function limb(path,base,tip=.022,grain=0,ns=8){
    const curve=new T.CatmullRomCurve3(path.map(p=>V(...p))),N=path.length*3;
    const frames=curve.computeFrenetFrames(N),rings=[];
    for(let i=0;i<=N;i++){
      const u=i/N,p=curve.getPointAt(u),rad=tip+(base-tip)*pow(1-u,1.15),ring=[];
      for(let k=0;k<ns;k++){
        const a=k*TAU/ns+u*1.3,m=rad*(.99+.083*cos(5*a+u*1.9)+.042*cos(3*a-u*3));
        ring.push(p.clone().addScaledVector(frames.normals[i],cos(a)*m).addScaledVector(frames.binormals[i],sin(a)*m));
      }
      rings.push(ring);
      if(i)for(let k=0;k<ns;k++){
        const l=(k+1)%ns,normal=ring[k].clone().sub(p).normalize();
        const glow=max(0,normal.x*.59+normal.y*.41-normal.z*.65);
        quad(rings[i-1][k],ring[k],ring[l],rings[i-1][l],grain||0x52292a,.62+.5*(k%3===1)+glow*1.76);
      }
    }
    return curve;
  }
  limb([[-.52,.23,0],[-.75,.82,.1],[-.68,1.34,.03],[-.32,1.88,-.08],[-.47,2.5,-.18],[-.12,3.5,-.39],[-.21,4.4,-.12],[.32,5.4,-.31]],.59,.104,0,15);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    limb([[-.68,1.13,0],[-.56+.53*sin(a),.46,.46*cos(a)],[-.56+1.36*sin(a+.1),.27,1.32*cos(a+.1)]],.18,.019,0,6);
  }
  const branches=[
    [[-.61,1.54,.03],[-1.2,2.3,.29],[-2.16,2.71,.5],[-2.82,3.09,.38],[-3.93,3.18,.49],[-4.87,3.66,.18]],
    [[-.42,1.89,-.1],[.39,2.43,.06],[1.22,2.78,.41],[2.12,2.85,.49],[2.89,3.34,.69],[4.2,3.4,.7],[4.89,3.88,.45]],
    [[-.49,2.31,-.1],[-1,3.2,-.35],[-2.32,3.78,-1.1],[-3.4,4.28,-1.1],[-4.2,4.65,-1.42]],
    [[-.38,2.23,-.19],[.0,2.86,-.91],[1.3,3.48,-1.34],[2.76,3.67,-1.72],[3.8,4.55,-1.79]],
    [[-.34,2.08,.12],[-.03,2.7,1.15],[-.35,3.21,2.03],[-1.54,3.47,2.55],[-2.51,3.98,2.89]],
    [[-.07,2.77,1.29],[.8,3.51,1.78],[1.79,3.68,2.12],[3.09,4,2.8]],
    [[-.18,3.3,-.32],[.25,4.17,.09],[1.4,4.81,.34],[2.96,5.04,.04]],
    [[-.51,2.25,-.2],[-.95,2.99,-1.25],[-.06,3.66,-2.12],[-.62,4.26,-3.1]]
  ];
  branches.forEach((rows,index)=>{
    const C=limb(rows,index<2?.31:.21,.033);branchPaths.push(C);
    for(let j=0;j<9;j++){
      const p=C.getPointAt(.25+j*.09),sgn=j%2?1:-1,d=R(.41,1.4),a=j*2.356;
      const q=p.clone().add(V(sgn*d*.49,R(.51,1.02),sin(a)*.67));
      const last=q.clone().add(V(sgn*d*.4,R(.13,.76),cos(a)*.69));
      limb([p.toArray(),q.toArray(),last.toArray()],j<4?.096:.062,.012,0,5);
      crown(last.x,last.y,last.z,R(.61,1.09),choose([0,0,0,1,2,2]),mobile?3:4);
      if(j%3===0){
        const fork=q.clone().lerp(last,.92).add(V(-sgn*.63,.37,.34));
        limb([q.toArray(),fork.toArray()],.042,.012,0,5);crown(fork.x,fork.y,fork.z,.72,choose([0,1,2]),3);
      }
    }
  });
  for(const [k,instances] of columns.entries()){
    const g=tuftGeom.clone(),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+(k%2))*.5,(uv.getY(i)+1-(k>>1))*.5);
    const obj=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:foliage,side:T.DoubleSide,alphaTest:.43,toneMapped:false}),instances.length);
    instances.forEach((mat,i)=>obj.setMatrixAt(i,mat));scene.add(obj);
  }
  const surfaces=new T.BufferGeometry();
  surfaces.setAttribute('position',new T.Float32BufferAttribute(points,3));surfaces.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh(surfaces,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  for(const {kind,glow,run} of batches.values()){
    const group=new T.InstancedMesh(shapes[kind],glow?plain:lit,run.length);
    run.forEach(([mat,col],i)=>{group.setMatrixAt(i,mat);group.setColorAt(i,new T.Color(col))});scene.add(group);
  }

  // The decorative knots are not visitor submissions. No unreviewed text ever
  // enters WebGL: the only glyph in this texture is the fixed seal 愿.
  const silk=painted(192,640,(c,w,h)=>{
    c.strokeStyle='#d34624';c.lineWidth=9;c.beginPath();c.ellipse(96,55,15,59,0,0,TAU);c.stroke();
    for(let k of [-1,1]){
      c.lineWidth=14;c.beginPath();c.ellipse(96+k*22,109,11,25,k*.82,0,TAU);c.stroke();
      c.fillStyle=k<0?'#ce151e':'#fb3221';
      c.beginPath();c.moveTo(94,112);c.bezierCurveTo(95+k*128,201,94+k*31,425,96+k*75,588);
      c.lineTo(96+k*59,565);c.lineTo(96+k*47,604);c.bezierCurveTo(88+k*13,401,95+k*86,255,94,112);c.fill();
    }
    c.fillStyle=gradient(c,0,116,0,453,[[0,'#ff452a'],[.34,'#e61620'],[1,'#a60717']]);
    c.beginPath();c.moveTo(30,175);c.lineTo(96,112);c.lineTo(162,175);c.lineTo(162,418);c.lineTo(96,460);c.lineTo(30,418);c.closePath();c.fill();
    c.strokeStyle='#ffd371';c.lineWidth=4;c.stroke();c.strokeRect(41,185,110,223);
    oval(c,96,154,10,10,0,'#ffdf78');
    c.fillStyle='#ffe59e';c.font='bold 91px "Noto Serif CJK SC","Songti SC",serif';c.textAlign='center';c.fillText('愿',96,329);
    c.lineWidth=2.7;for(const j of [222,370]){c.beginPath();c.moveTo(67,j);c.lineTo(125,j);c.stroke();oval(c,96,j,6,6,0,'#ffdf78');}
    for(let k=-6;k<=6;k++){
      c.strokeStyle=k%2?'#ff391c':'#ffa537';c.lineWidth=3;c.beginPath();c.moveTo(96,477);c.lineTo(96+k*2.8,617+abs(k)*2.6);c.stroke();
    }
    oval(c,96,471,13,16,0,'#ffce53');
  });
  const slots=[],baseSigns=23,maxExtra=18;
  for(let i=0;i<baseSigns+maxExtra;i++){
    const side=i%6,slot=i/6|0;
    const u=.296+(slot%4)*.191+(slot>=4?.089:0);
    const p=branchPaths[side].getPointAt(min(.97,u));
    slots.push({p,scale:R(.70,1.14),a:R(-.61,.61),wave:R(0,TAU)});
  }
  // Separate faces with mirrored UVs keep the character readable when walking behind the tree.
  const tagPlane=new T.BufferGeometry();
  tagPlane.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,-1,0,.5,-1,0, .5,0,0,-.5,0,0,.5,-1,0,-.5,-1,0],3));
  tagPlane.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,1,0,0,1,1,1,0,0,1,0],2));
  tagPlane.setIndex([0,2,1,2,3,1,4,6,5,6,7,5]);
  const signs=new T.InstancedMesh(tagPlane,new T.MeshBasicMaterial({map:silk,alphaTest:.48,toneMapped:false,side:T.FrontSide}),slots.length+1);
  signs.frustumCulled=false;scene.add(signs);
  const particles=new T.InstancedMesh(shapes.leaf,plain,mobile?96:152),flakes=[];
  for(let k=0;k<particles.count;k++){
    const pulse=k<34;
    flakes.push([R(-8,8),R(-5,9),r()*7,R(.53,1.31)]);
    particles.setColorAt(k,new T.Color(pulse?0xffe493:choose([0xffd280,0xee561e,0xd32f14,0xff9e34,0xffed83])));
  }
  particles.frustumCulled=false;scene.add(particles);
  const open=()=>window.dispatchEvent(new CustomEvent('lvyou:wish-open'));
  let total=0,last=0,celebrate=-100,breeze=-100;
  function reflectCount(count){if(Number.isSafeInteger(count)&&count>=0)total=min(maxExtra,count)}
  reflectCount(window.lvXiangshanWishCount);
  window.addEventListener('lvyou:wish-count',e=>reflectCount(e.detail?.count));
  window.addEventListener('lvyou:wish-hung',()=>{celebrate=last});
  const target=branchPaths[5].getPointAt(.245);
  function update(t,dt,reduce){
    last=t;const age=t-celebrate,k=reduce?0:t,gust=reduce?0:max(0,1-(t-breeze)/5);
    const visible=baseSigns+total,selected=celebrate>=0;
    signs.count=visible+(selected?1:0);
    for(let i=0;i<signs.count;i++){
      const hero=i===visible,sign=hero?{p:target,scale:1.54,wave:0,a:0}:slots[i];
      const {p,scale,wave,a}=sign,drift=sin(k*1.78+wave);
      temp.position.copy(p);
      if(hero&&!reduce){
        const u=min(1,age/1.45),fly=(1-u)**2;
        temp.position.add(V(sin(u*PI)*.83,-1.98*fly,3.85*fly));
      }
      temp.scale.set(.365*scale,1.37*scale,1);
      temp.rotation.set(.12*drift,a+.18*drift,(.14+.14*drift+.11*sin(k*2+wave))*(1+gust),'YXZ');
      temp.updateMatrix();signs.setMatrixAt(i,temp.matrix);
    }
    signs.instanceMatrix.needsUpdate=true;
    for(let i=0;i<particles.count;i++){
      const [x,z,q,s]=flakes[i],spark=i<34;
      if(spark){
        const u=reduce?1:min(1,age/3.6),a=6*q+u*5;
        temp.position.set(target.x+sin(a)*(u*2.1+.3),target.y-u*2.1+s*.48+sin(i)*u,target.z+cos(a)*(u*2.1+.3));
        temp.scale.setScalar((1-u)*.043);
      }else{
        const y=6.8-(q+k*.57*s)%6.8;
        temp.position.set(x+cos(k*.76+q)*.95+gust*sin(k*2+i)*1.4,y,z+sin(k*.7+q)*.7);
        temp.scale.set(.041*s,.011*s,.058*s);
      }
      temp.rotation.set(i+k*1.52,s*k,i+k*1.05);temp.updateMatrix();particles.setMatrixAt(i,temp.matrix);
    }
    particles.instanceMatrix.needsUpdate=true;
  }
  update(0,0,true);
  const touchZones=[
    new T.Box3(V(-1.13,.25,-.71),V(-.09,2.34,.7)),
    new T.Box3(V(-2.7,1.6,-.7),V(2.84,3.9,2.38)),
    new T.Box3(V(-4.8,2.35,-.8),V(4.8,4.2,1.35)),
    new T.Box3(V(-3.4,3.12,-2.6),V(3.5,5.68,2.33))
  ];
  function tap(raycaster){if(touchZones.some(zone=>raycaster.ray.intersectsBox(zone)))open()}
  function canWalk(x,z){
    if(abs(x)>11.04||z>10.61||z< -5.62||hypot(x+.56,z)<1.91)return false;
    for(const [a,b] of [[-10,3],[9,-2],[8,5.65],[-6,8.4],[5.5,9.75],[-11,9.5],[10.5,10.4]])if(hypot(x-a,z-b)<.47)return false;
    for(let i=0;i<8;i++){
      const a=(i+.5)*PI/4;if(hypot(x-px-1.88*sin(a),z-pz-1.88*cos(a))<.28)return false;
    }
    return true;
  }
  return {start:[0,9.94,PI],startPitch:.143,speed:3.28,ground:(x,z)=>hypot(x-px,z-pz)<2.24 ? .15 : 0,canWalk,update,tap,spots:[
    {x:.17,z:5.21,heading:PI,pitch:.16,pinHeight:.73,label:'许愿树',description:'香山红叶以黄栌为主。这里的许愿树长在网上，红签只系在风里。',actionLabel:'挂一张红签',action:open},
    {x:-4.8,z:2.31,heading:3.73,pitch:.154,pinHeight:1.36,label:'紫烟亭',description:'香炉峰上有座紫烟亭。晨昏时，薄雾染上淡紫色，亭子在云里时隐时现。',actionLabel:'唤一阵秋风',action:()=>{breeze=last;}},
    {x:6.08,z:-3.71,heading:2.68,pitch:.143,pinHeight:1.59,label:'琉璃塔',description:'远处的琉璃塔取材自香山昭庙。七层、八角，每个檐角悬一枚铜铃，合起来是五十六枚。'}
  ]};
}
