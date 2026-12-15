// Original modelling: north-China courtyard, 4 February 2000.
// Every surface below is geometry or a procedural material, never a photo plane.
export function makeYard(T,scene){
  let seed=20000204;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)];
  const sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
  const V=(x,y,z)=>new T.Vector3(x,y,z), TAU=2*Math.PI;
  const root=new T.Group();root.name='Northern courtyard';scene.add(root);
  const ul=V(0,1,0), tmp=new T.Object3D(), rgb=new T.Color();
  const batch=new Map(), cube=new T.BoxGeometry(1,1,1), pole=new T.CylinderGeometry(1,1,1,8);
  function mat(color,opts={}){
    return new T.MeshStandardMaterial({color,roughness:.93,...opts});
  }
  function primitive(geo,m,x,y,z,sx=1,sy=1,sz=1,rotation=0,c=null){
    const key=m.uuid+geo.uuid;
    if(!batch.has(key))batch.set(key,{m,geo,transforms:[],colors:[]});
    const bag=batch.get(key);tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);
    if(typeof rotation==='number')tmp.rotation.set(0,rotation,0);
    else tmp.quaternion.setFromUnitVectors(ul,rotation);
    tmp.updateMatrix();bag.transforms.push(tmp.matrix.clone());bag.colors.push(c);
  }
  function box(m,x,y,z,w,h,d,r=0,c=null){primitive(cube,m,x,y,z,w,h,d,r,c);}
  function cyl(m,x,y,z,r,h,c=null){primitive(pole,m,x,y,z,r,h,r,0,c);}
  function tube(m,a,b,r,geometry=pole,c=null,rZ=r){
    const delta=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=delta.length();
    if(l<.0001)return;
    primitive(geometry,m,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,l,rZ,delta.normalize(),c);
  }
  function install(m,g,parent=root,shadow=true){const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;}
  function flush(){
    for(const {m,geo,transforms,colors} of batch.values()){
      const i=new T.InstancedMesh(geo,m,transforms.length);
      const tinted=colors.some(x=>x!==null);
      for(let k=0;k<transforms.length;k++){
        i.setMatrixAt(k,transforms[k]);
        if(tinted)i.setColorAt(k,rgb.setHex(colors[k]??0xffffff));
      }
      i.castShadow=m.userData.cast!==false;i.receiveShadow=true;root.add(i);
    }batch.clear();
  }
  function tex(w,h,draw,isColor=true){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;
    t.anisotropy=4;return t;
  }
  // Coherent multiscale noise, separate colour and relief maps. No asset downloads.
  const grids=[8,16,32,64,128,256].map(n=>[n,Float32Array.from({length:n*n},random)]);
  function noise(x,y,index){
    const [n,a]=grids[index],ix=Math.floor(n*x),iy=Math.floor(n*y);
    let dx=n*x-ix,dy=n*y-iy;dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy);
    const a00=(iy&(n-1))*n,a01=((iy+1)&(n-1))*n,b00=ix&(n-1),b01=(ix+1)&(n-1);
    return lerp(lerp(a[a00+b00],a[a00+b01],dx),lerp(a[a01+b00],a[a01+b01],dx),dy)-.5;
  }
  function multi(x,y){return noise(x,y,0)*.47+noise(x,y,1)*.23+noise(x,y,2)*.15+noise(x,y,3)*.10+noise(x,y,4)*.05;}
  function paired(w,h,pixel){
    const cn=document.createElement('canvas'),bn=document.createElement('canvas');
    cn.width=bn.width=w;cn.height=bn.height=h;
    const cc=cn.getContext('2d'),bb=bn.getContext('2d');
    const c=cc.createImageData(w,h),b=bb.createImageData(w,h);
    let p=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const [r,g,z,depth]=pixel(x/w,y/h,x,y);
      c.data[p]=r;c.data[p+1]=g;c.data[p+2]=z;c.data[p+3]=255;
      b.data[p]=b.data[p+1]=b.data[p+2]=depth;b.data[p+3]=255;p+=4;
    }
    cc.putImageData(c,0,0);bb.putImageData(b,0,0);
    const albedo=new T.CanvasTexture(cn),relief=new T.CanvasTexture(bn);
    albedo.colorSpace=T.SRGBColorSpace;albedo.anisotropy=4;relief.anisotropy=4;
    return {map:albedo,bumpMap:relief};
  }
  const brickCount=46, rows=43;
  const bricks=Array.from({length:rows},()=>Array.from({length:brickCount+2},()=>[range(-17,17),range(-6,8),range(-5,4)]));
  const wallTex=paired(1024,384,(u,v,x,y)=>{
    const n=multi(u,v),weather=noise(u*1.8,v*1.6,0);
    const cy=v*rows+.012*noise(u,v,2),j=Math.floor(cy),t=cy-j;
    const cx=u*brickCount+((j%2)*.5)+.025*noise(u*1.2,v,2),i=Math.floor(cx),f=cx-i;
    const edge=Math.min(f,1-f,t,1-t);
    const mortar=sat((.084-edge+noise(u,v,5)*.026)*35);
    const [br,ch,war]=bricks[Math.max(0,Math.min(j,rows-1))][Math.max(0,Math.min(i,brickCount+1))];
    const grey=116+29*n+br+random()*6;
    const gap=148+38*n+random()*6;
    const grime=(v*v*21)+48*Math.max(0,n+.2*noise(u*1.33,v*.81,1)-.1);
    const patch=.782+weather*.36+noise(u,v,2)*.19;
    const bare=sat((v-patch)*36+.225*noise(u,v,4));
    const flaked=sat((-.12-weather*.41-noise(u*2.22,v*.84,1)*.45-noise(u,v,2)*.125)*33)*.75;
    const pb=Math.max(bare, flaked*sat((v-.15)*8));
    const speck=5*noise(u*3.27,v*2.14,5);
    const plaster=173+65*n+speck-grime;
    const base=lerp(grey,gap,mortar)+speck-grime;
    return [lerp(plaster+2,base+ch*.6+war,pb),lerp(plaster,base+ch*.15,pb),lerp(plaster-2,base-ch*.3-war,pb),133+27*n+pb*(41-75*mortar)+8*noise(u,v,4)];
  });
  const wall=mat(0xffffff,{...wallTex,bumpScale:.043,roughness:.93});
  const roughJoint=mat(0x716f66,{roughness:.93});
  const windowFrameBase=mat(0x4f5345);
  const sill=mat(0x88847a,{roughness:.86});
  const black=mat(0x222623);
  const lowRendered=mat(0x7e7d75,{roughness:.96});
  // Welded front/back sheets plus actual window and door jambs. All of
  // the paint shares a world-space UV, so wear continues across each pier.
  const wallPos=[],wallUV=[],wallIdx=[];
  function quad(a,b,c,d){
    const i=wallPos.length/3;
    for(const v of [a,b,c,d]){wallPos.push(...v);wallUV.push((v[0]+4.72)/9.44,v[1]/3.19);}
    wallIdx.push(i,i+1,i+2,i,i+2,i+3);
  }
  const F=.142,B=-.258;
  function frontBack(x0,x1,y0,y1){
    quad([x0,y0,F],[x1,y0,F],[x1,y1,F],[x0,y1,F]);
    quad([x1,y0,B],[x0,y0,B],[x0,y1,B],[x1,y1,B]);
  }
  for(const [x0,x1] of [[-4.72,-.70],[.70,4.72]])frontBack(x0,x1,.02,1.04);
  for(const [x0,x1] of [[-4.72,-3.60],[-1.77,-.70],[.70,1.72],[3.50,4.72]])frontBack(x0,x1,1.04,2.11);
  frontBack(-4.72,-.70,2.11,2.3);frontBack(.70,4.72,2.11,2.3);frontBack(-4.72,4.72,2.3,3.19);
  function reveal(x0,x1,y0,y1,sill=true){
    quad([x0,y0,B],[x0,y0,F],[x0,y1,F],[x0,y1,B]);
    quad([x1,y0,F],[x1,y0,B],[x1,y1,B],[x1,y1,F]);
    quad([x0,y1,F],[x1,y1,F],[x1,y1,B],[x0,y1,B]);
    if(sill)quad([x0,y0,B],[x1,y0,B],[x1,y0,F],[x0,y0,F]);
  }
  reveal(-3.60,-1.77,1.04,2.11);reveal(1.72,3.50,1.04,2.11);reveal(-.70,.70,.06,2.30,false);
  const facadeGeo=new T.BufferGeometry();
  facadeGeo.setAttribute('position',new T.Float32BufferAttribute(wallPos,3));
  facadeGeo.setAttribute('uv',new T.Float32BufferAttribute(wallUV,2));
  facadeGeo.setIndex(wallIdx);facadeGeo.computeVertexNormals();install(wall,facadeGeo);
  box(roughJoint,0,.085,.11,1.49,.176,.66);
  box(sill,0,.041,.53,1.9,.091,.5);
  box(roughJoint,0,.005,.79,2.02,.033,.20);
  for(const x of [-2.69,2.61]){
    box(sill,x,1.014,.122,1.95,.128,.53);
    box(sill,x,2.144,.032,1.94,.107,.41);
    box(windowFrameBase,x,2.07,.106,1.86,.062,.199);
    box(windowFrameBase,x,1.097,.106,1.86,.091,.199);
    for(const dx of [-.879,-.302,.301,.882])box(windowFrameBase,x+dx,1.578,.11,.075,1.008,.193);
    for(const dy of [-.152,.171])box(windowFrameBase,x,1.59+dy,.105,1.78,.054,.115);
  }
  const glaze=tex(192,192,(ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);
    const gr=ctx.createRadialGradient(w*.49,h*.47,w*.12,w*.49,h*.47,w*.66);
    gr.addColorStop(0,'rgba(222,206,161,0.08)');gr.addColorStop(.63,'rgba(205,211,183,.18)');gr.addColorStop(1,'rgba(172,185,179,.65)');
    ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){
      ctx.fillStyle=pick(['#efe4c437','#c3bba746','#c5d6db44','#fcecc723']);
      ctx.fillRect(range(0,w),range(0,h),range(.4,1.3),range(.4,2));
    }
  });
  const glass=new T.MeshPhysicalMaterial({map:glaze,transparent:true,opacity:.59,side:T.DoubleSide,roughness:.34,depthWrite:false,color:0xf2d2a9,emissive:0x6b321c,emissiveIntensity:.25});
  const curtains=mat(0xc7ac82,{side:T.DoubleSide,emissive:0xb86823,emissiveIntensity:.16});
  for(const x of [-2.69,2.61]){
    const pane=install(glass,new T.PlaneGeometry(1.74,.942),root,false);pane.position.set(x,1.58,.129);
    for(const s of [-1,1]){
      const points=[],norm=[];
      for(let i=0;i<17;i++){
        const f=i/16,m=.07+f*.47;
        const a=x+s*(.846-m),b=x+s*(.846-m*.79);
        points.push(a,2.033,-.039+Math.cos(i*2.48)*.027,b,1.125,-.035+Math.cos(i*2.48+.5)*.021);
        if(i>0){const k=i*2;norm.push(k-2,k-1,k,k,k-1,k+1);}
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(norm);geo.computeVertexNormals();install(curtains,geo,root,false);
    }
  }
  // Stone threshold, painted joinery and genuinely swing-open plank doors.
  const woodTex=paired(256,384,(u,v)=>{
    const n=multi(u*1.56,v*.5),str=13*Math.sin(270*u+2.2*Math.sin(v*8)+noise(u,v*.3,2)*3.9);
    let base=88+60*n+str*.35+19*noise(u*3,v*.45,2)+range(-3,3);
    const worn=sat((noise(u*2.21,v*.91,1)+noise(u*3.68,v*.84,4)*.15-.29)*10+sat((v-.87)*10)*.43);
    return [base+39*worn,base+15-4*worn,base-2-15*worn,128+11*noise(u,v,2)+str*.53];
  });
  const oldGreen=mat(0xb1bab2,{...woodTex,bumpScale:.045});
  const edgeGreen=mat(0x455548,{roughness:.75});
  const rusty=mat(0x4b392d,{metalness:.32,roughness:.79});
  for(const side of [-1,1]){
    box(oldGreen,side*.728,1.223,.035,.048,2.138,.414);
    box(edgeGreen,side*.741,1.247,.183,.053,2.195,.081);
    const hinge=new T.Group();hinge.rotation.y=side*(side<0?1.78:2.09);
    hinge.position.set(side*.722,.177,.18);root.add(hinge);
    const mo=(m,w,h,d,x,y,z)=>{
      const object=install(m,new T.BoxGeometry(w,h,d),hinge);
      object.position.set(x,y,z);return object;
    };
    const middle=-side*.328;
    mo(oldGreen,.657,2.091,.068,middle,1.05,0);
    for(let j=1;j<5;j++)mo(edgeGreen,.009,2.082,.073,(-side)*j*.131,1.05,0);
    for(const y of [.205,.995,1.845]){
      mo(oldGreen,.650,.13,.095,middle,y,0);
      for(let j=0;j<4;j++)mo(rusty,.013,.012,.102,(-side)*(.052+j*.16),y,0);
    }
    for(const z of [-.044,.044]){
      const ring=install(rusty,new T.TorusGeometry(.047,.008,7,16),hinge);
      ring.position.set(-side*.535,1.15,z);ring.rotation.x=side*.22;
      mo(rusty,.057,.087,.015,-side*.535,1.205,z);
    }
  }
  box(oldGreen,0,2.28,.047,1.48,.051,.383);
  box(edgeGreen,0,2.285,.186,1.63,.069,.082);
  const redPaperMat=(w,h,chars,horiz=false)=>mat(0xffffff,{roughness:1,side:T.DoubleSide,map:tex(w,h,(c,W,H)=>{
    c.fillStyle='#a42e25';c.fillRect(0,0,W,H);c.fillStyle='#c44632';c.fillRect(3,3,W-6,H-6);
    for(let i=0;i<8000;i++){
      c.fillStyle=pick(['#ffcf8845','#70161e53','#d88b5834','#4b39301f']);
      c.fillRect(range(0,W),range(0,H),range(.3,2.2),range(.3,1.6));
    }
    c.strokeStyle='#db7653';c.lineWidth=1.2;c.strokeRect(4,4,W-8,H-8);
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#25231d';c.font='bold '+(horiz?45:Math.round(W*.84))+'px "KaiTi","STKaiti","Noto Serif CJK SC",serif';
    [...chars].forEach((ch,i)=>{
      const x=horiz?(i+.5)*(W/chars.length):W*.49;
      const y=horiz?H*.53:(i+.59)*(H/(chars.length+.20));
      c.save();c.translate(x,y);c.rotate(range(-.067,.067));c.fillText(ch,0,0);c.restore();
    });
  })});
  for(const [x,txt] of [[-1.377,'岁岁平安添百福'],[1.377,'年年如意纳千祥']]){
    const paper=install(redPaperMat(76,544,txt),new T.PlaneGeometry(.167,1.763),root,false);
    paper.position.set(x,1.30,.147);paper.rotation.z=x<0?-.011:.012;
  }
  const caption=install(redPaperMat(320,70,'新春大吉',true),new T.PlaneGeometry(.92,.210),root,false);
  caption.position.set(0,2.465,.147);
  // Interlocking grey earthenware tiles and chipped lime-mortar fascia.
  const tileTex=paired(256,256,(u,v)=>{
    const n=multi(u,v),a=noise(u,v,2),moss=sat((noise(u,v,0)*.87+a*.26-.19)*4);
    const k=100+n*41+a*14+range(-5,5);
    return [k-moss*10,k*1.01+moss*12,k*1.05-moss*18,132+n*72];
  });
  const roofMat=mat(0xb0b7bd,{...tileTex,bumpScale:.052,roughness:.84});
  const tileRibs=mat(0xffffff,{roughness:.85,metalness:.035});
  const ridgeMat=mat(0x646966,{roughness:.9});
  const eaves=mat(0x55554c,{roughness:.95});
  const roadConcrete=mat(0xb1b0ab,{roughness:.88});
  function planeFace(m,points,uvs,index=[0,1,2,0,2,3]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(index);g.computeVertexNormals();
    return install(m,g);
  }
  const ridgeZ=-3.03, ridgeY=4.34, frontZ=.618, backZ=-6.52, eaveY=3.133;
  const slopeAt=z=>ridgeY-(ridgeY-eaveY)*Math.abs(z-ridgeZ)/(z>ridgeZ?frontZ-ridgeZ:ridgeZ-backZ);
  const roofTextureUV=[0,1,0,0,1,0,1,1];
  planeFace(roofMat,[[-4.87,ridgeY,ridgeZ],[-4.87,eaveY,frontZ],[4.87,eaveY,frontZ],[4.87,ridgeY,ridgeZ]],roofTextureUV);
  planeFace(roofMat,[[4.87,ridgeY,ridgeZ],[4.87,eaveY,backZ],[-4.87,eaveY,backZ],[-4.87,ridgeY,ridgeZ]],roofTextureUV);
  const left=planeFace(wall,[[-4.595,3.035,frontZ-.47],[-4.595,ridgeY-.1,ridgeZ],[-4.595,3.035,backZ+.32]],[
    .03,.9,.48,.44,.94,.9],[0,2,1]);left.material.side=T.DoubleSide;
  planeFace(wall,[[4.595,3.035,frontZ-.46],[4.595,ridgeY-.1,ridgeZ],[4.595,3.035,backZ+.32]],[
    .03,.9,.5,.44,.94,.9],[0,1,2]);
  for(const z of [frontZ,backZ]){
    const step=(ridgeZ-z)/10;
    for(let j=0;j<10;j++){
      const at=z+j*step, next=z+(j+1)*step;
      for(let i=0;i<=52;i++){
        const x=-4.825+i*.1856,c=pick([0x676b67,0x5c615f,0x6c716d,0x545a58,0x7a7c75,0x666965,0x757a75]);
        const dx=range(-.008,.008);
        tube(tileRibs,[x+dx,slopeAt(at)+.032,at],[x+dx,slopeAt(next)+.027,next+step*.077],range(.039,.048),pole,c);
        if(j===0)box(ridgeMat,x,slopeAt(at)-.016,at,.154,.08,.056);
      }
    }
    box(eaves,0,3.061,z-.078*Math.sign(z-ridgeZ),9.83,.135,.14);
    box(roughJoint,0,3.022,z-.246*Math.sign(z-ridgeZ),9.1,.071,.22);
  }
  for(const s of [-1,1]){
    tube(ridgeMat,[s*4.867,eaveY,frontZ],[s*4.867,ridgeY,ridgeZ],.104);
    tube(ridgeMat,[s*4.867,ridgeY,ridgeZ],[s*4.867,eaveY,backZ],.103);
  }
  for(let k=0;k<36;k++){
    const x=-4.88+k*.278;
    tube(tileRibs,[x,ridgeY+.077,ridgeZ],[x+.281,ridgeY+.077,ridgeZ],.112,pole,pick([0x777871,0x6a6e6b,0x6e7169,0x767671]));
  }
  box(roughJoint,-3.55,4.31,-3.31,.49,.95,.48);
  box(ridgeMat,-3.55,4.8,-3.31,.61,.119,.56);
  // Renderable cement plates layered with damp dirt, worn aggregate and cracks.
  const crack=(u,v)=>{
    const w=noise(u,v,1)*.056+noise(u,v,3)*.015+noise(u,v,5)*.009;
    let c=0;
    for(const [a,b,d] of [[.284,.761,.34],[.614,.277,-.17],[.866,.498,.48],[.174,.171,.68]]){
      const p=u-a,q=v-b;
      const active=sat((.143-Math.hypot(p*.54,q))*56);
      c+=sat((.0018-Math.abs(q-p*d+w))*560)*active;
    }return sat(c);
  };
  const groundTex=paired(768,768,(u,v)=>{
    const n=multi(u,v),sp=range(-8,8),hairline=crack(u,v);
    const wet=sat((.13+noise(u,v,0)+noise(u,v,2)*.4-.29*Math.cos(u*6.28))*2.1);
    const moss=sat((noise(u*1.4,v*1.9,0)+noise(u,v,2)*.3+Math.abs(u-.49)*.37-.31)*3.5);
    const coarse=noise(u*1.97,v*1.76,5)*22;
    let value=153+65*n+sp-29*wet-68*hairline+coarse;
    return [value+moss*2,value+moss*8,value-moss*21+2*wet,150+15*n+2*sp-49*hairline+coarse];
  });
  const damp=tex(256,256,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h);
    for(let v=0;v<h;v++)for(let u=0;u<w;u++){
      const x=u/w,y=v/h,wet=sat((.14+noise(x,y,0)+noise(x,y,2)*.40-.29*Math.cos(x*6.28))*2.1);
      const k=(v*w+u)*4,dataValue=249-wet*71+12*noise(x,y,3);
      data.data[k]=data.data[k+1]=data.data[k+2]=dataValue;data.data[k+3]=255;
    }
    ctx.putImageData(data,0,0);
  },false);
  const cement=mat(0xadb0af,{...groundTex,roughnessMap:damp,bumpScale:.071,roughness:.88,metalness:.025});
  const earth=mat(0x686158,{roughness:.97});
  const paved=install(cement,new T.PlaneGeometry(11.0,13.4),root,false);
  paved.rotation.x=-Math.PI*.5;paved.position.set(0,.0033,5.12);
  box(earth,0,-.158,4.75,15,.306,16);
  // Hand-trowelled yard walls with running brick coping (and a wooden back gate).
  function gardenWall(x0,z0,x1,z1,height){
    const len=Math.hypot(x1-x0,z1-z0),cx=(x0+x1)*.5,cz=(z0+z1)*.5,angle=Math.atan2(z0-z1,x1-x0);
    const slab=new T.BoxGeometry(len,height,.22),uv=slab.attributes.uv;
    let shift=range(.07,.30),flip=x0>0||z0>10;
    for(let i=0;i<uv.count;i++){
      const u=flip?1-uv.getX(i):uv.getX(i);
      uv.setXY(i,shift+u*(.9-shift),uv.getY(i)*.77+.024);
    }
    const body=install(wall,slab);
    body.position.set(cx,height*.5,cz);body.rotation.y=angle;
    box(roughJoint,cx,height-.057,cz,len+.083,.11,.287,angle);
    box(sill,cx,height+.019,cz,len+.102,.052,.35,angle);
    const capCount=Math.ceil(len/.21);
    for(let i=0;i<capCount;i++){
      const u=(i+.5)/capCount;
      box(ridgeMat,lerp(x0,x1,u),height+.075,lerp(z0,z1,u),len/capCount-.008,.087,.34,angle,pick([0xced4cb,0xacaea7,0xbdc2b7,0xe3e3dd]));
    }
  }
  gardenWall(-4.65,.17,-4.65,11.0,1.91);
  gardenWall(4.65,10.97,4.65,.18,1.84);
  gardenWall(-4.65,11,1.38,11,1.92);gardenWall(3.45,11,4.65,11,1.92);
  for(const x of [-4.64,1.34,3.46,4.65]){
    box(lowRendered,x,.995,10.98,.311,1.99,.362);
    box(sill,x,2.007,10.98,.438,.095,.526);
  }
  box(roughJoint,2.4,2.088,10.99,2.52,.084,.462);
  for(let i=0;i<13;i++){
    const x=1.52+.147*i;
    box(oldGreen,x,1.026+range(-.018,.018),10.987,.143,1.917,.071);
  }
  for(const h of [.42,1.56]){
    box(edgeGreen,2.4,h,10.915,1.9,.12,.054);
    for(const x of [1.55,3.26])box(rusty,x,h,10.878,.24,.079,.041);
  }
  box(rusty,2.45,1.035,10.906,.286,.067,.053);
  for(const side of [-1,1]){
    box(sill,side*4.502,.055,5.8,.19,.105,10.3);
    for(const z of [2.9,7.1,10.73])box(roughJoint,side*4.524,1.023,z,.253,2.049,.246);
  }
  // Imperfect low ice and snow caught in cracks. Granular edges and drift
  // volumes are real meshes; no blank white decals or snowstorm.
  const snowMat=mat(0xffffff,{vertexColors:true,roughness:.86,metalness:.006,side:T.DoubleSide});
  function snowBank(entries,roof=false){
    const ps=[], cs=[],is=[];
    const c=new T.Color();
    for(const [x,z,rx,rz,thick,weight] of entries){
      const start=ps.length/3,N=Math.round(range(15,22));
      const base=roof?slopeAt(z)+.062:.006;
      const color=roof?0xd1d5d6:0xd7dad9;
      const paint=(p,level,seed)=>{
        const [a,b,d]=p;ps.push(a,b,d);
        c.setHex(color);c.multiplyScalar(Math.max(.36,level-range(.001,.075)));
        if(!roof)c.b*=.985+seed*.027;
        cs.push(c.r,c.g,c.b);
      };
      paint([x,base+thick,z],.95,random());
      for(let j=0;j<N;j++){
        const a=j/N*TAU;
        const wobble=range(.74,1.17)*(.91+Math.sin(a*3.1)*.087);
        const xx=x+Math.cos(a)*rx*wobble,zz=z+Math.sin(a)*rz*wobble;
        const ground=roof?slopeAt(zz)+.043:.006;
        paint([xx,ground+thick*range(.26,.98),zz],lerp(.60,.89,weight)*range(.76,1.05),random());
        const xxx=lerp(x,xx,range(1.10,1.28)),zzz=lerp(z,zz,range(1.07,1.25));
        paint([xxx,roof?slopeAt(zzz)+.037:.008,zzz],range(.37,.61),random());
      }
      for(let j=0;j<N;j++){
        const a=start+1+j*2,b=start+1+(j+1)%N*2;
        is.push(start,b,a,a,b,b+1,a,b+1,a+1);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(is);g.computeVertexNormals();
    install(snowMat,g,root,false);
  }
  const mounds=[];
  for(const s of [-1,1]){
    for(let i=0;i<29;i++){
      const zz=.31+i*.37+range(-.07,.16);
      mounds.push([s*range(4.17,4.40),zz,range(.13,.35),range(.11,.39),range(.015,.063),range(.60,1)]);
    }
    for(let j=0;j<14;j++){
      mounds.push([s*range(1.1,4.09),range(.21,.56),range(.09,.34),range(.072,.204),range(.01,.035),range(.5,.95)]);
    }
  }
  for(let i=0;i<8;i++)mounds.push([range(-4.2,.9),range(10.58,10.86),range(.15,.43),range(.12,.31),range(.03,.077),range(.55,1)]);
  for(const q of [[-1.91,3.21,.20,.14],[3.53,4.65,.39,.34],[-3.6,6.72,.53,.42],[-4.07,8.2,.61,.27],[4.05,9.09,.56,.43],[4.17,2.28,.34,.28]])mounds.push([...q,range(.011,.033),.77]);
  snowBank(mounds);
  const frozenRoof=[];
  for(let j=0;j<30;j++){
    const x=range(-4.45,4.49), z=range(-2.85,.48);
    if((x<-2.15&&z>-.85)||(x>2.9&&z< -1.53)||random()>.80)
      frozenRoof.push([x,z,range(.13,.35),range(.08,.23),range(.009,.024),.61]);
  }
  snowBank(frozenRoof,true);
  // Period courtyard details: glazed crock, wet brushwood, a steel roadster.
  function lathe(m,pts,x,y,z,amt=24,parent=root){
    const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),amt);
    const o=install(m,g,parent,true);o.position.set(x,y,z);return o;
  }
  const clay=mat(0x6e4e3d,{roughness:.71,metalness:.043});
  const clayDark=mat(0x4c3a33,{roughness:.77});
  const timber=mat(0x6d5845,{roughness:.95});
  const scuff=mat(0x9b7c60,{roughness:.98});
  const zinc=mat(0x717571,{roughness:.54,metalness:.3});
  lathe(clay,[[0,0],[.257,0],[.306,.042],[.379,.37],[.364,.50],[.318,.68],[.273,.724],[.259,.755],[.304,.765],[.301,.822],[.266,.809],[.256,.771],[.249,.71]],-3.62,.025,1.014,32);
  lathe(clayDark,[[0,0],[.253,0],[.283,.023],[.282,.039],[.21,.064],[.055,.068],[.048,.100],[.066,.120],[0,.12]],-3.62,.835,1.014,32);
  cyl(sill,-3.62,.04,1.014,.44,.068);
  for(let j=0;j<10;j++){
    const zz=range(1.18,1.83),x=range(3.21,3.79),dx=range(-.14,.21),yy=range(.07,.238);
    tube(timber,[x,yy,zz],[x+.49,yy+dx*.36,zz+dx],range(.038,.092));
    tube(scuff,[x-.006,yy,zz],[x+.009,yy+dx*.012,zz+dx*.032],range(.042,.07));
  }
  tube(timber,[3.86,.32,.81],[4.17,1.60,.214],.028);
  for(let n=0;n<39;n++){
    const x=range(3.71,4.04),z=range(.73,.91);
    tube(timber,[x,.014+range(0,.075),z],[3.88+range(-.063,.061),.47+range(-.098,.044),.733+range(-.02,.047)],range(.005,.009),pole,pick([0xb6a380,0xd5c4a0,0x897048]));
  }
  for(const y of [.316,.35])tube(rusty,[3.799,y,.803],[3.97,y,.803],.018,pole,null,.028);
  const bike=new T.Group();bike.position.set(-4.066,.006,3.56);bike.rotation.y=1.51;bike.rotation.x=.111;root.add(bike);
  const tire=mat(0x242623,{roughness:.90});
  const bikeSteel=mat(0x39413d,{roughness:.65,metalness:.53});
  const bikeSilver=mat(0x909188,{roughness:.42,metalness:.71});
  const saddle=mat(0x2c2522,{roughness:.90});
  const rodOn=(m,p,q,r)=>{
    const diff=V(q[0]-p[0],q[1]-p[1],q[2]-p[2]),l=diff.length();
    const o=install(m,new T.CylinderGeometry(r,r,l,7),bike);o.position.fromArray(p);o.position.addScaledVector(diff,.5);o.quaternion.setFromUnitVectors(ul,diff.normalize());return o;
  };
  for(const x of [-.58,.58]){
    const w=install(tire,new T.TorusGeometry(.347,.026,9,49),bike);w.position.set(x,.373,0);
    const rim=install(bikeSilver,new T.TorusGeometry(.328,.008,5,41),bike);rim.position.copy(w.position);
    const g=new T.BufferGeometry(),p=[];
    for(let j=0;j<32;j++){
      const phi=j/32*TAU;
      p.push(x,.373,(j%2?.028:-.028),x+.328*Math.cos(phi),.373+.328*Math.sin(phi),0);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    bike.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x868981,transparent:true,opacity:.71})));
    const f=install(bikeSteel,new T.TorusGeometry(.383,.013,6,31,Math.PI*1.05),bike);f.position.copy(w.position);f.rotation.z=-.028;
    rodOn(bikeSilver,[x,.374,-.054],[x,.374,.054],.036);
  }
  const top=[-.257,1.005,0],front=[.391,.961,0],bottom=[.024,.402,0],rear=[-.58,.373,0],fork=[.58,.373,0];
  for(const [a,b,r] of [[top,front,.019],[front,bottom,.026],[bottom,top,.022],[rear,top,.018],[rear,bottom,.016],[front,fork,.023],[top,[-.263,1.114,0],.023],[front,[.372,1.18,0],.017],[[-.63,.81,0],[-.20,.812,0],.013]])rodOn(bikeSteel,a,b,r);
  for(const s of [-1,1]){
    rodOn(bikeSilver,[.371,1.166,0],[.357,1.184,.161*s],.012);
    rodOn(saddle,[.357,1.184,.161*s],[.292,1.172,.236*s],.016);
    rodOn(bikeSilver,[.044,.409,.063*s],[.102,.428,.139*s],.008);
    rodOn(saddle,[.102,.428,.136*s],[.120,.432,.215*s],.022);
  }
  const seat=install(saddle,new T.SphereGeometry(1,12,8),bike);
  seat.position.set(-.282,1.107,0);seat.scale.set(.144,.032,.085);
  const hub=install(bikeSilver,new T.TorusGeometry(.085,.011,7,22),bike);
  hub.position.set(.024,.402,.037);
  // Sparse red paper, a spent firecracker string and charcoal smudge on real wet cement.
  const scraps=mat(0xffffff,{side:T.DoubleSide,roughness:1});
  const burned=mat(0x3a3432,{roughness:.94,transparent:true,opacity:.51,depthWrite:false});
  const dust=install(burned,new T.CircleGeometry(.146,17),root,false);
  dust.position.set(-1.65,.008,3.60);dust.rotateX(-Math.PI/2);dust.scale.y=1.33;
  const papGeo=new T.BufferGeometry(),pp=[],pc=[];
  for(let j=0;j<71;j++){
    const ang=range(0,TAU),d=Math.pow(random(),1.8)*1.03+.043;
    const x=-1.65+Math.cos(ang)*d,z=3.6+Math.sin(ang)*d*.72;
    const sx=range(.006,.028),sz=range(.008,.037),yaw=range(0,TAU);
    const y=.011+range(0,.014),mx=Math.cos(yaw)*sx,mz=Math.sin(yaw)*sx;
    const nx=-Math.sin(yaw)*sz,nz=Math.cos(yaw)*sz;
    pp.push(x-mx,y,z-mz,x+mx,y+.005,z+mz,x+nx,y+.002,z+nz);
    rgb.setHex(pick([0xa44837,0x903d32,0x953b32,0xc65742,0x613a32,0xbc7759]));
    for(let k=0;k<3;k++)pc.push(rgb.r*(1+.04*k),rgb.g,rgb.b);
  }
  papGeo.setAttribute('position',new T.Float32BufferAttribute(pp,3));papGeo.setAttribute('color',new T.Float32BufferAttribute(pc,3));papGeo.computeVertexNormals();
  scraps.vertexColors=true;install(scraps,papGeo,root,false);
  tube(rusty,[-1.71,.008,3.48],[-1.31,.012,3.74],.007);
  for(let j=0;j<9;j++)primitive(pole,scraps,-1.74+range(-.168,.26),.024,3.53+range(-.16,.17),.010,.038,.010,V(.7,.04,.6).normalize());
  // Winter elm above the enclosing wall. Branches taper and divide in
  // space so the sky framing changes when the visitor looks back outside.
  const bark=mat(0xffffff,{roughness:1});
  function elm(x,z,scale){
    function branch(start,v,len,r,depth){
      const k=v.clone().normalize(),end=V(...start).addScaledVector(k,len).toArray();
      const join=start.map((e,i)=>lerp(e,end[i],.53));
      join[0]+=range(-.12,.12)*scale;join[2]+=range(-.14,.12)*scale;
      tube(bark,start,join,r,pole,pick([0x4c4c47,0x51504b,0x55554d,0x605c52]));
      tube(bark,join,end,r*.81,pole,pick([0x4c4c47,0x565852,0x4c4d49,0x4b4d49]));
      if(depth===0)return;
      let branches=depth===4?3:2;
      for(let i=0;i<branches;i++){
        const factor=i===0?.91:i===1?.61:.29;
        const p=start.map((a,j)=>lerp(a,end[j],factor));
        const dir=V(k.x+range(-.64,.68),k.y+range(-.65,.26),k.z+range(-.48,.5));
        if(i===1){dir.x+=Math.sin(depth*3.5+x)*.91;dir.z+=Math.cos(depth*3.3+z)*.56;}
        branch(p,dir,len*range(.66,.86),r*range(.46,.63),depth-1);
      }
    }
    branch([x,-.22,z],V(.10,.99,-.12),2.85*scale,.143*scale,4);
  }
  elm(.25,13.1,1.01);elm(5.78,-3.15,.87);
  // Modest paper lantern. Printed paper catches warm practical light.
  const lanternGroup=new T.Group();lanternGroup.position.set(1.397,2.638,.406);root.add(lanternGroup);
  tube(rusty,[1.386,2.82,.141],[1.396,2.825,.433],.017);
  tube(rusty,[1.387,2.82,.143],[1.395,2.636,.430],.011);
  const umber=mat(0x664c30,{roughness:.85,metalness:.18});
  const crimson=mat(0xb34825,{roughness:.78,emissive:0xd06420,emissiveIntensity:.47});
  lathe(crimson,[[.043,-.294],[.108,-.273],[.164,-.230],[.187,-.153],[.185,-.086],[.151,-.037],[.100,-.010],[.053,0]],0,0,0,24,lanternGroup);
  lathe(umber,[[.067,-.014],[.075,-.012],[.075,.015],[.066,.019]],0,0,0,24,lanternGroup);
  lathe(umber,[[.052,-.309],[.071,-.307],[.071,-.282],[.060,-.271]],0,0,0,24,lanternGroup);
  for(let i=0;i<6;i++){
    const r=.108+.078*Math.sin((i+.25)/6*Math.PI),y=-.277+i*.045;
    const rim=install(umber,new T.TorusGeometry(r,.0045,5,28),lanternGroup);
    rim.position.y=y;rim.rotation.x=Math.PI*.5;
  }
  const tassel=install(crimson,new T.ConeGeometry(.025,.147,9),lanternGroup);
  tassel.position.y=-.404;tassel.rotation.z=Math.PI;
  const glow=new T.PointLight(0xffa462,4.1,3.45,2);
  glow.position.set(.002,-.174,.15);lanternGroup.add(glow);
  flush();
  // Consolidate the non-instanced joinery by material to keep the cold-start
  // shadow pass and every subsequent render economical on handheld devices.
  function consolidate(parent){
    const groups=new Map();
    for(const o of parent.children){
      if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.vertexColors)continue;
      const key=o.material.uuid+o.castShadow;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(o);
    }
    for(const group of groups.values()){
      if(group.length<2)continue;
      const pos=[],normals=[],uvs=[],idx=[];
      let n=0;
      for(const o of group){
        o.updateMatrix();
        const geo=o.geometry.clone().applyMatrix4(o.matrix),p=geo.attributes.position;
        pos.push(...p.array);normals.push(...geo.attributes.normal.array);
        if(geo.attributes.uv)uvs.push(...geo.attributes.uv.array);
        else for(let j=0;j<p.count;j++)uvs.push(0,0);
        if(geo.index)for(const k of geo.index.array)idx.push(k+n);
        else for(let k=0;k<p.count;k++)idx.push(k+n);
        n+=p.count;parent.remove(o);o.geometry.dispose();geo.dispose();
      }
      const joined=new T.BufferGeometry();
      joined.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      joined.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      joined.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
      joined.setIndex(idx);
      install(group[0].material,joined,parent,group[0].castShadow);
    }
  }
  consolidate(root);consolidate(bike);consolidate(lanternGroup);
  for(const o of root.children)if(o.isGroup&&o!==bike&&o!==lanternGroup)consolidate(o);
  // Small exterior light spill at the foot of the threshold, no unseen indoor source.
  const spill=new T.PointLight(0xffbe87,8.5,3.3,2);
  spill.position.set(.23,.44,-.125);root.add(spill);
  function update(t,_dt,reduced){
    lanternGroup.rotation.x=reduced?0:Math.sin(t*.86)*.019;
    lanternGroup.rotation.z=reduced?0:Math.sin(t*.71+.5)*.023;
  }
  return {update};
}

