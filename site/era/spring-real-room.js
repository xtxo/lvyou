// The northern home's interior: no image backdrops, only modeled solids and
// locally synthesized material maps. Coordinates use metres, y=0.18 at floor.
export function makeRoom(T, scene) {
  const root = new T.Group(); root.name='Beifang • interior'; scene.add(root);
  let seed=10239;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rn=(a,b)=>a+rand()*(b-a), TAU=Math.PI*2, V=(...a)=>new T.Vector3(...a);
  const material=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.84,...opts});
  const shapes=[];
  function obj(g,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,parent=root,baked=true){
    const o=baked?new T.Object3D():new T.Mesh(g,m);
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz,'YXZ');
    if(baked){o.updateMatrix();shapes.push([g,m,o.matrix])}
    else parent.add(o);
    return o;
  }
  const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,16,11),tube=new T.CylinderGeometry(1,1,1,17,1);
  // Rounded fillets make the bulb, painted edges and instrument casing shade physically.
  function bevel(w,h,d,r){
    const g=new T.BoxGeometry(w,h,d,8,8,8),p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const [x,y,z]=[p.getX(i),p.getY(i),p.getZ(i)];
      const move=(u,a)=>{
        const q=Math.abs(u),j=q/a,edge=a-r;
        return Math.sign(u)*(j<.75?q*edge/(a*.75):edge+r*(j-.75)*4);
      };
      const a=V(move(x,w/2),move(y,h/2),move(z,d/2)),b=V(
        T.MathUtils.clamp(a.x,-w/2+r,w/2-r),T.MathUtils.clamp(a.y,-h/2+r,h/2-r),T.MathUtils.clamp(a.z,-d/2+r,d/2-r));
      const normal=a.clone().sub(b).normalize(); b.addScaledVector(normal,r);
      p.setXYZ(i,b.x,b.y,b.z);n.setXYZ(i,normal.x,normal.y,normal.z);
    }return g;
  }
  function roundFrame(){
    // A real opening: the glass must not be covered by a flat trim slab.
    function trace(path,w,h,r){
      path.moveTo(-w/2+r,-h/2);path.lineTo(w/2-r,-h/2);path.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
      path.lineTo(w/2,h/2-r);path.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
      path.lineTo(-w/2+r,h/2);path.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
      path.lineTo(-w/2,-h/2+r);path.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return path;
    }
    const o=trace(new T.Shape(),1.138,.818,.069);
    o.holes.push(trace(new T.Path(),1.018,.696,.056));
    return new T.ExtrudeGeometry(o,{depth:.024,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.009,bevelThickness:.008,curveSegments:8});
  }
  const mesh=(...a)=>obj(...a);
  const block=(...a)=>obj(box,...a);
  const melon=(...a)=>obj(sphere,...a);
  const cylinder=(m,x,y,z,r,height,rx=0,ry=0,rz=0)=>obj(tube,m,x,y,z,r,height,r,rx,ry,rz);
  function rod(m,a,b,r){
    const axis=V(...b).sub(V(...a)), len=axis.length(), mid=V(...a).addScaledVector(axis,.5);
    const o=new T.Object3D();
    o.position.copy(mid);o.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());o.scale.set(r,len,r);o.updateMatrix();
    shapes.push([tube,m,o.matrix]);
  }
  const lathe=(pts,steps=32)=>new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),steps);
  const torus=(r,t=.009)=>new T.TorusGeometry(r,t,8,40);
  const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function tex(can,color=true,repeat=false,aniso=4){
    const t=new T.CanvasTexture(can);
    if(color)t.colorSpace=T.SRGBColorSpace;
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=aniso;return t;
  }
  // Multi-octave periodic, seeded value noise. Bump is separate from color.
  function field(sz,layers,name){
    const c=canvas(sz),g=c.getContext('2d'),data=g.createImageData(sz,sz);
    const oct=layers.map(([n,a])=>[n,a,Float32Array.from({length:n*n},rand)]);
    for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
      let v=0;
      for(const [n,a,arr] of oct){
        const xx=x*n/sz,yy=y*n/sz,i=xx|0,j=yy|0;
        let u=xx-i,t=yy-j;u=u*u*(3-2*u);t=t*t*(3-2*t);
        const j0=j*n,j1=((j+1)%n)*n,i1=(i+1)%n;
        v+=a*((arr[j0+i]*(1-u)+arr[j0+i1]*u)*(1-t)+(arr[j1+i]*(1-u)+arr[j1+i1]*u)*t-.5);
      }
      v+=(rand()-.5)*12;
      const k=(y*sz+x)*4;
      const pal=name==='plaster'?[122,115,103]:name==='green'?[73,76,64]:name==='floor'?[99,92,82]:name==='iron'?[101,94,86]:[120,118,111];
      data.data[k]=pal[0]+v;data.data[k+1]=pal[1]+v;data.data[k+2]=pal[2]+v;data.data[k+3]=255;
    }g.putImageData(data,0,0);return c;
  }
  function aging(c,side=0){
    const g=c.getContext('2d'),n=c.width;
    for(let i=0;i<39;i++){
      let x=rn(0,n),y=rn(0,n),rx=rn(9,82),ry=rn(6,38);
      if(side)y=n-rn(0,155);
      g.save();g.translate(x,y);g.scale(rx,ry);
      const s=g.createRadialGradient(0,0,.04,0,0,1);
      s.addColorStop(0,'rgba(47,37,24,'+rn(.035,.18)+')');s.addColorStop(1,'rgba(47,37,24,0)');
      g.fillStyle=s;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(let i=0;i<13;i++){
      let x=rn(4,n-4),y=rn(4,n-4);
      g.strokeStyle='rgba(39,32,29,.32)';g.lineWidth=rn(.35,1.3);g.beginPath();g.moveTo(x,y);
      for(let j=0;j<6;j++){x+=rn(-3,14);y+=rn(-7,8);g.lineTo(x,y)}g.stroke();
    }
    return c;
  }
  function wallMap(name,repaints){
    const c=aging(field(512,[[3,24],[8,16],[20,10],[61,15],[130,9]],name),repaints);
    const bmp=tex(field(256,[[12,68],[35,56],[109,50]],name),false,true);
    return material('#ffffff',{map:tex(c,true,true),bumpMap:bmp,bumpScale:name==='floor'?.047:.024});
  }
  const plaster=wallMap('plaster',false),skirt=wallMap('green',true),floor=wallMap('floor',true),ceiling=wallMap('plaster',true);
  const coldIron=wallMap('iron',true),outside=wallMap('ash',false);
  const shadow=material('#292823',{roughness:1}),warmGrey=material('#52453b');
  function woodMap(chest=false){
    const can=canvas(512),ctx=can.getContext('2d'),pix=ctx.createImageData(512,512);
    const p=chest?[96,57,43]:[91,67,48];
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      let dx=x+.88*Math.sin(y*.094)+Math.sin(y*.019)*4.8;
      for(const [kx,ky] of [[134,236],[338,81]]){
        const dist=Math.hypot((x-kx)*.48,(y-ky)*.092);
        dx+=2.2*Math.exp(-dist*.04)*Math.sin(dist*.89);
      }
      const k=(y*512+x)*4,v=7*Math.sin(dx*.41)+3.4*Math.sin(dx*.92)+2.6*Math.sin(dx*1.85)+(rand()-.5)*9;
      pix.data[k]=p[0]+v;pix.data[k+1]=p[1]+v*.83;pix.data[k+2]=p[2]+v*.72;pix.data[k+3]=255;
    }
    ctx.putImageData(pix,0,0);
    for(let i=0;i<180;i++){
      const x=rn(0,512),y=rn(0,512),ll=rn(1,24);ctx.lineWidth=rn(.35,1.1);
      ctx.strokeStyle=i%2?'rgba(225,177,104,.24)':'rgba(29,20,17,.36)';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+ll*.13,y+ll);ctx.stroke();
    }
    const map=tex(can,true,true),bump=tex(can,false,true,2);
    return material('#fff',{map,bumpMap:bump,bumpScale:.027,roughness:.64});
  }
  const wood=woodMap(),lacquer=woodMap(true),flatWood=material('#624834');
  const rubbed=material('#79614c',{roughness:.79}),flourMat=material('#cac0a3',{roughness:1});
  const black=material('#282724',{roughness:.77}),steel=material('#837966',{metalness:.48,roughness:.45});
  const coat=material('#666d66',{roughness:.8,metalness:.13}),greenWood=material('#4f5247',{roughness:.89});
  function brickMap(){
    const c=canvas(512),g=c.getContext('2d');
    g.fillStyle='#41413e';g.fillRect(0,0,512,512);
    for(let row=0;row<12;row++)for(let i=-1;i<6;i++){
      const x=i*102.4+(row%2)*51.2,y=row*42.66,d=rn(64,104);
      g.fillStyle='rgb('+d+','+(d-2)+','+(d-2)+')';
      g.fillRect(x+1,y+2,99.4,39.66);
      g.fillStyle='#ffffff16';g.fillRect(x+2,y+2,98,2);
    }
    for(let i=0;i<18000;i++){
      g.fillStyle=i%2?'#fff1':'#0002';g.fillRect(rn(0,512),rn(0,512),rn(.6,3.2),rn(.6,2.9));
    }
    const m=tex(c,true,true);m.repeat.set(3,1);return material('#efebdc',{map:m,bumpMap:m,bumpScale:.035});
  }
  const ashBrick=brickMap();
  block(floor,0,.12,-3,9.1,.118,6.03);
  // Concrete slabs laid by hand.
  for(let i=0;i<7;i++){
    const z=-.48-i*.85;
    block(shadow,0,.1802,z,9.04,.0006,rn(.004,.014));
    for(let j=-3;j<=3;j++){
      const x=j*1.27+(i%2)*.48;
      if(x<4.5)block(shadow,x,.1803,z+.41,rn(.004,.012),.00055,.835);
    }
  }
  for(const s of [-1,1]){
    block(plaster,4.63*s,1.61,-3,.15,2.87,6.05);
    block(ashBrick,4.716*s,1.59,-3,.037,2.94,6.12);
    block(skirt,4.541*s,.624,-3,.045,.888,6.0);
    block(warmGrey,4.507*s,.241,-3,.052,.122,6.0);
  }
  // Masonry behind the cabinetry has an actual opening for the windows.
  const backz=-5.97,winL=-4.04,winR=-.86,winW=winR-winL,winB=1.21,winT=2.67;
  const backWall=(xx,w,b,t)=>{
    block(plaster,xx,(b+t)/2,backz,w,t-b,.157);
    block(ashBrick,xx,(b+t)/2,backz-.09,w,t-b,.033);
  };
  backWall((-4.55+winL)*.5,.51,.18,3.03);
  backWall((4.55+winR)*.5,4.55-winR,.18,3.03);
  backWall((winL+winR)*.5,winW,.18,winB);
  backWall((winL+winR)*.5,winW,winT,3.03);
  block(skirt,0,.62,backz+.092,9.08,.88,.05);
  block(warmGrey,0,.24,backz+.125,9.06,.12,.059);
  block(ceiling,0,3.07,-3,9.18,.10,6.04);
  for(const z of [-5.06,-3.19,-1.68])block(wood,0,2.954,z,9.11,.144,.138);
  for(const s of [-1,1])block(wood,s*4.42,2.901,-2.96,.23,.20,6.03);
  const sill=-2.45;
  block(rubbed,sill,1.237,backz+.16,3.28,.095,.43);
  for(const s of [-1,1])block(greenWood,sill+s*winW*.49,(winT+winB)/2,backz+.045,.116,winT-winB,.16);
  for(const y of [1.28,1.86,2.50,2.645])block(greenWood,sill,y,backz+.04,3.15,.085,.174);
  const frostCv=field(384,[[2,40],[4,22],[12,14],[20,24],[70,28],[190,18]],'ash');
  const fc=frostCv.getContext('2d');
  let vgrad=fc.createLinearGradient(0,0,0,384);vgrad.addColorStop(0,'#a0b4c88e');vgrad.addColorStop(.55,'#48627d55');vgrad.addColorStop(1,'#99b1c38f');fc.fillStyle=vgrad;fc.fillRect(0,0,384,384);
  for(let i=0;i<360;i++){
    const x=rn(0,384),y=rand()>.42?rn(285,384):rn(0,40);
    fc.fillStyle='rgba(241,245,255,'+rn(.05,.30)+')';fc.fillRect(x,y,rn(.5,3),rn(1,124)*.45);
  }
  const frost=tex(frostCv,true,true),glass=new T.MeshStandardMaterial({
    color:'#88a6c6',map:frost,emissive:'#96b3d8',emissiveMap:frost,emissiveIntensity:.45,roughness:.73,metalness:.02,
  });
  for(let i=0;i<4;i++){
    const x=winL+.416+i*.785;
    block(glass,x,(winT+winB)/2,backz-.018,.77,1.404,.046);
    if(i)block(greenWood,x-.385,(winT+winB)/2,backz+.06,.063,1.40,.174);
  }
  function paperMap(w,h,str,bg,fg,draw){
    const c=canvas(w,h),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);
    for(let i=0;i<1000;i++){g.fillStyle=i%2?'#fff1':'#3212';g.fillRect(rn(0,w),rn(0,h),rn(.5,2),rn(.5,2))}
    if(str){g.textAlign='center';g.textBaseline='middle';g.font='700 '+Math.round(w*.69)+'px "Noto Serif CJK SC",STKaiti,KaiTi,"Microsoft YaHei",serif';g.fillStyle=fg;g.fillText(str,w*.5,h*.51)}
    draw?.(g,w,h);return tex(c);
  }
  const paperGeo=new T.PlaneGeometry(1,1);
  const fu=new T.MeshStandardMaterial({map:paperMap(256,256,'福','#9e2f31','#432326',(g,w,h)=>{
    g.strokeStyle='#f6b97d64';g.lineWidth=3;g.strokeRect(8,8,w-16,h-16);
    for(const x of [22,234])for(const y of [22,234]){
      g.beginPath();g.arc(x,y,10,0,TAU);g.stroke();
    }
  }),roughness:.88});
  mesh(paperGeo,fu,-2.06,2.14,backz+.073,.44,.44,1,0,0,Math.PI*.25);
  function flower(g,x,y,r,shade){
    for(let i=0;i<11;i++){
      const a=i*TAU/11;
      g.save();g.translate(x+Math.cos(a)*r*.54,y+Math.sin(a)*r*.47);g.rotate(a);
      g.fillStyle=shade[i%shade.length];g.beginPath();g.ellipse(0,0,r*.54,r*.28,0,0,TAU);g.fill();g.restore();
    }
    g.fillStyle='#d4b394';g.beginPath();g.ellipse(x,y,r*.26,r*.22,0,0,TAU);g.fill();
  }
  const floral=paperMap(256,256,'','#ac9985','',(g)=>{
    for(let i=0;i<20;i++){
      const x=rn(0,256),y=rn(0,256),r=rn(7,18);
      g.fillStyle='#696d51';g.beginPath();g.ellipse(x-r*.4,y+r*.6,r*.69,r*.25,-.62,0,TAU);g.fill();
      flower(g,x,y,r,['#97564c','#bd8175','#ad675c','#c5a087']);
    }
    for(let i=0;i<256;i+=2){g.fillStyle='#3b29220e';g.fillRect(i,0,1,256)}
  });
  const flowerCloth=material('#efdbba',{map:floral,side:T.DoubleSide,bumpMap:floral,bumpScale:.018});
  function curtain(x0,w){
    const g=new T.PlaneGeometry(w,1.62,18,21),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),s=x/w+.5;
      const z=.032*Math.cos(s*TAU*4.2)+.028*Math.sin(s*TAU*1.5);
      p.setXYZ(i,x*(.98+.06*y),y-.025*Math.sin(s*6)*(y<0?1:.5),z);
    }g.computeVertexNormals();mesh(g,flowerCloth,x0,1.98,backz+.169,1,1,1,0,-.048);
  }
  rod(black,[-4.21,2.823,backz+.13],[-.68,2.823,backz+.13],.013);
  curtain(-3.82,.40);curtain(-.82,.39);
  for(let i=0;i<7;i++)mesh(torus(.021,.004),steel,-.63-i*.067,2.801,backz+.14,1,1,1,0,Math.PI*.5);
  for(let i=0;i<7;i++)mesh(torus(.021,.004),steel,-4.0+i*.059,2.801,backz+.14,1,1,1,0,Math.PI*.5);
  // Heavy cast-iron radiator and its separately modeled pipes/feet.
  const rib=bevel(.208,.74,.19,.045);
  for(let i=0;i<16;i++){
    const x=-3.91+i*.18;
    mesh(rib,coldIron,x,.72,-5.60);
    mesh(rib,coldIron,x,.72,-5.49,.36,.92,.52);
    melon(coat,x,1.075,-5.568,.094,.027,.10);
    cylinder(coldIron,x,.326,-5.565,.047,.11);
  }
  rod(coldIron,[-4,.92,-5.58],[-1.05,.92,-5.58],.061);
  rod(coldIron,[-4,.44,-5.58],[-1.05,.44,-5.58],.061);
  rod(coldIron,[-1.18,1.04,-5.59],[-.96,1.04,-5.59],.035);
  rod(coldIron,[-.97,.246,-5.59],[-.97,1.07,-5.59],.034);
  rod(coldIron,[-.94,1.04,-5.59],[-.94,1.04,-5.90],.031);
  // Bent electrical flex, ceramic socket, pendant and warm filament.
  const bulbShape=lathe([[0,-.10],[.049,-.089],[.076,-.058],[.084,-.023],[.080,.014],[.066,.048],[.042,.069],[.034,.087],[.033,.111],[0,.115]]);
  const wire=material('#35312a',{roughness:1});
  rod(wire,[4.48,2.821,-2.9],[4.46,2.963,-3.17],.006);
  rod(wire,[4.46,2.963,-3.17],[-.66,2.963,-3.17],.006);
  rod(wire,[-.66,2.963,-3.17],[-.72,2.72,-3.19],.006);
  cylinder(material('#b7ac91'),-.72,2.697,-3.19,.043,.069);
  const bulbMat=material('#e9d0aa',{emissive:'#ffc58b',emissiveIntensity:3.8,roughness:.25});
  mesh(bulbShape,bulbMat,-.72,2.59,-3.19,1.11,1.11,1.11);
  function light(col,intensity,distance,x,y,z){
    const l=new T.PointLight(col,intensity,distance,2);l.position.set(x,y,z);root.add(l);return l;
  }
  light('#ffdaac',25,8,-.72,2.498,-3.19);
  light('#b2c3da',3,4.8,-2.45,1.73,-5.646);
  const tvLight=light('#abc0d6',1.4,3.6,2.54,1.46,-4.67);
  light('#ffd2a1',4.6,5,2.95,2.69,-2.56);

  // Brown, hand-rubbed lacquer TV cabinet with bevels, drawers, knobs and books.
  const cx=2.51,cz=-5.42,top=1.36;
  mesh(bevel(2.88,.11,.89,.024),lacquer,cx,top-.059,cz);
  block(lacquer,cx,.821,cz,2.75,.98,.805);
  block(shadow,cx,.369,cz+.42,2.62,.10,.056);
  for(const s of [-1,1]){
    for(const sz of [-1,1])mesh(bevel(.14,.217,.13,.024),lacquer,cx+s*1.239,.292,cz+sz*.315);
    mesh(bevel(.86,.551,.074,.018),lacquer,cx+s*.866,.717,cz+.42);
    mesh(bevel(.825,.230,.072,.011),lacquer,cx+s*.866,1.137,cz+.427);
    mesh(bevel(.71,.390,.04,.029),lacquer,cx+s*.866,.716,cz+.475);
    melon(steel,cx+s*.866,1.155,cz+.478,.058,.032,.035,0,0,s*.11);
    melon(steel,cx+s*.562,.86,cz+.505,.028,.029,.019);
  }
  block(warmGrey,cx,.787,cz+.417,.83,.836,.04);
  block(black,cx,.798,cz+.444,.69,.702,.045);
  for(let i=0;i<3;i++)block(lacquer,cx,.495+.26*i,cz+.467,.68,.057,.072);
  const bookMatt=[material('#777462'),material('#b7a391'),material('#70463d'),material('#526560'),material('#574e4c')];
  for(let i=0;i<9;i++){
    const y=i<5?.645:.904,xx=cx-.28+(i%5)*.124,w=rn(.035,.089),h=rn(.11,.194);
    block(bookMatt[i%bookMatt.length],xx,y,cz+.495,w,h,.063,0,0,-.092*i);
  }
  // Actual stitched cloth hanging from the cabinet edge, alpha is produced from
  // decorative crochet thread, not cut from a photo.
  const doilyCv=canvas(512,128),dc=doilyCv.getContext('2d');
  dc.lineWidth=1.9;dc.strokeStyle='#b49c78';
  for(let i=0;i<7;i++){
    const cx=21+i*76;
    for(let j=0;j<10;j++){
      const a=j*TAU/10;
      dc.beginPath();dc.ellipse(cx+14*Math.cos(a),49+14*Math.sin(a),14,5,a,0,TAU);dc.stroke();
    }
    for(let k=0;k<6;k++){dc.beginPath();dc.arc(cx,49,k*4.9+5,0,TAU);dc.stroke()}
  }
  dc.strokeStyle='#c9b398';dc.lineWidth=1;
  for(let y=0;y<101;y+=5){
    for(let x=-7;x<522;x+=6){
      if(y>73&&y-73>19*Math.abs(Math.sin(x*Math.PI/40)))continue;
      dc.beginPath();dc.moveTo(x,y);dc.lineTo(x+4,y+5);dc.lineTo(x+8,y);dc.stroke();
    }
  }
  const doily=material('#e8d4b6',{map:tex(doilyCv),alphaTest:.25,side:T.DoubleSide});
  const matlay=new T.PlaneGeometry(1.45,.51,24,9),dl=matlay.attributes.position;
  for(let i=0;i<dl.count;i++){
    const x=dl.getX(i),v=(dl.getY(i)+.255)/.51;
    let y=top+.003,z=cz+.097+v*.39;
    if(v>.85){const a=(v-.85)/.15;y-=a*.19;z+=.039+.022*Math.sin(x*36)*a}
    dl.setXYZ(i,x+cx-.08,y,z);
  }matlay.computeVertexNormals();mesh(matlay,doily,0,0,0);
  const casing=material('#3c3b38',{roughness:.49,bumpMap:tex(field(128,[[5,22],[31,13],[90,18]],'iron'),false),bumpScale:.022});
  const trim=material('#33312e',{roughness:.68,metalness:.1});
  const backCasing=material('#383633',{roughness:.75});
  const tvX=2.51,tvY=1.865,tvZ=-5.365;
  const tv=bevel(1.29,1.01,.51,.089);
  mesh(tv,backCasing,tvX,tvY-.011,tvZ-.12,.99,.91,1.02);
  mesh(tv,casing,tvX,tvY,tvZ+.07);
  mesh(roundFrame(),trim,tvX,tvY+.017,tvZ+.35);
  for(let i=0;i<5;i++){
    mesh(bevel(.055,.026,.012,.005),i===0?steel:trim,tvX-.43+i*.069,tvY-.416,tvZ+.333);
  }
  for(let i=0;i<10;i++)block(black,tvX+.336+(i%5)*.029,tvY-.401-((i/5)|0)*.035,tvZ+.328,.015,.009,.007);
  const dot=new T.MeshBasicMaterial({color:'#b04b22',toneMapped:false});
  melon(dot,tvX-.49,tvY-.414,tvZ+.341,.013,.01,.008);
  // Convex glass CRT, rounded corners and an independent raster.
  function screen(){
    const g=new T.PlaneGeometry(1.048,.721,34,25),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),u=x/.524,v=y/.3605,ab=Math.abs(u*v);
      p.setXYZ(i,x*(1-.059*Math.pow(ab,6)),y*(1-.077*Math.pow(ab,6)),.031*(1-u*u*.62-v*v*.40));
    }g.computeVertexNormals();return g;
  }
  const tape=canvas(256,176),tc=tape.getContext('2d');
  const tapeTex=tex(tape);
  const phosphor=material('#9b8a92',{map:tapeTex,emissive:'#d7cad4',emissiveMap:tapeTex,emissiveIntensity:1.24,roughness:.36,metalness:.035});
  mesh(screen(),phosphor,tvX,tvY+.021,tvZ+.365);
  let tune=0,last=-1,clicked=-99;
  const title=['春','家','戏','夜'];
  const palette=[['#453851','#956045','#ffd093'],['#51413b','#9e5647','#f6bba2'],['#26343d','#56717e','#d7c293'],['#382d48','#536286','#d8af83']];
  function raster(t,still){
    const g=tc,[bg,beam,end]=palette[tune],w=tape.width,h=tape.height,offset=still?0:Math.sin(t*.5);
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    const wash=g.createRadialGradient(w*.52,h*.62,1,w*.52,h*.62,w*.675);
    wash.addColorStop(0,beam);wash.addColorStop(1,bg);g.fillStyle=wash;g.fillRect(0,0,w,h);
    g.globalAlpha=.48;
    for(let i=0;i<6;i++){
      const x=(i+.5)*w/6;
      g.fillStyle=end;g.beginPath();g.arc(x,18,2.2,0,TAU);g.fill();
      const b=g.createLinearGradient(0,18,0,151);
      b.addColorStop(0,end+'73');b.addColorStop(1,end+'06');g.fillStyle=b;
      g.beginPath();g.moveTo(x-2,18);g.lineTo(x+2,18);g.lineTo(x+(i-2)*offset*8+28,h);g.lineTo(x+(i-2)*offset*7-28,h);g.fill();
    }
    g.globalAlpha=.75;g.fillStyle='#e0b693';g.textAlign='center';g.textBaseline='middle';
    g.font='700 37px "Noto Serif CJK SC",KaiTi,SimSun,"Microsoft YaHei",serif';g.fillText(title[tune],128,59);
    for(let i=0;i<5;i++){
      const x=(i+.5)*w/5,y=129+7*Math.sin(i+t*.88);
      g.fillStyle=['#714856','#8f5b40','#82705f','#4e575d','#6e4547'][i];g.beginPath();
      g.moveTo(x-10,y+23);g.quadraticCurveTo(x-8,y-5,x,y-7);g.quadraticCurveTo(x+10,y-5,x+11,y+23);g.fill();
      g.fillStyle='#9d6e52';g.beginPath();g.ellipse(x,y-13,4.7,6,0,0,TAU);g.fill();
    }
    g.globalAlpha=1;g.fillStyle='#18111c27';for(let i=0;i<h;i+=3)g.fillRect(0,i,w,1);
    if(!still && t-clicked<.32){
      const count=10;g.globalAlpha=.25*(1-(t-clicked)/.32);
      for(let i=0;i<count;i++){g.fillStyle=i%2?'#9a9ca5':'#24252e';g.fillRect(rn(0,20),rn(0,174),rn(20,250),rn(1,5));}
      g.globalAlpha=1;
    }
    tapeTex.needsUpdate=true;
  }
  raster(0,true);

  // Thermos with peony enamel, fluted aluminium lip and actual wire handle.
  const thermosCv=canvas(256),th=thermosCv.getContext('2d');
  th.fillStyle='#723c38';th.fillRect(0,0,256,256);
  for(let i=0;i<6900;i++){th.fillStyle=i%2?'#f7d0ab10':'#2b161b20';th.fillRect(rn(0,256),rn(0,256),rn(.45,2.4),rn(.3,2.4))}
  for(const [x,y,r] of [[62,151,30],[97,99,47],[179,169,26]]){
    th.fillStyle='#676d55';th.beginPath();th.ellipse(x+10,y+12,r*.83,r*.26,-.58,0,TAU);th.fill();
    flower(th,x,y,r,['#a87570','#b6867b','#94615e','#c39683']);
  }
  const oldEnamel=material('#f1e9d7',{roughness:.32,metalness:.06});
  const blueRim=material('#38515c',{roughness:.36,metalness:.11});
  const metalLip=material('#8f8b7e',{roughness:.32,metalness:.66});
  const thermoMat=material('#eacfc0',{map:tex(thermosCv),roughness:.39,metalness:.1});
  const thermos=lathe([[0,0],[.115,0],[.122,.025],[.123,.413],[.112,.47],[.085,.50],[.072,.514]]);
  const cap=lathe([[.07,0],[.068,.05],[.064,.093],[.058,.110],[.027,.119],[0,.119]]);
  mesh(thermos,thermoMat,3.634,top,-5.26,1,1,1,0,-1.48);
  mesh(cap,metalLip,3.634,top+.50,-5.26);
  cylinder(metalLip,3.634,top+.454,-5.26,.101,.084);
  cylinder(metalLip,3.634,top+.031,-5.26,.125,.039);
  mesh(torus(.146,.013),flatWood,3.71,top+.257,-5.252,.63,1,1,0,.14);
  const cgeo=lathe([[0,0],[.077,0],[.087,.017],[.090,.134],[.089,.142],[.082,.14],[.079,.023],[0,.023]]);
  function mug(x,y,z,s,a){
    mesh(cgeo,oldEnamel,x,y,z,s,s,s);
    mesh(torus(.089,.005),blueRim,x,y+.141*s,z,s,s,s,-Math.PI/2);
    const xx=x+.091*s*Math.cos(a),zz=z+.091*s*Math.sin(a);
    mesh(torus(.049,.008),oldEnamel,xx,y+.075*s,zz,s*.76,s,s,0,-a);
  }
  mug(3.301,top,-5.113,1.04,.24);mug(3.075,top,-5.092,.92,2.26);
  const tin=material('#9f7a76',{metalness:.25,roughness:.51});
  cylinder(tin,1.285,top+.115,-5.32,.102,.218);
  for(let i=0;i<4;i++)cylinder(metalLip,1.285,top+.012+i*.066,-5.32,.103,.007);
  // Small pots in the imperfect window recess. The leaves are thin curved solids,
  // not alpha-plane plants, and the stem bends into the light.
  const clays=[material('#816951'),material('#77684d'),material('#aca795')],folia=['#475840','#64765a','#798363','#555c3b','#4d6445'].map(c=>material(c,{side:T.DoubleSide}));
  const pot=lathe([[0,0],[.12,0],[.145,.203],[.151,.208],[.149,.228],[.132,.229],[.122,.061],[0,.061]]);
  const soil=material('#413731');
  function plant(x,y,z,s,n){
    mesh(pot,clays[n%3],x,y,z,s,s,s);
    cylinder(soil,x,y+.201*s,z,.129*s,.015*s);
    for(let j=0;j<n*3+7;j++){
      const a=rn(0,TAU),r=rn(.028,.198)*s,h=rn(.20,.638)*s;
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      rod(folia[j%5],[x+dx*.02,y+.20*s,z+dz*.02],[x+dx,y+h,z+dz],.0063*s);
      melon(folia[j%5],x+dx,y+h,z+dz,rn(.023,.056)*s,rn(.005,.015)*s,rn(.065,.121)*s,rn(-.75,.27),a,rn(-.29,.35));
    }
  }
  plant(-3.53,1.284,-5.664,1.03,1);plant(-2.956,1.284,-5.65,.825,2);plant(-1.8,1.282,-5.673,.625,0);

  // A used dining table: worn round tabletop, legs and aprons with soft side grains.
  const tx=-2.974,tz=-3.153,tableY=1.049,rx=1.026,rz=.787;
  const desk=lathe([[0,-.076],[.969,-.076],[.995,-.065],[1.002,-.040],[1,.008],[.992,.019],[.962,.022],[0,.022]],67);
  mesh(desk,wood,tx,tableY-.024,tz,rx,1,rz);
  for(const a of [-2.42,-.75,.75,2.42]){
    const x=tx+Math.sin(a)*.715,z=tz+Math.cos(a)*.518;
    mesh(bevel(.135,.859,.135,.028),flatWood,x,.606,z,1,1,1,Math.cos(a)*.058,0,-Math.sin(a)*.092);
    melon(lacquer,x,.204,z,.075,.026,.072);
  }
  for(const z of [tz-.48,tz+.48])block(lacquer,tx,.925,z,1.45,.098,.106);
  const tabletopPlane=new T.PlaneGeometry(1.96,1.48,1,1);
  const flourCv=canvas(512,384),fl=flourCv.getContext('2d');
  for(let i=0;i<12000;i++){
    const x=rn(0,512),y=rn(0,384),u=(x-256)/248,v=(y-192)/188;
    if(u*u+v*v>1||((u+.11)**2+(v-.3)**2>1.1))continue;
    const a=rn(.034,.31) * Math.exp(-.8*(u*u+v*v));
    fl.fillStyle='rgba(231,219,193,'+a+')';
    fl.beginPath();fl.ellipse(x,y,rn(.28,4),rn(.15,2.2),rn(-.4,.4),0,TAU);fl.fill();
  }
  for(let j=0;j<26;j++){
    const x=rn(131,426),y=rn(141,316),r=rn(1,8),gg=fl.createRadialGradient(x,y,0,x,y,r);
    gg.addColorStop(0,'#e0d3b68a');gg.addColorStop(1,'#e0d3b600');fl.fillStyle=gg;fl.fillRect(x-r,y-r,r*2,r*2);
  }
  const dustM=material('#fdf8ea',{map:tex(flourCv),transparent:true,depthWrite:false,roughness:.98});
  mesh(tabletopPlane,dustM,tx,tableY+.001,tz,1,1,1,-Math.PI/2);
  // Cutting board and kneading pin. Birch knife marks add scale without artwork.
  const boardMat=material('#b49d77',{roughness:.83,map:wood.map,bumpMap:wood.bumpMap,bumpScale:.008});
  mesh(bevel(.72,.029,.39,.013),boardMat,tx+.18,tableY+.014,tz+.20,1,1,1,0,.19);
  const grainStick=lathe([[0,-.33],[.034,-.33],[.044,-.306],[.048,-.266],[.052,-.21],[.054,.21],[.047,.27],[.036,.322],[0,.322]]);
  mesh(grainStick,wood,tx-.12,tableY+.053,tz+.57,1,1,1,Math.PI/2,1.04);
  for(let j=0;j<122;j++){
    const x=rn(-.327,.327),z=rn(-.143,.142);
    block(j%3===0?rubbed:flourMat,tx+.18+x,tableY+.030,tz+.20+z,.01,rn(.0008,.0014),rn(.004,.018),0,rn(0,TAU));
  }
  const plateCv=canvas(512,128),pctx=plateCv.getContext('2d');
  pctx.fillStyle='#cbc5ad';pctx.fillRect(0,0,512,128);
  for(let i=0;i<11;i++){
    const x=16+i*50,y=64,r=rn(8,14);
    for(let j=0;j<3;j++){
      pctx.fillStyle='#586849';pctx.beginPath();pctx.ellipse(x-7+j*6,y+27,r*.6,r*.24,-.75+j*.6,0,TAU);pctx.fill();
    }
    flower(pctx,x,y+13,r,['#a66b56','#a55d56','#bc8274','#bd8f7f']);
  }
  for(let j=0;j<1950;j++){
    const x=rn(0,512),y=rn(0,128);pctx.fillStyle=j%2?'#33292017':'#efddba2a';pctx.fillRect(x,y,rn(.4,2.1),rn(.5,2));
  }
  const bowlmat=material('#f3e9d8',{map:tex(plateCv),roughness:.38,metalness:.06});
  const plateGeom=lathe([[0,0],[.235,0],[.254,.015],[.279,.057],[.300,.102],[.298,.111],[.291,.113],[.286,.106],[.268,.069],[.236,.036],[0,.033]],48);
  const thinBowl=lathe([[0,0],[.135,0],[.154,.011],[.192,.091],[.21,.173],[.207,.18],[.198,.178],[.184,.095],[.142,.021],[0,.019]],42);
  const plateX=tx+.35,plateZ=tz-.36,plateY=tableY+.003;
  mesh(plateGeom,bowlmat,plateX,plateY,plateZ,1.11,1.11,1.11,0,.48);
  mesh(torus(.331,.005),blueRim,plateX,plateY+.121,plateZ,1,1,1,-Math.PI/2);
  mesh(thinBowl,bowlmat,tx-.55,tableY+.003,tz-.48,1,1,1,0,1.14);
  mesh(torus(.207,.005),blueRim,tx-.55,tableY+.182,tz-.48,1,1,1,-Math.PI/2);
  const mince=['#aa7e64','#936b55','#b78a6d','#777750','#697448','#b9a88e','#a58769'].map(c=>material(c,{roughness:.71}));
  const crumb=new T.SphereGeometry(1,7,5);
  for(let i=0;i<128;i++){
    const a=rn(0,TAU),r=Math.sqrt(rand())*.153;
    const x=tx-.55+r*Math.cos(a),z=tz-.48+r*Math.sin(a),rr=rn(.005,.018);
    mesh(crumb,mince[i%7],x,tableY+.086+rn(0,.027)*(1-2*r),z,rr,rn(.004,.010),rr*.78,0,rn(0,TAU),rn(-.44,.44));
  }
  for(const a of [-1,1])rod(wood,[tx-.589+a*.023,tableY+.088,tz-.495],[tx-.69+a*.014,tableY+.442,tz-.585+a*.041],.0066);
  const wrapper=lathe([[0,0],[.058,0],[.065,.0005],[.067,.003],[.061,.005],[0,.007]],23);
  const dough=['#d2bc99','#ead4ae','#d7c39e','#e1cda6'].map(c=>material(c,{roughness:.95}));
  for(let i=0;i<5;i++)mesh(wrapper,dough[i%4],tx+.328+rn(-.008,.01),tableY+.032+i*.003,tz+.235+rn(-.008,.013),1.12,1,1.12);
  mesh(wrapper,dough[2],tx+.075,tableY+.031,tz+.195,1.14,1,1.05);
  // Pinched, crescent-like dough skin with a geometrical seam and pleats.
  function jiaozi(variation){
    const g=new T.BufferGeometry(),pos=[],index=[],uv=[];
    const W=35,L=30;const peak=.066+variation*.002;
    for(let i=0;i<=W;i++){
      const t=i/W,u=t*2-1,s=Math.sqrt(Math.max(.0005,1-u*u)),pleat=1.6*Math.sin(u*29+variation),y0=.014+.009*Math.pow(s,.6),yT=peak*Math.pow(s,.61)+.012;
      for(let j=0;j<=L;j++){
        const a=j/L*TAU,cy=Math.cos(a),sz=Math.sin(a),ridge=Math.pow(Math.max(cy,0),11);
        const xx=u*(.052+variation*.0012)+.0016*ridge*pleat;
        const yy=y0+Math.pow(Math.max(cy,0),.68)*(yT-y0)+.0014*ridge*Math.sin(u*29);
        const zz=.016*(1-u*u)+sz*Math.pow(s,.82)*(.028+(cy<.25?.006:.003))+.0023*ridge*pleat;
        pos.push(xx,yy,zz);uv.push(t,j/L);
      }
    }
    for(let i=0;i<W;i++)for(let j=0;j<L;j++){
      let a=i*(L+1)+j,b=a+(L+1);index.push(a,a+1,b,b,a+1,b+1);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
  }
  const dumplings=[jiaozi(0),jiaozi(1),jiaozi(2),jiaozi(3)];
  const extras=[];
  for(let ring=0;ring<3;ring++){
    for(let j=0;j<([1,6,12][ring]);j++){
      const a=j*TAU/([1,6,12][ring])+rn(-.07,.07),r=ring*.099;
      const x=plateX+r*Math.cos(a),z=plateZ+r*Math.sin(a),geo=dumplings[(j+ring)%4],sc=rn(.88,1.08),y=plateY+.039+(ring===2?.009:0);
      if(ring===2 && j%2===1){
        const o=mesh(geo,dough[j%4],x,y,z,sc,sc,sc,.04,-a-.2,.08,root,false);
        o.visible=false;extras.push({o,y,sc,born:0});
      }else mesh(geo,dough[(j+ring+1)%4],x,y,z,sc,sc,sc,rn(-.11,.11),-a+.19,rn(-.14,.12));
    }
  }
  // Chair with simple crossed supports remains tucked away from the walk lane.
  const chairX=-4.04,chairZ=-3.20;
  mesh(bevel(.62,.078,.58,.024),wood,chairX,.66,chairZ);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const a=chairX+sx*.246,b=chairZ+sz*.215;
    mesh(bevel(.052,.47,.057,.008),flatWood,a,.418,b,1,1,1,sz*.10,0,-sx*.06);
  }
  for(const z of [chairZ-.245,chairZ+.245]){
    mesh(bevel(.053,.82,.064,.012),wood,chairX-.29,.867,z,1,1,1,0,0,.10);
  }
  mesh(bevel(.057,.18,.564,.014),lacquer,chairX-.332,1.258,chairZ,1,1,1,0,0,.10);
  for(let i=0;i<5;i++)mesh(bevel(.028,.40,.037,.008),wood,chairX-.311,1.035,chairZ-.199+i*.10,1,1,1,0,0,.10);
  rod(wood,[chairX-.112,.436,chairZ-.221],[chairX-.112,.436,chairZ+.221],.027);
  // A compact armchair, muted woven plaid cushion at the edge of the room.
  const plaidCv=canvas(256),pdc=plaidCv.getContext('2d');
  pdc.fillStyle='#856858';pdc.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=32){
    pdc.fillStyle='#3532396e';pdc.fillRect(i,0,12,256);pdc.fillRect(0,i,256,12);
    pdc.fillStyle='#d7b8946e';pdc.fillRect(i+13,0,2,256);pdc.fillRect(0,i+13,256,2);
  }
  for(let j=0;j<256;j+=2){
    pdc.fillStyle=j%4?'#1d191822':'#f4e0bd10';pdc.fillRect(j,0,1,256);pdc.fillRect(0,j,256,1);
  }
  const plaid=material('#e6d3b9',{map:tex(plaidCv,true,true),bumpMap:tex(plaidCv,false,true),bumpScale:.008,roughness:.93});
  const ax=3.96,az=-3.75;
  mesh(bevel(.96,.17,.86,.045),plaid,ax,.613,az,1,1,1,0,Math.PI/2);
  mesh(bevel(.96,.66,.17,.045),plaid,ax+.411,.913,az,1,1,1,0,-Math.PI/2,.117);
  block(wood,ax,.43,az,.82,.24,.89);
  for(const s of [-1,1]){
    mesh(bevel(.94,.067,.086,.018),wood,ax,.865,az+s*.491);
    for(const d of [-1,1])mesh(bevel(.088,.737,.081,.015),wood,ax+d*.405,.54,az+s*.467);
  }
  // A small wall almanac with a real date, instead of generic holiday ornament.
  const cal=paperMap(208,304,'','#d7cbb1','',(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle';
    c.font='700 20px "Noto Serif CJK SC",SimSun,serif';c.fillStyle='#753f3a';c.fillText('二〇〇〇',104,29);
    c.fillStyle='#5f4f43';c.fillRect(18,53,172,2);
    c.font='700 77px Georgia,serif';c.fillText('4',104,119);
    c.font='500 19px "Noto Serif CJK SC",SimSun,serif';c.fillText('二月　星期五',104,182);
    c.font='700 29px "Noto Serif CJK SC",SimSun,serif';c.fillStyle='#764538';c.fillText('腊月廿九',104,228);
    c.font='500 19px "Noto Serif CJK SC",SimSun,serif';c.fillText('立春 · 除夕',104,272);
  });
  block(rubbed,.19,2.02,backz+.083,.36,.51,.022);
  mesh(paperGeo,material('#fff3dd',{map:cal}),.19,2.02,backz+.095,.334,.485,1);
  rod(wire,[.018,2.266,backz+.1],[.193,2.495,backz+.097],.004);
  rod(wire,[.367,2.266,backz+.1],[.193,2.495,backz+.097],.004);
  melon(steel,.193,2.495,backz+.094,.012,.013,.015);
  // Corner shelf and sturdy, scarred brown stool against the side wall.
  mesh(bevel(.61,.075,.54,.018),rubbed,4.058,.556,-1.18);
  for(let sx of [-1,1])for(let sz of [-1,1])block(wood,4.058+sx*.235,.363,-1.18+sz*.195,.056,.34,.059,sz*.054,0,-sx*.052);
  const bag=lathe([[0,0],[.119,.001],[.154,.049],[.16,.181],[.109,.249],[.086,.284],[.107,.312],[.100,.316],[.050,.287]],30);
  mesh(bag,flowerCloth,4.132,.598,-1.205,1.08,1,1.05,.05,.3,.04);

  // Bake fixed geometry by material: real vertices, ≈ 35 static draw calls.
  const batches=new Map(), normalMatrix=new T.Matrix3(), a=new T.Vector3(), b=new T.Vector3();
  for(const [g,m,tr] of shapes){
    if(!batches.has(m))batches.set(m,{P:[],N:[],UV:[]});
    const dst=batches.get(m),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,index=g.index;
    normalMatrix.getNormalMatrix(tr);
    const ct=index?index.count:p.count;
    for(let j=0;j<ct;j++){
      const i=index?index.getX(j):j;a.fromBufferAttribute(p,i).applyMatrix4(tr);
      b.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
      dst.P.push(a.x,a.y,a.z);dst.N.push(b.x,b.y,b.z);dst.UV.push(u?.getX(i)||0,u?.getY(i)||0);
    }
  }
  for(const [m,{P,N,UV}] of batches){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));
    const o=new T.Mesh(g,m);root.add(o);o.receiveShadow=true;o.castShadow=m===ceiling||m===plaster||m===lacquer||m===casing;
  }
  let count=0,elapsed=0;
  function update(t,dt,still=false){
    elapsed=t;
    if(!still&&Math.floor(t*10)!==last){raster(t,false);last=Math.floor(t*10);}
    tvLight.intensity=still?1.4:1.33+.28*Math.cos(t*2.13);
    for(let j=0;j<count;j++){
      const d=extras[j],p=still?1:Math.min(1,Math.max(0,(t-d.born)/.66));
      d.o.position.y=d.y+.13*(1-p)**2;
      const v=d.sc*(1+.11*(1-p)*Math.sin(16*p));d.o.scale.set(v,v,v);
    }
  }
  function channel(){
    clicked=elapsed;tune=(tune+1)%4;raster(elapsed,true);return tune;
  }
  function fold(){
    if(count===extras.length){
      for(const d of extras)d.o.visible=false;
      count=0;
    }else{
      const d=extras[count++];d.born=elapsed;d.o.visible=true;
    }
    return count;
  }
  const aoCv=canvas(96),ao=aoCv.getContext('2d');
  const grad=ao.createRadialGradient(48,48,2,48,48,47);
  for(const [k,a] of [[0,.72],[.25,.56],[.56,.29],[.77,.12],[1,0]])grad.addColorStop(k,'rgba(35,25,19,'+a+')');
  ao.fillStyle=grad;ao.fillRect(0,0,96,96);
  const shades=tex(aoCv),shadowDecal=new T.MeshBasicMaterial({map:shades,transparent:true,opacity:.77,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false,side:T.FrontSide});
  function contact(x,y,z,w,d,rz=0){
    const p=new T.Mesh(paperGeo,shadowDecal);p.position.set(x,y,z);p.scale.set(w,d,1);p.rotation.set(-Math.PI/2,0,rz);root.add(p);
  }
  // Broad penumbrae and local grounding in addition to global dusk shadows.
  contact(tx,.181,tz,2.61,1.84);contact(cx,.181,cz,3.43,1.49);
  contact(ax,.181,az,1.34,1.54);contact(-2.51,.181,-5.58,3.6,.69);
  contact(4.06,.181,-1.18,.86,.66);contact(-4.09,.181,-3.19,.89,.82);
  contact(tx-.55,tableY+.002,tz-.48,.52,.48);contact(plateX,tableY+.002,plateZ,.76,.74);contact(tx+.18,tableY+.002,tz+.20,.85,.44,-.19);
  contact(tvX,top+.002,tvZ,1.77,.82);contact(3.65,top+.002,-5.26,.41,.34);
  const obstacles=[
    [-4.41,-1.921,-4.017,-2.344],  // table and tucked chair
    [1.064,3.952,-5.873,-4.932],    // lacquer cabinet
    [3.485,4.473,-4.256,-3.244],   // armchair
    [-4.10,-.89,-5.86,-5.351],     // cast-iron radiator
    [3.752,4.37,-1.46,-.906]       // little stool
  ];
  return {update,fold,channel,obstacles};
}
