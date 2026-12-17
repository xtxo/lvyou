import * as T from '../assets/three.module.min.js';
import {WILLOW_X,WILLOW_LANDING,willowHeight} from './lanes.js?v=bian-quiet1';

// A free interpretation of Zhang Zeduan's Bian riverfront, not a reconstruction.
// References: dpm.org.cn/collection/paint/228226.html, /study_detail/100185.html.
// All textures, patterns and meshes below are generated locally, not scroll scans.
const PI=Math.PI,TAU=PI*2,{sin,cos,abs,pow,min,max}=Math;
const umber='#563b31', chestnut='#784734', red='#9c412b', ochre='#bf8748',
  stone='#90816c', iron='#31363a', gilt='#deb16a';

function paint(w,h,draw,repeat=false){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d',{willReadFrequently:true});draw(g,w,h);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=repeat?2:1;
  if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

function surfaces(random) {
  function noise(g,w,h,amount){
    const px=g.getImageData(0,0,w,h),d=px.data;
    for(let i=0;i<d.length;i+=4){
      const n=(random()-.5)*amount;
      d[i]+=n;d[i+1]+=n;d[i+2]+=n;
    }
    g.putImageData(px,0,0);
  }
  // Correlated mineral mottling at three scales. Produced once during scene setup.
  function dust(g,w,h){
    g.fillStyle='#e4dccd';g.fillRect(0,0,w,h);
    for(let i=0;i<3400;i++){
      const x=random()*w,y=random()*h,len=i<200?40:i<900?12:4;
      g.globalAlpha=.032+random()*.06;
      g.fillStyle=i%3===0?'#fff':'#664c38';
      const ry=len*random(),angle=random()*PI;
      if(i>327)g.fillRect(x,y,len*1.21,ry*1.54);
      else{g.beginPath();g.ellipse(x,y,len*.8,ry,angle,0,TAU);g.fill()}
    }
    g.globalAlpha=1;
  }
  const grain=paint(512,128,(g,w,h)=>{
    g.fillStyle='#e8dccd';g.fillRect(0,0,w,h);
    const knot=[74,294,433].map(x=>[x,random()*96+16]);
    for(let i=0;i<329;i++){
      const base=random()*h,start=random()>.68?0:random()*w;
      g.strokeStyle=i%5?'rgba(55,30,20,.155)':'rgba(255,255,255,.68)';
      g.lineWidth=.35+random()*.85;
      g.beginPath();
      const length=start===0?w:start+random()**2*w;
      for(let x=start;x<=length;x+=4){
        let y=base+1.5*sin(x*.026+base*.09)+.8*cos(.067*x+base*.26);
        for(const [kx,ky] of knot){
          const offset=base-ky;
          if(abs(offset)<25&&abs(x-kx)<88)y+=Math.sign(offset)*8*Math.exp(-((x-kx)**2/1100+offset**2/92));
        }
        g.lineTo(x,y+random()*.43);
      }
      g.stroke();
    }
    for(const [x,y] of knot){
      g.fillStyle='#6c5241a1';g.beginPath();g.ellipse(x,y,8,3,.09,0,TAU);g.fill();
    }
    g.fillStyle='#fae9ce';g.fillRect(0,1,w,1);g.fillStyle='#47352f';g.fillRect(0,h-2,w,2);
    const wear=g.createLinearGradient(0,0,w,0);
    for(const [p,c] of [[0,'#2314119f'],[.17,'#94462c0b'],[.3,'#f8dfcb20'],[.6,'#e7dab528'],[.86,'#88512104'],[1,'#2a1c1491']])wear.addColorStop(p,c);
    g.fillStyle=wear;g.fillRect(0,0,w,h);
    noise(g,w,h,27);
  });
  const slab=paint(256,256,(g,w,h)=>{
    dust(g,w,h);
    for(let i=0;i<44;i++){
      const x=random()*w,y=random()*h;
      g.strokeStyle=i%3?'#57413033':'#fffff565';g.lineWidth=.45+random()*1.1;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+4,y+random()*6);g.lineTo(x+7+random()*27,y+random()*9);g.stroke();
    }
    for(const [v,col] of [[8,'#5b45322a'],[3,'#4a383178'],[1,'#44352c']]){
      g.strokeStyle=col;g.lineWidth=v*2;g.strokeRect(0,0,w,h);
    }
    g.fillStyle='#fef0dc';g.fillRect(3,3,w-7,2);g.fillRect(3,3,2,h-7);
    noise(g,w,h,43);
  });
  const masonry=paint(512,256,(g,w,h)=>{
    dust(g,w,h);
    for(let j=0;j<12;j++)for(let i=-1;i<8;i++){
      const x=(i+(j%2)*.5)*64,y=j*h/12;
      g.fillStyle='rgba(34,36,35,'+(.04+random()*.22)+')';g.fillRect(x,y,64,22);
      g.fillStyle='#706455';g.fillRect(x,y,64,1.8);g.fillRect(x,y,2,21);
      g.fillStyle='#f2e8d5bd';g.fillRect(x+1.8,y+1.5,62,1.5);
      g.fillStyle='#45392f55';g.fillRect(x+random()*60,y,random()*10,random()*5);
    }
    for(let j=0;j<47;j++){
      const x=random()*w;
      const tint=g.createLinearGradient(x,0,x,128);
      tint.addColorStop(0,'#251e1a79');tint.addColorStop(1,'#ad956300');
      g.fillStyle=tint;g.fillRect(x,0,random()*5,128);
    }
    const damp=g.createLinearGradient(0,154,0,256);damp.addColorStop(0,'#61745300');damp.addColorStop(1,'#41513f99');
    g.fillStyle=damp;g.fillRect(0,146,w,h);
    noise(g,w,h,25);
  });
  const lime=paint(256,256,(g,w,h)=>{
    dust(g,w,h);
    for(let i=0;i<65;i++){
      g.fillStyle='#523b2911';g.fillRect(random()*w,0,1+random()*9,random()*h*.81);
    }
    const ao=g.createLinearGradient(0,0,0,h);
    ao.addColorStop(0,'#251f1c91');ao.addColorStop(.28,'#251f1c00');ao.addColorStop(.72,'#251f1c00');ao.addColorStop(1,'#4028198e');
    g.fillStyle=ao;g.fillRect(0,0,w,h);
    noise(g,w,h,22);
  });
  const windowMap=paint(256,256,(g,w,h)=>{
    const lit=g.createLinearGradient(0,0,0,h);
    lit.addColorStop(0,'#8c5330');lit.addColorStop(.48,'#ffcd7c');lit.addColorStop(1,'#e49752');
    g.fillStyle=lit;g.fillRect(0,0,w,h);
    g.strokeStyle='#552e23';
    for(let x=0;x<=w;x+=32){g.lineWidth=x%128===0?11:4;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
    for(const y of [0,15,45,124,206,239,255]){
      g.lineWidth=[0,124,255].includes(y)?10:5;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();
    }
    for(const y of [30,222])for(let x=0;x<w;x+=32){
      g.lineWidth=3;g.strokeRect(x+7,y-7,18,14);
    }
    noise(g,w,h,16);
  });
  const shutters=paint(384,224,(g,w,h)=>{
    // Recessed plank doors under bamboo blinds: one skin for distant shophouses.
    g.fillStyle='#ad895e';g.fillRect(0,0,w,h);
    g.fillStyle='#b7a481';g.fillRect(0,9,w,34);
    for(let i=0;i<4;i++){
      const x=i*96;
      g.fillStyle='#593523';g.fillRect(x+2,48,92,165);
      g.fillStyle=i%3===1?'#846447':'#cfab70';g.fillRect(x+9,61,80,97);
      g.fillStyle='#463024';
      for(let j=1;j<8;j++)g.fillRect(x+8+10*j,60,3,104);
      g.fillRect(x+6,109,86,6);
      g.fillStyle='#79533e';g.fillRect(x+7,168,82,38);
      g.fillStyle='#402c23';g.fillRect(x,4,5,212);
      for(let j=0;j<6;j++)g.fillRect(x+4,11+j*5,88,2);
    }
    const trim=g.createLinearGradient(0,0,0,h);
    for(const [p,c] of [[0,'#241711ea'],[.34,'#432e2100'],[.83,'#4d352500'],[1,'#17111b9e']])trim.addColorStop(p,c);
    g.fillStyle=trim;g.fillRect(0,0,w,h);noise(g,w,h,23);
  });
  const tiles=paint(256,256,(g,w,h)=>{
    g.fillStyle='#a4a7a9';g.fillRect(0,0,w,h);
    for(let j=0;j<10;j++)for(let i=0;i<8;i++){
      const x=i*32,y=j*25.6;
      const gradient=g.createLinearGradient(x,0,x+32,0);
      for(const [s,col] of [[0,'#46474a'],[.23,'#a3a9a7'],[.48,'#878a88'],[.76,'#41494a'],[.81,'#898f90'],[.91,'#e8e4d9'],[1,'#747f7e']])gradient.addColorStop(s,col);
      g.fillStyle=gradient;g.fillRect(x,y,32,26);
      g.fillStyle='rgba(255,252,230,'+random()*.14+')';g.fillRect(x,y,32,26);
      g.fillStyle='#263134bc';g.fillRect(x,y,32,2.5);
      g.fillStyle='#b9c2bb';g.fillRect(x,y+23,31,1);
    }
    noise(g,w,h,19);
  },true);
  const cloth=paint(256,128,(g,w,h)=>{
    g.fillStyle='#ebe5db';g.fillRect(0,0,w,h);
    for(let i=0;i<w;i++){
      g.fillStyle='rgba(58,44,35,'+(.075+.05*cos(i*.156)+.029*cos(i*.51)) +')';
      g.fillRect(i,0,1,h);
    }
    g.fillStyle='#705648';g.fillRect(0,h-11,w,3);g.fillRect(0,h-5,w,2);
    noise(g,w,h,30);
  });
  const lambert=(map,params={})=>new T.MeshLambertMaterial({map,...params});
  const satin=(map,shininess,specular)=>new T.MeshPhongMaterial({map,shininess,specular,specularMap:map});
  return {
    boards:satin(grain,12,0x514129),stone:satin(slab,10,0x474139),brick:lambert(masonry),lime:lambert(lime),
    shutters:lambert(shutters),shade:lambert(windowMap),window:lambert(windowMap,{emissiveMap:windowMap,emissive:0x945c2c,emissiveIntensity:.71}),
    tiles:lambert(tiles,{side:T.DoubleSide}),cloth:lambert(cloth,{side:T.DoubleSide}),
  };
}

// Each shared mesh/material pair lives in one instance buffer, even if differently
// stained. Near details use real profiles; upper windows and roof rows use atlases.
function workshop(scene,k) {
  const batches=new Map(),local=new T.Object3D(),paint=new T.Color();
  const unit=new T.BoxGeometry(),square=new T.PlaneGeometry();
  function put(geometry,material,tint,x,y,z,w,h,d,rz=0,rx=0,ry=0){
    local.position.set(x,y,z);local.scale.set(w,h,d);
    local.rotation.set(rx,ry,rz,'YXZ');local.updateMatrix();
    if(!batches.has(geometry))batches.set(geometry,new Map());
    const byMat=batches.get(geometry);
    if(!byMat.has(material))byMat.set(material,[]);
    byMat.get(material).push([new T.Matrix4().multiplyMatrices(k.frame,local.matrix),tint]);
  }
  function bake(){
    for(const [geometry,materials] of batches)for(const [material,list] of materials){
      const m=new T.InstancedMesh(geometry,material,list.length);
      list.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,paint.set(tint))});
      m.castShadow=m.receiveShadow=true;scene.add(m);
    }
    batches.clear();
  }
  return {put,bake,box:(...p)=>put(unit,...p),face:(...p)=>put(square,...p)};
}

function ribbons(cols,rows,point){
  const pos=[],uv=[],index=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,y,z,u,v]=point(i/cols,j/rows,i,j);
    pos.push(x,y,z);uv.push(u,v);
    if(i&&j){
      const n=j*(cols+1)+i,b=n-cols-1;
      index.push(b-1,b,n-1,n-1,b,n);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return geo;
}

// Sparse foliage sprays: overlapping bent, cutout boughs instead of polygon balls.
function fronds(random){
  function branch(droop){
    return new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.5,map:paint(256,384,(g,w,h)=>{
      // A low-alpha leaf-coloured underpaint keeps mip edges from going black.
      g.fillStyle='#98a96644';g.fillRect(0,0,w,h);
      for(let i=0;i<25;i++){
        const dx=(i/24-.5)*207;
        const dy=(droop?123:139)+random()*(droop?247:146)+(droop?0:76*(1-abs(i-12)/12));
        const middle=128+dx*.45,reach=128+dx;
        const xx=t=>128+dx*(droop?t:sin(1.913*t))+8*sin(t*7+i);
        const yy=t=>droop?dy*t:h-16-dy*t;
        g.strokeStyle='#745738';g.lineWidth=i%3?1.35:2.34;g.beginPath();
        g.moveTo(128,droop?0:h);g.quadraticCurveTo(middle,yy(.55),reach,yy(1));g.stroke();
        for(let j=0;j<47;j++){
          const t=.12+.88*random(),dir=j%2?1:-1;
          const x=xx(t)+dir*(droop?5:9)+random()*7,y=yy(t);
          g.fillStyle=['#9fae61','#afba6b','#b8c36c','#d3ce72','#f7ea8e','#858d55'][(i+j)%6];
          g.beginPath();
          g.ellipse(x,y,droop?2.09:3.18,droop?10.2:7.74,dir*(droop?.41:.98),0,TAU);
          g.fill();
        }
      }
    })});
  }
  return [branch(false),branch(true)];
}

export function buildBian({scene,height,landZ,k,sign,person,lantern}){
  let seed=54602;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const {B,C,S,rod,transform}=k;
  const contact=(...p)=>scene.userData.songContact?.(k.frame,...p);
  const {box,face,put,bake}=workshop(scene,k),M=surfaces(rnd),foliage=fronds(rnd);
  const narrow=innerWidth<760||innerHeight<480;
  const garments=['#8e4937','#617d7e','#856f5d','#bb8e60','#625462','#b5aba0','#7f8468','#355763'];
  function visitor(x,y,z,a,hat=0,size=.89+rnd()*.1,role){
    person(k,x,y,z,a,pick(garments),size,hat,role);
    if(abs(y)<.05||abs(x)<3.14&&abs(z)<landZ&&y===height(z))contact(x,y,z,.46,.46);
  }
  const board=(...p)=>box(M.boards,...p),brick=(...p)=>box(M.brick,...p);
  const eaves=ribbons(8,3,(u,v)=>{
    const t=u*2-1;
    return [t*(1-v*.57),v*(.57+.43*v)+.19*pow(t,4)*(1-v),1-v,(.5+t*.5*(1-v*.57))*4.5,v*1.48];
  });
  const hip=ribbons(4,3,(u,v)=>{
    const t=u*2-1;
    return [1-.57*v,v*(.57+.43*v)+.19*pow(t,4)*(1-v),-t*(1-v),u*(1-v)*2.9,v*1.52];
  });
  const shade=ribbons(12,4,(u,v)=>[u*2-1,v*.58-(1-v)*.057*cos(u*PI*8)-sin(v*PI)*.095,1-v,u,v]);
  const parasol=ribbons(24,3,(u,v,i)=>{
    const r=(1-v)*(.969+(i%2?.031:0));
    return [cos(TAU*u)*r,.44*v+.08*sin(v*PI)-(i%2?0:.038)*(1-v),-sin(TAU*u)*r,u,v];
  });
  const steam=[];
  const curtain=ribbons(6,3,(u,v)=>[u-.5,v-.5,.047*sin(TAU*2.5*u),u,v]);
  const tail=curtain.attributes.position;
  const folds=tail.array.slice();
  // Curved sprays keep the silhouette thick even when a bough turns edge on.
  const trunk=ribbons(3,2,(u,v)=>[u-.5,v-.5,sin(v*PI)*.239-.28*(2*u-1)**2,u,v]);
  function roof(y,w,d,h,tint,detail=1){
    // Half-extents. The supporting purlins and eaves follow the tiled silhouette.
    for(const s of [-1,1]){
      const angle=s<0?PI:0;
      put(eaves,M.tiles,tint,0,y,0,w,h,d,0,0,angle);
      put(hip,M.tiles,tint,0,y,0,w,h,d,0,0,angle);
      if(detail){
        B(umber,0,y-.083,s*d*.784,w*1.68,.167,.145);
        B('#594239',s*w*.835,y-.089,0,.122,.167,d*1.66);
        const lip=(t,z)=>[w*t,y-.024+h*.19*pow(t,4),z*d];
        for(const e of [-1,1]){
          rod('#53453b',lip(.82*e,s),lip(1*e,s),.102,true);
          rod('#777b72',[w*e,y+.19*h,s*d],[w*e*.716,y+.415*h,.5*s*d],.134,true);
          rod('#666964',[w*e*.716,y+.415*h,.5*s*d],[w*e*.43,y+h,0],.134,true);
        }
        B(umber,0,y-.024,s*d,1.66*w,.084,.085);
        for(const t of [-.75,0,.75]){
          B(chestnut,t*w,y-.196,s*d*.804,.235,.113,.319);
          B('#94603b',t*w,y-.114,s*d*.844,.416,.095,.28);
        }
      }
    }
    B('#4b5150',0,y+h+.039,0,w*.92,.151,.167);
    if(detail){
      for(const e of [-1,1]){
        rod('#596463',[w*.41*e,y+h+.021,0],[w*.49*e,y+h+.231,0],.162,true);
        B('#596463',w*.477*e,y+h+.206,0,.087,.21,.162,-e*.38);
      }
    }
  }

  // Painted pennants share one atlas. Both sides read correctly; edge caps
  // and a small ink impression keep the paper separate from the building.
  const signs=[];
  function banner(x,y,z,text,dye='#dec297',angle=0,h=1.74){
    const width=h*.414;
    transform(x,y,z,angle,()=>{
      signs.push({text,dye,width,h,frame:k.frame.clone()});
      for(const s of [-1,1])B(umber,0,s*h*.5,0,width+.14,.042,.053);
    });
  }
  function paintSigns(){
    const w=192,h=464,n=3,m=Math.ceil(signs.length/n);
    const pos=[],uv=[],index=[],pixel=new T.Vector3();
    const map=paint(w*n,h*m,g=>{
      signs.forEach(({text,dye,width,h:rise,frame},i)=>{
        const x=i%n,y=Math.floor(i/n);
        g.save();g.translate(x*w,y*h);
        g.fillStyle=dye;g.fillRect(0,0,w,h);
        const wear=g.createLinearGradient(0,0,0,h);
        for(const [p,c] of [[0,'#31231670'],[.13,'#efdda300'],[.77,'#f9efae18'],[1,'#4f311f55']])wear.addColorStop(p,c);
        g.fillStyle=wear;g.fillRect(0,0,w,h);
        g.fillStyle='#5734211d';
        for(let j=0;j<54;j++)g.fillRect(12+155*abs(sin(i*2.85+j*6.511)),2,1,54+399*abs(cos(j*2.81)));
        g.fillStyle=g.strokeStyle=dye[1]==='d'?'#452e25':'#ffebb9';
        g.lineWidth=5;g.strokeRect(9,12,w-18,h-24);
        g.lineWidth=1.5;g.strokeRect(17,20,w-34,h-40);
        g.textBaseline='middle';g.textAlign='center';
        g.font='bold '+(text.length>2?114:136)+'px "Kaiti SC", "STKaiti", "KaiTi", "Noto Serif CJK SC", serif';
        [...text].forEach((ch,j)=>g.fillText(ch,w*.5,h*.5+(j-(text.length-1)/2)*(text.length===3?131:151)));
        g.fillStyle='#972d1a';g.fillRect(142,h-46,18,20);
        g.fillStyle='#f1c78f';g.fillRect(146,h-42,2,12);g.fillRect(151,h-39,6,2);g.fillRect(154,h-41,2,10);
        g.restore();
        for(const sign of [-1,1]){
          const c=pos.length/3;
          for(let j=0;j<4;j++){
            const u=j%2,v=j>>1;
            pixel.set(sign*(u-.5)*width,(v-.5)*rise,sign*.01).applyMatrix4(frame);
            pos.push(pixel.x,pixel.y,pixel.z);
            uv.push((x+.018+.964*u)/n,1-(y+.989-.978*v)/m);
          }
          index.push(c,c+1,c+2,c+2,c+1,c+3);
        }
      });
    });
    const geometry=new T.BufferGeometry();
    geometry.setIndex(index);
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    const pennants=new T.Mesh(geometry,new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x583a22}));
    pennants.castShadow=pennants.receiveShadow=true;
    scene.add(pennants);
    signs.length=0;
  }
  const tones=['#887e6b','#89877a','#748382','#79796c','#788184'];
  function house(x,z,w,d,floors,yaw,shop='',rich=0){
    transform(x,0,z,yaw,()=>{
      const h=2.68,d2=d/2,r=w/2;
      const tint=pick(tones),wall=pick(['#ffebc9','#c8b592','#efdbc0','#debd90','#c5b599']);
      brick('#a8a094',0,.135,0,w+.115,.32,d+.11);
      for(let l=0;l<floors;l++){
        const y=h*l;
        box(M.lime,wall,0,y+1.29,0,w,2.58,d);
        if(!rich){
          if(abs(z)<38){
            face(M.shutters,l?'#e6dcc9':'#fff1dc',0,y+1.328,d2+.024,w-.064,2.326,1);
            B(umber,0,y+2.43,d2+.106,w+.196,.182,.361);
          }
          continue;
        }
        board('#7e543d',0,y+.374,d2+.02,w,.48,.12);
        for(const s of [-1,1]){
          B(umber,r*s,y+1.31,0,.135,2.6,d+.05);
          box(M.lime,'#d9bc91',r*s,y+1.33,0,.15,1.95,d-.41);
          face(s<0&&l?M.shade:M.window,'#ddbd96',(r+.088)*s,y+1.49,0,d*.66,1.25,1,0,0,s*PI/2);
          B(umber,s*r,y+2.336,0,.225,.21,d+.168);
          B(umber,s*r,y+.48,0,.193,.16,d+.14);
        }
        B(umber,0,y+2.359,d2+.03,w+.181,.236,.167);
        for(let j=-1;j<=1;j++){
          const cx=j*w/3;
          const doorway=!l&&(j===0||rich===2&&j===-1);
          if(doorway){
            board('#4d372d',cx,y+1.233,d2+.032,w*.315,2.02,.17);
            B('#302625',cx,y+1.177,d2+.127,w*.233,1.92,.075);
            board('#b18558',cx-.117*w,y+1.192,d2+.213,.164,1.94,.068);
            B('#c7a871',cx,y+.155,d2+.258,w*.29,.302,.545);
            B('#8c7866',cx,y+.073,d2+.542,w*.36,.147,.226);
            if(rich===2)for(let t=-1;t<=1;t++){
              put(curtain,M.cloth,j?'#477772':'#9f482e',cx+t*w*.079,y+1.856,d2+.22,w*.073,.656-.067*rnd(),1);
            }
          }else{
            B(umber,cx,y+1.421,d2+.062,w*.295,1.52,.13);
            face(l&&((x<0&&j===1)||(x>0&&j===-1))?M.shade:M.window,pick(['#ffe4bb','#ffe8d9','#f1dbb4','#ceaa8b']),cx,y+1.433,d2+.133,w*.271,1.368,1);
            B(chestnut,cx,y+.686,d2+.118,w*.32,.084,.198);
          }
        }
        for(const t of [-1,-1/3,1/3,1]) B(chestnut,t*r,y+1.264,d2+.075,.138,2.528,.173);
        if(l>0){
          board(umber,0,y+.067,d2+.241,w+.343,.176,.823);
          B(red,0,y+.781,d2+.61,w+.28,.083,.074);
          B(umber,0,y+.394,d2+.61,w+.19,.072,.072);
          for(let i=-6;i<=6;i++)B(chestnut,i*w/12,y+.48,d2+.61,.051,.761,.06);
        }
      }
      roof(h*floors-.078,r+.501,d2+.648,.943+w*.043,tint,rich);
      if(rich===2){
        const e=d2+.83;
        for(const t of [-1,1]){
          B(chestnut,t*r*.84,1.203,e,.117,2.414,.115);
          B(umber,t*r*.84,2.371,e-.208,.168,.148,1.29);
          B(stone,t*r*.84,.142,e,.281,.284,.277);
        }
        if(!shop)put(shade,M.cloth,'#ceb889',0,2.129,d2+.17,r+.17,.82,.843);
        if(shop){
          const wine=shop==='酒',ly=wine?4.692:2.729,bx=wine?-r*.863:-r*.614;
          if(wine){
            rod(umber,[-r*.783,ly,d2+.099],[bx,ly,d2+.928],.091,true);
            rod(chestnut,[-r*.823,ly-.482,d2+.104],[bx,ly-.033,d2+.662],.08,true);
          }else B(umber,bx,ly,d2+.69,.068,.073,1.48);
          banner(bx,ly-.85,d2+(wine?.865:1.39),shop,wine?'#943e2b':'#dfc090',wine?-.372:yaw===PI/2?.213:-.284,1.704);
          lantern(k,r*.817,1.939,e+.39,.18);
        }
      }
    });
  }
  // Recessed gate with fan-shaped brick voussoirs and a sliver of the next street.
  // Single UV chart across the spandrel to preserve brick courses across the arch.
  const arch=ribbons(24,1,(u,v)=>{
    const x=-cos(PI*u),y=1.992+sin(PI*u)*2.225;
    const h=y+(4.886-y)*v;
    return [x*2.225,h,1.73,.5+x*.472,h/4.886];
  });
  function gate(z,angle){
    transform(0,0,z,angle,()=>{
      const top=4.886,opening=2.225,spring=1.992;
      for(const s of [-1,1]){
        for(let i=0;i<4;i++){
          const x=s*(opening+2.35+i*4.697);
          brick(i?'#ac967d':'#918375',x,top*.5,0,4.701,top,i?2.28:3.466);
          B('#857869',x,top,.05,4.71,.252,i?2.42:3.681);
          if(i)for(let j=-1;j<=1;j++)B('#938067',x+j*1.567,top+.398,1.011,1.082,.711,.457);
        }
        B('#76533b',s*opening,spring*.5,0,.285,spring,3.541);
        B('#a69378',s*(opening+.189),spring,1.9,.68,.289,.464);
        for(let j=0;j<8;j++)B('#977e64',s*(opening+.197),spring*(j+.5)/8,1.799,.445,spring/8-.011,.192);
        board('#69412b',s*(opening-.2),spring*.5,-.224,.197,spring,2.44);
        for(let t=0;t<3;t++)B('#432f24',s*1.893,.233+t*.753,-.174,.081,.131,2.451);
        lantern(k,s*3.283,3.38,2.17,.329);
        B(chestnut,s*3.28,4.284,1.93,.107,.127,1.115);
      }
      const n=24;
      for(let j=0;j<n;j++){
        const theta=PI*(j+.5)/n;
        const x=cos(theta)*(opening+.185),y=spring+sin(theta)*(opening+.185);
        box(M.stone,j%3?'#bdab92':'#aa9684',x,y,0,.457,(opening+.213)*PI/n,3.871,theta);
        const xx=opening*cos(theta),yy=spring+opening*sin(theta);
        B('#846d57',xx,(top+yy)*.5,0,opening*PI/n*sin(theta)+.011,top-yy,3.421);
      }
      put(arch,M.brick,'#918375',0,0,0,1,1,1);
      B('#866e5c',0,top-.034,0,7.666,.239,3.712);
      const deck=top+.208;
      board(umber,0,deck,0,11.09,.34,4.16);
      box(M.lime,'#e7bf84',0,deck+1.37,0,9.148,2.781,3.679);
      for(let t=-4;t<=4;t++){
        B(red,t*1.135,deck+1.398,1.875,.198,2.665,.225);
        if(t<4)face(M.window,'#d49564',(t+.5)*1.135,deck+1.385,1.879,.948,1.624,1);
      }
      B(chestnut,0,deck+2.587,1.94,9.796,.31,.183);
      B('#7d412e',0,deck+.662,2.136,10.613,.096,.115);
      for(let i=-11;i<=11;i++)B(red,i*.472,deck+.396,2.131,.078,.678,.087);
      B('#a3763e',0,deck+1.51,2.085,2.541,1.335,.187);
      sign(k,0,deck+1.51,2.19,'汴京',2.383);
      roof(deck+2.733,5.883,2.933,1.829,'#738080');
      B('#ad6846',0,deck+4.012,0,6.288,1.212,2.484);
      for(let j=-3;j<=3;j++){
        B(umber,j*.883,deck+4.09,1.24,.564,.715,.135);
        face(M.window,'#af8467',j*.883,deck+4.085,1.31,.489,.624,1);
      }
      for(let j=-4;j<=4;j++){
        const u=j*1.086;
        B('#673b2f',u,deck+2.382,2.098,.23,.209,.64);
        for(const f of [-1,1])B(chestnut,u+f*.203,deck+2.511,2.254,.426,.114,.17,f*.472);
        B('#a77847',u,deck+2.604,2.298,.813,.106,.219);
      }
      roof(deck+4.595,4.553,2.123,1.713,'#68777a');
    });
  }
  function pagoda(x,z,stories){
    transform(x,0,z,.18,()=>{
      for(let l=0;l<stories;l++){
        const y=2.02*l,w=3.29-l*.216;
        B('#b77f55',0,y+1.2,0,w*1.29,2.426,w*1.29);
        for(const s of [-1,1]){
          B(umber,0,y+1.043,s*w*.652,w*.947,1.143,.107);
          B(umber,s*w*.652,y+1.043,0,.11,1.143,w*.947);
          B(chestnut,0,y+.246,s*w*.707,w*1.36,.116,.151);
          face(M.shutters,'#fde3b4',0,y+1.028,s*(w*.652+.071),w*.91,1.064,1,0,0,s>0?0:PI);
          face(M.shutters,'#f9e9bf',s*(w*.652+.071),y+1.028,0,w*.877,1.036,1,0,0,s*PI/2);
        }
        roof(y+1.872,w,w,1.151,'#71817e',0);
      }
      C('#997448',0,stories*2.02+1.892,0,.079,2.043,.079);
      for(let i=0;i<4;i++) C(gilt,0,stories*2.02+1.24+i*.32,0,.348-.061*i,.109,.348-.061*i);
    });
  }
  function willow(x,z,v,hanging=true,far=false){
    transform(x,0,z,rnd()*TAU,()=>{
      const lean=rnd()*.4;
      if(!far)contact(0,-.04,0,.87,.92);
      rod('#584439',[0,-.084,0],[.221,1.72,.09],.287);
      rod('#5b4537',[.21,1.668,.094],[-lean,2.96,-.29],.202);
      const n=far?5:narrow?7:9;
      const root=new T.Vector3(),bend=new T.Euler();
      for(let i=0;i<n;i++){
        const a=i*2.39996,r=.69+rnd()*.992,y=2.584+rnd()*1.864;
        const xx=r*sin(a),zz=r*cos(a);
        rod('#574937',[.114-lean*.48,2.314,-.094],[xx*.69,y-.47,zz*.73],far?.169:.117,far);
        rod('#69513b',[xx*.68,y-.484,zz*.721],[xx,y,zz],far?.079:.052,far);
        for(let j=0;j<(far?3:4);j++){
          const u=a+j*1.567,l=1.411+rnd()*1.218;
          const droop=hanging&&(j===0||j===2&&i%3===0);
          const shade=droop?'#c4d597':j===2?'#c4d998':'#94ac8d';
          const h=droop?min(y-.218,2.347+rnd()*1.275):l*.741;
          // Pin each sprig's stem to the nearest branch tip, not its centre.
          const tilt=droop?.302*cos(a+j):.697+.811*cos(a+j);
          const twist=sin(a-j)*(droop?.266:.811);
          bend.set(tilt,u,twist,'YXZ');
          root.set(0,(droop?.5:-.5)*h,0).applyEuler(bend);
          put(trunk,foliage[+droop],shade,xx-root.x,y-root.y,zz-root.z,l*(droop?1.11:1.087),h,1,twist,tilt,u);
          if(j===1&&(!far||hanging)){
            // A shorter inner spray covers the fork; the longer tips fall clear.
            const a2=a+.66,turn=.49*cos(a),bank=.72*sin(i+1)+1.147;
            const len=1.115+.235*cos(i+1);
            bend.set(bank,a2,turn,'YXZ');
            root.set(0,-.5*len,0).applyEuler(bend);
            put(trunk,foliage[0],'#a4bf92',xx*.69-root.x,y-.47-root.y,zz*.73-root.z,len*1.45,len,.92,turn,bank,a2);
          }
          if(j===0&&hanging){
            // The branch turns back on itself here before trailing into the river.
            const end=min(y-.373,1.849+.592*cos(2.743*i));
            const side=.387*sin(a-i),radius=1.722+.438*sin(i*4.674);
            bend.set(.481,u+1.335,side,'YXZ');
            root.set(0,.5*end,0).applyEuler(bend);
            put(trunk,foliage[1],'#c2d491',xx-root.x,y-root.y,zz-root.z,radius,end,1,side,.481,u+1.335);
          }
        }
      }
    },v);
  }
  const jar=new T.LatheGeometry([[.45,0],[.92,.28],[1,.62],[.77,.79],[.46,.87],[.44,1],[.313,1],[.295,.83]].map(([x,y])=>new T.Vector2(x,y)),9);
  const porcelain=new T.MeshPhongMaterial({shininess:33,specular:0x77776a});
  function crock(x,y,z,r,tint,cap=true){
    put(jar,porcelain,tint,x,y,z,r,r*2.16,r);
    if(cap){
      C('#a84932',x,y+r*2.131,z,r*.53,r*.138,r*.53);
      C('#dda74f',x,y+r*1.966,z,r*.499,r*.055,r*.499);
    }
  }
  function tray(x,y,z,s,kind){
    transform(x,y,z,0,()=>{
      if(kind===0||kind===1){
        C('#a16e38',0,.081,0,.426,.162,.426);
        for(const yy of [.036,.142])C('#eac173',0,yy,0,.454,.032,.454);
        const colors=kind===0?['#d2a644','#d28834','#cc7740']:['#bf5134','#a84328','#ce7152'];
        for(let j=0;j<12;j++){
          const r=j<8?.283:j<11?.152:0;
          S(pick(colors),r*sin(j*2.393),j<8?.193:j<11?.279:.389,r*cos(j*2.393),.117,.112,.128);
        }
      }else if(kind===2){
        for(const s of [-1,1])crock(s*.192,.018,0,.196,pick(['#69716b','#658783','#83978e','#aeb59d']),false);
        crock(-.078,.02,.268,.123,'#9baf9e',false);
      }else if(kind===3){
        for(let i=0;i<3;i++){
          const c=['#bc7951','#53746e','#d6b786'][i];
          box(M.cloth,c,0,i*.129+.081,.056*i,.767-i*.048,.148,.477);
          B(gilt,.189,i*.129+.161,.056*i,.043,.014,.487);
        }
      }else{
        C('#ab7646',0,.112,0,.419,.224,.419);
        for(const yy of [.041,.124,.213])C('#e2b675',0,yy,0,.439,.036,.439);
        for(let i=0;i<6;i++)S('#eddbb3',.255*sin(i*PI/3),.253,.255*cos(i*PI/3),.133,.106,.122);
      }
    },s);
  }
  // Broad, slightly sagging linen roofs, ceramic jars, stacked steamers and cloth.
  function stall(x,z,yaw,kind,color,text){
    transform(x,0,z,yaw,()=>{
      const w=1.514,d=.539;
      contact(0,0,0,1.97,.85);
      for(const s of [-1,1]){
        B(umber,s*(w-.168),1.309,-d,.084,2.616,.084);
        B(chestnut,s*(w-.173),1.063,d+.214,.071,2.126,.071);
        B(umber,s*(w-.173),2.302,.144,.068,.066,1.707,0,.253);
        board(chestnut,s*1.038,.37,0,.114,.737,.848);
      }
      board('#95613a',0,.734,0,2*w,.109,d*2);
      board('#9f6d44',0,.484,d-.034,2*w-.161,.399,.065);
      B(umber,0,.687,d-.04,w*2,.059,.109);
      B(chestnut,0,2.113,.947,w*2+.16,.081,.075);
      B(chestnut,0,2.642,-.729,w*2+.11,.067,.086);
      put(shade,M.cloth,color,0,2.182,-.773,w+.111,.833,1.873);
      for(let t=-1;t<=1;t++){
        const item=kind===1&&t===0?0:kind;
        tray(t*.914,.792,.052+.031*t,.846+sin(2*t+kind)*.083,item);
        if(item===4)steam.push(new T.Vector3(t*.914,1.039,.047).applyMatrix4(k.frame));
      }
      visitor(.226,.013,-.926,.176,kind===2?2:3);
      if(text){
        B(umber,w-.157,2.54,.28,.069,.079,1.813);
        B(umber,w-.157,2.372,1.143,.067,.391,.063);
        banner(w-.157,1.561,1.167,text,kind===3?'#864434':'#dfc493',x>0?1.102:-.958,1.183);
      }else lantern(k,-w+.29,1.708,.946,.149);
      if(kind===2||kind===3){
        for(const t of [-1,1])crock(t*1.179,.012,.776,.231,'#704432');
      }else tray(w+.295,0,.16,.856,kind===0?1:3);
    });
  }

  function cranePole(x,z){
    // Four sculpted crane-topped posts flank the bridge approaches in the scroll.
    transform(x,0,z,.29,()=>{
      C(umber,0,2.52,0,.077,5.04,.077);contact(0,0,0,.51,.51);
      B(stone,0,.238,0,.406,.506,.407);
      for(const y of [.522,1.5,2.95,4.417,4.788])C(ochre,0,y,0,.095,.079,.095);
      B(red,0,4.367,0,1.323,.114,.105);
      for(const s of [-1,1]){
        rod(chestnut,[0,3.93,0],[s*.494,4.32,0],.037);
        C('#ac5133',s*.58,4.121,0,.042,.395,.042);
        C(ochre,s*.58,4.264,0,.066,.074,.066);
      }
      C('#866349',0,5.023,0,.256,.104,.256);
      const feather='#eadcc1';
      for(const s of [-1,1])rod(iron,[s*.058,5.057,0],[s*.051,5.282,0],.017);
      S(feather,0,5.313,0,.292,.131,.119,.188);
      S(iron,-.131,5.33,.056,.253,.066,.067,.179);
      rod(feather,[.174,5.317,0],[.269,5.567,0],.062);
      rod(feather,[.264,5.54,0],[.238,5.737,0],.045);
      S(feather,.266,5.725,0,.092,.068,.062);
      S(red,.263,5.779,0,.047,.024,.045);
      rod(iron,[.318,5.73,0],[.53,5.684,0],.019);
    });
  }
  function parasolStall(s,z,color,product){
    const x=2.694*s,y=height(z);
    transform(x,y,z,-s*PI/2,()=>{
      const top=2.404,span=.836;
      C(umber,0,(top+.236)*.5,-.174,.037,top+.522,.037);
      contact(0,0,.196,.75,.354);
      C(ochre,0,top+.438,-.174,.067,.149,.067);
      put(parasol,M.cloth,color,0,top,-.174,span,span,span);
      for(let i=0;i<12;i++){
        const a=PI*i/6;
        rod('#ae8550',[0,top+.318,-.174],[span*cos(a),top-.034,span*sin(a)-.174],.012);
      }
      // Different leg lengths keep a level sales tray on a sloping deck.
      for(const t of [-1,1]){
        const floor=height(z+t*s*.41)-y;
        B(umber,t*.41,(floor+.587)*.5,.189,.06,.629-floor,.251);
      }
      board('#aa7644',0,.586,.233,1.12,.071,.561);
      tray(0,.629,.231,.624,product);
    });
    visitor(x,height(z+s*.864),z+s*.864,-s*1.809,2,.919);
  }
  function bridge(){
    const N=64,dz=2*landZ/N,half=3.18;
    const colors=['#bc916d','#b38a66','#bc9165','#c89f7c','#ca9f78','#ba906e','#af8662'];
    for(let i=0;i<N;i++){
      const z=-landZ+dz*i,y=height(z),h=height(z+dz),yMid=(y+h)*.5;
      const pitch=-Math.atan2(h-y,dz),span=Math.hypot(h-y,dz);
      board(pick(colors),.009*sin(i*2.4),yMid-.089,z+dz*.5,half*2,.158,span-.004,0,pitch);
      if(i%2===0)for(const s of [-1,1]){
        B(umber,s*(2.807+.016*sin(i)),yMid-.01,z+dz*.5,.061,.007,.064,0,pitch);
      }
      if(i%4)continue;
      const next=z+dz*4,end=height(next);
      board('#744e36',0,y-.318,z,6.757,.207,.174);
      for(const s of [-1,1]){
        const x=s*3.033;
        for(const [up,r,c] of [[.087,.102,umber],[.441,.067,'#914932'],[.961,.108,'#a2442f']]){
          rod(c,[x,y+up,z],[x,end+up,next],r,true);
        }
        const zz=z+2*dz;
        B('#874231',x,height(zz)+.528,zz,.066,.799,.066);
        for(const t of [-1,1])rod('#8d4f36',[x,height(zz)+.201,zz],[x,height(zz+t*.376)+.441,zz+t*.376],.044,true);
        B(chestnut,x,y+.416,z,.125,1.429,.127);
        B('#d49d56',x,y+1.089,z,.149,.089,.149);
        S(ochre,x,y+1.17,z,.094,.126,.093);
        B('#4b3229',s*3.342,y-.313,z,.063,.126,.117);
        B('#b58b60',s*3.382,y-.313,z,.031,.045,.045);
        for(const [t,c,off,r] of [[2.981,'#b86e43',-.218,.189],[2.721,'#663425',-.632,.23],[1.327,'#5b3f31',-.345,.227]]){
          rod(c,[s*t,y+off,z],[s*t,end+off,next],r,true);
        }
        if(i%8)continue;
        const to=z+dz*8;
        const high=height(to);
        if(s===1)board('#784832',0,y-.776,z,6.04,.216,.216);
        for(const t of [2.818,1.456]){
          rod('#875235',[s*t,y-.788,z],[s*t,high-.26,to],.17,true);
          rod('#aa643d',[s*(t+.171),y-.268,z],[s*(t+.171),high-.786,to],.164,true);
        }
      }
    }
    for(const s of [-1,1])for(const f of [-1,1]){
      cranePole(s*3.047,f*landZ);
      brick('#8d7d6b',s*2.766,-.841,f*7.299,1.214,1.088,.937);
      B('#b19f89',s*2.76,-.245,f*7.338,1.25,.142,.97);
      lantern(k,s*3.57,3.438,f*landZ,.182);
      B(umber,s*3.333,3.973,f*landZ,.672,.072,.071);
    }
    parasolStall(-1,-2.576,'#e6c186',3);
    parasolStall(1,2.486,'#b55a36',2);
    parasolStall(-1,4.836,'#b89663',0);
    for(const [s,z,a,hat,size] of [[1,-.546,1.454,0,.989],[1,.296,1.984,1,.937],[-1,.959,-1.719,0,.864],[-1,2.669,-.1,2,.936],[1,-3.683,-1.678,3,.952],[-1,-5.412,-1.881,1,.918]]){
      visitor(s*2.513,height(z),z,a,hat,size,abs(a)>1.3?'lean':'idle');
    }
  }
  function landing(x,side){
    transform(x,0,side*6.172,side>0?PI:0,()=>{
      for(let j=0;j<16;j++){
        board(j%2?'#956c45':'#a17850',0,-.411,-1.381+j*.181,3.447,.142,.178);
      }
      for(const sx of [-1,1])for(let j=-1;j<=1;j++){
        const u=sx*1.563,z=j*1.279;
        C('#553e2d',u,-.566,z,.102,1.802,.102);
        for(let i=0;i<3;i++)C('#c39764',u,.062+i*.051,z,.125,.043,.125);
      }
      for(let j=0;j<3;j++)board('#816147',0,-.065-j*.112,-1.31+.219*j,1.047,.117,.218);
      for(let i=0;i<4;i++){
        const x=-.863+(i%2)*.636,y=-.341,z=i>1?.836:.228;
        C('#b98e56',x,y+.312,z,.298,.627,.298);
        for(const yy of [.082,.481])C('#62412b',x,y+yy,z,.311,.058,.311);
      }
      visitor(.967,-.334,.12,1.864,1);
      // Unladen punt, raised stems, oars and painter tied around a pile.
      const p=-4.89;
      board('#624637',p,-1.214,.959,4.482,.25,1.041);
      for(const f of [-1,1]){
        board('#71472c',p,-1.047,.959+f*.491,4.486,.53,.089);
        board('#cea366',p,-.766,.959+f*.491,4.553,.066,.094);
        board('#91623c',p+f*2.464,-.976,.959,.683,.412,1.016,f*.516);
        board('#bb925c',p+f*.936,-.972,.959,.357,.09,1.013);
      }
      rod(umber,[p-1.72,-.871,.668],[p+.895,-.748,1.419],.041);
      rod('#98643d',[p-1.765,-.839,.664],[p-1.241,-.837,.82],.103,true);
      rod('#e4c478',[p+2.741,-.671,.924],[-1.57,.104,1.281],.028);
    });
  }
  function cart(x,z,yaw){
    transform(x,0,z,yaw,()=>{
      board('#95633b',0,.619,0,1.749,.152,.94);
      C(umber,0,.506,0,.091,1.477,.091,0,PI*.5);
      for(const side of [-1,1]){
        const dz=side*.589;
        for(let j=0;j<12;j++){
          const u=PI*j/6,v=PI*(j+1)/6;
          const p=[.482*cos(u),.506+.482*sin(u),dz];
          const q=[.482*cos(v),.506+.482*sin(v),dz];
          rod(umber,p,q,.061,true);rod('#ad7b4d',[0,.506,dz],p,.029,true);
        }
        B(chestnut,.702,.534,side*.362,2.964,.094,.087);
        B(umber,.976,.271,side*.382,.068,.568,.068);
      }
      for(let i=0;i<3;i++){
        const x=i*.518-.527;
        box(M.cloth,i===1?'#96744c':'#b59863',x,.887,0,.501,.43,.748);
        B(umber,x,1.107,0,.047,.021,.747);
      }
      contact(0,0,0,1.146,.811);
    });
  }
  // River commerce continues after the boats pass under the arch. Work platforms
  // project into the shallows only; the moving boats and their oars stay clear.
  function storehouse(x,z,angle,cloth){
    transform(x,0,z,angle,()=>{
      brick('#9f8b6e',0,.04,.97,4.119,.168,2.807);
      board('#694535',0,.179,1.006,4.219,.141,2.852);
      for(const s of [-1,1]){
        B(chestnut,s*1.897,1.42,2.279,.166,2.514,.147);
        B(chestnut,s*1.897,1.742,.352,.166,3.088,.147);
        B(umber,s*1.897,2.864,1.433,.12,.128,2.724,0,.302);
        rod(chestnut,[s*1.897,2.072,2.232],[s*1.897,2.592,1.753],.086,true);
        C('#59432e',s*1.847,-.426,2.227,.138,1.499,.147);
        C('#a68c59',s*1.847,-.067,2.229,.157,.275,.157);
      }
      B(umber,0,2.552,2.25,4.38,.154,.11);
      B(chestnut,0,3.237,.352,4.18,.16,.155);
      put(shade,M.cloth,cloth,0,2.57,.281,2.355,1.36,2.484);
      for(let j=0;j<4;j++){
        const dx=-1.268+j*.614;
        box(M.cloth,j%2?'#c5ab74':'#ac8a60',dx,.447,.975,.557,.403,.765);
        B('#6d4930',dx,.646,.975,.064,.047,.776);
        if(j===2)box(M.cloth,'#b89154',dx,.844,.961,.573,.372,.736);
      }
      lantern(k,1.545,2.011,2.273,.183);
      visitor(1.021,.253,1.532,-.683,1,.952,'talk');
    });
  }
  // The high road is differently laid from the worn, narrower quay courses.
  // Leave the projected centre path and the two stairheads completely open.
  function quay(side,s){
    for(let row=0;row<5;row++){
      const z=side*(8.039+row*.827);
      let x=4.567;
      for(let j=0;x<(s>0?41.886:36);j++){
        const w=1.683+.421*sin(4.931*j+row*1.521);
        const c=['#a99276','#b19b7d','#c2ac89','#b39f83','#a99380'][(j*3+row)%5];
        face(M.stone,c,(x+w*.5)*s,-.0321+.001*sin(j),z,w-.019,.812,1,0,-PI/2);
        x+=w;
      }
    }
    // Packed goods and their bindings at two depths. Beyond the landing the
    // bales stand clear of both the porters and the moving vessel.
    for(const [x,z,b] of [[5.591,7.968,.012],[14.791,s>0?12.18:9.319,-.033]]){
      transform(x*s,b,z*side,s*.171,()=>{
        contact(0,0,0,.806,.479);
        for(const t of [-1,1]){
          box(M.cloth,t===s?'#9f754f':'#b9956b',.288*t,.201,0,.536,.413,.514);
          B(umber,.288*t,.212,0,.047,.424,.532);
          B(umber,.288*t,.207,.004,.563,.428,.039);
        }
        const ws=side===s;
        if(ws){
          box(M.cloth,'#b88a56',.106,.598,.019,.554,.362,.492);
          B(chestnut,.106,.613,.019,.041,.363,.502);
          B(chestnut,.106,.599,.019,.567,.374,.051);
        }
      });
    }
  }
  // Named anchors are local transforms shared by spatial voices and in-world
  // conversations. The mesh and the collision footprint use the same origin.
  function meet(id,x,z,heading,color,hat,role){
    const anchor=new T.Object3D();
    anchor.name='song-npc-'+id;anchor.position.set(x,0,z);scene.add(anchor);
    person(k,x,0,z,heading,color,1.016,hat,role);
    contact(x,0,z,.49,.46);
  }
  function roadside(){
    // A low counter, not a wall: a traveler can go behind or in front of it.
    transform(3.561,0,12.91,-PI*.5,()=>{
      board('#7e563d',0,.693,-.016,.865,.102,.569);
      for(const x of [-.339,.339])for(const z of [-.227,.227]){
        B(umber,x,.342,z,.076,.682,.073);
      }
      crock(-.238,.748,0,.115,'#756e4d');
      crock(.039,.748,.018,.139,'#495f51',false);
      crock(.243,.752,.132,.079,'#c0a268',false);
      steam.push(new T.Vector3(.036,.979,.017).applyMatrix4(k.frame));
      B(chestnut,-.69,1.45,-.356,.076,2.9,.082);
      B(umber,-.671,2.827,-.08,.085,.1,.816);
      banner(-.68,2.146,.235,'煎茶','#dfc090',PI*.43,1.047);
    });
    meet('tea',2.44,11.18,-1.48,'#708783',2,'talk');
  }
  function reeds(x,z,y,v){
    transform(x,y,z,v,()=>{
      for(let i=0;i<9;i++){
        const p=i*2.39,a=(.04+i*.016),dx=sin(p)*a,dz=cos(p)*a;
        const h=.33+.28*(.5+.5*sin(i*3.431));
        rod(i%3?'#919055':'#a9a074',[dx,0,dz],[dx+.15*cos(p),h,dz+.149*sin(p)],.023,true);
        if(i%3===0)rod('#877651',[dx+.15*cos(p),h,dz+.149*sin(p)],[dx+.16*cos(p),h+.11,dz+.155*sin(p)],.039,true);
      }
    });
  }
  function footbridge(){
    // Broad shallow crown, foot planks laid across the span and timber bents
    // rising out of water. A distinct, quieter landmark than the main arch.
    const N=52,d=2*WILLOW_LANDING/N,q=WILLOW_X,w=1.562;
    for(let j=0;j<N;j++){
      const z=-WILLOW_LANDING+j*d,a=willowHeight(z),b=willowHeight(z+d);
      const dz=z+d*.5,m=(a+b)*.5,pitch=-Math.atan2(b-a,d);
      board(j%4===0?'#b59c76':'#a68762',q,m-.075,dz,w*2,.148,Math.hypot(b-a,d)-.004,0,pitch);
      if(j%4)continue;
      const e=z+d*4,h=willowHeight(e),edge=Math.max(0,h),rail=w-.047;
      for(const s of [-1,1]){
        const x=q+s*rail;
        B('#674e37',x,a+.339,z,.104,1.088,.108);
        B('#a18150',x,a+.915,z,.135,.125,.127);
        for(const f of [.48,.862]){
          rod(f>.5?'#795e47':'#80654c',[x,a+f,z],[x,edge+f,e],f>.5?.099:.06,true);
        }
        rod('#71553b',[q+s*1.283,a-.174,z],[q+s*1.283,edge-.174,e],.225,true);
      }
      board('#715138',q,a-.192,z,3.539,.182,.17);
    }
    for(const z of [-6.28,-3.14,3.14,6.28])for(const s of [-1,1]){
      const x=q+s*1.246,a=willowHeight(z);
      const bot=-1.77;
      board('#5d5042',x,(a-.18+bot)*.5,z,.362,a-.18-bot,.39);
      rod('#776046',[x,a-.902,z],[q-s*.071,a-.367,z],.186,true);
      C(ochre,x,-1.037,z,.198,.134,.211);
    }
    for(const s of [-1,1]){
      const z=s*(WILLOW_LANDING+.424);
      for(const b of [-1,1]){
        B(stone,q+b*1.757,.188,z,.304,.376,.358);
        B(chestnut,q+b*1.757,.981,z,.128,1.662,.124);
        put(hip,M.tiles,'#767974',q+b*1.757,1.834,z,.385,.251,.37,0,0,s>0?PI:0);
        lantern(k,q+b*1.757,1.503,z,.147);
      }
      board('#ac9770',q,.008,z,3.146,.018,.885);
      reeds(q-2.212,s*7.28,-.87,-s*.613);
      reeds(q+2.176,s*7.193,-.932,s*.329);
    }
    transform(q+1.757,0,WILLOW_LANDING+.424,PI*.177,()=>{
      C(chestnut,0,1.311,0,.077,2.622,.077);
      B(umber,-.215,2.609,0,.582,.092,.086);
      banner(-.281,2.019,.046,'柳橋','#dfc090',.423,1.147);
    });
  }
  function slips(x,z,s){
    transform(x,0,z,s>0?PI:0,()=>{
      // Small mooring slip along the long route. Timber rests partly below
      // waterline rather than hovering, with knots, oar rack and fish baskets.
      const l=1.992;
      for(let j=0;j<13;j++)board(j%3?'#88694b':'#a07f57',-l+.332*j,-.318,.806,.329,.116,1.618);
      for(const a of [-l,0,l])for(const q of [.105,1.446]){
        C('#644935',a,-.639,q,.119,1.79,.119);
        C('#a17f4e',a,.171,q,.134,.073,.134);
        rod('#977d5a',[a,.33,q],[a-.171,-.72,q],.037);
      }
      board('#866441',0,-.407,1.414,4.432,.23,.186);
      for(let j=0;j<3;j++)C('#a98a57',j*.44-.29,-.129,.644,.185,.318,.177);
      rod('#ab875f',[-2.02,.178,-.141],[-.824,.373,-.19],.052,true);
      rod('#b5966b',[-1.65,.113,-.136],[-.483,.351,-.181],.047,true);
    });
  }
  function riverRooms(){
    roadside();
    footbridge();
    meet('boat',15.65,8.61,-.37,'#87754d',1,'rest');
    slips(16.35,7.72,1);
    slips(26.58,-7.73,-1);
    for(const s of [-1,1]){
      // Only visible shelf landscape; quay remains a continuous free street.
      const yaw=s>0?PI:0;
      for(const [x,z,v,hang] of [[11.09,12.631,.882,true],[29.431,13.129,.91,true],[41.98,10.137,1.19,true]])willow(x,s*z,v,hang,true);
      for(const [x,wide,floor] of [[30.51,4.271,1],[36.16,4.012,2],[41.764,4.468,1]]) {
        house(x,s*(floor===2?15.89:15.2),wide,3.192,floor,yaw,x===36.16?(s>0?'旅店':'茶坊'):'',x===36.16?2:0);
      }
      storehouse(s>0?22.523:24.399,s*14.738,yaw,s>0?'#af9766':'#697f7e');
      for(const [x,z] of [[9.59,7.84],[20.82,7.89],[34.15,7.83]]){
        transform(x,0,s*z,0,()=>{
          B(stone,0,.115,0,.45,.229,.415);
          C(umber,0,1.162,0,.06,2.28,.06);
          B(umber,0,2.248,s*.251,.083,.078,.554);
          lantern(k,0,1.937,s*.483,.147);
        });
      }
      for(const x of [13.917,28.861]){
        transform(x,0,s*11.974,yaw,()=>{
          B(umber,0,1.281,0,.08,2.561,.082);
          B(chestnut,.155,2.49,0,.444,.088,.089);
          banner(.324,1.944,0,x>27?'柳橋':'河埠','#dfc090',PI*.32,.934);
        });
      }
      // Narrow bundles mark the edge at ground level, without path collisions.
      for(const [x,a] of [[18.13,12.24],[27.39,12.17],[36.952,12.148]]){
        for(const sign of [-1,1]){
          box(M.cloth,sign===s?'#b6a07e':'#b88458',x+sign*.272,.169,s*a,.502,.344,.352);
          B(umber,x+sign*.272,.348,s*a,.041,.018,.363);
        }
      }
    }
  }
  function citySide(){
    // Stone under the gate continues into a quiet courtyard with a timber
    // stage. Light catches the sailcloth as soon as the visitor passes through.
    B('#655641',-.08,-.079,-28.86,10.876,.127,14.85);
    for(let j=0;j<15;j++){
      let x=-5.41-.61*(j%2);
      while(x<5.35){
        const w=1.197+rnd()*.597;
        face(M.stone,pick(['#ac9478','#b5a38a','#c4ac8b','#cab497']),x+w*.5,-.004+rnd()*.002,-22.26-j*.892,w-.014,.881,1,0,-PI/2);
        x+=w;
      }
    }
    for(const s of [-1,1]){
      // Two shops form a passage from the narrow gate to the wider court.
      house(s*8.38,-27.114,3.728,3.996,1,-s*PI/2,s<0?'書鋪':'茶坊',2);
      house(s*8.611,-33.12,4.54,3.768,s<0?2:1,-s*PI/2,'',1);
      willow(s*6.527,-30.17,s<0?1.19:.97,s>0);
      for(let i=0;i<3;i++){
        const z=-26.371-i*3.316;
        B(stone,s*5.312,.137,z,.556,.298,.442);
        C(umber,s*5.312,1.811,z,.073,3.38,.075);
        B(chestnut,s*5.123,3.452,z,.534,.142,.126);
        lantern(k,s*4.898,3.109,z,.178);
      }
    }
    transform(0,0,-34.28,0,()=>{
      // The stage face, steps, tea vessels and overhead lanterns are 3D props.
      brick('#9f8d6e',0,.118,-.745,8.074,.324,3.241);
      board('#8c6245',0,.334,-.681,7.982,.195,3.257);
      board('#a57f5b',0,.19,1.152,2.966,.113,.441);
      board('#a48a68',0,.077,1.314,2.976,.155,.447);
      box(M.lime,'#b39573',0,1.842,-2.137,7.69,3.393,.259);
      for(const t of [-1,1]){
        for(const z of [-2.008,.763]){
          B(chestnut,t*3.701,1.972,z,.242,3.503,.238);
          B('#887760',t*3.701,.459,z,.39,.138,.368);
        }
        B(umber,t*3.741,2.9,-.587,.271,.295,3.233);
        put(curtain,M.cloth,t>0?'#945637':'#72877c',t*2.716,2.14,-1.987,1.881,1.817,1);
        lantern(k,t*2.773,2.707,.889,.223);
        rod(chestnut,[t*3.601,2.535,.811],[t*2.846,3.38,.812],.181,true);
      }
      B(umber,0,3.328,.796,7.81,.238,.234);
      roof(3.6,4.673,2.321,1.225,'#7b8170');
      banner(0,2.51,.885,'說書','#884b34',0,1.066);
      face(M.shade,'#c1a374',0,1.769,-1.995,3.871,1.814,1);
      board(chestnut,.871,.836,-.883,1.788,.136,.637);
      for(const x of [.221,1.526])board(umber,x,.633,-.895,.102,.503,.546);
      B('#593c28',.86,.931,-.71,.314,.076,.137);
      crock(.472,.919,-.851,.099,'#596d58',false);
    });
    meet('story',1.14,-32.05,.313,'#84636a',2,'talk');
    for(const [x,z,heading,w] of [[-3.12,-30.71,PI/2,1.64],[-3.12,-29.698,PI/2,1.427],[3.419,-30.8,0,1.303]]){
      transform(x,0,z,heading,()=>{
        board('#96704e',0,.375,0,w,.104,.388);
        for(const x of [-w*.35,w*.35])B(umber,x,.181,0,.094,.376,.328);
        contact(0,.001,0,w*.53,.324);
      });
    }
    visitor(-3.423,0,-31.441,.914,0,.936,'talk');
    visitor(3.332,0,-31.044,-.68,1,.91,'talk');
    for(const b of [-1,1]){
      // Planters frame, rather than close, the two small listening terraces.
      const x=b*5.421,z=-31.842;
      B(stone,x,.17,z-1.179,.652,.342,.621);
      for(let i=0;i<5;i++)S(i%3?'#777e53':'#919265',x+.169*cos(i*2.3),.3+.115*sin(i*1.4),z-1.213+.22*sin(i*2.3),.139,.194,.142);
      crock(x,.006,z,.31,b>0?'#6b6860':'#9e744d');
      crock(x,.006,z+1.034,.282,b>0?'#79614c':'#988063',false);
    }
  }
  function bank(side){
    B('#80705a',0,-.848,side*49.44,174,1.612,83.69);
    // Narrow dark joints between near-flush paving stones. Only their top
    // faces show, so the shared instance needs two triangles instead of twelve.
    B('#605343',0,-.069,side*(landZ+12.253),9.614,.113,24.491);
    for(let j=0;j<27;j++){
      let x=-4.66-(j%2)*.543;
      while(x<4.38){
        const w=1.074+rnd()*.671;
        face(M.stone,pick(['#d7c4a8','#ceb89a','#dac7ab','#c6b69f','#cbbca5']),x+w*.5,-.0025+rnd()*.003,
          side*(landZ+.455+j*.907),w-.006,.903,1,0,-PI/2);
        x+=w;
      }
    }
    for(let j=-21;j<=21;j++){
      const x=j*3.234,z=7.602*side;
      brick('#99866b',x,-.721,z,3.228,1.414,.565);
      B('#c4ac85',x,-.087,z,3.229,.163,.648);
      if(abs(j)<2||abs(x-side*12.677)<2.9)continue;
      if(abs(j)<10){
        C(umber,x,-.438,z-side*.366,.104,1.711,.104);
        C('#b28e5f',x,.206,z-side*.366,.117,.086,.117);
        B(chestnut,x,-.779,z-side*.365,.223,1.024,.24);
        if(abs(x-side*12.677-Math.sign(x)*3.24)>=2.9&&(j>2||j<-2))rod('#9c774c',[x,.206,z-side*.373],[x-Math.sign(x)*3.24,.206,z-side*.373],.031);
      }
      if(abs(x)<24)for(let i=0;i<3;i++)S(i%2?'#6f7856':'#797260',x+rnd()-.5,-1.301,z-side*(.415+rnd()*.222),.316,.229,.32);
    }
    landing(side*12.677,side);
    for(const s of [-1,1]){
      const city=side<0,angle=city?0:PI;
      quay(side,s);
      house(s*6.65,side*(s>0?15.38:12.767),4.68,3.394,city||s<0?2:1,angle,
        city?(s<0?'客舍':'酒'):(s<0?'茶':'食店'),2);
      house(s*6.638,side*(s>0?20.443:18.531),5.16,3.864,s<0?1:2,s>0?angle:-s*PI/2,
        s<0?'茶坊':'腳店',2);
      const left=s<0;
      stall(s*3.884,side*(left?9.086:8.797),-s*PI/2,city?(left?1:4):(left?2:0),
        city?(left?'#be995f':'#597571'):(left?'#557979':'#c7a469'),left?'':city?'炊餅':'鮮果');
      stall(s*3.895,side*(left?14.014:14.852),-s*PI/2,city?(left?2:3):(left?4:3),
        city?(left?'#a15c3c':'#536777'):(left?'#be6942':'#486663'),left?(city?'瓷器':'蒸餅'):'綢緞');
      for(const [dx,dz,a,h] of [[2.633,8.474,1.57,2],[2.373,11.59,-.41,3],[2.899,13.874,1.351,0],[2.451,16.242,.421,1],[3.154,19.162,1.549,2]]){
        visitor((dx+rnd()*.128)*s,.006,side*(dz+(s>0&&dz===11.59?1.244:0)+rnd()*.303),s*a,h);
      }
      for(let j=0;j<4;j++){
        const x=s*(6.041+3.627*j+rnd()),r=rnd(),z=side*(s>0?7.837+r*.02:8.21+r*.509);
        if(s!==side||abs(x)>9.12)visitor(x,-.038,z,rnd()*TAU,j%3,.886);
      }
      for(let j=0;j<4;j++){
        const x=s*(12.169+j*5.81),z=side*((s>0?15.67:12.394)+rnd()*1.472);
        if(s<0||j<3)house(x,z,4.49+rnd()*.628,3.745,j%2?2:1,angle,'',j<2?1:0);
        house(x+s*2.41,z+side*4.892,4.967,3.837,j===1?2:1,angle);
      }
      willow(s*(city?9.286:10.078),side*(city?9.713+(s>0?5.09:0):9.421+(s>0?4.25:0)),s<0?.947:city?.968:.659,city||s<0);
      willow(s*16.988,side*(s>0?14.621:10.701),.799,false,true);
      willow(s*23.414,side*(s>0?13.56:9.157),s<0?1.456:.788,true,true);
      willow(s*11.491,side*19.515,1.168,false,true);
      for(let j=city?1:0;j<6;j++)house(s*(4.632+j*6.13),side*(29+rnd()*5),4.859,4.115,j%3+1,angle);
      if(s<0)storehouse(s*(city?19.52:23.885),side*9.157,angle,city?'#ab6b48':'#8b957c');
      // Shoreline silhouettes continue well beyond the turn of the playable river.
      for(let j=0;j<10;j++){
        const x=s*((s>0?48.2:35.68)+j*5.41),z=side*(10.191+rnd()*2.052);
        const h=2.17+rnd()*2.61;
        B('#ab896a',x,h*.5,z,5.02,h,3.996);
        if(j<6){
          face(M.shutters,'#d6c1a2',x,h*.51,z-side*2.017,4.73,h*.961,1,0,0,angle);
          B(chestnut,x,h-.031,z-side*2.028,5.368,.16,.214);
        }
        put(eaves,M.tiles,'#797e75',x,h-.083,z,3.025,1.079,2.524,0,0,angle);
        if(j===0||j===4)willow(x-s*2.094,side*8.651,1.016,false,true);
      }
    }
  }
  bridge();
  bank(-1);bank(1);
  gate(-23,0);gate(24,PI);
  // A distant trestle footbridge interrupts the straight canal perspective. Its
  // open centre keeps a glimpse of the water and a bend beyond the last houses.
  for(const end of [-1,1]){
    if(end>0)continue;
    B('#9d8867',end*75,-.94,0,14.7,1.641,26.741);
    house(end*71.29,2.481,7.435,5.04,2,-end*PI/2+.337,'',0);
    willow(end*64.9,-6.851,1.415,false,true);
    transform(end*49.27,0,0,-end*PI/2+.122,()=>{
      const crest=x=>2.439-.0434*x*x;
      for(let j=-4;j<=4;j++){
        const x=j*1.87,y=crest(x);
        if(abs(j)>=2){
          for(const s of [-1,1])B(umber,x,(y-1.498)*.5,s*1.177,.236,y+1.541,.243);
          B(chestnut,x,y-.168,0,.293,.228,3.188);
          if(abs(j)===2)rod(umber,[x,y-.398,1.175],[.21*j,2.398,1.175],.209,true);
        }
        B(umber,x,y+.398,1.199,.139,.907,.119);
        if(j===4)continue;
        const b=x+1.87,h=crest(b),cy=(y+h)*.5;
        B('#8f6e4e',x+.935,cy-.119,0,Math.hypot(1.879,h-y),.277,2.604,Math.atan2(h-y,1.87));
        rod(chestnut,[x,y+.758,1.199],[b,h+.758,1.199],.118,true);
      }
    });
  }
  riverRooms();citySide();
  pagoda(-22.301,-29.418,7);pagoda(22.516,-26.812,4);pagoda(14.41,38.141,6);
  for(const s of [-1,1]){
    const z=38*s,yaw=s<0?0:PI;
    house(.55,z,6.821,4.862,2,yaw,'',1);
    house(-5.75,z+1.8*s,4.376,4.221,1,yaw);
    willow(3.086,s*33.769,.887,false,true);
    for(let j=-1;s>0&&j<=1;j++){
      const x=j*1.366;
      visitor(x,.015,s*(31+(j%3)*.925),1.82+j,j+1,.943);
    }
    cart(s>0?-.023:-7.351,29.28*s,s*.334);
    cart(s>0?7.278:-7.461,s>0?12.491:-8.608,s*.093);
  }
  paintSigns();bake();k.finish();

  // Billowed silk shop curtains and vapour lift from their actual steamer trays.
  // Billboards share a single draw, fade softly and never intercept input.
  const clock={value:0},plumes=[],offsets=[];
  const sprays=trunk.attributes.position,rest=sprays.array.slice();
  steam.forEach((v,i)=>{
    for(let j=0;j<6;j++){plumes.push(v.x,v.y,v.z);offsets.push(i*1.476+j*.167)}
  });
  const billows=new T.BufferGeometry();
  billows.setAttribute('position',new T.Float32BufferAttribute(plumes,3));
  billows.setAttribute('phase',new T.Float32BufferAttribute(offsets,1));
  const vapour=new T.Points(billows,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`
      attribute float phase;uniform float clock;varying float density;
      void main(){
        float rise=fract(phase+clock*(.31+.035*cos(phase*47.)));
        vec3 p=position;
        p.y+=.08+rise*.74;
        p.x+=.21*rise+.119*sin(phase*56.+rise*5.)*rise;
        p.z+=.12*rise*cos(phase*46.+rise*6.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((60.+rise*137.)/max(.5,-mv.z),1.,135.);
        density=.27*(1.-rise*rise)*smoothstep(0.,.13,rise)*(1.-smoothstep(16.,33.,-mv.z));
      }`,
    fragmentShader:`
      varying float density;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float k=max(0.,1.-dot(uv,uv));
        gl_FragColor=vec4(1.,.947,.838,k*k*density);
      }`
  }));
  vapour.name='汴河 · 炊烟';scene.add(vapour);
  return time=>{
    clock.value=time;
    // Leave both ends pinned (some sprays grow, others hang); the same small
    // gust deforms just the middle ribs of every differently oriented bough.
    const wind=.054*sin(time*.907)+.022*sin(time*2.018);
    for(let j=4;j<8;j++)sprays.setZ(j,rest[j*3+2]+wind*(.77+.106*(j-4)));
    sprays.needsUpdate=true;
    for(let i=0;i<tail.count;i++){
      const u=folds[3*i],fall=.5-folds[3*i+1];
      tail.setZ(i,folds[3*i+2]+fall*fall*(.057+.067*sin(time*1.963+u*1.047+fall*3.75)));
    }
    tail.needsUpdate=true;
  };
}
