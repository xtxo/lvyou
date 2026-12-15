// 北方小院，除夕。All artwork and TV graphics are drawn locally; no media requests.
export function build(T,scene) {
  const pi=Math.PI,tau=pi*2,{sin,cos}=Math,Vec=(...a)=>new T.Vector3(...a);
  let seed=27093;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Batch fixed details by geometry, including decoration on the moving models.
  const lit=new T.MeshLambertMaterial(), flat=new T.MeshBasicMaterial();
  const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,12,8),
        tube=new T.CylinderGeometry(1,1,1,10),tor=new T.TorusGeometry(1,.06,5,24), pebble=new T.DodecahedronGeometry(1);
  const root=new T.Group();scene.add(root);
  const tmp=new T.Object3D(),batches=new Map(),up=Vec(0,1,0);
  function put(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=lit,parent=root) {
    const key=parent.id+':'+mat.id+':'+g.id;
    if(!batches.has(key))batches.set(key,{g,mat,parent,items:[]});
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
    if(typeof rx==='number')tmp.rotation.set(rx,ry,rz,'YXZ');else tmp.quaternion.copy(rx);
    tmp.updateMatrix();batches.get(key).items.push([tmp.matrix.clone(),new T.Color(c)]);
  }
  const box=(...a)=>put(cube,...a),ball=(...a)=>put(orb,...a),
        cyl=(c,x,y,z,r,h,...a)=>put(tube,c,x,y,z,r,h,r,...a);
  const ring=(c,x,y,z,r,rx=0,ry=0,rz=0)=>put(tor,c,x,y,z,r,r,r,rx,ry,rz);
  function rod(c,a,b,r,parent=root,mat=lit){
    const v=Vec(...b).sub(Vec(...a)),len=v.length(),p=v.clone().multiplyScalar(.5).add(Vec(...a));
    put(tube,c,p.x,p.y,p.z,r,len,r,new T.Quaternion().setFromUnitVectors(up,v.normalize()),0,0,mat,parent);
  }
  function group(x,y,z,ry=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;root.add(g);return g}
  function texture(w,h,draw){
    const can=document.createElement('canvas');can.width=w;can.height=h;draw(can.getContext('2d'),w,h);
    const m=new T.CanvasTexture(can);m.colorSpace=T.SRGBColorSpace;return m;
  }
  function plane(map,x,y,z,w,h,ry=0,rx=0,opt={}) {
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,...opt}));
    m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');root.add(m);return m;
  }
  function text(c,str,x,y,size,col='#ffe89f') {
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
    c.font='900 '+size+'px KaiTi,STKaiti,"Noto Serif CJK SC","Songti SC",serif';
    c.fillText(str,x,y);
  }
  const falloff=texture(128,128,c=>{
    const r=c.createRadialGradient(64,64,0,64,64,64);
    for(const [t,a] of [[0,1],[.17,.75],[.45,.29],[.72,.075],[1,0]])r.addColorStop(t,'rgba(255,255,255,'+a+')');
    c.fillStyle=r;c.fillRect(0,0,128,128);
  });
  function wash(x,y,z,w,h,col,opacity,rx=-pi/2,ry=0) {
    return plane(falloff,x,y,z,w,h,ry,rx,{color:col,transparent:true,opacity,depthWrite:false});
  }
  function glow(x,y,z,size,opacity,color='#ffa23e') {
    const m=new T.Sprite(new T.SpriteMaterial({map:falloff,transparent:true,blending:T.AdditiveBlending,opacity,color,depthWrite:false,fog:false}));
    m.scale.set(size,size,1);m.position.set(x,y,z);root.add(m);return m;
  }
  function point(color,power,dist,x,y,z){
    const l=new T.PointLight(color,power,dist,1.6);l.position.set(x,y,z);root.add(l);return l;
  }
  const snow='#bfdaef',blue='#354765',slate='#21304b',wood='#6d392b',chestnut='#92472a',rose='#bb192b',gold='#f3ac45';
  scene.background=new T.Color('#1b315c');scene.fog=new T.FogExp2('#213863',.029);
  root.add(new T.HemisphereLight('#cddeff','#76656e',1.17));
  const moonlight=new T.DirectionalLight('#a2bcff',1.68);moonlight.position.set(5,9,3);root.add(moonlight);
  point('#ffb457',6.5,5,0,2.2,1.45);
  point('#ffd38b',16,7,-1.72,2.62,-2.92);
  point('#ffb964',10,6,2.85,2.52,-3.75);
  const tvLight=point('#ff7452',.9,2.8,.18,1.35,-4.48);
  // Moon, mountain silhouettes and a scatter of stars in a cobalt winter sky.
  const sky=new T.Mesh(new T.SphereGeometry(54,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader:'varying vec3 ray;void main(){vec3 n=normalize(ray);float h=n.y;float t=atan(n.z,n.x);float d=length(n-normalize(vec3(.218,.363,-1.)));vec3 col=mix(vec3(.41,.43,.61),vec3(.079,.156,.34),smoothstep(-.025,.46,h));col=mix(col,vec3(.03,.062,.21),smoothstep(.35,.9,h));col+=vec3(.4,.41,.43)*exp(-9.*d);col=mix(col,vec3(1.,.95,.78),1.-smoothstep(.041,.042,d));float h1=.067+.044*sin(6.*t)+.017*cos(28.*t)+.008*cos(41.*t);col=mix(col,vec3(.23,.285,.43),1.-smoothstep(h1-.002,h1,h));gl_FragColor=vec4(col,1.);}'
  }));sky.frustumCulled=false;sky.renderOrder=-10;root.add(sky);
  const stars=[];for(let i=0;i<430;i++){const a=rnd()*tau,b=.08+rnd()*.95;stars.push(sin(a)*cos(b)*35,35*sin(b),cos(a)*cos(b)*35)}
  const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));
  root.add(new T.Points(starGeo,new T.PointsMaterial({color:'#ffecc5',size:.048,sizeAttenuation:true,transparent:true,opacity:.82,fog:false,depthWrite:false})));
  // A snow-cleared path, low boundary walls, and rows of houses over the wall.
  box('#accbe7',0,-.15,6,13,.28,15);
  for(let i=0;i<13;i++)for(let side of [-1,1]) {
    box(i%2?'#7b91a9':'#8296a7',side*.525,-.04,i*.935+.48,1.04,.08,.92);
    if(i>1){const x=side*(1.03+rnd()*.13);ball(snow,x,.005,i*.92+.3,.07+rnd()*.25,.045,.3+rnd()*.5);}
  }
  for(let i=0;i<21;i++)ball('#6e8497',.29*sin(i*.31)+(i%2?.13:-.13),.004,1.2+i*.47,.052,.005,.106,0,.16*cos(i*.31));
  for(const sign of [-1,1]){
    box(blue,5.82*sign,1,5.9,.32,2,12.6);
    box(slate,5.82*sign,2.04,5.9,.51,.18,12.6);
    box(snow,5.82*sign,2.16,5.9,.47,.08,12.6);
    for(let n=0;n<4;n++){
      const z=n*3.7+.35;
      box('#435371',5.62*sign,1.08,z,.39,2.16,.38);
      box(snow,5.62*sign,2.19,z,.47,.12,.45);
    }
    for(let i=0;i<19;i++)put(pebble,snow,sign*(5.17+rnd()*.34),0,rnd()*11.87,.43+rnd()*.51,.1+rnd()*.42,.6+rnd()*.62);
    for(let i=0;i<4;i++){
      const x=sign*(8+rnd()*3.7),z=-6+i*6,h=2.3+rnd()*1.65;
      box(slate,x,h*.5,z,4,h,5.4);
      for(const side of [-1,1]){box('#8297b4',x+side*1.12,h+.24,z,2.56,.19,5.56,0,0,-side*.33)}
      box(slate,x+1.25,h+1,z+.3,.4,1.6,.5);
    }
  }
  box(blue,0,.99,12.14,11.44,1.98,.4);
  box(slate,0,2,12.14,11.48,.14,.62);box(snow,0,2.1,12.14,11.5,.085,.59);
  box(wood,0,1.35,11.88,2.82,2.7,.19);
  for(let s of [-1,1]){
    box(rose,.59*s,1.24,11.74,1.16,2.43,.12);
    for(let i=0;i<6;i++)for(let y of [.25,1.27,2.22])ball(gold,s*(.14+i*.173),y,11.65,.037,.037,.027);
    ring(gold,.28*s,1.27,11.64,.09);
  }
  box(slate,0,2.72,11.87,3.36,.23,1.15);box(snow,0,2.89,11.87,3.38,.12,1.17);

  function lantern(x,y,z,s=1) {
    const a=(col,dy,rad,h)=>cyl(col,x,y+s*dy,z,s*rad,h*s,0,0,0,flat);
    rod('#3c2032',[x,y+.29*s,z],[x,y+.66*s,z],.012*s);
    ball('#f53726',x,y,z,.32*s,.29*s,.32*s,0,0,0,flat);
    for(let i=0;i<12;i++){
      const u=i*tau/12;ball(i%2?'#ff5026':'#ed2d20',x+sin(u)*s*.188,y,z+cos(u)*s*.188,s*.097,s*.255,s*.151,0,u,0,flat);
    }
    for(let sign of [-1,1]){a('#ffce70',sign*.258,.148,.041);a('#89232a',sign*.295,.117,.04)}
    a('#e64b23',-.438,.035,.25);a('#ffe290',-.39,.05,.035);
    glow(x,y,z+.15*s,s*1.45,.34,'#ff5c12');
  }
  // Garland along the walls, leaving the entrance and moon unobstructed.
  for(const sign of [-1,1]){
    let a=[5.31*sign,3.25,.3];
    for(let i=1;i<=16;i++){
      const b=[(5.31-.74*sin(i*pi/16))*sign,3.24-.51*sin(i*pi/16),i*.7+.3];rod('#211f2b',a,b,.016);a=b;
      if(i%3===0)lantern(b[0],b[1]-.34,b[2],.64);
    }
    lantern(sign*1.37,2.12,11.32,.78);
  }
  // The courtyard house: blue brick, stamped red paper, yellow latticed windows.
  const floor=.16;
  box('#c99b6a',0,.036,-3,10.2,.248,6.28);
  box('#a9a094',0,.062,.41,2.75,.124,.64);
  box('#b48967',0,1.64,-5.98,10.1,3.28,.23);
  box('#c59b67',0,3.28,-3,10.22,.18,6.18);
  const goldPaper=texture(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffda8d');g.addColorStop(1,'#f2934f');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.globalAlpha=.12;for(let i=0;i<1500;i++){c.fillStyle=i%2?'#bb521b':'#fffccc';c.fillRect(rnd()*w,rnd()*h,2,3)}
  });
  const blessing=texture(256,256,(c,w,h)=>{
    c.translate(128,128);c.rotate(pi/4);c.fillStyle='#ba1224';c.fillRect(-89,-89,178,178);c.strokeStyle='#ffb854';c.lineWidth=4;c.strokeRect(-81,-81,162,162);
    c.rotate(-pi/4);text(c,'福',0,4,126,'#ffdc86');
  });
  function couplet(str,x,y,z,w,h,vertical){
    const paper=texture(vertical?100:520,vertical?720:122,(c,cw,ch)=>{
      c.fillStyle='#bd1625';c.fillRect(0,0,cw,ch);c.strokeStyle='#ef923f';c.lineWidth=3;c.strokeRect(6,6,cw-12,ch-12);
      for(let i=0;i<str.length;i++){const k=(i+.5)/str.length;
        text(c,str[i],vertical?cw/2:cw*k,vertical?k*ch:ch*.54,vertical?78:96,'#ffdf89')}
    });
    plane(paper,x,y,z,w,h);
  }
  for(const sign of [-1,1]){
    box('#88817b',5.02*sign,1.65,-2.92,.2,3.3,6.1);
    const x=sign*3.07,mid=sign*3.15;
    box('#485a6f',x,1.58,-.04,3.91,3.16,.26);
    box('#745340',mid,.56,-.197,3.84,.81,.095);
    box('#d7b896',mid,2.01,-.19,3.84,2.09,.06);
    for(let i=0;i<12;i++)for(let j=0;j<8;j++){
      const bx=1.25+j*.47+((i%2)*.19);if(bx>4.87||i>2&&i<10&&j>0&&j<7)continue;
      box(i%2?'#53687a':'#536479',sign*bx,.192+i*.243,.096,.46,.23,.05);
    }
    for(const side of [-1,1]){
      const z=side===1?.171:-.242;
      box(wood,mid,1.7,z,2.84,1.84,.13);
      plane(goldPaper,mid,1.71,z+.071*side,2.67,1.66,side===1?0:pi);
      const ww=z+.092*side;
      for(let j=-3;j<=3;j++)box(wood,mid+j*.332,1.7,ww,j===0?.09:.043,1.69,.057);
      for(let j=-1;j<=2;j++)box(chestnut,mid,1.57+j*.372,ww,2.7,.047,.062);
      plane(blessing,mid,1.71,z+.133*side,.81,.81,side===1?0:pi,0,{transparent:true,alphaTest:.32});
      box(chestnut,mid,.761,z,3.02,.09,.35);
    }
    wash(mid,.014,1.9,4.85,3.84,'#ffad50',.28);
    box(snow,mid,.828,.283,2.94,.054,.18);
    box(wood,sign*1.2,1.48,.128,.41,2.98,.36);
    box(chestnut,sign*1.023,1.45,-.02,.1,2.7,.31);
    // Open leaves hug the interior walls, not the walkable threshold.
    box('#6d3220',sign*1.59,1.43,-.391,.89,2.51,.09);
    couplet(sign===1?'天增岁月人增寿':'春满乾坤福满门',sign*1.204,1.41,.322,.305,2.39,true);
    lantern(sign*1.66,2.39,1.05,1.11);
    box('#673324',sign*4.81,1.51,.74,.176,2.98,.19);
    box('#62596a',sign*4.81,.155,.74,.31,.31,.32);
  }
  box('#7c4330',0,2.845,.058,2.24,.54,.45);
  couplet('阖家欢乐',0,2.802,.304,1.62,.38);
  box('#512437',0,3.081,.25,10.63,.195,1.85);
  for(let i=0;i<32;i++)box(wood,i*.337-5.18,2.981,.66,.123,.143,1.21);
  // Pitched snow roof and a row of scalloped eave tiles.
  for(let side of [-1,1]){
    box(slate,0,3.673,-2.94+side*2.13,10.91,.15,4.486,side*.25);
    box('#bccfe1',0,3.804,-2.94+side*2.13,10.86,.112,4.443,side*.25);
    for(let j=0;j<50;j++){
      const x=j*.217-5.32;
      cyl(blue,x,3.126,-2.94+side*4.292,.103,.255,pi*.5+side*.25);
      ball('#c3d9e4',x,3.239,-2.94+side*4.245,.13,.068,.186);
    }
  }
  box(slate,0,4.38,-2.94,10.96,.23,.21);box(snow,0,4.52,-2.94,10.99,.086,.24);
  box('#71565a',-3.16,4.11,-2.02,.69,2.05,.62);box('#a56f5a',-3.16,5.04,-2.02,.8,.22,.75);box(snow,-3.16,5.17,-2.02,.8,.07,.75);
  const chimney=Array.from({length:5},()=>glow(-3.16,5.3,-2.02,1,.13,'#d3dfe9'));

  // Furthest corner of the courtyard: old bicycle, scarves, persimmons left on bare branches.
  for(const s of [-1,1]) {
    const x=-3.46+s*.56;
    ring('#181f29',x,.41,1.67,.388);ring('#a7b3b5',x,.41,1.672,.342);
    for(let i=0;i<12;i++)rod('#7c8b9b',[x,.41,1.67],[x+.34*sin(i*pi/6),.41+.34*cos(i*pi/6),1.67],.005);
    ball('#b89058',x,.41,1.68,.066,.066,.043);
  }
  const frame=[[-4.02,.41],[-3.66,.94],[-3.43,.4],[-4.02,.41],[-3.66,.94],[-3.055,.95],[-3.43,.4],[-3.055,.95],[-2.9,.41]];
  for(let i=1;i<frame.length;i++)rod('#17372f',[...frame[i-1],1.68],[...frame[i],1.68],.027);
  rod('#9eabac',[-3.06,.91,1.68],[-3.15,1.23,1.68],.026);box('#2b3029',-3.15,1.24,1.68,.05,.045,.59);
  ball('#47302c',-3.68,1.01,1.68,.17,.057,.09);
  box('#835734',-2.88,.97,1.68,.26,.23,.31);box(snow,-2.88,1.09,1.68,.28,.035,.34);
  wash(-3.47,.009,1.65,2.8,.8,'#142d55',.72);
  function branch(a,b,r,depth){
    rod('#4c3433',a,b,r);
    if(depth===0){if(rnd()<.41)ball('#ed752b',b[0],b[1]-.115,b[2],.085,.093,.085,0,0,0,flat);return}
    for(let i=0;i<2;i++) {
      const x=b[0]+(i?1:-1)*(.3+rnd()*.47),y=b[1]+.18+rnd()*.59,z=b[2]+(rnd()-.52)*1.1;
      if(depth>2)rod(snow,[b[0],b[1]+r*.72,b[2]],[x,y+r*.66,z],r*.43);
      branch(b,[x,y,z],r*.63,depth-1);
    }
  }
  branch([4.24,0,4.31],[4.15,1.56,4.31],.159,5);branch([-4.67,0,8.35],[-4.45,1.46,8.42],.13,4);
  wash(4.24,.01,4.31,2.68,1.98,'#1a2843',.6);
  const sx=2.92,sz=5.05;
  wash(sx,.015,sz,1.96,1.45,'#1a2843',.55);
  ball('#d6ebff',sx,.43,sz,.47,.49,.45);ball('#edf7ff',sx,1.12,sz,.349,.347,.34);
  ball('#b71d2b',sx,.855,sz,.374,.106,.37);box('#b71d2b',sx+.207,.71,sz+.375,.113,.29,.055,.09,0,.23);
  cyl('#96252c',sx,1.46,sz,.306,.16);ball('#c42832',sx,1.55,sz,.274,.14,.282);
  ball(snow,sx,1.72,sz,.088,.089,.097);
  for(let side of [-1,1]) {
    ball('#201822',sx+side*.111,1.165,sz+.31,.029,.036,.042);
    rod(wood,[sx+side*.3,.62,sz],[sx+side*.66,.83,sz+.12],.022);
  }
  for(let i=-2;i<=2;i++)ball('#632e2c',sx+i*.05,1.0+.01*i*i,sz+.31,.016,.018,.016);
  ball('#ff7629',sx,1.084,sz+.37,.046,.044,.106);
  // Scatter of red paper on hard-packed snow.
  for(let i=0;i<95;i++){
    const a=rnd()*tau,r=.08+rnd()**2*1.17;
    box(i%4?'#d82026':'#ff7d47',-1.65+r*sin(a),.015,3.65+cos(a)*r,.03+rnd()*.044,.01,.04+rnd()*.079,0,a,0,flat);
  }
  const redSheets=group(-1.65,.03,3.65);
  for(let i=0;i<15;i++)box(i%2?'#e3272a':'#ff3e2c',sin(i)*.09,.02+i*.019,0,.059,.053,.15,0,i*.3,.25,flat,redSheets);
  const flurry=new Float32Array(270*3),steps=[];
  for(let i=0;i<flurry.length;i+=3){flurry[i]=rnd()*11.25-5.625;flurry[i+1]=rnd()*8;flurry[i+2]=.91+rnd()*11;steps.push(.39+.65*rnd())}
  const flakes=new T.BufferGeometry(),fa=new T.BufferAttribute(flurry,3);flakes.setAttribute('position',fa);
  root.add(new T.Points(flakes,new T.PointsMaterial({size:.052,color:'#e5f5ff',map:falloff,transparent:true,depthWrite:false,opacity:.87})));
  // A warm living room: lacquered wainscot, geometric lino, folding sofa, New Year calendar.
  for(let i=0;i<9;i++)for(let j=0;j<16;j++)box((i+j)%2?'#a97e5d':'#c7936d',(j-7.5)*.614,floor+.001,-.478-i*.637,.608,.006,.63);
  for(let s of [-1,1]){
    box('#e7c494',s*4.88,2.04,-3,.1,2.1,5.87);
    box('#75402a',s*4.85,.595,-3,.12,.91,5.78);
    box(chestnut,s*4.8,1.035,-3,.163,.085,5.82);
  }
  box(wood,0,.622,-5.795,9.66,.921,.16);
  box(chestnut,0,1.086,-5.746,9.7,.091,.17);
  for(let i=0;i<26;i++)box('#663425',(i-12.5)*.377,.608,-5.712,.026,.903,.025);
  for(let z of [-.8,-3,-5.3])box(wood,0,3.12,z,9.76,.148,.157);
  rod('#352629',[-1.62,3.19,-3],[-1.62,2.85,-3],.024);
  cyl('#8a503b',-1.62,2.83,-3,.131,.151);ball('#ffdb9c',-1.62,2.704,-3,.263,.169,.27,0,0,0,flat);glow(-1.62,2.68,-3,1.37,.39);
  const calendar=texture(320,406,(c,w,h)=>{
    c.fillStyle='#a71f1e';c.fillRect(0,0,w,h);text(c,'新 春 大 吉',160,43,45);
    c.fillStyle='#fff1bd';c.fillRect(17,75,286,305);
    text(c,'2003',160,122,57,'#ba1e22');text(c,'除夕',160,221,95,'#bb2122');
    text(c,'岁 岁 平 安',160,328,36,'#7c2c1f');
  });
  box('#623021',-3.56,2.013,-5.817,1.06,1.352,.066);
  plane(calendar,-3.56,2.013,-5.773,1,1.287);
  const pic=texture(536,244,(c,w,h)=>{
    c.fillStyle='#f7daae';c.fillRect(0,0,w,h);
    c.fillStyle='#e14b30';c.beginPath();c.arc(374,72,34,0,tau);c.fill();
    for(let i=0;i<4;i++){c.fillStyle=['#b7aa96','#8e9990','#5b786d','#374c49'][i];c.beginPath();c.moveTo(0,h);
      for(let j=0;j<=540;j+=4)c.lineTo(j,97+i*38+37*sin(j*.018+i*1.4)+13*cos(j*.046)+rnd()*8);
      c.lineTo(w,h);c.fill()}
    text(c,'山 河',66,38,28,'#783c2c');
  });
  box('#592f21',2.57,2.08,-5.83,2.45,1.215,.1);plane(pic,2.57,2.08,-5.77,2.315,1.073);
  box('#693726',3.863,.41,-3.29,1.1,.45,2.95);box('#3f6766',4.238,.949,-3.29,.31,1.078,2.915);
  for(let dz of [-.88,0,.88]){box('#61827c',3.712,.682,-3.29+dz,.83,.223,.841);box('#52736b',4.041,1.103,-3.29+dz,.251,.72,.826,0,0,-.13)}
  for(let s of [-1,1]){box('#314f4c',3.835,.79,-3.29+1.37*s,1.16,.64,.19);box('#a87442',3.835,1.122,-3.29+1.37*s,1.15,.066,.204)}
  box('#e6d1a0',4,1.42,-3.29,.33,.31,.79);box('#bd342f',3.764,1.014,-2.47,.25,.47,.48,0,.33,-.41);
  // A plum-red thermos, cups, tangerines and a plate by the sofa.
  const table=(x,z,w,d,h,color)=>{
    box(color,x,h-.056,z,w,.112,d);
    box('#69351f',x,h-.163,z,w*.94,.132,d*.94);
    for(const s of [-1,1])for(const a of [-1,1])box(wood,x+.407*s*w,(floor+h)*.5-.05,z+.365*a*d,.102,h-.1-floor,.107);
    wash(x,floor+.01,z,w*1.6,d*1.56,'#311a19',.82);
  };
  table(2.18,-3.16,.95,1.6,.752,'#955331');
  cyl('#b52d29',2.35,1,-3.625,.107,.496);cyl('#fbd683',2.35,1.261,-3.625,.081,.086);
  ring('#d8853d',2.248,1.19,-3.625,.094);
  for(let i=0;i<2;i++){
    cyl('#f5eacf',2.285,.833,-2.76-i*.265,.076,.16);
    cyl('#425d74',2.285,.916,-2.76-i*.265,.078,.013);cyl('#77411c',2.285,.924,-2.76-i*.265,.065,.009);
    ring('#e4e1cf',2.22,.844,-2.76-i*.265,.044);
  }
  cyl('#d8c3a6',1.99,.78,-3.25,.225,.049);
  for(let i=0;i<5;i++)ball('#ff872d',1.99+.125*sin(i*tau/5),.862,-3.25+.125*cos(i*tau/5),.081,.073,.081);
  // Original CRT stage graphics, refreshed at 8 fps (not a video, no network).
  table(.085,-5.226,2.5,.92,.846,'#875031');
  box(wood,.085,.509,-5.22,2.163,.53,.75);
  for(let i=-1;i<=1;i++){
    box('#9e5a36',.085+i*.698,.515,-4.814,.676,.461,.067);
    box(gold,.085+i*.698,.54,-4.761,.118,.036,.059);
  }
  box('#332e2b',.085,1.46,-5.132,1.8,1.214,.794);box('#423e3c',.085,1.488,-4.76,1.741,1.037,.173);
  box('#1d2026',.038,1.493,-4.66,1.357,1.008,.11);
  box('#c6a375',.085,2.082,-5.132,1.862,.043,.887);
  for(let i=0;i<5;i++)ball(i===0?'#f52217':'#988774',.84,1.296+i*.086,-4.654,.021,.021,.023,0,0,0,flat);
  for(let i=0;i<8;i++)box('#282a2f',-.71,1.314+i*.047,-4.664,.102,.015,.028);
  for(let s of [-1,1])rod('#1c242e',[.085,2.084,-5.17],[s*.436,2.607,-5.17],.017);
  ball('#312825',.085,2.124,-5.17,.177,.079,.075);
  const screen=texture(440,330,()=>{}),c=screen.image.getContext('2d');
  screen.generateMipmaps=false;screen.minFilter=T.LinearFilter;
  plane(screen,.038,1.49,-4.598,1.267,.922);
  let act=0,lastFrame=-1;
  function show(t) {
    const palette=[['#7f0d1d','#ef7222'],['#300c47','#dc2863'],['#1c3371','#1aa4b7']][act];
    const g=c.createLinearGradient(0,0,0,330);g.addColorStop(0,palette[0]);g.addColorStop(1,palette[1]);c.fillStyle=g;c.fillRect(0,0,440,330);
    for(let s of [-1,1]) {
      c.fillStyle='rgba(255,235,156,.16)';c.beginPath();c.moveTo(220+s*165,0);c.lineTo(220+s*100*sin(t*1.85),309);c.lineTo(220+s*162*sin(t*1.85)+68*s,309);c.fill();
      for(let i=0;i<4;i++){c.fillStyle=i%2?'#ffcd66':'#ec452f';c.beginPath();c.ellipse(220+s*(190-i*18),4,57,112-i*14,0,0,tau);c.fill()}
    }
    for(let i=0;i<46;i++) {
      const x=(i*127)%440,y=(i*57+t*23)%269,rad=(sin(i+t*3)+1.4)*1.44;
      c.fillStyle='#fff397';c.fillRect(x,y,rad,rad);
    }
    for(let i=0;i<4;i++){c.fillStyle=i%2?'#8d1c2d':'#f7b32f';c.beginPath();c.ellipse(220,319-i*7,258-i*21,51,0,0,tau);c.fill()}
    text(c,act===0?'恭  贺  新  春':act===1?'团  圆  夜':'锣  鼓  迎  春',220,63,30);
    if(act===0){
      text(c,'春节联欢晚会',220,154,62,'#fdf2ab');text(c,'二 〇 〇 三',220,222,26);
    }else {
      for(let i=0;i<5;i++){
        const a=t*3+i*1.3,x=68+76*i,height=211+8*sin(a),col=i%2?'#ffb228':'#e42738';
        c.fillStyle='#fbddb0';c.beginPath();c.arc(x,height-36,14,0,tau);c.fill();
        c.fillStyle='#372136';c.beginPath();c.arc(x,height-42,14,pi,2*pi);c.fill();
        c.fillStyle=col;c.beginPath();c.moveTo(x-10,height-23);c.lineTo(x+10,height-23);c.lineTo(x+26,height+49);c.lineTo(x-30,height+49);c.fill();
        for(let s of [-1,1]){
          c.strokeStyle='#fff1b1';c.lineWidth=8;c.beginPath();c.moveTo(x,height-15);c.lineTo(x+s*24,height-31+sin(a+s)*28);c.stroke();
          c.fillStyle=act===1?'#ffa786':'#e2c071';c.beginPath();c.arc(x+s*24,height-31+sin(a+s)*28,15,pi,2*pi);c.fill();
        }
      }
    }
    c.fillStyle='rgba(18,12,19,.13)';for(let i=0;i<330;i+=4)c.fillRect(0,i,440,1);
    c.fillStyle='rgba(252,233,198,.08)';c.fillRect(0,(t*64)%356-26,440,26);screen.needsUpdate=true;
  }
  show(0);

  // Flour, wrappers, a bowl of filling, hand-crimped dumplings and two generations.
  table(-2.45,-3.4,2.23,1.36,.92,'#bc8053');
  box('#edbf83',-2.45,.947,-3.4,2.1,.031,1.25);
  for(let i=0;i<110;i++)box('#fff2d2',-3.37+rnd()*1.63,.968,-3.97+rnd()*.95,.009+rnd()*.018,.004,.013);
  cyl('#e1ebeb',-2.95,1.046,-3.71,.222,.169);cyl('#356995',-2.95,1.131,-3.71,.224,.021);
  ball('#99522b',-2.95,1.143,-3.71,.208,.066,.208);
  for(let j=0;j<17;j++)ball('#567230',-2.95+.13*sin(j),1.197,-3.71+.1*cos(j*2),.018,.013,.017);
  for(let i=0;i<6;i++)cyl('#fff2d1',-3.1, .974+i*.013,-3.26,.117,.016);
  rod('#945528',[-3.3,1,-3.01],[-2.84,1,-2.98],.034);
  cyl('#fce5b6',-2.46,.981,-3.83,.102,.018);
  ball('#7d9043',-2.46,.998,-3.83,.057,.029,.042);
  cyl('#bd783d',-1.923,.987,-3.321,.473,.04);
  cyl('#e3ac68',-1.923,1.01,-3.321,.446,.025);
  function dumpling(x,y,z,parent=root){
    ball('#fce3b5',x,y+.057,z,.095,.065,.052,0,0,0,lit,parent);
    for(let i=-2;i<=2;i++)put(pebble,'#fff2d7',x+i*.034,y+.108-i*i*.011,z+.005*i*i,.025,.039,.019,0,.27*i,-.29*i,lit,parent);
  }
  const additions=[];
  for(let i=0;i<13;i++){
    const k=group(-1.933+[0,-1,1][i%3]*.218,1.018,-3.577+Math.floor(i/3)*.161);
    if(i===12)k.position.z-=.037;
    dumpling(0,0,0,k);if(i>=7){k.visible=false;additions.push(k)}
  }
  function family(x,z,ry,kid) {
    const p=group(x,.165,z,ry),coat=kid?'#d22a2d':'#963348',hair=kid?'#2d1e24':'#575153',skin='#f7b889';
    if(kid)p.scale.setScalar(.855);
    const b=(col,x,y,z,w,h,d)=>ball(col,x,y,z,w,h,d,0,0,0,lit,p);
    // Shoes and trouser cuffs.
    for(const s of [-1,1]){
      rod('#383342',[.128*s,.085,0],[.128*s,.72,0],.098,p);
      b('#292028',.128*s,.061,.04,.11,.055,.171);
    }
    b(coat,0,.879,0,.317,.403,.221);
    b(kid?'#efaa39':'#f0a598',0,1.188,0,.219,.094,.197);
    for(let i=0;i<4;i++)b('#f1b351',0,.822+.081*i,.214-.006*i,.021,.018,.009);
    b(hair,0,1.451,-.044,.316,.333,.297);
    b(skin,0,1.401,.053,.296,.287,.262);
    for(let s of [-1,1]){
      b(skin,.277*s,1.399,.029,.053,.068,.057);
      b('#38262b',.103*s,1.43,.293,.018,.026,.017);
      b('#ed8064',s*.167,1.356,.258,.055,.031,.017);
      if(kid)b(hair,s*.27,1.604,-.057,.126,.111,.119);
      else{
        b(hair,s*.184,1.616,.135,.124,.104,.159);
        rod('#5a3527',[s*.072,1.491,.283],[s*.14,1.487,.269],.009,p);
      }
      rod('#9d4942',[0,1.301,.298],[s*.062,1.325,.3],.009,p);
    }
    b(hair,0,1.674,.061,.258,.091,.202);
    if(!kid)b(hair,0,1.72,-.214,.162,.147,.149);
    else {b('#ffb347',0,1.197,.133,.279,.074,.138);b('#eb9d2a',.159,1.059,.192,.064,.204,.044)}
    const arms=new T.Group();arms.position.y=1.079;p.add(arms);
    for(let s of [-1,1]){
      const y=kid?-.105:-.205;
      rod(coat,[s*.223,.012,0],[s*.339,y,.193],.099,arms);
      rod(coat,[s*.339,y,.193],[s*.141,y,.482],.085,arms);
      ball(skin,s*.102,y,.508,.087,.078,.08,0,0,0,lit,arms);
    }
    return arms;
  }
  const mother=family(-2.45,-4.34,0,false),little=family(-3.872,-3.48,pi*.5,true);
  wash(-2.91,.975,-3.661,.96,.79,"#80452a",.66);
  wash(-3.1,.975,-3.26,.53,.5,"#7d4028",.56);
  wash(-1.94,.975,-3.32,1.47,1.56,"#693916",.8);
  wash(-3.065,.976,-2.988,.94,.173,"#6d3623",.58);
  wash(.07,.176,-4.78,3.27,1.58,"#562817",.85);
  wash(-2.38,.176,-3.36,3.1,2.32,"#4c2117",.83);
  wash(2.77,.177,-3.337,3.62,3.26,"#552619",.6);
  // Brighter windows on the way back out.
  for(let s of [-1,1])wash(3.1*s,.179,-.5,2.7,2.5,'#ffc16e',.25);
  for(const {g,mat,parent,items} of batches.values()){
    const inst=new T.InstancedMesh(g,mat,items.length);
    items.forEach(([m,c],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,c)});
    parent.add(inst);
  }
  batches.clear();
  // Festive paper and amber points. No screen flash, and sound only on a tap.
  const n=170,positions=new Float32Array(n*3),colors=[],paths=[];
  for(let i=0;i<n;i++){
    paths.push([rnd()*1.17,rnd()*tau,.32+rnd()*.98,.39+rnd()*1.13]);
    colors.push(...new T.Color(i%3?'#ffb541':'#ff4426').toArray());
  }
  const pGeo=new T.BufferGeometry(),posAttr=new T.BufferAttribute(positions,3);pGeo.setAttribute('position',posAttr);pGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const points=new T.Points(pGeo,new T.PointsMaterial({size:.052,vertexColors:true,transparent:true,depthWrite:false}));points.visible=false;points.frustumCulled=false;root.add(points);
  let sound,again=0;
  function jingle(pops){
    try{
      if(performance.now()<again)return;again=performance.now()+1150;
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      if(!sound)sound=new C();
      if(sound.state==='suspended')sound.resume().catch(()=>{});
      const start=sound.currentTime+.025;
      for(let i=0;i<(pops?10:5);i++){
        let src;
        if(pops){
          src=sound.createBufferSource();
          const buf=sound.createBuffer(1,Math.ceil(sound.sampleRate*.06),sound.sampleRate),wave=buf.getChannelData(0);
          for(let j=0;j<wave.length;j++)wave[j]=rnd()*2-1;
          src.buffer=buf;
        }else{src=sound.createOscillator();src.frequency.value=[392,523.25,659.25,587.33,783.99][i]}
        const t=start+(pops?i*.108+rnd()*.065:i*.17),g=sound.createGain();
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pops?.082:.019,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+(pops?.059:.32));
        src.connect(g);g.connect(sound.destination);src.start(t);src.stop(t+(pops?.065:.33));
      }
    }catch{/* Visual effects remain available without audio. */}
  }
  let time=0,popTime=-5,foldTime=-4,count=0;
  function fold(){
    if(count===additions.length){count=0;additions.forEach(k=>k.visible=false)}
    for(let i=0;i<count;i++)additions[i].position.y=1.018;
    additions[count++].visible=true;foldTime=time;
  }
  function update(t,dt,still=reduce){
    time=t;
    const frame=still?0:Math.floor(t*8);
    if(frame!==lastFrame){show(frame/8);lastFrame=frame}
    if(!still){
      for(let i=0;i<flurry.length;i+=3){flurry[i+1]-=dt*steps[i/3];flurry[i]+=dt*.102*sin(t*.5+i);if(flurry[i+1]<0)flurry[i+1]+=8}
      fa.needsUpdate=true;
      chimney.forEach((m,i)=>{const age=(t*.17+i/5)%1;m.position.set(-3.16+age*.66,5.3+age*1.8,-2.02);m.material.opacity=.145*(1-age);m.scale.setScalar(.66+age*1.29)});
      tvLight.intensity=.83+.14*sin(t*2.27);
      mother.rotation.x=.029+.061*sin(t*3.7);little.rotation.x=.11*sin(t*2.3);
    }
    if(count){
      const k=additions[count-1],s=still?1:Math.min(1,(t-foldTime)*1.64);
      k.position.y=1.018+.247*sin(pi*s);k.scale.setScalar(1+.33*sin(pi*s));
    }
    const age=t-popTime;
    points.visible=age>=0&&age<2.28;
    if(points.visible){
      points.material.opacity=Math.min(1,(2.28-age)*2.5);
      for(let i=0;i<n;i++){
        const [delay,theta,r,h]=paths[i],u=still?.61:(age-delay)/.98,k=i*3;
        positions[k]=-1.65+r*sin(theta)*u;positions[k+2]=3.65+r*cos(theta)*u;
        positions[k+1]=u>=0&&u<1?.031+h*4*u*(1-u):-1;
      }
      posAttr.needsUpdate=true;
    }
  }
  const ground=(_,z)=>Math.max(0,Math.min(1,(.84-z)/.88))*floor;
  function canWalk(x,z){
    if(z>11.27||z< -5.39||Math.abs(x)>5.06)return false;
    if(z<=.56&&z>-.8)return Math.abs(x)<.751;
    if(z>0){
      if(Math.hypot(x-sx,z-sz)<.73||Math.hypot(x-4.24,z-4.31)<.45||Math.hypot(x+4.64,z-8.39)<.43)return false;
      if(x< -2.13&&x> -4.88&&z>1.18&&z<2.24)return false;
      return true;
    }
    if(Math.abs(x)>4.51)return false;
    if(x> -1.47&&x<1.55&&z< -4.28)return false;
    if(x< -1.12&&x> -4.39&&z< -2.43&&z> -4.96)return false;
    if(x>1.42&&z< -2&&z> -4.34)return false;
    if(x>2.96&&z< -1.49&&z> -5)return false;
    return true;
  }
  return {start:[0,9.48,pi],startPitch:.048,speed:2.9,ground,canWalk,update,spots:[
    {x:-.63,z:5.82,heading:-2.7,pitch:-.414,pinHeight:.82,label:'院里放鞭炮',description:'雪落在车座上，门里的灯还亮着。听一串噼里啪啦的年声。',actionLabel:'放一串鞭炮',action(){popTime=time;jingle(true)}},
    {x:0,z:3.52,heading:pi,pitch:.009,pinHeight:1.59,label:'进屋过年',description:'门没关，正等你回家。沿着门槛往前走，左边是面案，正前方是电视。'},
    {x:-2.33,z:-.93,heading:-3.095,pitch:-.275,pinHeight:1.48,label:'一起包饺子',description:'面皮擀好了。每捏一只，竹匾里就多一只，六只就能凑满一盘。',actionLabel:'包一只饺子',action:fold},
    {x:.07,z:-2.39,heading:pi,pitch:-.166,pinHeight:2.37,label:'看春晚',description:'屏幕映得屋里红彤彤的。换个节目，听听新年的旋律。原创舞台动画。',actionLabel:'换个节目',action(){act=(act+1)%3;lastFrame=-1;jingle(false)}}
  ]};
}

