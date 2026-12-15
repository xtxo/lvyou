// Red Chamber reverie: a short, reversible promenade made entirely of local geometry.
// Coordinates in metres. North is -z. The motifs suggest literature, not a reconstruction.
export function build(T,scene){
 const PI=Math.PI, tau=2*PI, {sin,cos,abs,max,min,sqrt}=Math;
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 let seed=1791;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[rnd()*a.length|0];
 const dim=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const root=new T.Group(); scene.add(root);
 scene.background=new T.Color(0xf9cdae);
 scene.fog=new T.FogExp2(0xeabeb2,.029);
 scene.add(new T.HemisphereLight(0xffebdf,0x7f87ae,1.57));
 const sun=new T.DirectionalLight(0xffce92,1.87);sun.position.set(7,8,-5);scene.add(sun);
 const fill=new T.DirectionalLight(0xffe5d4,.52);fill.position.set(-6,2,6);scene.add(fill);

 // Warm disk and high strands of cirrus. The sky always sits at the far plane.
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,vertexShader:`
   varying vec3 D;
   void main(){D=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
   fragmentShader:`
   varying vec3 D;
   void main(){
     vec3 d=normalize(D);float h=max(d.y,0.);
     vec3 horizon=vec3(.95,.61,.42),mid=vec3(.22,.22,.41);
     vec3 sky=mix(horizon,mid,smoothstep(.015,.4,h));
     sky=mix(sky,vec3(.037,.065,.215),smoothstep(.3,.88,h));
     float n=sin(d.x*24.+d.z*12.+sin(27.*d.y))*1.4+sin(7.*d.x-4.*d.z)*2.;
     float silk=sin(h*113.+n)+sin(h*85.+n*.7);
     sky+=smoothstep(1.3,2.,silk)*vec3(.16,.12,.05)*(1.-smoothstep(.2,.55,h));
     float a=distance(d,normalize(vec3( .185,.286,-1.)));
     sky+=vec3(.37,.23,.08)*exp(-a*7.8);
     sky=mix(sky,vec3(1.,.96,.73),1.-smoothstep(.078,.081,a));
     gl_FragColor=vec4(sky,1.);
     #include <colorspace_fragment>
   }`
 }));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);

 const lake=-.28,waterTime={value:0},lit={value:0};
 const pond=new T.Mesh(new T.PlaneGeometry(40,17),new T.ShaderMaterial({
   uniforms:{t:waterTime,lights:lit},transparent:true,depthWrite:false,
   vertexShader:`varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`
   varying vec3 P;uniform float t,lights;
   void main(){
     vec2 p=P.xz;float q=sin(p.x*2.3+p.y*6.-t*1.6)+sin(p.y*11.+sin(4.*p.x+t)+t)*.65;
     vec3 dir=normalize(P-cameraPosition);
     vec3 jade=mix(vec3(.019,.118,.156),vec3(.113,.344,.319),.47+.16*q);
     float light=pow(max(0.,dot(dir,normalize(vec3(.187,-.286,-1.)))),38.);
     float gleam=smoothstep(1.18,1.62,q)*(.083+.85*light);
     float bank=smoothstep(3.2,5.,abs(p.y));
     jade=mix(jade,vec3(.96,.58,.28),light*.6+gleam);
     jade*=1.-.37*bank;
     float wave=sin(length(p-vec2(2.,1.))*11.-t*4.);
     jade+=lights*vec3(.33,.17,.04)*smoothstep(.96,1.,wave)*exp(-.47*length(p-vec2(2.,1.)));
     gl_FragColor=vec4(jade,.43+.13*abs(dir.y)+gleam*.35);
     #include <colorspace_fragment>
   }`
 }));pond.rotation.x=-PI/2;pond.position.y=lake;scene.add(pond);
 const litMat=new T.MeshLambertMaterial(),inkMat=new T.MeshBasicMaterial();
 const table=new Map(), geom={
   cane:new T.CylinderGeometry(.52,1,1,5,1,true), node:new T.CylinderGeometry(1,1,1,5,1,true),
   box:new T.BoxGeometry(), stone:new T.DodecahedronGeometry(1,0),
   rock:new T.IcosahedronGeometry(1,0), ball:new T.SphereGeometry(1,8,5),
   tube:new T.CylinderGeometry(1,1,1,7), taper:new T.CylinderGeometry(.52,1,1,7),
   coin:new T.CylinderGeometry(1,1,1,16), blade:new T.OctahedronGeometry(1,0)
 };
 const pen=new T.Object3D(),up=v(0,1,0);
 function stamp(kind,color,x,y,z,sx,sy,sz,ya=0,pi=0,ro=0,glow=false,orient){
   const id=kind+(glow?'!':'');
   if(!table.has(id))table.set(id,{kind,glow,run:[]});
   pen.position.set(x,y,z);pen.scale.set(sx,sy,sz);
   if(orient)pen.quaternion.copy(orient);else pen.rotation.set(pi,ya,ro,'YXZ');
   pen.updateMatrix();table.get(id).run.push([pen.matrix.clone(),color]);
 }
 const box=(...args)=>stamp('box',...args), stone=(...args)=>stamp('stone',...args);
 const beam=(c,a,b,r,kind='tube')=>{
   const axis=b.clone().sub(a),p=a.clone().lerp(b,.5);
   stamp(kind,c,p.x,p.y,p.z,r,axis.length(),r,0,0,0,false,new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
 };
 const ink=0x283d46, wood=0x843f3a, dark=0x492a30, gold=0xedb466, white=0xf8e3c6;
 const path=[0xd4bca7,0xe3cebb,0xdfc6ad,0xe3c7a4,0xd4bca4,0xc7aa98];
 const leaves=[0x24605d,0x21484e,0x428175,0x537e63,0x89a766];
 const glowPoints=[];
 function lamp(x,y,z,s=1){
   stamp('ball',0xf35733,x,y,z,s*.19,s*.243,s*.19,0,0,0,true);
   for(const k of [-1,1]){
     stamp('tube',dark,x,y+k*s*.22,z,.111*s,.057*s,.111*s);
     stamp('tube',0xffcc72,x,y+k*s*.181,z,.131*s,.02*s,.131*s,0,0,0,true);
   }
   stamp('tube',gold,x,y+.346*s,z,.013*s,s*.23,.013*s);
   stamp('taper',0xf08d3f,x,y-.352*s,z,.036*s,s*.205,.036*s);
   glowPoints.push(x,y,z);
 }
 // Painterly paper calligraphy. A tiny vermilion seal turns on each composition.
 function sign(text,x,y,z,w,h,vertical=false,paper=false){
   const c=document.createElement('canvas');c.width=vertical?150:500;c.height=vertical?768:156;
   const g=c.getContext('2d'),W=c.width,H=c.height;
   g.fillStyle=paper?'#f4e1b1':'#143c3e';g.fillRect(0,0,W,H);
   g.strokeStyle=paper?'#ae7c48':'#efc171';g.lineWidth=5;g.strokeRect(6,6,W-12,H-12);g.lineWidth=1;g.strokeRect(13,13,W-26,H-26);
   g.fillStyle=paper?'#493332':'#ffe7a7';
   const fs=min(vertical?88:102,(vertical?H-75:W-55)/text.length);
   g.font='bold '+fs+'px "STKaiti","KaiTi","Noto Serif CJK SC",serif';g.textAlign='center';g.textBaseline='middle';
   [...text].forEach((l,i)=>g.fillText(l,vertical?W/2:W/2+(i-(text.length-1)/2)*fs*1.12,vertical?H/2+(i-(text.length-1)/2)*fs*1.08:H*.53));
   g.fillStyle='#ba402e';g.fillRect(21,H-41,18,18);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const slab=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
   slab.position.set(x,y,z);scene.add(slab);return slab;
 }
 // Tiny facet painter for non-rectilinear silhouettes.
 const tri=[],col=[];
 function triangle(a,b,c,tint){
   tri.push(...a,...b,...c);const t=new T.Color(tint);
   for(let k=0;k<3;k++)col.push(t.r,t.g,t.b);
 }
 function quad(a,b,c,d,t){triangle(a,b,c,t);triangle(a,c,d,t)}
 function roof(x,y,z,w,d,rise){
   // Raking ridges over a concave hip roof. Bands alternate like black glazed tiles.
   const ridge=max(0,w-d*.91);
   for(let side=0;side<4;side++){
     const edge=(u,t)=>{
       let u1=side%2?side===1?1:-1:u,u2=side%2?u:side===0?1:-1;
       const lift=.34*(u**6)*((1-t)**2)+.09*(u**4);
       return [x+u1*(w+(ridge-w)*t),y+rise*(.44*t+.56*t*t)+lift,z+u2*d*(1-t)];
     };
     for(let i=0;i<16;i++){
       const a=i/8-1,b=a+.125;
       for(let h=0;h<5;h++){
         const t=h/5;
         quad(edge(a,t),edge(b,t),edge(b,t+.2),edge(a,t+.2),i%2?0x24404c:0x2b4951);
       }
       beam(ink,v(...edge(a,0)),v(...edge(b,0)),.078);
       const f=edge(a,0),g=edge(b,0);f[1]-=.072;g[1]-=.072;beam(gold,v(...f),v(...g),.024);
     }
     if(side<2){
       for(const a of [-1,1]){
         for(let j=0;j<8;j++)beam(0x506b6b,v(...edge(a,j/8)),v(...edge(a,(j+1)/8)),.059);
         const tip=v(...edge(a,0));
         beam(ink,tip,tip.clone().add(v(a*.2,.27,side===0?.22:-.22)),.079,'taper');
       }
     }
   }
   if(ridge>.1)box(0x475a59,x,y+rise+.08,z,ridge*2+.36,.18,.18);
   else {stamp('ball',gold,x,y+rise+.23,z,.12,.19,.12);stamp('taper',ink,x,y+rise+.56,z,.055,.56,.055);}
   box(dark,x,y-.04,z,w*1.69,.14,d*1.6);
   for(const s of [-1,1]){
     box(wood,x,y-.15,z+s*d*.78,w*1.69,.22,.13);
     box(gold,x,y-.27,z+s*d*.78,w*1.69,.04,.12);
   }
 }
 // Banks, dressed stone and a ribbon of paving.
 const bed=new T.Mesh(geom.box,new T.MeshBasicMaterial({color:0x274d54}));bed.scale.set(81,.16,81);bed.position.y=-13;scene.add(bed);
 for(const k of [-1,1]){
   box(0x577c62,0,-.232,k*11.5,35,.374,13);
   box(0xcbaa90,0,-.19,k*5.15,34,.27,.31);
   for(let i=-18;i<=18;i++)box(pick(path),i*.91,-.045,k*5.09,.9,.08,.35);
   for(let x=-13;x<=13;x++)for(let j=0;j<2;j++)box(pick(path),x*1.01,-.03,k*(5.6+j*.76),1,.06,.74);
   for(let j=0;j<10;j++)for(let l=-1;l<=1;l++) {const c=pick(path); if(k>0)box(c,l*.78,-.035,7.1+j*.7,.77,.067,.69);}
   box(0x5c7959,k*15,-.24,0,4,.37,15);
   for(let j=-10;j<=10;j++){const c=pick(path);if(abs(j)<8)box(c,k*12.2,-.028,j*.69,1.61,.06,.68);}
   for(let j=0;j<92;j++){
     const x=range(-15,15);
     if(abs(x)<1.6||abs(x+7)<1.65||abs(x)>11.4)continue;
     stone(pick([0x7b8580,0x687275,0xabaa8d,0x596661]),x,lake+.035,k*range(4.48,4.98),range(.2,.64),range(.15,.49),range(.19,.5),rnd()*3,rnd()*.58);
   }
 }
 for(const z of [-17,16]){
   box(0xe6c8af,0,1.12,z,32,2.42,.25);box(ink,0,2.41,z,32.2,.18,.51);
 }
 for(const x of [-15,15]){
   box(0xe6c8af,x,1.12,0,.25,2.42,34);box(ink,x,2.41,0,.51,.18,34);
 }
 // Marble bridge with a curved intrados. Mesh and walk surface use the same equation.
 function ground(x,z){return abs(x)<1.3&&abs(z)<5?1.08*(1-z*z/25):0}
 const deck=(k,i,d=0)=>[k*1.16,ground(0,i)+d,i];
 for(let j=-12;j<12;j++){
   const a=j*5/12,b=(j+1)*5/12;
   const arc=u=>-.52+1.4*sqrt(max(0,1-u*u/18));
   quad(deck(-1,a),deck(1,a),deck(1,b),deck(-1,b),j%2?0xe6cdb5:0xe0c2ab);
   for(const k of [-1,1]){
     quad(deck(k,a),deck(k,b),[k*1.16,arc(b),b],[k*1.16,arc(a),a],j%2?0xd3b399:0xdabda7);
     beam(white,v(k*1.18,arc(a),a),v(k*1.18,arc(b),b),.07);
     for(const h of [.15,.73])beam(white,v(...deck(k,a,h)),v(...deck(k,b,h)),.065);
     if(j%3===0) {
       const h=ground(0,a);
       box(white,k*1.15,h+.44,a,.17,.91,.17);
       stamp('ball',white,k*1.15,h+.98,a,.12,.13,.12);
     }else box(0xd7bca9,k*1.15,ground(0,a)+.45,a,.075,.54,.08);
   }
 }
 for(const k of [-1,1]){
   box(white,k*1.15,.45,5,.17,.91,.17);
   stamp('ball',white,k*1.15,.98,5,.12,.13,.12);
   for(const z of [-5.22,5.22]){
     box(0x97867a,k*1.43,.09,z,.44,.19,.44);
     box(0xb49072,k*1.43,.31,z,.28,.35,.28);
     lamp(k*1.43,.73,z,.95);box(ink,k*1.43,1.07,z,.51,.1,.49);
   }
 }
 // The lakeside pavilion and its two crooked walkways.
 const trio=(x,z)=>{for(const h of [-1,1]){box(wood,x+h*1.03,.34,z,.11,.7,.11);box(gold,x+h*1.03,.74,z,.13,.1,.13);}};
 for(let j=-12;j<12;j++)box(j%2?0xaa6c4c:0xc18157,-7,-.07,(j+.5)*.425,2.3,.14,.412);
 for(const k of [-1,1]){
   for(let i=0;i<4;i++)trio(-7,k*(2.42+i*.81));
   for(const x of [-8.03,-5.97])box(wood,x,.64,3.65*k,.11,.11,2.56);
 }
 box(0x975038,-7,-.2,0,5,.4,5);
 for(let i=-5;i<=5;i++)box(i%2?0xc68355:0xce8d5e,-7,-.03,i*.447,4.94,.067,.435);
 function column(x,z,h){
   stamp('tube',wood,x,h/2,z,.129,h,.129);
   stamp('tube',0xafa79c,x,.12,z,.177,.24,.177);
   for(let i=0;i<3;i++)box(i===1?gold:dark,x,h-.32+i*.13,z,.35+i*.12,.095,.29+i*.12);
 }
 for(const s of [-1,1])for(const k of [-1,1]){
   column(-7+s*1.91,k*1.91,2.93);lamp(-7+s*2.14,2.37,k*2.14,1.27);
 }
 roof(-7,2.91,0,2.87,2.87,1.42);
 for(const x of [-9.19,-4.81])for(const h of [.23,.61])box(wood,x,h,0,.14,.14,4);
 // Xiao Xiang. Screen doors glow behind the rice paper; dark lattice in relief.
 box(0xf2ddbf,0,1.69,-13.86,10.6,3.48,4.1);
 box(dark,0,1.4,-11.77,10.46,2.76,.14);
 for(let j=-3;j<=3;j++){
   const x=j*1.38;
   box(j%2?0xffc681:0xffde9e,x,1.61,-11.68,1.24,1.79,.05,0,0,0,true);
   for(let i=-2;i<=2;i++)box(wood,x+i*.246,1.61,-11.635,.033,1.8,.027);
   for(let i=-3;i<=3;i++)box(wood,x,1.61+i*.25,-11.63,1.28,.033,.035);
   for(const h of [1.96,1.22])box(wood,x,h,-11.58,.43,.043,.052);
   box(wood,x,1.61,-11.57,.55,.045,.055,0,0,PI/4);
   box(wood,x,1.61,-11.57,.55,.045,.055,0,0,-PI/4);
   box(wood,x,.42,-11.641,1.2,.45,.06);
 }
 for(const x of [-4.8,-2.03,2.03,4.8])column(x,-10.92,3.31);
 for(const x of [-4.37,-1.61,1.61,4.37])lamp(x,2.58,-10.61,1.4);
 box(wood,0,3,-10.99,10.65,.31,.36);
 box(dark,0,2.93,-10.72,2.06,.72,.08);sign('潇湘馆',0,2.94,-10.67,1.94,.61);
 for(const k of [-1,1])sign(k<0?'幽窗棋罢指犹凉':'宝鼎茶闲烟尚绿',k*2.035,1.49,-10.76,.282,2.14,true);
 roof(0,3.34,-13.36,6.53,3.23,1.79);
 for(let x=-6;x<=6;x++)for(let j=0;j<6;j++)box(pick(path),x*.825,-.039,-7.25-j*.816,.81,.071,.802);
 // A scroll moves down from the eaves when the guest reads the poem.
 const slips=['好梦昼初长','莫摇清碎影'].map((line,i)=>sign(line,i?.255:-.255,1.54,-11.19,.46,1.92,true,true));
 for(const slip of slips)slip.visible=false;
 // Eastern moongate cut into a garden wall: the circle is an actual passage.
 for(const k of [-1,1])box(0xf8e1c7,7+k*2.49,1.53,-8.8,2.445,3.12,.32);
 for(let j=0;j<36;j++){
   const p=j*tau/36,q=(j+1)*tau/36;
   const a=t=>[7+1.28*cos(t),1.16+1.28*sin(t),-8.8];
   for(const z of [-8.64,-8.96]){
     const u=a(p),w=a(q),cap=(j<18?3.09:-.04);
     u[2]=w[2]=z;
     quad(u,w,[w[0],cap,z],[u[0],cap,z],0xf8e1c7);
     beam(ink,v(...u),v(...w),.072);
   }
   const A=a(p),B=a(q);quad([A[0],A[1],-8.64],[B[0],B[1],-8.64],[B[0],B[1],-8.96],[A[0],A[1],-8.96],ink);
 }
 for(const k of [-1,1])box(ink,7+k*1.304,1.16,-8.8,.11,.62,.284);
 box(ink,7,3.15,-8.8,7.8,.17,.52);
 sign('沁芳',7,2.82,-8.61,1.15,.34);
 for(let j=0;j<11;j++)for(const k of [-.44,.44])box(pick(path),7+k,-.037,-7.02-j*.68,.85,.07,.66);
 // Ink-coloured peaks receding beyond the warm walls.
 for(let j=0;j<38;j++){
   const a=tau*j/38,r=range(26,38);
   stamp('rock',pick([0x2c586b,0x4f6377,0x48736c]),r*cos(a),-1,r*sin(a),range(6,11),range(5,12),range(5,10),j,.1,.24);
 }
 // The garden's planting uses a fixed seed so the branches frame every visit.
 const blooms=[0xc96d81,0xea8d9a,0xffb0b6,0xf7bfb9,0xffd1bf];
 function plum(x,z,s){
   const base=v(x,-.07,z),fork=v(x-.32*s,1.49*s,z+.22*s);
   beam(dark,base,fork,.21*s,'taper');
   for(let j=0;j<7;j++){
     const a=j*2.399,r=s*range(1.12,2.1),p=fork.clone().add(v(cos(a)*r*.58,s*range(.65,1.77),sin(a)*r*.58));
     beam(dark,fork,p,.104*s,'taper');
     for(let h=0;h<3;h++){
       const b=a+(h-1)*1.24;
       const u=p.clone().add(v(cos(b)*r*.52,s*range(.52,1.28),sin(b)*r*.52));
       beam(0x5a3438,p,u,.056*s,'taper');
       for(let k=0;k<5;k++){
         const t=range(.21,.63)*s;
         stamp('rock',pick(blooms),u.x+range(-.41,.41)*s,u.y+range(-.37,.35)*s,u.z+range(-.39,.39)*s,t,t*.64,t*.89,rnd()*3,.2,rnd()-.5);
       }
     }
   }
 }
 function bamboo(x,z,n){
   for(let j=0;j<n;j++){
     const X=x+range(-.85,.85),Z=z+range(-.71,.71),h=range(3.6,7.55),ang=range(-.25,.25);
     const at=k=>v(X+ang*k,k,Z+.046*k);
     const tint=pick(leaves);beam(tint,at(0),at(h),range(.036,.066),'cane');
     for(let k=.5;k<h;k+=.62){
       const a=at(k);
       stamp('node',0x91a35a,a.x,a.y,a.z,.054,.045,.054,0,0,-ang);
       if(k<1.35||rnd()<.47)continue;
       const ex=rnd()<.5?-1:1, tip=a.clone().add(v(ex*range(.32,.72),range(.07,.39),range(-.5,.5)));
       beam(tint,a,tip,.016,'cane');
       for(let l=0;l<6;l++){
         const b=a.clone().lerp(tip,l/6);
         const d=ex*(.11+.041*l);
         stamp('blade',pick(leaves),b.x+d*.65,b.y-range(-.12,.21),b.z+range(-.25,.25),abs(d),.036,.068,range(-1,1),.19,-ex*range(-.33,1.08));
       }
     }
   }
 }
 for(const [x,z,s] of [[-3.3,8.4,1.37],[4,9.2,1.62],[-10.5,7,1.23],[9.8,8,1.26],[-9.8,-8.1,1.16],[4.82,-7.96,.96],[7.3,-13.36,1.29],[12.57,-1,1.32],[-13,3.2,1.1],[-6.7,14,1.23],[2,15,1.1]])plum(x,z,s);
 for(const [x,z,n] of [[-4,-8,8],[-6.5,-11.6,10],[-5.7,-8.4,4],[3.3,-8.52,5],[10.44,-11,6],[2.52,12,8],[-2.66,12,11],[-12.7,-5,6],[12.8,4,8]])bamboo(x,z,n);
 for(let i=0;i<210;i++){
   const x=range(-14,14),z=pick([-1,1])*range(7.38,15);
   if(abs(x)<1.61||abs(x-7)<1.35||abs(x)>10.8||(z<0&&abs(x)<3)) continue;
   const s=range(.23,.86);stone(pick(leaves),x,.13,z,s,s*.79,s*.97,rnd()*3);
 }
 for(let i=0;i<380;i++){
   const x=range(-10,10),z=pick([-1,1])*range(5.32,12);
   stamp('blade',pick(blooms),x,.016,z,.056,.008,.036,rnd()*3);
 }
 for(let i=0;i<123;i++){
   const x=range(-11,11),z=range(-4.8,4.8);
   if(abs(x)<1.56||abs(x+7)<2.55)continue;
   const r=range(.1,.37);stamp('tube',pick(leaves),x,lake+.02,z,r,.024,r,rnd()*3,.027);
   if(rnd()>.19)continue;
   beam(0x447854,v(x,lake,z),v(x,lake+.23,z),.015);
   for(let k=0;k<7;k++){
     const a=k*tau/7;
     stamp('blade',k%2?0xffad9e:0xffddc5,x+.085*sin(a),lake+.275,z+.085*cos(a),.059,.065,.113,a,-.53);
   }
   stamp('ball',0xf6cb64,x,lake+.3,z,.066,.063,.066);
 }
 // Plum boughs like two strokes at the head of a scroll. Deliberately sparse in the centre.
 for(const k of [-1,1]){
   const a=v(k*3.29,1.83,8.51),b=v(k*2.17,2.72,8.29),d=v(k*.96,3.01,7.94);
   beam(dark,a,b,.11,'taper');beam(dark,b,d,.069,'taper');
   for(let i=0;i<8;i++){
     const m=b.clone().lerp(d,range(.01,1.04));
     const e=m.clone().add(v(k*range(-.4,.18),range(-.3,.45),range(-.2,.2)));
     beam(dark,m,e,.031,'taper');
     for(let j=0;j<13;j++){
       const r=range(.043,.178);
       stamp('rock',pick(blooms),e.x+range(-.225,.225),e.y+range(-.094,.155),e.z+range(-.135,.135),r,r*.78,r,rnd()*PI,rnd());
     }
   }
   // Stone lamp at the threshold, with a warm halo behind a pierced wooden frame.
   const x=1.62*k,z=7.13;
   box(0x7c7370,x,.105,z,.64,.21,.64);stamp('taper',0x867e77,x,.429,z,.281,.46,.281);
   box(0x513f3a,x,.671,z,.54,.09,.54);
   box(0xffc071,x,.912,z,.368,.43,.368,0,0,0,true);
   for(let i=-2;i<=2;i++)box(dark,x+i*.082,.92,z+.185,.024,.425,.019);
   box(0x363e42,x,1.164,z,.58,.092,.58);stamp('taper',0x3f4b4d,x,1.32,z,.3,.25,.3);
   stamp('ball',0xb0925a,x,1.49,z,.07,.102,.07);glowPoints.push(x,.897,z+.2);
 }
 // A planted edge to the promenade. Gaps at each entrance remain clear.
 for(let i=0;i<280;i++){
   const x=pick([-1,1])*range(1.32,8),z=range(6.87,9.88);
   if(abs(x+7)<1.18)continue;
   const s=range(.08,.22);
   stamp('rock',pick(leaves),x,.06,z,s*1.6,s,s*1.29,rnd()*3,.2);
   if(rnd()>.55)stamp('stone',pick(blooms),x,s+.055,z,s*.39,s*.36,s*.39);
 }
 for(const k of [-1,1]){
   for(let j=-3;j<=3;j++){
     const x=k*14.806,z=j*3.3;
     box(dark,x,1.36,z,.11,1.22,2.28);
     box(0xe4a175,x-k*.058,1.36,z,.02,1.07,2.11);
     for(let u=-4;u<=4;u++)box(ink,x-k*.077,1.36,z+u*.213,.05,1.07,.04);
     for(let u=-2;u<=2;u++)box(ink,x-k*.077,1.36+u*.196,z,.05,.04,2.11);
   }
   for(let j=0;j<18;j++){
     const z=range(-13,13),x=k*range(13.55,14.49);
     const s=range(.5,.97);
     stone(pick(leaves),x,.19,z,s,s*.89,s*1.3,j);
   }
 }
 for(const x of [-6.72,-3.85,3.65,5.57,8.45,9.67])for(const z of [-7.03,7.01]){
   stone(pick(leaves),x,.15,z,.57,.46,.55,rnd());
 }
 // Shallow decorative rockery framed by the round doorway.
 for(let i=0;i<12;i++){
   const x=7+range(-1.46,1.28),h=range(.5,1.33);
   stamp('rock',pick([0x7e8180,0x697578,0x63666b]),x,.2,-13.76,.48,h,.55,rnd(),.1,range(-.34,.28));
 }
 for(let i=0;i<4;i++){
   const x=6.1+i*.56, y=1.67+.45*sin(i*2);
   lamp(x,y,-13.71,.84);beam(dark,v(x,y+.32,-13.71),v(x,3.16,-13.71),.012);
 }
 // Watercolour-style contact tones: transparent, feathered discs under planting and railings.
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
 const brush=shadeCanvas.getContext('2d'),tone=brush.createRadialGradient(32,32,2,32,32,32);
 tone.addColorStop(0,'rgba(50,24,46,.72)');tone.addColorStop(.51,'rgba(46,32,66,.41)');tone.addColorStop(1,'rgba(51,19,63,0)');
 brush.fillStyle=tone;brush.fillRect(0,0,64,64);
 const shadeMap=new T.CanvasTexture(shadeCanvas);shadeMap.colorSpace=T.SRGBColorSpace;
 const shadeMat=new T.MeshBasicMaterial({map:shadeMap,transparent:true,opacity:.72,depthWrite:false});
 const shades=[[0,-10.55,12,3],[-3.3,8.26,5.9,4.2],[4,9.1,6,5.2],[-4,-8,3.3,2.6],[3.8,-8.5,3.8,2.2],[-9.7,-8.2,4.7,4.7],[7,-9.4,6,2.4],[-7,0,5,4],[-9.8,7.7,5,3]];
 for(const k of [-1,1]){
   shades.push([k*1.61,7,1.55,1.12],[k*1.43,5.23,1.39,.91],[k*1.43,-5.23,1.24,.84]);
   for(let j=0;j<11;j++)shades.push([k*1.69,7.23+j*.63,1.8,1.26]);
 }
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),shadeMat,shades.length);
 shades.forEach(([x,z,w,h],i)=>{pen.position.set(x,.011,z);pen.scale.set(w,h,1);pen.rotation.set(-PI/2,0,0);pen.updateMatrix();shadows.setMatrixAt(i,pen.matrix)});scene.add(shadows);
 // Reflections are a second, inverted static batch. No framebuffer or additional render pass.
 if(tri.length){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(tri,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
   root.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 }
 for(const {kind,glow,run} of table.values()){
   const set=new T.InstancedMesh(geom[kind],glow?inkMat:litMat,run.length);
   run.forEach(([m,c],i)=>{set.setMatrixAt(i,m);set.setColorAt(i,new T.Color(c))});
   root.add(set);
 }
 const shadow=new T.Group();
 for(const obj of root.children){
   if(!obj.isInstancedMesh){shadow.add(obj.clone());continue}
   // A reduced mirror saves vertex processing for invisible reflections behind the banks.
   const indices=[];
   for(let i=0;i<obj.count;i++){
     const M=obj.instanceMatrix.array,off=i*16, x=M[off+12],y=M[off+13],z=M[off+14];
     if(abs(z)<5||((abs(x)<14&&abs(z)<12||y>3)&&![geom.blade,geom.node].includes(obj.geometry)))indices.push(i);
   }
   if(!indices.length)continue;
   const mirror=new T.InstancedMesh(obj.geometry,obj.material,indices.length);
   const C=new T.Color(),M=new T.Matrix4();
   indices.forEach((i,j)=>{obj.getMatrixAt(i,M);obj.getColorAt(i,C);mirror.setMatrixAt(j,M);mirror.setColorAt(j,C)});
   shadow.add(mirror);
 }
 shadow.position.y=2*lake;shadow.scale.y=-1;scene.add(shadow);
 // One draw for the golden bloom around the lanterns.
 const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(glowPoints,3));
 const halos=new T.Points(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.31;gl_PointSize=clamp(690./max(.1,-p.z),7.,160.);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`void main(){float r=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(1.,.42,.12,.38*r*r);}`
 }));scene.add(halos);
 const dust=new T.InstancedMesh(geom.blade,inkMat,108), motes=[];
 for(let i=0;i<dust.count;i++){
   dust.setColorAt(i,new T.Color(pick(blooms)));
   motes.push([range(-10,10),range(-10,10),rnd()*5,range(.47,1.16)]);
 }
 dust.frustumCulled=false;scene.add(dust);
 const offerings=new T.InstancedMesh(geom.blade,inkMat,14*7);
 for(let i=0;i<offerings.count;i++)offerings.setColorAt(i,new T.Color(i%7===0?0xffef9e:i%2?0xff7d60:0xffb060));
 offerings.frustumCulled=false;scene.add(offerings);
 const lanterns=new T.InstancedMesh(geom.taper,inkMat,14);
 for(let k=0;k<lanterns.count;k++)lanterns.setColorAt(k,new T.Color(k%2?0xffbe5d:0xff8858));
 lanterns.frustumCulled=false;scene.add(lanterns);
 let petals=false, floated=false,flight=false,marked=0,read=false,last=0,afloat=0;
 function update(elapsed,dt){
   const t=dim?0:elapsed;last=t;waterTime.value=t;
   for(let i=0;i<motes.length;i++){
     const [x,z,q,s]=motes[i];
     const y=5.5-(q+t*.43*s)%5.5;
     pen.position.set((petals?x*.57:x)+sin(i+t*.69)*.73,y,z+cos(i+t*.54)*.68);
     pen.rotation.set(t*s*2+i,3*s+t,(t+i)*1.64);
     pen.scale.set(.043*s,.009,.064*s);pen.updateMatrix();dust.setMatrixAt(i,pen.matrix);
   }
   dust.instanceMatrix.needsUpdate=true;
   offerings.count=(floated?14:3)*7;lit.value=floated?1:0;
   for(let i=0;i<offerings.count/7;i++){
     const launch=dim||i<3?1:min(1,(t-afloat)*.32);
     const x=1.66+(.54+(i%5)*1.24+.36*sin(t*.28+i))*launch;
     const z=1.3+(2.4-i*.57+.37*cos(i+t*.31))*launch;
     for(let j=0;j<7;j++){
       const a=j*tau/6+t*.27;
       pen.position.set(x+(j?.107*sin(a):0),lake+.08+.017*cos(t+i),z+(j?.107*cos(a):0));
       pen.rotation.set(j?-.52:0,a,0,'YXZ');pen.scale.set(j?.094:.056,j?.048:.135,j?.16:.056);
       pen.updateMatrix();offerings.setMatrixAt(i*7+j,pen.matrix);
     }
   }
   offerings.instanceMatrix.needsUpdate=true;
   lanterns.visible=flight;
   if(flight){
     for(let i=0;i<lanterns.count;i++){
       const h=dim?i*.52:(t-marked)*.81;
       pen.position.set(-3.87+(i%4)*.719+.51*sin(i+t*.4),.5+h+(i%5)*.68,-3.95+i*.53);
       pen.rotation.set(PI,0,.1*sin(i+t));pen.scale.set(.143,.398,.143);
       pen.updateMatrix();lanterns.setMatrixAt(i,pen.matrix);
     }
     lanterns.instanceMatrix.needsUpdate=true;
     if(t-marked>25)flight=false;
   }
   for(const scroll of slips){
     scroll.visible=read;
     if(read){scroll.scale.y=dim?1:min(1,.05+abs(t-unfold)*1.6);scroll.position.y=2.57-scroll.scale.y*.96;}
   }
 }
 let unfold=0;update(0,0);
 function canWalk(x,z){
   if(abs(x)>12.83||z>13.68||z< -14.1)return false;
   if(abs(z)<5){
     if(abs(x)<.98||abs(x+7)<.9||abs(abs(x)-12.2)<.63)return true;
     return abs(z)<1.79&&abs(x+7)<1.92;
   }
   if(abs(z)<6.84){
     if(abs(abs(z)-5.22)<.34&&abs(abs(x)-1.43)<.36)return false;
     if(z>6.61&&abs(abs(x)-1.62)<.48)return false;
     return true;
   }
   if(z>0)return abs(x)<1.29||abs(abs(x)-12.2)<.7;
   if(abs(x)<2.64&&z> -10.46)return true;
   return abs(x-7)<(abs(z+8.8)<.44?.69:1.13)&&z> -12.74;
 }
 return {start:[0,11.5,PI],ground,canWalk,update,spots:[
   {x:.46,z:1.56,heading:1.92,pitch:-.40,label:'沁芳桥',description:'风过桥头，花落水面。放一盏河灯，看看它会漂向哪儿。',actionLabel:'放河灯',action:()=>{floated=true;petals=true;afloat=last;}},
   {x:0,z:-7.4,heading:PI,pitch:.06,label:'潇湘馆',description:'竹林深处，窗纸透出灯火。檐下藏着一句诗。',actionLabel:'展开诗笺',action:()=>{read=true;unfold=last;}},
   {x:-7,z:0,heading:PI/2,pitch:.13,label:'湖心亭',description:'隔水看石桥。天色将晚，送几盏小灯上云端。',actionLabel:'放飞天灯',action:()=>{flight=true;marked=last;}},
   {x:7,z:-5.54,heading:PI,pitch:-.03,label:'花径',description:'穿过月洞门，就到了花树下。回头看，门框又是一幅水墨画。'}
 ]};
}

