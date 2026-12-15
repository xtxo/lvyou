// The buildings are fabricated from walk-around 3D parts, with locally made
// material maps (wood grain, limewash, enamel type, zinc seams). No scene photos.
export const LANDMARKS = Object.freeze(Object.fromEntries(Object.entries({
  post:{position:[0,0,-7],land:[0,0,-.30],anchor:[0,3.58,-2.15],yaw:0,radius:4.0,rotate:0},
  tide:{position:[-24,0,8],land:[-20.3,0,8.96],anchor:[-23.6,2.72,8.08],yaw:1.32,radius:3.45,rotate:1.32},
  echo:{position:[26,0,2],land:[21.25,0,2.0],anchor:[24.1,2.7,2.0],yaw:-Math.PI/2,radius:3.5,rotate:-Math.PI/2},
}).map(([id,loc])=>[id,Object.freeze({...loc,id,position:Object.freeze(loc.position),land:Object.freeze(loc.land),anchor:Object.freeze(loc.anchor)})])));

export const KEEPSAKE_VIEW=Object.freeze({center:Object.freeze([4.17,.70,-2.60]),look:Object.freeze([4.17,.68,-2.55]),eye:Object.freeze([4.17,2.29,-.91])});

export function buildBaseLandmarks(T,scene){
  const matrix=new T.Matrix4(),normal=new T.Matrix3(),va=new T.Vector3(),vn=new T.Vector3();
  const V=(...a)=>new T.Vector3(...a), tau=2*Math.PI,pi=Math.PI;
  let seed=220681206;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)*2.3283064365386963e-10);
  const r=(a,b)=>a+(b-a)*rnd();
  const box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,15,11);
  const cyl16=new T.CylinderGeometry(1,1,1,16),cyl8=new T.CylinderGeometry(1,1,1,8);
  const plane=new T.PlaneGeometry(1,1);
  const lathe=(pts,n=30)=>new T.LatheGeometry(pts.map(v=>new T.Vector2(...v)),n);
  const tor=(r,d,n=32)=>new T.TorusGeometry(r,d,7,n);
  const M=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.83,...opts});
  const film=(c,t=false)=>{
    const tx=new T.CanvasTexture(c);tx.colorSpace=t?T.NoColorSpace:T.SRGBColorSpace;tx.anisotropy=4;return tx;
  };
  function map(w,h,f){
    const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;
  }
  const surfaceMaps=new Map();
  function surface(kind){
    if(surfaceMaps.has(kind))return surfaceMaps.get(kind);
    const width=256,height=256;
    const cv=map(width,height,(g,w,h)=>{
      const im=g.createImageData(w,h);
      const octs=[4,11,27,79].map(n=>[n,Float32Array.from({length:n*n},rnd)]);
      const amp=kind==='copper'?[29,15,8,7]:[13,17,12,10];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let a=223+(rnd()-.5)*(kind==='wood'?9:17);
        for(let k=0;k<4;k++){
          const [n,d]=octs[k],u=x*n/w,v=y*n/h,ix=u|0,iy=v|0,ox=(ix+1)%n,oy=(iy+1)%n;
          let fx=u-ix,fy=v-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
          const n0=T.MathUtils.lerp(d[iy*n+ix],d[iy*n+ox],fx),n1=T.MathUtils.lerp(d[oy*n+ix],d[oy*n+ox],fx);
          a+=amp[k]*(T.MathUtils.lerp(n0,n1,fy)-.48);
        }
        if(kind==='wood'){
          const u=x/w,v=y/h,bend=Math.sin(v*8.3+Math.sin(u*12)*.31)*4+.66*Math.sin(u*31+v*42);
          a+=7.7*Math.sin(u*226+bend)+4.4*Math.cos(u*96+bend*.48)+2.4*Math.sin(u*595+bend*.62);
        }
        const i=(y*w+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=a;im.data[i+3]=255;
      }
      g.putImageData(im,0,0);
      if(kind==='plaster'||kind==='stone'||kind==='copper')for(let j=0;j<49;j++){
        const x=r(0,w),y=r(0,h),u=r(3,w*.145),v=r(4,h*.119);
        g.save();g.translate(x,y);g.scale(u,v);
        const f=g.createRadialGradient(0,0,0,0,0,1);
        f.addColorStop(0,'rgba(75,66,48,'+r(.026,.16)+')');f.addColorStop(1,'rgba(75,66,48,0)');
        g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
      }
      if(kind==='wood')for(let j=0;j<78;j++){
        const x=r(0,w),y=r(0,h);g.strokeStyle=j%3?'#4b392f15':'#fff1d213';g.lineWidth=r(.32,.79);
        g.beginPath();g.moveTo(x,y);g.lineTo(x+r(-2.3,1.5),y+r(4,20));g.stroke();
      }
    });
    const pair=[film(cv),film(cv,true)];surfaceMaps.set(kind,pair);return pair;
  }
  const useTex=(p,k,opt={})=>{
    const [map,bumpMap]=surface(k);
    const q=opt.bumpScale??.023;
    const color=new T.Color().setRGB(...p.map(v=>Math.min(1,v/218)),T.SRGBColorSpace);
    return M(color,{...opt,map,bumpMap,bumpScale:q*.64});
  };
  const cream=useTex([183,169,143],'plaster',{bumpScale:.052});
  const creamShadow=useTex([149,138,118],'plaster',{bumpScale:.041});
  const limestone=useTex([149,148,134],'stone',{bumpScale:.059});
  const edgeStone=useTex([163,152,132],'stone',{roughness:.91});
  const copper=useTex([78,102,94],'copper',{metalness:.48,roughness:.54,bumpScale:.021});
  const copperBrown=useTex([101,76,57],'copper',{metalness:.44,roughness:.62,bumpScale:.024});
  const wood=useTex([95,70,47],'wood',{roughness:.86,bumpScale:.026});
  const darkWood=useTex([65,59,47],'wood',{roughness:.85,bumpScale:.023});
  const blueWood=useTex([60,84,77],'wood',{bumpScale:.021});
  const clay=useTex([132,91,72],'stone',{roughness:.8,bumpScale:.026});
  const slab=useTex([177,166,148],'stone',{roughness:.96,bumpScale:.052});
  const brass=M('#917857',{metalness:.62,roughness:.42});
  const bronze=M('#6a5740',{metalness:.59,roughness:.59});
  const cast=M('#38433d',{metalness:.42,roughness:.64});
  const off=M('#e8dbbb',{roughness:.82});
  const oldRed=useTex([128,61,49],'copper',{metalness:.26,roughness:.61,bumpScale:.013});
  const fadedGreen=M('#738b7a',{roughness:.88});
  const iron=M('#3a3933',{roughness:.58,metalness:.24});
  const mortar=M('#696357',{roughness:.99});
  const night=M('#282927',{roughness:1});
  const paper=M('#ddd0ad',{roughness:.93});
  const marine=M('#708d8d',{roughness:.46,metalness:.16});
  const glazed=M('#789496',{roughness:.34,metalness:.10,emissive:'#b5b3a1',emissiveIntensity:.12,transparent:true,opacity:.5,depthWrite:false});
  const oilglass=M('#c8ab77',{emissive:'#f7b365',emissiveIntensity:.61,roughness:.4});
  const palette={bronze,cast,off,brass,edgeStone,cream};
  const materials=new Map(), scopes={}, collision=[];
  const root=new T.Group();root.name='往返邮局 / 收潮亭 / 回声塔';scene.add(root);
  for(const loc of Object.values(LANDMARKS)){
    const g=new T.Group();g.name=loc.id;g.position.set(...loc.position);g.rotation.y=loc.rotate;root.add(g);
    scopes[loc.id]=g;materials.set(g,new Map());
  }
  const o=new T.Object3D();
  function part(g,m,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,parent=scopes.post,live=false){
    const q=live?new T.Mesh(g,m):o;
    q.position.set(x,y,z);q.scale.set(sx,sy,sz);q.rotation.set(rx,ry,rz,'YXZ');
    if(live){parent.add(q);return q}
    const set=materials.get(parent);
    if(!set.has(m))set.set(m,[]);
    q.updateMatrix();set.get(m).push({g,transform:q.matrix.clone()});
  }
  function cub(m,x,y,z,w,h,d,rx=0,ry=0,rz=0,parent=scopes.post){part(box,m,x,y,z,w,h,d,rx,ry,rz,parent);}
  function round(m,x,y,z,r,h,rx=0,ry=0,rz=0,parent=scopes.post,oct=false){
    part(oct?cyl8:cyl16,m,x,y,z,r,h,r,rx,ry,rz,parent);
  }
  function point(g,m,p,sx,sy,sz,rx=0,ry=0,rz=0,parent=scopes.post){part(g,m,p[0],p[1],p[2],sx,sy,sz,rx,ry,rz,parent);}
  function rod(m,a,b,radius,parent=scopes.post,live=false){
    const dx=V(...b).sub(V(...a)), len=dx.length(), mid=V(...a).addScaledVector(dx,.5);
    const q=live?new T.Mesh(cyl16,m):o;q.position.copy(mid);q.quaternion.setFromUnitVectors(V(0,1,0),dx.normalize());q.scale.set(radius,len,radius);
    if(live){parent.add(q);return q;}
    const set=materials.get(parent);if(!set.has(m))set.set(m,[]);q.updateMatrix();set.get(m).push({g:cyl16,transform:q.matrix.clone()});
  }
  function addGroup(parent,x,y,z,ry=0){
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);return g;
  }
  function shapeGeom(p,depth=.07,bev=.004){
    const s=new T.Shape();s.moveTo(...p[0]);for(const [x,y] of p.slice(1))s.lineTo(x,y);s.closePath();
    return new T.ExtrudeGeometry(s,{depth,bevelEnabled:bev>0,bevelSegments:2,bevelSize:bev,bevelThickness:bev,steps:1,curveSegments:12});
  }
  function label(text,opt={}){
    const {ink='#c7b28a',back='#30413c',f=72,w=512,h=128,scale=.9,serif=true,edge=true}=opt;
    const cv=map(w,h,(p)=>{
      p.fillStyle=back;p.fillRect(0,0,w,h);
      for(let i=0;i<2100;i++){
        p.fillStyle=i%2?'#e9d7a512':'#21161015';p.fillRect(r(0,w),r(0,h),r(.5,1.6),r(.4,1.9));
      }
      if(edge){
        p.strokeStyle=ink+'b3';p.lineWidth=2.2;p.strokeRect(7.5,7.5,w-15,h-15);
        for(const x of [22,w-22])for(const y of [20,h-20]){
          p.fillStyle=ink;p.beginPath();p.arc(x,y,2.4,0,tau);p.fill();
        }
      }
      const fam=serif?'"Noto Serif CJK SC","Songti SC",STSong,SimSun,serif':'"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
      p.font='600 '+f+'px '+fam;p.textBaseline='middle';p.textAlign='left';
      const width=Array.from(text).map(l=>p.measureText(l).width),gap=width.length>1?f*.14:0,sum=width.reduce((a,b)=>a+b,0)+(width.length-1)*gap;
      p.translate(w/2,h*.512);p.scale(Math.min(1,w*scale/sum),1);let x=-sum/2;
      for(const [i,l] of Array.from(text).entries()){
        p.fillStyle=ink;p.fillText(l,x,0);x+=width[i]+gap;
      }
    });
    return M('#ffeed8',{map:film(cv),roughness:.70,metalness:.06});
  }
  const waters=[];
  function water(x,y,z,w,d,parent,near){
    const m=new T.ShaderMaterial({
      uniforms:{seconds:{value:0},pulse:{value:0},base:{value:new T.Color(near?'#607f83':'#506f75')},warm:{value:new T.Color('#e5c29b')},ice:{value:new T.Color('#89aca8')}},
      vertexShader:`varying vec2 st;varying vec3 eye;void main(){
        st=uv;vec3 pos=(modelMatrix*vec4(position,1.0)).xyz;
        eye=cameraPosition-pos;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader:`uniform float seconds;uniform float pulse;uniform vec3 base;uniform vec3 warm;uniform vec3 ice;varying vec2 st;varying vec3 eye;
        void main(){
          vec2 p=st;float d=length((p-vec2(.62,.42))*vec2(1.15,.65));
          float f=.5+.5*sin(97.*p.y-5.*seconds+4.7*sin(p.x*26.+p.y*20.-1.8*seconds)+sin(31.*p.x+p.y*51.+seconds));
          float g=.5+.5*sin(62.*p.y-3.4*seconds+4.5*sin(35.*p.x+8.2*p.y+seconds*.79)-sin(31.*p.x+11.*p.y));
          float r=max(0.,sin(d*97.-seconds*12.))*pulse;
          float fres=pow(1.-clamp(normalize(eye).y,0.,1.),2.6);
          vec3 col=mix(base,ice,.12+fres*.31)+warm*(.052*pow(f,6.)+.092*pow(g,6.)+.159*r*r);
          float rim=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
          col*=.77+smoothstep(.003,.065,rim)*.23;
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const o=part(plane,m,x,y,z,w,d,1,-pi/2,0,0,parent,true);
    waters.push({o,m,y,near});
  }
  const AO=new T.MeshBasicMaterial({map:film(map(96,96,p=>{
    const g=p.createRadialGradient(48,48,1,48,48,48);
    for(const [a,k] of [[0,.45],[.35,.38],[.61,.19],[.83,.07],[1,0]])g.addColorStop(a,'rgba(26,28,22,'+k+')');
    p.fillStyle=g;p.fillRect(0,0,96,96);
  })),transparent:true,depthWrite:false,depthTest:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
  function shade(x,z,w,d,y=.018,parent=scopes.post){
    part(plane,AO,x,y,z,w,d,1,-pi/2,0,0,parent,true);
  }
  function barrier(loc,x0,x1,z0,z1,type='box'){
    collision.push(Object.freeze({id:loc.id,x0,x1,z0,z1,type}));
  }
  function blocked(x,z,pad=.30){
    if(!Number.isFinite(x)||!Number.isFinite(z))return true;
    return collision.some(b=>{
      const l=LANDMARKS[b.id],dx=x-l.position[0],dz=z-l.position[2];
      const C=Math.cos(l.rotate),S=Math.sin(l.rotate),u=dx*C-dz*S,v=dx*S+dz*C;
      if(b.type==='ring')return Math.hypot(u-b.x0,v-b.z0)<b.x1+pad;
      return u>b.x0-pad&&u<b.x1+pad&&v>b.z0-pad&&v<b.z1+pad;
    });
  }

  /* 01  往返邮局 */
  {
    const P=scopes.post,L=LANDMARKS.post;
    // A plaza bench, rubbed paving and two real rooms flanking a passage.
    cub(limestone,0,.042,.17,14.80,.084,9.68);
    for(let i=0;i<=9;i++){
      const z=-3.98+i*.93;
      for(let j=0;j<15;j++){
        let x=(j-7)*.978+.08*(i%2);
        cub(j%3&&i%2?edgeStone:slab,x,.089,z,.965,.013,.911);
      }
    }
    shade(0,0,14.7,10,.1);
    const wallh=3.36,tall=3.48,zLength=8.11;
    const lowA=-6.95,lowB=-1.57,highA=1.57,highB=6.95;
    for(const [a,b] of [[lowA,lowB],[highA,highB]]){
      const m=(a+b)/2,w=b-a;
      // Three faces sit behind real recesses; the labelled shopfronts have
      // visible glass panes, not reflective decals on top of the wall.
      cub(cream,m,wallh/2,-4.06,w,wallh,.26);
      const outsideX=m<0?a:b,insideX=m<0?b:a;
      cub(cream,outsideX,wallh/2,-.08,.27,wallh,zLength);
      cub(limestone,outsideX,.29,-.08,.349,.368,zLength);
      cub(cream,m,.41,3.972,w,.66,.29);
      cub(cream,m,2.976,3.972,w,1.041,.29);
      for(const x of [a+.31,b-.31])cub(cream,x,1.91,3.972,.63,2.91,.29);
      cub(limestone,m,.274,4.143,w,.326,.087);
      cub(cream,insideX,2.944,-.08,.30,1.079,8.06);
      for(let z=-3.72;z<=3.72;z+=2.48){
        cub(cream,insideX,1.31,z,.34,2.43,.57);
        cub(edgeStone,insideX,.292,z,.461,.363,.658);
        cub(edgeStone,insideX,2.467,z,.48,.09,.73);
      }
      cub(creamShadow,m,3.345,0,w,.14,8.22);
      // Leaves upper side narrow recesses, but foundation prevents clipping.
      barrier(L,a,b,-4.18,4.18);
      for(const z of [3.694,-4.198])cub(limestone,m,3.295,z,w+.15,.18,.160);
      cub(cream,m,3.545,3.99,w+.10,.27,.27);
      cub(cream,m,3.545,-4.18,w+.10,.27,.27);
      // Glass below solid eave; horizontal sill as water ledge.
      if(m<0){
        const f=3.73;
        cub(creamShadow,m,1.63,f-.63,w-1.18,1.74,.12);
        for(const y of [.82,1.37,1.89]){
          cub(darkWood,m,y,f-.40,w-1.3,.047,.35);
          for(let j=0;j<10;j++)cub(j%4?paper:clay,a+.71+j*.425,y+.102,f-.38,.325,.14,.16,0,r(-.13,.13));
        }
        for(let j=0;j<8;j++){
          const x=a+.66+(j+.5)*(w-1.32)/8;
          cub(j%3===0?marine:glazed,x,1.59,f+.071,(w-1.44)/8,1.56,.032);
        }
        for(let j=0;j<9;j++){
          const x=a+.61+j*(w-1.22)/8;cub(blueWood,x,1.565,f+.112,.065,1.789,.09);
        }
        for(const y of [.71,1.59,2.44])cub(blueWood,m,y,f+.11,w-1.18,.084,.11);
        cub(edgeStone,m,.713,3.997,w-1.03,.09,.42,0,0,.001);
      }else{
        // Right wing visible from path: postal parcels riding a real counter.
        cub(creamShadow,m,1.59,3.15,w-1.12,1.79,.08);
        cub(wood,m,1.31,3.47,4.0,.08,.39);
        for(let j=0;j<8;j++)cub([off,wood,blueWood][j%3],a+.83+j*.53,1.48,3.44,.36,r(.20,.34),.29,0,r(-.22,.22));
        for(const x of [m-1.2,m+1.15]){
          rod(cast,[x,2.48,3.24],[x,2.03,3.24],.015);
          round(oilglass,x,1.985,3.24,.091,.145);
          round(darkWood,x,2.05,3.24,.204,.038);
        }
        for(let j=0;j<3;j++){
          const xx=m+(j-1)*1.38;
          cub(blueWood,xx,1.42,3.665,.04,1.81,.041);
          cub(glazed,xx,1.48,3.60,1.32,1.59,.029);
        }
        cub(edgeStone,m,.697,4.021,w-.93,.094,.62);
        for(const x of [a+.652,b-.652])cub(blueWood,x,1.585,3.89,.086,1.85,.186);
        for(const y of [.700,1.59,2.44])cub(blueWood,m,y,3.88,w-1.26,.081,.18);
      }
      // Corner quoins prevent unconvincing razor-sharp stucco edges.
      for(const x of [outsideX,b-a<0?outsideX:insideX]){
        for(let k=0;k<5;k++){
          cub(k%2?edgeStone:limestone,x,.336+k*.60,4.143,k%2?.45:.57,.285,.089);
          cub(k%2?edgeStone:limestone,x,.336+k*.60,-4.21,k%2?.45:.57,.285,.092);
        }
      }
      const ceilingY=3.662;
      cub(darkWood,m,ceilingY-.05,0,w+.28,.145,8.42);
      // A low, long gable with true folded copper seam roofs.
      for(const sign of [-1,1]){
        const hy=1.511,dz=4.55,len=Math.hypot(hy,dz),rx=sign*Math.atan2(hy,dz);
        cub(sign>0?copper:copperBrown,m,ceilingY+hy*.5,sign*dz*.5,w+.385,.163,len,rx);
        for(let j=0;j<=13;j++){
          let x=a-.177+j*(w+.36)/13;
          cub(copperBrown,x,ceilingY+hy*.5+.115,sign*dz*.5,.023,.042,len,rx);
        }
        cub(copperBrown,m,ceilingY-.016,sign*dz,w+.44,.108,.11);
        cub(blueWood,m,ceilingY-.077,sign*(dz-.08),w+.39,.167,.105);
      }
      cub(copperBrown,m,ceilingY+1.569,0,w+.44,.111,.194);
      for(const x of [a,b]){
        // triangles close gable ends at the exterior and are solid seen from streets.
        part(shapeGeom([[-4.43,0],[0,1.53],[4.43,0]],.134,.004),creamShadow,x,ceilingY,0,1,1,1,0,pi*.5);
      }
      for(const z of [-4.14,4.06]){
        for(let j=0;j<13;j++)cub(darkWood,a+.13+j*(w-.26)/12,3.54,z,.078,.086,.54);
      }
      // Copper gutter downpipes, clipped to the outer corner.
      for(const zz of [-4.031,4.029]){
        rod(copperBrown,[outsideX,3.67,zz],[outsideX+(m<0?-.13:.13),3.49,zz+.05],.06);
        rod(copperBrown,[outsideX+(m<0?-.13:.13),3.49,zz+.05],[outsideX+(m<0?-.13:.13),.35,zz+.05],.046);
        for(const y of [.65,1.63,2.68])round(bronze,outsideX+(m<0?-.13:.13),y,zz+.05,.055,.04);
      }
    }
    // Portal made of individual radial cut blocks. Lower than turret so the
    // town's horizon remains visible above the roof.
    function arcade(z){
      const d=.55,R=1.51,S=1.84,cy=2.02;
      for(const s of [-1,1]){
        cub(limestone,s*(R+.173),1.045,z,.344,2.08,d);
        cub(edgeStone,s*(R+.176),.190,z,.502,.29,d+.155);
        cub(edgeStone,s*(R+.175),1.969,z,.431,.086,d+.13);
      }
      for(let i=0;i<13;i++){
        const a=pi*(i/13+.003),b=pi*((i+1)/13-.003);
        const xy=[ [R*Math.cos(a),R*Math.sin(a)], [S*Math.cos(a),S*Math.sin(a)], [S*Math.cos(b),S*Math.sin(b)],[R*Math.cos(b),R*Math.sin(b)] ];
        part(shapeGeom(xy,d,.009),i===6?cream:i%3?limestone:edgeStone,0,cy,z-d*.5);
      }
      cub(edgeStone,0,3.913,z,S*2+.10,.12,d+.10);
    }
    arcade(4.04);arcade(-3.99);
    // Rainproof decorative ridged canopy; light still filters through the actual
    // open sides, so a player can enter without teleporting.
    for(let k=0;k<=12;k++){
      const z=-3.87+k*.644;
      for(let j=0;j<12;j++){
        const a=pi*j/12,b=pi*(j+1)/12;
        rod(k%4?blueWood:brass,[1.53*Math.cos(a),2.02+1.57*Math.sin(a),z],[1.53*Math.cos(b),2.02+1.57*Math.sin(b),z],.031);
      }
    }
    for(let i=1;i<12;i++){
      const a=pi*i/12,x=1.53*Math.cos(a),y=2.02+1.57*Math.sin(a);
      rod(blueWood,[x,y,-4.012],[x,y,4.075],.029);
    }
    cub(blueWood,0,3.784,4.399,2.39,.34,.076);
    part(plane,label('往返邮局',{f:88,ink:'#e5d5ae',back:'#36463d',h:120}),0,3.784,4.444,2.367,.332,1);
    part(plane,label('RETURN POST',{f:66,ink:'#ead5a4',back:'#3c4036',h:110,serif:false}),0,3.751,-4.314,2.37,.33,1,0,pi);
    for(const s of [-1,1])for(const z of [-3.8,4.15]){
      const x=s*1.71,y=2.558;
      rod(cast,[x,y+.29,z],[x-.13*s,y+.22,z+.15],.026);
      round(cast,x-.13*s,y+.108,z+.15,.121,.066);
      round(oilglass,x-.13*s,y-.005,z+.15,.089,.198);
      round(cast,x-.13*s,y-.107,z+.15,.118,.044);
      round(cast,x-.13*s,y-.144,z+.15,.061,.054);
      for(let i=0;i<5;i++){
        const a=tau*i/5,x0=x-.13*s+Math.cos(a)*.095,zz=z+.15+Math.sin(a)*.095;
        rod(cast,[x0,y-.11,zz],[x0,y+.11,zz],.009);
      }
    }

    // The clock loft rises behind the west room, creating a recognizable
    // asymmetrical silhouette rather than copying a square palace.
    const X=-4.38,Z=-.04;
    cub(creamShadow,X,4.49,Z,3.16,5.84,2.98);
    for(const xx of [-1.56,1.56])for(const zz of [-1.42,1.42])
      for(let j=0;j<5;j++)cub(j%2?cream:edgeStone,X+xx,4.33+j*.377,Z+zz,.21,.218,.21);
    for(const y of [5.46,6.99,7.355])cub(y>7?edgeStone:limestone,X,y,Z,3.34,.111,3.21);
    cub(limestone,X,7.455,Z,3.48,.102,3.32);
    const roof=new T.CylinderGeometry(.07,2.58,1.88,4,1);
    part(roof,copper,X,8.445,Z,1,1,.971,0,pi/4);
    rod(brass,[X,8.99,Z],[X,9.93,Z],.039);
    point(sphere,brass,[X,9.452,Z],.127,.107,.127);
    rod(brass,[X-.371,9.72,Z],[X+.623,9.72,Z],.018);
    part(shapeGeom([[0,0],[.41,.124],[.29,0],[.41,-.124]],.023,.002),bronze,X-.381,9.72,Z-.014);
    // One face at street side, matching bells at west and rear. Clock arms are
    // bronze physical hands over the grained porcelain dial (5:43 p.m.).
    const clk=map(512,512,(p,w,h)=>{
      p.fillStyle='#d5c7a6';p.fillRect(0,0,w,h);
      p.translate(w/2,h/2);
      for(let i=0;i<60;i++){
        const a=tau*i/60; p.save();p.rotate(a);p.strokeStyle=i%5===0?'#43463e':'#6b6a57';p.lineWidth=i%5===0?4:2;
        p.beginPath();p.moveTo(0,-224);p.lineTo(0,i%5===0?-197:-214);p.stroke();p.restore();
      }
      for(let i=1;i<=12;i++){
        const a=tau*i/12;p.fillStyle='#43453d';p.font='70px Georgia,serif';p.textAlign='center';p.textBaseline='middle';p.fillText(i,Math.sin(a)*152,-Math.cos(a)*152+1);
      }
      for(let i=0;i<3420;i++){p.fillStyle=i%5?'#655f4212':'#fff4c833';p.fillRect(r(-256,256),r(-256,256),r(.4,1.7),r(.4,1.9))}
    });
    const dial=M('#fff5d8',{map:film(clk),roughness:.81});
    const circle=new T.CircleGeometry(1,64);
    for(const v of [0,pi,pi*.5,-pi*.5]){
      const s=Math.abs(Math.cos(v))>.7?1.545:1.601,fx=X+Math.sin(v)*s,fz=Z+Math.cos(v)*s,fy=6.26;
      round(bronze,fx,fy,fz,.561,.063,pi*.5,v);
      part(circle,dial,fx+Math.sin(v)*.04,fy,fz+Math.cos(v)*.04,.505,.505,1,0,v);
      part(tor(.527,.022),off,fx+Math.sin(v)*.047,fy,fz+Math.cos(v)*.047,1,1,1,0,v);
      const hx=fx+Math.sin(v)*.059,hz=fz+Math.cos(v)*.059;
      const hand=(a,d,w)=>{
        rod(iron,[hx,fy,hz],[hx+Math.cos(v)*Math.sin(a)*d,fy+Math.cos(a)*d,hz-Math.sin(v)*Math.sin(a)*d],w);
      };
      hand(tau*(5+43/60)/12,.274,.017);hand(tau*43/60,.399,.0105);
      point(sphere,brass,[hx,fy,hz],.052,.052,.052);
    }
    // Sorting drawers and envelopes visible through the open arcade arches.
    const shell=1.77;
    for(const side of [-1,1]){
      const sx=shell*side;
      for(const z of [-2.165,.295,2.77]){
        cub(darkWood,sx+side*.162,1.09,z,.36,1.91,1.73);
        cub(blueWood,sx-.061*side,.93,z,.074,1.77,1.70);
        for(let row=0;row<4;row++){
          const y=.326+row*.40;
          cub(wood,sx-.094*side,y,z,.233,.039,1.637);
          for(let j=0;j<=7;j++)cub(darkWood,sx-.065*side,y+.189,z-.812+j*.232,.203,.387,.028);
          for(let j=0;j<7;j++)for(let k=0;k<2;k++){
            const col=[paper,off,fadedGreen,clay][(row+j+k)%4],zz=z-.735+j*.231;
            if((k+row+2*j+(side>0?1:0))%4===0)continue;
            cub(col,sx-.126*side,y+.079+k*.039,zz,.144,.0068,.176,side*.02,0,r(-.10,.10));
          }
        }
      }
    }
    const counterX=-1.5, counterZ=-.38;
    cub(wood,counterX,1.16,counterZ,.50,.087,1.21);
    cub(blueWood,counterX-.07,.67,counterZ,.30,.932,1.158);
    barrier(L,-1.78,-1.235,-1.02,.24);
    cub(paper,counterX+.102,1.209,counterZ-.186,.209,.006,.284,0,.294);
    cub(fadedGreen,counterX+.107,1.207,counterZ+.29,.278,.006,.347,0,-.084);
    round(brass,counterX+.045,1.234,counterZ-.398,.085,.063);
    point(sphere,brass,[counterX+.043,1.280,counterZ-.398],.047,.049,.047);
    // Red 1930s-style roadside letterbox with a very visible actual dark slot.
    const mx=-2.735,mz=4.509,mailbox=lathe([[0,0],[.29,0],[.33,.082],[.265,.15],[.27,.999],[.283,1.038],[.33,1.052],[.33,1.104],[.304,1.167],[.155,1.242],[0,1.255]]);
    part(mailbox,oldRed,mx,.087,mz);
    cub(oldRed,mx,.933,mz+.268,.331,.478,.104);
    cub(cast,mx,1.057,mz+.324,.279,.035,.022);
    cub(oldRed,mx,1.093,mz+.32,.334,.042,.12,0,0,.001);
    part(plane,label('邮',{ink:'#cbb995',back:'#703a30',f:96,w:128,h:128}),mx,.933,mz+.323,.113,.105,1);
    barrier(L,mx-.37,mx+.37,mz-.35,mz+.37);
    // Wooden return board, tidy bundles, a couple of strapping plinths.
    function crate(x,y,z,w,d,h,yaw){
      cub(wood,x,y+h*.5,z,w,h,d,0,yaw);
      cub(darkWood,x,y+h-.032,z,w+.042,.066,d+.038,0,yaw);
      for(const s of [-1,1]){
        const dx=Math.cos(yaw)*s*w*.395;
        const dz=-Math.sin(yaw)*s*w*.395;
        cub(darkWood,x+dx,y+h*.55,z+dz,.048,h+.016,d+.03,0,yaw);
      }
    }
    crate(6.5,.092,-4.36,.74,.61,.59,.06);
    crate(5.72,.092,-4.51,.64,.59,.43,-.11);
    crate(6.51,.683,-4.37,.53,.39,.31,.07);
    barrier(L,5.36,7.0,-4.85,-4.10);
    // A little tide-fed channel running beside the front counter. The visitor
    // can watch the boat go away but never physically walks on this channel.
    const poolX=4.17,poolZ=4.80;
    cub(limestone,poolX,.132,poolZ,3.87,.257,.67);
    cub(night,poolX,.264,poolZ,3.74,.018,.516);
    water(poolX,.278,poolZ,3.698,.449,scopes.post,true);
    for(const s of [-1,1])cub(edgeStone,poolX,.287,poolZ+s*.284,3.88,.092,.075);
    barrier(L,poolX-1.97,poolX+1.97,poolZ-.34,poolZ+.34);
    shade(mx,mz,1.38,.76,.11);shade(poolX,poolZ,4.8,.8,.104);
  }

  // Sheltered postal slip. The paper object is folded 3D with alternate
  // paper grain shades, not a particle icon. It remains still with reduced motion.
  const boat=addGroup(scopes.post,2.80,.284,4.79);
  const pointA=[0,.032,.32],pointB=[0,.032,-.32],edgeA=[.113,.065,.08],edgeB=[.113,.065,-.09],edgeC=[-.113,.065,.08],edgeD=[-.113,.065,-.09],mast=[0,.179,-.02],keel=[0,-.029,-.005];
  function panels(faces,p,materials){
    for(let i=0;i<faces.length;i++){
      const g=new T.BufferGeometry(),face=faces[i];
      g.setAttribute('position',new T.Float32BufferAttribute(face.flat(),3));g.computeVertexNormals();
      const m=materials[i%materials.length];m.side=T.DoubleSide;
      part(g,m,0,0,0,1,1,1,0,0,0,p,true);
    }
  }
  panels([[pointA,edgeA,keel],[edgeA,edgeB,keel],[pointB,keel,edgeB],[pointA,keel,edgeC],[edgeC,keel,edgeD],
    [pointB,edgeD,keel],[edgeA,mast,edgeB],[pointA,mast,edgeA],[pointB,edgeB,mast],[edgeC,edgeD,mast],[pointA,edgeC,mast],[pointB,mast,edgeD]],
  boat,[M('#dcd0b2'),M('#b6aa8d'),M('#ccc3a8'),M('#ded3b5'),M('#b9aa8e')]);

  // A personal drawer behind the post slip; the contents appear only for this
  // browser's stamps. Both the recesses and the empty outlines have real depth.
  const keepsakeParts=Object.create(null);
  {
    const P=scopes.post,B=4.17,Bz=4.40,By=.66;
    cub(darkWood,B,By,Bz-.065,2.232,.810,.087);
    cub(wood,B,By-.375,Bz,2.280,.079,.34);
    cub(wood,B,By+.381,Bz-.025,2.280,.078,.36);
    cub(darkWood,B,By+.423,Bz-.03,2.316,.031,.363);
    for(const dx of [-1.085,-.365,.365,1.085]){
      cub(dx<-.9||dx>.9?wood:darkWood,B+dx,By,Bz,.061,.747,.286);
      cub(wood,B+dx,By,Bz+.158,.037,.746,.024);
    }
    for(const dx of [-.845,.845])cub(darkWood,B+dx,.160,Bz-.09,.11,.249,.168);
    const felt=M('#515b50',{roughness:.96});
    const metal=M('#a39678',{roughness:.77,metalness:.15});
    const outlineMat=M('#918369',{roughness:.85,metalness:.18});
    const greenGlass=M('#64968a',{roughness:.38,metalness:.13,emissive:'#537b6e',emissiveIntensity:.11});
    const greenLight=M('#8aaca1',{roughness:.49,metalness:.11});
    const keepBrass=M('#ad8e62',{roughness:.42,metalness:.41,emissive:'#9d7646',emissiveIntensity:.10});
    const keepDark=M('#72624a',{roughness:.68,metalness:.36});
    function cut(parent,arr,z=false,width=.008){
      for(let i=1;i<arr.length;i++)rod(outlineMat,[...arr[i-1],z||.025],[...arr[i],z||.025],width,parent);
    }
    for(const [i,id] of ['post','tide','echo'].entries()){
      const x=B+(i-1)*.724;
      cub(felt,x,By+.006,Bz-.009,.643,.679,.029);
      cub(blueWood,x,By-.326,Bz-.002,.636,.022,.222);
      cub(metal,x,By-.352,Bz+.178,.293,.050,.014);
      for(const s of [-1,1])point(sphere,bronze,[x+s*.122,By-.350,Bz+.188],.010,.010,.006);
      const empty=addGroup(P,x,By+.026,Bz+.017);
      const full=addGroup(P,x,By-.301,Bz+.092);
      materials.set(empty,new Map());materials.set(full,new Map());
      keepsakeParts[id]={empty,full};full.visible=false;
      if(id==='post'){
        cut(empty,[[-.250,.002],[-.133,-.116],[.137,-.116],[.250,.002],[-.250,.002]]);
        cut(empty,[[-.177,.002],[.023,.142],[.128,.002]],.026,.007);
        const faces=[
          [pointA,edgeA,keel],[edgeA,edgeB,keel],[pointB,keel,edgeB],[pointA,keel,edgeC],[edgeC,keel,edgeD],[pointB,edgeD,keel],
          [edgeA,mast,edgeB],[pointA,mast,edgeA],[pointB,edgeB,mast],[edgeC,edgeD,mast],[pointA,edgeC,mast],[pointB,mast,edgeD]
        ];
        const g=new T.BufferGeometry(),colors=[],a=[];
        const papers=['#e8dbc0','#d5c5a9','#c2ae91','#d8c4a5'].map(c=>new T.Color(c));
        for(const [i,f] of faces.entries())for(const point of f){a.push(...point);colors.push(...papers[i%4].toArray())}
        g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
        part(g,M('#fff1d5',{vertexColors:true,side:T.DoubleSide,roughness:.94}),0,.053,0,.78,1.36,.78,.19,pi/2,.0,full,true);
      }else if(id==='tide'){
        const wave=Array.from({length:19},(_,n)=>{
          const a=pi*(.09+.82*n/18),rr=.217+.009*Math.cos(a*16);
          return [rr*Math.cos(a),-.104+(.218+.007*Math.cos(a*16))*Math.sin(a)];
        });
        cut(empty,[[-.019,-.126],...wave,[-.019,-.126]],.027,.008);
        for(let j=1;j<=3;j++){
          const p=wave[j*4];cut(empty,[[-.021,-.105],[p[0]*.71,p[1]*.73],[p[0]*.93,p[1]*.93]],.027,.005);
        }
        const ps=[],index=[],N=42,H=12;
        for(let row=0;row<=H;row++)for(let j=0;j<=N;j++){
          const u=row/H,a=pi*(.083+.834*j/N),rr=(.205+.009*Math.cos(a*18))*u;
          const xx=Math.cos(a)*rr,yy=Math.sin(a)*rr+.008+u*.116,
            zz=.014+.088*Math.sin(u*pi*.96)*(1-.15*Math.cos(a*18));
          ps.push(xx,yy,zz);
        }
        for(let row=0;row<H;row++)for(let j=0;j<N;j++){
          const i=row*(N+1)+j,k=i+N+1;index.push(i,i+1,k,k,i+1,k+1);
        }
        const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(ps,3));shell.setIndex(index);shell.computeVertexNormals();
        const glass=greenGlass.clone();glass.side=T.DoubleSide;
        part(shell,glass,.003,.014,-.027,1,1,1,-.14,0,.107,full);
        for(let j=2;j<=16;j+=2){
          const a=pi*(.083+.834*j/18),pts=Array.from({length:12},(_,i)=>{
            const u=i/11,rr=(.205+.009*Math.cos(a*18))*u;
            return V(Math.cos(a)*rr,Math.sin(a)*rr+.008+u*.116,.015+.094*Math.sin(u*pi*.96)*(1-.15*Math.cos(a*18)));
          });
          part(new T.TubeGeometry(new T.CatmullRomCurve3(pts),11,.0029,5,false),greenLight,.003,.014,-.027,1,1,1,-.14,0,.107,full);
        }
      }else{
        cut(empty,[[-.17,-.092],[-.114,-.047],[-.096,.043],[-.068,.124],[-.021,.144],[.020,.144],[.068,.124],[.097,.043],[.117,-.047],[.170,-.092],[-.17,-.092]]);
        cut(empty,[[-.015,.144],[-.015,.174],[.018,.174],[.018,.144]],.027,.007);
        cut(empty,[[0,-.091],[0,-.12]],.027,.009);
        const form=lathe([[.034,.204],[.048,.198],[.067,.180],[.094,.141],[.103,.087],[.118,.046],[.149,.028],[.148,.015],[.127,.015],[.114,.043],[.091,.067],[.087,.135],[.066,.171],[.033,.187]],28);
        part(form,keepBrass,0,.032,-.011,1.055,1.19,1.055,.07,0,-.11,full);
        part(tor(.143,.008,28),keepBrass,.008,.059,-.006,1.035,1.035,1.035,pi/2,0,-.07,full);
        part(tor(.028,.008,16),keepBrass,-.017,.288,-.017,1,1,1,.09,.17,-.04,full);
        point(sphere,keepDark,[.018,.051,-.006],.034,.023,.033,0,0,0,full);
      }
    }
  }
  const visibleKeepsakes=()=>['post','tide','echo'].filter(id=>keepsakeParts[id].full.visible);
  function setKeepsakes(stamps={}){
    for(const id of ['post','tide','echo']){
      const p=keepsakeParts[id],has=stamps?.[id]===true;
      p.empty.visible=!has;p.full.visible=has;
    }
  }

  /* 02  收潮亭 */
  let buoy,weatherCloth,weatherPole,tidalPointer;
  {
    const P=scopes.tide,L=LANDMARKS.tide,tidebox=[0,-1.15];
    shade(0,-.1,6.8,5.9,.022,P);
    cub(edgeStone,0,.033,-.071,5.83,.066,5.59,0,0,0,P);
    for(let i=0;i<22;i++){
      const x=(i-10.5)*.258;
      cub(i%3===0?wood:darkWood,x,.076,-.002,.247,.028,5.32,0,0,r(-.004,.004),P);
      for(let j=0;j<2;j++)round(iron,x,.09,2.49-j*4.90,.019,.003,0,0,0,P,true);
    }
    for(const s of [-1,1])for(const z of [-2.095,2.07]){
      const x=s*2.395;
      cub(edgeStone,x,.189,z,.438,.184,.396,0,0,0,P);
      cub(blueWood,x,1.458,z,.216,2.594,.213,0,0,0,P);
      cub(darkWood,x,.496,z,.24,.296,.239,0,0,0,P);
      barrier(L,x-.20,x+.20,z-.19,z+.19);
      for(const ss of [-1,1]){
        const end=[x-s*.465,2.632,z+.43*ss],start=[x,2.19,z];
        rod(wood,start,end,.065,P);
      }
    }
    for(const z of [-2.18,2.169])cub(blueWood,0,2.681,z,5.32,.165,.19,0,0,0,P);
    for(const x of [-2.445,2.445])cub(blueWood,x,2.667,-.015,.183,.157,4.50,0,0,0,P);
    // A canvas cover tensioned over curved ribs, with actual seams and
    // folds shading unevenly in the late afternoon.
    const canvasMap=map(384,384,(p,w,h)=>{
      p.fillStyle='#929580';p.fillRect(0,0,w,h);
      for(let i=0;i<384;i+=2){p.fillStyle=i%6?'#dbceb522':'#312d2818';p.fillRect(i,0,1,h);p.fillRect(0,i,w,1)}
      for(let i=0;i<14;i++){const y=i*(h/14);p.fillStyle='#d3cdb939';p.fillRect(0,y,w,1.4)}
      for(let i=0;i<19000;i++){p.fillStyle=i%3?'#3b3e3519':'#b4a99125';p.fillRect(r(0,w),r(0,h),r(.3,1.8),r(.4,1.25))}
    });
    const awning=M('#e1d2ad',{map:film(canvasMap),bumpMap:film(canvasMap,true),bumpScale:.026,roughness:.95,side:T.DoubleSide});
    const canopy=new T.PlaneGeometry(5.41,4.83,28,24),cp=canopy.attributes.position;
    function curve(x,z){return 2.733+Math.max(0,.55-.083*z*z)+.013*Math.sin(x*10.21+.18*z)+.010*Math.cos(z*8.3+x*4);}
    for(let i=0;i<cp.count;i++){const x=cp.getX(i),z=cp.getY(i);cp.setXYZ(i,x,curve(x,z),z)}
    canopy.computeVertexNormals();part(canopy,awning,0,0,0,1,1,1,0,0,0,P);
    for(let i=0;i<=9;i++){
      const x=(i-4.5)*.57;
      for(let k=0;k<12;k++){const za=-2.32+k*.387,zb=za+.389;
        rod(wood,[x,curve(x,za)-.039,za],[x,curve(x,zb)-.039,zb],.034,P);
      }
    }
    for(const z of [-2.414,2.414])rod(blueWood,[-2.699,curve(-2.68,z)-.021,z],[2.699,curve(2.68,z)-.021,z],.061,P);
    cub(blueWood,0,2.494,2.28,1.81,.310,.098,0,0,.010,P);
    part(plane,label('收潮亭',{w:480,h:118,f:81,ink:'#eee0be'}),0,2.495,2.336,1.76,.274,1,0,0,.01,P);
    // Slatted benches. Walking lanes remain open along the entry and
    // between benches, rather than forcing player camera through props.
    for(const s of [-1,1]){
      const x=s*2.0;
      for(let j=0;j<5;j++)cub(wood,x+(j-2)*.105,.489,-.30,.093,.064,2.15,0,0,0,P);
      for(const z of [-1.22,.68]){
        cub(darkWood,x,.295,z,.462,.373,.092,0,0,0,P);
        cub(bronze,x,-.0005,z,.59,.054,.181,0,0,0,P);
      }
      for(let j=0;j<3;j++)cub(blueWood,s*2.28,.668+j*.116,-.30,.048,.092,2.10,0,0,s*.094,P);
      barrier(L,Math.min(x-.25,s*2.30),Math.max(x+.25,s*2.30),-1.40,.82);
    }
    const [x,z]=tidebox;
    cub(limestone,x,.353,z,2.347,.544,1.58,0,0,0,P);
    cub(night,x,.633,z,2.206,.029,1.439,0,0,0,P);
    water(x,.650,z,2.178,1.414,P,false);
    for(const s of [-1,1]){
      cub(edgeStone,s*1.123,.71,z,.107,.176,1.579,0,0,0,P);
      cub(edgeStone,x,.71,z+s*.752,2.341,.176,.073,0,0,0,P);
    }
    // Mechanical gauge floats in this basin; the pointer rises on its guide.
    const mastX=.668,mastZ=z-.414;
    round(bronze,mastX,1.301,mastZ,.021,1.21,0,0,0,P);
    cub(blueWood,mastX+.22,1.364,mastZ-.192,.308,1.148,.04,0,0,0,P);
    for(let j=0;j<=12;j++){
      const y=.88+j*.080;
      cub(j%3===0?off:fadedGreen,mastX+.22-(j%3===0?0:.055),y,mastZ-.164,j%3===0?.225:.091,.010,.010,0,0,0,P);
    }
    buoy=addGroup(P,mastX,.79,mastZ);
    part(lathe([[.015,0],[.185,0],[.210,.047],[.155,.101],[.125,.169],[.104,.224],[.011,.225]],26),oldRed,0,0,0,1,1,1,0,0,0,buoy,true);
    part(tor(.209,.011,28),off,0,.069,0,1,1,.75,-pi/2,0,0,buoy,true);
    tidalPointer=part(shapeGeom([[0,0],[-.077,.040],[-.077,-.040]],.027,.002),brass,mastX+.137,1.264,mastZ-.125,1,1,1,0,0,0,P,true);
    barrier(L,-1.177,1.177,z-.79,z+.79);
    // Coiled braided line and a brass cap on a wooden bollard.
    round(wood,-2.103,.37,2.699,.128,.551,0,0,0,P);
    round(brass,-2.103,.658,2.699,.137,.044,0,0,0,P);
    for(let j=0;j<6;j++)part(tor(.124,.011,24),off,-2.103,.269+j*.026,2.699,1,1,.94,-pi/2,0,0,P);
    barrier(L,-2.26,-1.98,2.56,2.86);
    // Navy and off-white windsock. Fabric bends, independent of controls.
    weatherPole=addGroup(P,-2.526,3.27,-2.16);
    rod(cast,[-2.526,2.57,-2.16],[-2.526,4.304,-2.16],.035,P);
    point(sphere,brass,[-2.526,4.304,-2.16],.056,.067,.056,0,0,0,P);
    const pennant=new T.PlaneGeometry(1.0,.31,17,6);
    const flagTex=map(128,48,(c,w,h)=>{
      c.fillStyle='#425d62';c.fillRect(0,0,w,h);c.fillStyle='#c0cac0';c.fillRect(0,17,w,4);c.fillRect(0,25,w,2);
      for(let i=0;i<640;i++){c.fillStyle=i%2?'#fff1':'#2332';c.fillRect(r(0,w),r(0,h),r(.5,1.5),r(.5,1.5))}
    });
    weatherCloth=part(pennant,M('#fbefd2',{map:film(flagTex),side:T.DoubleSide,roughness:.94}),.49,.858,0,1,1,1,0,0,0,weatherPole,true);
    weatherCloth.frustumCulled=false;
  }

  /* 03  回声塔 */
  let bell,scope,sighting;
  {
    const P=scopes.echo,L=LANDMARKS.echo;
    shade(0,.35,8.7,9.1,.022,P);
    // Octagonal stone battery and its ground-level forecourt.
    round(limestone,0,.14,-.39,2.34,.272,0,pi/8,0,P,true);
    round(edgeStone,0,.287,-.39,2.207,.08,0,pi/8,0,P,true);
    const sides=8,zTower=-.39,Rs=2.031;
    const verts=Array.from({length:sides},(_,i)=>V(Math.sin(tau*i/sides+pi/8),0,Math.cos(tau*i/sides+pi/8)).multiplyScalar(Rs));
    for(let s=0;s<sides;s++){
      const a=verts[s],b=verts[(s+1)%sides],dir=b.clone().sub(a),seg=dir.length(),mid=a.clone().addScaledVector(dir,.5);
      const ang=Math.atan2(-dir.z,dir.x);
      for(let k=0;k<8;k++){
        // Two horizontal staggered courses at every elevation make the
        // limestone read large-scale from afar without a rock texture stretched vertically.
        const y=.44+k*.379, split=k%2?.38:.62;
        const A=seg*split-.022,B=seg-A-.044;
        const cA=a.clone().addScaledVector(dir,(A*.5+.008)/seg),cB=b.clone().addScaledVector(dir,-(B*.5+.008)/seg);
        let size=.217;
        cub((s+k)%4?limestone:creamShadow,cA.x,y,cA.z+zTower,A,.365,size,0,ang,0,P);
        cub((s+k)%3?limestone:edgeStone,cB.x,y,cB.z+zTower,B,.364,size,0,ang,0,P);
        cub(mortar,mid.x,y,mid.z+zTower,seg,.379,.182,0,ang,0,P);
      }
    }
    // Fenced lower deck. This is an observatory, never a climb into unreachable
    // collision volumes. Players can circle it and work the telescope from ground.
    round(edgeStone,0,3.333,zTower,2.18,.244,0,pi/8,0,P,true);
    round(limestone,0,3.496,zTower,2.28,.135,0,pi/8,0,P,true);
    round(limestone,0,3.592,zTower,2.19,.098,0,pi/8,0,P,true);
    round(edgeStone,0,5.503,zTower,2.183,.229,0,pi/8,0,P,true);
    for(let i=0;i<sides;i++){
      const a=tau*i/sides+pi/8,x=Math.sin(a)*Rs,z=zTower+Math.cos(a)*Rs;
      const dx=x*.94,dz=zTower+(z-zTower)*.94;
      cub(limestone,x,4.575,z,.282,1.93,.292,0,a,0,P);
      cub(edgeStone,x,3.692,z,.366,.127,.372,0,a,0,P);
      cub(edgeStone,x,5.359,z,.363,.167,.377,0,a,0,P);
      rod(blueWood,[dx,3.701,dz],[x,4.824,z],.026,P);
    }
    for(let i=0;i<8;i++){
      const a=tau*i/8+pi/8,b=tau*(i+1)/8+pi/8;
      const start=[2.04*Math.sin(a),4.03,zTower+2.04*Math.cos(a)],stop=[2.04*Math.sin(b),4.03,zTower+2.04*Math.cos(b)];
      rod(cast,start,stop,.034,P);
      for(let j=0;j<7;j++){
        const w=(j+1)/8,x=start[0]+w*(stop[0]-start[0]),z=start[2]+w*(stop[2]-start[2]);
        rod(cast,[x,3.64,z],[x,4.03,z],.013,P);
      }
    }
    // Real bells hang under a tiny open frame, visible through the silhouettes.
    const bshape=lathe([[.018,.92],[.145,.92],[.158,.82],[.284,.74],[.399,.65],[.455,.442],[.485,.252],[.578,.048],[.638,0],[.638,-.071],[.581,-.082],[.531,-.005],[.466,.193],[.409,.429],[.348,.585],[.252,.678],[.063,.730],[.019,.73]],48);
    bell=addGroup(P,0,5.218,zTower);
    part(bshape,brass,0,-1.055,0,1.0,1,1,0,0,0,bell,true);
    part(tor(.602,.022,38),bronze,0,-1.093,0,1,1,1,pi/2,0,0,bell,true);
    part(sphere,bronze,0,-1.093,0,.094,.106,.094,0,0,0,bell,true);
    rod(cast,[-.834,5.235,zTower],[.834,5.235,zTower],.060,P);
    const roof=new T.CylinderGeometry(.06,2.41,1.608,8,1);
    part(roof,copper,0,6.352,zTower,1,1,1,0,pi/8,0,P);
    for(let i=0;i<sides;i++){
      const a=tau*i/sides+pi/8;
      rod(copperBrown,[Math.sin(a)*2.33,5.566,zTower+Math.cos(a)*2.33],[0,7.169,zTower],.046,P);
    }
    rod(brass,[0,6.98,zTower],[0,7.764,zTower],.048,P);
    point(sphere,brass,[0,7.51,zTower],.125,.128,.125,0,0,0,P);
    // Small banded doorway and individual rounded stone decoration.
    const vp=1.646;
    cub(blueWood,0,.980,vp,1.095,1.50,.13,0,0,0,P);
    for(let j=0;j<=7;j++)cub(darkWood,-.457+j*.131,.987,vp+.078,.014,1.405,.026,0,0,0,P);
    for(const s of [-1,1])cub(edgeStone,s*.617,.945,vp+.023,.182,1.70,.142,0,0,0,P);
    cub(limestone,0,1.827,vp,.1+1.21,.171,.25,0,0,0,P);
    const trim=new T.TorusGeometry(.513,.089,7,34,pi);part(trim,edgeStone,0,1.877,vp-.017,1,.82,.88,0,0,0,P);
    const sh=M('#3e4a41');part(new T.CircleGeometry(.513,32,0,pi),sh,0,1.875,vp+.067,1,.82,1,0,0,0,P);
    part(sphere,brass,.299,.943,vp+.097,.061,.042,.025,0,0,0,P);
    const sign=label('回声塔',{f:78,w:460,h:128,back:'#3b4b42',ink:'#e1cba0'});
    cub(blueWood,0,2.782,vp,1.52,.358,.098,0,0,0,P);
    part(plane,sign,0,2.780,vp+.059,1.48,.329,1,0,0,0,P);
    barrier(L,0,2.324,zTower,0,'ring');
    // Three-sided safety fence and antique sea-facing telescope on cast mount.
    // The front path stays wide enough to actually walk around its base.
    for(const s of [-1,1]){
      for(const z of [1.79,2.75,3.71,4.37]){
        const x=s*2.55;round(cast,x,.562,z,.048,1.054,0,0,0,P);
        point(sphere,brass,[x,1.106,z],.059,.060,.059,0,0,0,P);
      }
      for(const y of [.371,.888])rod(cast,[s*2.55,y,1.53],[s*2.55,y,4.38],.033,P);
      barrier(L,Math.min(s*2.57,s*2.53),Math.max(s*2.57,s*2.53),1.53,4.44);
    }
    const scopeX=-.22,scopeZ=3.14,top=1.259;
    round(limestone,scopeX,.092,scopeZ,.526,.181,0,0,0,P,true);
    round(edgeStone,scopeX,.211,scopeZ,.335,.092,0,0,0,P,true);
    const stand=lathe([[0,0],[.214,0],[.209,.058],[.153,.113],[.105,.206],[.084,.552],[.094,.813],[.122,.892],[.143,.910],[.143,.946],[0,.947]],34);
    part(stand,cast,scopeX,.25,scopeZ,1,1,1,0,0,0,P);
    round(brass,scopeX,1.19,scopeZ,.135,.062,0,0,0,P);
    sighting=addGroup(P,scopeX,top,scopeZ,.97);
    scope=addGroup(sighting,0,0,0,0);scope.rotation.x=.114;
    // Barrel consists of concentric machined brass housings and real lenses.
    const lensRear=M('#698d91',{metalness:.37,roughness:.21,emissive:'#69838a',emissiveIntensity:.19}),lensFront=M('#476976',{metalness:.37,roughness:.20,emissive:'#4c6a78',emissiveIntensity:.21});
    const c=(m,z,rad,h)=>part(cyl16,m,0,0,z,rad,h,rad,pi*.5,0,0,scope,true);
    c(bronze,0,.121,1.062);
    c(brass,.599,.168,.202);
    c(cast,.709,.153,.047);
    c(lensFront,.730,.137,.023);
    c(brass,-.508,.127,.204);
    c(cast,-.643,.088,.114);
    c(lensRear,-.709,.071,.021);
    for(const a of [-.406,-.274,.245,.419])c(brass,a,.127,.033);
    rod(brass,[-.164,-.057,-.085],[.164,-.057,-.085],.049,scope,true);
    part(sphere,cast,-.175,-.067,-.085,.065,.066,.070,0,0,0,scope,true);
    part(sphere,cast,.175,-.067,-.085,.059,.060,.065,0,0,0,scope,true);
    barrier(L,scopeX,.55,scopeZ,0,'ring');
    // One small bench, telescope instructional plate attached to the rail.
    const x=1.84,z=2.38;
    for(let j=0;j<4;j++)cub(wood,x+(j-1.5)*.115,.489,z,.103,.065,1.523,0,0,0,P);
    for(const z2 of [1.84,2.92])cub(iron,x,.261,z2,.34,.468,.065,0,0,0,P);
    for(let j=0;j<3;j++)cub(blueWood,x+.254,.673+j*.142,z,.055,.096,1.523,0,0,0,P);
    barrier(L,x-.249,x+.286,z-.774,z+.774);
  }

  // Bake fixed pieces per material and local landmark. Geometry is unchanged;
  // the shared normals and UVs remain continuous across each cut-steel seam.
  for(const [where,set] of materials){
    for(const [m,models] of set){
      const pos=[],ns=[],uv=[];
      for(const {g,transform} of models){
        const I=g.index,A=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
        matrix.copy(transform);normal.getNormalMatrix(matrix);
        for(let i=0,n=I?.count||A.count;i<n;i++){
          const j=I?I.getX(i):i;va.fromBufferAttribute(A,j).applyMatrix4(matrix);
          vn.fromBufferAttribute(N,j).applyMatrix3(normal).normalize();
          pos.push(va.x,va.y,va.z);ns.push(vn.x,vn.y,vn.z);uv.push(U?U.getX(j):0,U?U.getY(j):0);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,m);mesh.receiveShadow=m!==oilglass;mesh.castShadow=m===cream||m===copper||m===edgeStone;
      where.add(mesh);
    }
  }
  const anim={post:Infinity,tide:Infinity,echo:Infinity};
  let last=0, motionTime=-1;
  const flag=weatherCloth?.geometry.attributes.position;
  const flagBasis=flag?Array.from(flag.array):[];
  function trigger(id,t){
    if(Object.hasOwn(anim,id)) anim[id]=Math.max(0,Number.isFinite(t)?t:last);
  }
  function pulse(age,span){
    if(age<0||age>span)return 0;
    return Math.sin(pi*age/span)**2;
  }
  function update(t,dt,still=false){
    last=t;
    const fromPostal=t-anim.post,postal=fromPostal>0?T.MathUtils.smootherstep(fromPostal,0,4.8):0;
    boat.position.x=still?2.8:2.80+postal*2.65+.031*Math.sin(t*.56);
    boat.position.y=still?.291:.291+.012*Math.sin(t*2.4);
    boat.rotation.set(still?0:Math.sin(t*1.5)*.029,.5*pi+(still?0:.08*Math.sin(t*.9)),still?0:Math.sin(t*.81)*.036,'YXZ');
    const tideAge=t-anim.tide,tidal=still?0:.031*Math.sin(t*.42)+.143*pulse(tideAge,3.9);
    buoy.position.y=.651+tidal*.68;
    for(const w of waters){
      w.o.position.y=w.y+(w.near?0:tidal*.68);
      w.m.uniforms.seconds.value=still?0:t;
      w.m.uniforms.pulse.value=still?0:w.near?pulse(fromPostal,4.8):pulse(tideAge,4.0);
    }
    buoy.rotation.z=still?0:.06*Math.sin(t*2.1);
    tidalPointer.position.y=1.253+tidal*2.67;
    const echoAge=t-anim.echo,peek=still?0:pulse(echoAge,3.5);
    bell.rotation.z=still?0:.174*Math.sin(echoAge*7)*peek;
    if(!Number.isFinite(bell.rotation.z))bell.rotation.z=0;
    sighting.rotation.y=.97+.222*peek; scope.rotation.x=.114-.062*peek;
    if(!flag)return;
    const step=still?-1:Math.floor(t*13);
    if(step===motionTime)return;
    motionTime=step;
    for(let i=0;i<flag.count;i++){
      const x=flagBasis[i*3],y=flagBasis[i*3+1],p=x+.50;
      flag.setXYZ(i,x,y*(.967-p*.22)-(still?.035:.055)*p,
        .14*p*Math.sin(8.5*p+(still?.7:-t*2.05))+.041*Math.cos(p*21-(still?0:t*2.98)));
    }
    flag.needsUpdate=true;weatherCloth.geometry.computeVertexNormals();
  }
  update(0,0,true);
  return {update,trigger,setKeepsakes,visibleKeepsakes,keepsakeView:KEEPSAKE_VIEW,stops:LANDMARKS,blocked,obstacles:Object.freeze(collision.slice())};
}
export const makeBaseLandmarks=buildBaseLandmarks;
