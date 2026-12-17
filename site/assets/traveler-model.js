// LVYOU.APP • 一只会旅行的风筝 · shared model + wardrobe, no network calls.
// Only bounded palette/shape IDs and numeric sliders cross the storage boundary.
const {sin,cos,exp,abs,atan,max,min,hypot,PI}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const key='lvyou.avatar.v1';
export const tones=['#ffcf9d','#ffddbf','#eaa879','#c58158','#89553e'];
export const inks=['#44302c','#2a2938','#904d38','#ecb772','#ece0cc','#435667'];
export const fabrics=['#ea673a','#247e79','#5275bb','#bb4b65','#edb146','#655888'];
export const silks=['#1d8883','#d94332','#ffc351','#ffefd1','#8f4475','#294965'];
export const patterns=[
  {name:'逐风',look:{face:0,eyes:0,smile:0,skin:0,hair:0,ink:0,hat:1,coat:0,scarf:0,space:50,size:50}},
  {name:'听潮',look:{face:1,eyes:1,smile:1,skin:1,hair:1,ink:1,hat:0,coat:1,scarf:2,space:52,size:60}},
  {name:'寻星',look:{face:2,eyes:2,smile:0,skin:2,hair:2,ink:5,hat:2,coat:2,scarf:1,space:44,size:50}},
  {name:'拂晓',look:{face:0,eyes:3,smile:2,skin:0,hair:3,ink:2,hat:3,coat:3,scarf:3,space:52,size:54}}
];
// Array indices are persistent IDs (including in exported travel journals).
// Do not reorder. jaw = chin lift, forward offset, then the lateral radii at
// chin, jaw, cheek, zygoma and temple rings. Preserve the first three sculpts.
export const faceShapes=[
  {name:'团子',width:.335,line:'M21 46Q20 13 50 14Q80 13 79 46Q81 71 50 72Q19 71 21 46'},
  {name:'鹅蛋',width:.312,line:'M23 43Q23 13 50 13Q77 13 77 43Q78 67 50 74Q22 67 23 43'},
  {name:'方圆',width:.349,line:'M19 49Q19 13 50 13Q81 13 81 49Q85 70 65 72L35 72Q16 70 19 49'},
  {name:'瓜子',width:.343,line:'M20 40Q19 13 50 13Q81 13 80 40Q80 55 70 62Q59 70 52 73Q50 74 48 73Q41 70 30 62Q20 55 20 40Z',
    jaw:[-.006,.023,.052,.106,.164,.240,.302,.339,.348]},
  {name:'梨形',width:.319,line:'M25 36Q26 14 50 14Q74 14 75 36C75 47 84 51 81 59Q78 73 50 73Q22 73 19 59C16 51 25 47 25 36Z',
    jaw:[.005,.003,.124,.226,.308,.356,.349,.312,.302]},
  {name:'菱形',width:.316,line:'M25 34Q29 13 50 13Q71 13 75 34L82 50Q83 53 80 56L60 72Q58 74 50 74Q42 74 40 72L20 56Q17 53 18 50Z',
    jaw:[-.014,.022,.093,.136,.19,.27,.346,.363,.311]},
  {name:'长方',width:.303,line:'M24 38Q24 13 50 13Q76 13 76 38V62Q76 76 64 76H36Q24 76 24 62Z',
    jaw:[-.037,.04,.177,.251,.284,.294,.3,.303,.302]},
  {name:'苹果',width:.353,line:'M19 42Q20 13 50 13Q80 13 81 42Q87 60 68 66Q50 71 32 66Q13 60 19 42Z',
    jaw:[.05,-.006,.122,.209,.291,.351,.366,.355,.345]}
];
export const tuningDefaults=Object.freeze({faceWidth:50,faceLength:50,chinWidth:50});
const tuningKeys=Object.keys(tuningDefaults);
const limits={face:faceShapes.length-1,eyes:3,smile:2,skin:4,hair:3,ink:5,hat:3,coat:5,scarf:5,
  space:100,size:100,faceWidth:100,faceLength:100,chinWidth:100};
const defaults={...patterns[0].look,...tuningDefaults};
const wardrobeKeys=Object.keys(patterns[0].look);
export function sanitizeLook(data){
  const out={};
  for(const prop in limits){
    const v=data?.[prop];
    out[prop]=Number.isInteger(v)&&v>=0&&v<=limits[prop]?v:defaults[prop];
  }
  return out;
}
let volatile;
export function loadLook(){
  if(volatile)return {...volatile};
  try{return sanitizeLook(JSON.parse(localStorage.getItem(key)))}catch{return sanitizeLook()}
}
// A fitting can be temporary; a file restore must persist or fail before
// notifying the scene. Keep a distinct export so a stale model fails closed.
export function saveLook(data){return applyLook(data,false)}
export function restoreLook(data){return applyLook(data,true)}
function applyLook(data,requireStorage){
  const look=sanitizeLook(data);
  let persisted=false;
  try{localStorage.setItem(key,JSON.stringify(look));volatile=null;persisted=true}
  catch(error){if(requireStorage)throw error;volatile=look}
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('lvyou:avatar',{detail:{...look}}));
  return persisted;
}

// The portrait in the travel book and the tiny face atlas use the same paths.
// Coordinate frame: head centre (50,47); to the camera the traveller faces -Z.
function expression(p,closed=false){
  const g=[],deep=p.skin>2;
  const add=(d,fill,stroke='none',w=0,o=1)=>g.push([d,fill,stroke,w,o]);
  const oval=(x,y,a,b,c,o=1)=>add('M'+(x-a)+' '+y+'a'+a+' '+b+' 0 1 0 '+(2*a)+' 0a'+a+' '+b+' 0 1 0 '+(-2*a)+' 0',c,'none',0,o);
  const brown=deep?'#351e24':'#563431';
  for(const s of [-1,1]){
    const x=50+s*(12+(p.space-50)*.057),y=49,r=1+(p.size-50)*.005;
    const a=[4.15,4.7,4.7,4.8][p.eyes]*r,b=[5.6,5.4,4.1,4][p.eyes]*r;
    const end=x+s*4, start=x-s*3;
    add('M'+start+' '+(p.eyes===2?42:40)+' Q'+x+' 37 '+end+' 40','none',brown,1.65);
    if(closed||p.eyes===3){
      add('M'+(x-s*a)+' 50 Q'+x+' 43 '+(x+s*a)+' 50','none','#382331',2.1);
    }else{
      oval(x,y+.4,a+.75,b+.7,'#fff9e7');
      oval(x,y,a,b,'#322332');oval(x,y+.48*b,.77*a,.48*b,p.eyes===1?'#528286':'#99573a');
      oval(x,y-.17*b,.71*a,b*.74,'#261d29');
      oval(x-a*.34,y-b*.35,1.28*r,1.43*r,'#fffdf3');oval(x+a*.35,y+b*.49,.65,.65,'#fff5cf');
      if(p.eyes){
        add('M'+(x-s*a)+' '+(y-b*.5)+' Q'+x+' '+(y-b*1.7)+' '+(x+s*a*1.22)+' '+(y-b*.54)+
            ' l'+s*1.25+' -1.4','none','#322331',1.6);
      }
    }
  }
  oval(50,54,1.4,.82,deep?'#f59c77':'#e58865',.8);
  if(p.smile===0)add('M46.5 58.9Q50 62.7 53.5 58.9','none',brown,1.55);
  if(p.smile===1){add('M45 58Q50 59 55 58Q50 69.5 45 58Z','#723239');add('M47 61Q50 59 53 61Q50 65 47 61Z','#ff9076')}
  if(p.smile===2)add('M44 58.3Q47 62 50 58.6Q53 62 56 58.3','none',brown,1.55);
  return g;
}
function faceSVG(p){
  return expression(p).map(([d,f,s,w,o])=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" opacity="'+o+'"/>').join('');
}
// Shared contour in model units. Pivot at the collar; taper the chin's width
// before the cheekbones. The crown, hair and ears follow width and height but
// not the jaw, so they stay put when only the chin changes.
const contour=p=>({width:(p.faceWidth-50)/50,length:(p.faceLength-50)/50,chin:(p.chinWidth-50)/50});
const altered=m=>!!(m.width||m.length||m.chin);
const widen=(m,y,face)=>1+m.width*(.075+.095*smooth((1.441-y)/.32))+
  (face?.39*m.chin*smooth((1.183-y)/.218):0);
const lengthen=(m,y)=>y+.102*m.length*smooth((y-.978)/.335);

// The inked portrait follows the same contour as the 3D mannequin. The
// Paths consist only of the program's own absolute Bézier/line commands.
const inkY=y=>.945+(72-y)*.0122;
const inkFit=(m,y)=>72-(lengthen(m,inkY(y))-.945)/.0122;
const round2=n=>Math.round(n*100)/100;
function inkOutline(line,m){
  let x=50,y=42;
  const point=(a,b)=>[round2(50+(a-50)*widen(m,inkY(b),true)),round2(inkFit(m,b))].join(' ');
  return line.replace(/([MLCQHVZ])([^MLCQHVZ]*)/g,(_,op,args)=>{
    if(op==='Z')return 'Z';
    const n=args.trim().split(/ +/).map(Number);
    if(op==='H'){x=n[0];return 'L'+point(x,y)}
    if(op==='V'){y=n[0];return 'L'+point(x,y)}
    const values=[];
    for(let i=0;i<n.length;i+=2){x=n[i];y=n[i+1];values.push(point(x,y))}
    return op+values.join(' ');
  });
}
function inkFrame(m,a,b,face=false){
  const lo=inkFit(m,a), hi=inkFit(m,b);
  return ' transform="translate(50 '+round2(lo)+') scale('+round2(widen(m,inkY((a+b)/2),face))+' '+
    round2((hi-lo)/(b-a))+') translate(-50 -'+a+')"';
}

// No input text or URL can enter the SVG; shape indexes and bounded numbers only.
function portraitSVG(data,bust){
  const p=sanitizeLook(data);
  const skin=tones[p.skin],h=inks[p.ink],c=fabrics[p.coat],s=silks[p.scarf];
  const back=[
    'M17 47Q9 26 28 16L24 11L38 13Q55 2 77 22Q91 34 82 57L78 70L27 71Z',
    'M12 67Q19 59 16 43Q13 10 50 10Q88 10 84 46Q83 63 89 67Q82 83 50 77Q20 84 12 67Z',
    'M19 63Q8 43 23 22L17 17L36 19L41 9Q78 8 84 41L82 61Z',
    'M12 37a11 14 0 0 1 13-21Q49 3 73 17a12 14 0 1 1 11 20Q86 72 63 72L26 67Z'
  ][p.hair];
  const fringe=[
    'M20 51Q13 33 29 22L65 16L80 31L78 49Q75 45 69 32Q57 41 46 37L51 31Q38 43 29 40L32 34Q24 39 20 51',
    'M18 60L16 40Q18 12 50 14Q83 11 84 42L82 61Q76 59 74 38L56 37L53 31L52 37L29 38Q27 58 18 60',
    'M19 52L14 38L38 20L71 18L82 36L80 48L71 34L57 35L59 30L46 36L41 31L31 39L29 34Z',
    'M22 54L15 35L37 17L73 17L84 34L78 54L70 36Q56 37 50 28Q47 39 28 40Z'
  ][p.hair];
  const hat=[
    '<path fill="'+s+'" d="M65 28l7-7 7 5-7 7z"/><circle fill="#ffda76" cx="72" cy="27" r="2.6"/>',
    '<g transform="rotate(-8 50 23)"><ellipse fill="'+c+'" cx="50" cy="21" rx="39" ry="15"/><path fill="'+c+'" d="M19 26Q47 19 80 26L80 32Q49 28 19 34Z"/><path fill="'+s+'" d="M48 8Q44 1 51 2L55 9Z"/><path fill="#ffd36b" d="M68 14l2 5 6 2-6 2-2 6-2-6-6-2 6-2Z"/></g>',
    '<path fill="#683e33" d="M17 23L82 23L86 32Q52 28 14 32Z"/>'+[35,64].map(x=>'<circle cx="'+x+'" cy="24" r="11" fill="#ffbe6b"/><circle cx="'+x+'" cy="24" r="8" fill="#245065"/><path fill="#8ce4df" d="M'+(x-7)+' 24q4-11 13-4l-9 7Z"/>').join(''),
    '<path fill="#e7a052" d="M17 31Q15 8 50 8Q83 8 83 31"/><path fill="'+s+'" d="M19 23L81 23L82 31H18Z"/><path fill="#ffd891" d="M1 32Q36 21 99 32Q97 38 83 37Q51 29 14 37Q0 37 1 32Z"/>'
  ][p.hat];
  const form=contour(p),custom=altered(form);
  const hairFit=custom?inkFrame(form,23,64):'';
  const earFit=custom?inkFrame(form,48,57):'';
  const browFit=custom?inkFrame(form,40,60,true):'';
  const faceLine=faceShapes[p.face].line;
  const decorated=path=>custom?'<g'+inkFrame(form,16,40)+'>'+path+'</g>':path;
  const shoulders=bust?'<path fill="'+c+'" d="M10 108Q12 69 50 69Q88 69 90 108Z"/>'+
    '<path fill="#694235" d="M22 101L26 77L32 76L30 101ZM68 76L74 77L78 101H70Z"/>'+
    '<path fill="'+s+'" d="M21 72Q25 67 50 66Q80 64 79 77L50 90Q19 84 21 72"/><circle fill="#ffda7f" cx="50" cy="88" r="4"/>':'';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" style="width:100%;height:100%;stroke:none;display:block;overflow:hidden" stroke-linecap="round">'+
    '<path fill="'+h+'" d="'+back+'"'+hairFit+'/>'+shoulders+
    '<g fill="'+skin+'"><ellipse cx="21" cy="52" rx="6" ry="7"'+earFit+'/><ellipse cx="79" cy="52" rx="6" ry="7"'+earFit+'/>'+
    '<path d="'+(custom?inkOutline(faceLine,form):faceLine)+'"/></g>'+
    '<path fill="'+h+'" d="M25 30Q27 14 50 14Q71 12 75 30Z"'+hairFit+'/>'+
    (custom?'<g'+browFit+'>'+faceSVG(p)+'</g>':faceSVG(p))+
    '<path fill="'+h+'" d="'+fringe+'"'+hairFit+'/>'+decorated(hat)+'</svg>';
}

// The passport and fitting room still use the full bust. The animated globe
// sprite already draws its own shoulders, scarf, hands and feet.
export function portrait(data=loadLook()){return portraitSVG(data,true)}
export function walkerHead(data=loadLook()){return portraitSVG(data,false)}

// The head uses a single two-frame atlas: no frame-time canvas drawing/upload.
// Bootstrapping and physics tests run without a browser or a GPU as well.
function faceMap(T,p){
  if(typeof document==='undefined'||typeof Path2D==='undefined')return null;
  const n=256,canvas=document.createElement('canvas');
  canvas.width=n;canvas.height=2*n;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  ctx.fillStyle=tones[p.skin];ctx.fillRect(0,0,n,n*2);
  ctx.lineJoin=ctx.lineCap='round';
  for(const blink of [false,true]){
    // Only the centre of the illustration needs texture resolution.
    ctx.setTransform(n/64,0,0,n/64,-n*18/64,(blink?n:0)-n*16/64);
    for(const [d,fill,stroke,w,o] of expression(p,blink)){
      const path=new Path2D(d);ctx.globalAlpha=o;
      if(fill!=='none'){ctx.fillStyle=fill;ctx.fill(path)}
      if(stroke!=='none'){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(path)}
    }
  }
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.repeat.y=.5;tex.offset.y=.5;tex.anisotropy=2;
  return tex;
}

// Sweep a section through space to form a lock of hair, a seam or a strap.
// Bake a soft key, warm bounce, rim and contact shades into the vertices.
// One opaque mesh per joint, even with a decorated pack, goggles and braids.
function sculpt(T,person,id,p){
  const skin=tones[p.skin],hair=inks[p.ink],coat=fabrics[p.coat],scarf=silks[p.scarf];
  const brass='#ffc564',leather='#794636',boot='#633828',sole='#362632',canvas='#ffe6b2',lace='#fff2cd';
  const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
  const dark=mix(coat,'#4e202c',.55),shade=mix(scarf,'#222337',.49),tuft=mix(hair,'#231b27',.26);
  const amber=id==='xian'||id==='spring';
  const colorMaterial=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});
  const pale=faceMap(T,p);
  const faceMaterial=pale?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,map:pale}):colorMaterial;
  const V=(x,y,z)=>new T.Vector3(x,y,z),angles=Array.from({length:65},()=>null);
  const circle=n=>angles[n]??=Array.from({length:n},(_,i)=>[sin(i*2*PI/n),cos(i*2*PI/n)]);
  const rgb=new T.Color();
  let pos=[],col=[],tri=[],uv=[];
  const vertex=(x,y,z)=>{pos.push(x,y,z);col.push(rgb.r,rgb.g,rgb.b)};
  function strip(i,n){
    for(let j=0;j<n;j++){
      const k=i+j,l=i+(j+1)%n;
      tri.push(k,k+n,l,l,k+n,l+n);
    }
  }
  function rings(color,list,n=12,rot=0,ox=0,oy=0,oz=0){
    const C=cos(rot),S=sin(rot),steps=circle(n);
    rgb.set(color);
    for(let i=0;i<list.length;i++){
      const [y,w,d=w,x=0,z=0]=list[i],base=pos.length/3;
      for(const [a,b] of steps){
        const X=x+a*w;
        vertex(ox+C*X-S*y,oy+S*X+C*y,oz+z-b*d);
      }
      if(i)strip(base-n,n);
    }
  }
  function egg(color,x,y,z,w,h,d,rot=0,n=10,m=6){
    const seq=[];
    for(let i=0;i<=m;i++){
      const a=(i/m-.5)*PI;
      seq.push([sin(a)*h,cos(a)*w,cos(a)*d]);
    }
    rings(color,seq,n,rot,x,y,z);
  }
  function sweep(color,path,n=7){
    rgb.set(color);
    const dir=V(),up=V(),east=V(),pt=V(),walk=path.map(q=>V(...q));
    const basis=circle(n);
    for(let i=0;i<path.length;i++){
      dir.subVectors(walk[min(path.length-1,i+1)],walk[max(0,i-1)]).normalize();
      if(!i)up.set(0,0,1);
      if(abs(up.dot(dir))>.998)up.set(1,0,0);
      east.crossVectors(dir,up).normalize();
      up.crossVectors(east,dir).normalize();
      const [, , ,w,d=w]=path[i],base=pos.length/3;
      for(const [a,b] of basis){
        pt.copy(walk[i]).addScaledVector(east,w*a).addScaledVector(up,-d*b);
        vertex(pt.x,pt.y,pt.z);
      }
      if(i)strip(base-n,n);
    }
  }
  const movable=[];
  function lightVertices(geo,col,face){
    const {normal,color:rgbAttr}=geo.attributes;
    for(let i=0;i<normal.count;i++){
      const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
      const key=max(0,.46*nx+.78*ny-.425*nz);
      const rim=max(0,-.77*nx+.5*ny+.48*nz)**3;
      const light=face?.78+.31*key+.08*ny:.65+.44*key+.185*ny;
      const warm=max(0,-ny);
      rgbAttr.setXYZ(i,col[i*3]*(light+.12*warm)+rim*.085,
        (col[i*3+1]*(light+.015*warm)+rim*.065)*(amber?.94:1),
        (col[i*3+2]*(light-.03*warm)+rim*.044)*(amber?.87:1));
    }
    rgbAttr.needsUpdate=true;
  }
  function attach(parent,name,x=0,y=0,z=0,face=false){
    const geo=new T.BufferGeometry();
    const rgbAttr=new T.Float32BufferAttribute(col,3), xyz=new T.Float32BufferAttribute(pos,3);
    geo.setAttribute('position',xyz);
    geo.setAttribute('color',rgbAttr);geo.setIndex(tri);geo.computeVertexNormals();
    if(face)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    lightVertices(geo,col,face);
    if(face||name==='Crown'){
      xyz.setUsage(T.DynamicDrawUsage);
      rgbAttr.setUsage(T.DynamicDrawUsage);
      // Reference positions and weights stay fixed from slider to slider.
      // The same two GPU buffers receive edits; don't allocate geometry,
      // materials or a new expression atlas for every pointer movement.
      const base=xyz.array.slice(),weights=new Float32Array(xyz.count*3);
      for(let i=0;i<xyz.count;i++){
        const y=base[i*3+1],k=i*3;
        weights[k]=.075+.095*smooth((1.441-y)/.32);
        weights[k+1]=.102*smooth((y-.978)/.335);
        weights[k+2]=face?.39*smooth((1.183-y)/.218):0;
      }
      movable.push({geo,base,weights,col,face});
    }
    const mesh=new T.Mesh(geo,face?faceMaterial:colorMaterial);
    mesh.position.set(x,y,z);mesh.name='LVYOU.'+name;parent.add(mesh);
    pos=[];col=[];tri=[];uv=[];
    return mesh;
  }

  // Canvas gaiters, flared weather jacket, polished fasteners and neckerchief.
  rings('#364353',[[.35,0],[.39,.218,.152],[.5,.23,.161],[.53,0]],14);
  rings(dark,[[.396,0],[.407,.269,.196],[.46,.27,.2],[.49,0]],16);
  rings(coat,[[.43,0],[.435,.275,.204],[.48,.273,.205],[.636,.238,.188],
    [.79,.265,.197],[.868,.228,.165],[.937,.13,.115],[.94,0]],20);
  sweep(dark,[[0,.454,-.204,.012],[0,.6,-.192,.012],[0,.788,-.2,.012],[0,.89,-.16,.012]]);
  for(const y of [.494,.607,.715])egg(brass,0,y,-.205,.016,.016,.01,0,8,4);
  for(const s of [-1,1]){
    sweep(dark,[[.095*s,.526,-.187,0],[.11*s,.53,-.186,.013],[.19*s,.609,-.125,.012],[.2*s,.62,-.11,0]]);
    sweep(leather,[[s*.211,.529,-.006,.026],[s*.192,.65,-.117,.026],[s*.157,.765,-.164,.03],
      [s*.168,.865,-.106,.033],[s*.169,.892,0,.034],[s*.164,.815,.162,.031],[s*.155,.58,.17,.026]]);
    egg(brass,s*.171,.704,-.149,.038,.017,.025,-s*.23,8,4);
  }
  const {width:faceWidth,jaw}=faceShapes[p.face];
  // A short chin must still meet the scarf, including in side profile.
  if(jaw&&jaw[0]>.02)rings(mix(skin,'#693223',.38),[[.922,.103,.101],[1.049,.119,.107]],14);
  rings(shade,[[.794,.11,.159],[.844,.234,.192],[.917,.204,.184],[.969,.14,.117]],20);
  rings(scarf,[[.829,.11,.161],[.855,.227,.203],[.925,.242,.209],[.96,.207,.184],[.976,.13,.112]],20,-.1,0,0,.005);
  egg(scarf,.023,.874,-.1,.237,.073,.131,.237,18);
  egg(scarf,-.19,.89,-.119,.087,.076,.084);
  egg(brass,-.204,.884,-.197,.042,.042,.012,0,12);
  egg('#fff3c0',-.204,.884,-.209,.013,.03,.005,.6);
  // Compass rucksack; its star, trail roll and side loops read even from behind.
  const pack=mix(scarf,'#31505b',.54);
  rings(leather,[[.448,0],[.46,.167,.086],[.504,.224,.119],[.812,.215,.11],[.859,.175,.086],[.875,0]],16,0,0,0,.212);
  rings(pack,[[.474,0],[.488,.179,.098],[.535,.205,.118],[.792,.206,.119],[.834,.174,.09],[.844,0]],16,0,0,0,.246);
  rings(mix(pack,'#ebefdf',.16),[[.636,0],[.666,.173,.109],[.71,.217,.132],[.808,.218,.122],[.856,.135,.071],[.858,0]],16,0,0,0,.248);
  for(const s of [-1,1]){
    egg(leather,s*.144,.647,.333,.029,.165,.022);
    egg(brass,s*.144,.627,.358,.03,.025,.011);
    egg('#bc703e',s*.212,.589,.239,.052,.08,.077);
  }
  egg(leather,0,.692,.377,.085,.084,.021,0,16);
  egg(brass,0,.692,.393,.07,.07,.016,0,16);
  for(const tilt of [0,PI*.5])egg(lace,0,.692,.409,.016,.059,.007,tilt,8);
  rings(canvas,[[-.255,0],[-.255,.051],[-.24,.064],[.24,.064],[.255,.051],[.255,0]],12,PI/2,0,.838,.304);
  for(const s of [-1,1]){
    rings(leather,[[-.025,.063],[-.018,.07],[.018,.07],[.025,.063]],12,PI/2,s*.137,.838,.304);
    egg('#ae6e3e',s*.256,.838,.304,.002,.034,.034);
  }
  const body=attach(person,'Jacket');
  // Head: low-poly editable cheek contour; UV is orthographic on the face, never wraps.
  const square=p.face===2;
  const sections=[[.942,0,.02],[.954,square?.45:.28,.14],[.978,square?.71:.55,.204],
    [1.018,square?.87:.76,.252],[1.075,.925,.282],[1.137,.988,.293],[1.213,1,.299],
    [1.308,1,.301],[1.408,.963,.288],[1.49,.75,.23],[1.564,.48,.15],[1.607,0,0]];
  rgb.set(pale?'#ffffff':skin);
  const sides=28;
  for(let i=0;i<sections.length;i++){
    let [y,r,d]=sections[i];
    if(p.face===1&&y<1.138)r*=.82+.18*(y-.94)/.2;
    if(p.face===1&&y<1.075)y-=.017;
    // Fade chin movement out before the eyes; UVs remain in world units
    // so different silhouettes never stretch the eyes, mouth or eyebrows.
    const radius=jaw&&i>=1&&i<=7?jaw[i+1]:r*faceWidth;
    const falloff=jaw?smooth((1.213-y)/.271):0;
    const offset=jaw?jaw[1]*falloff:0;
    if(jaw)y+=jaw[0]*falloff;
    const base=pos.length/3;
    for(const [a,b] of circle(sides)){
      const x=a*radius,z=-.047-offset-Math.sign(b)*abs(b)**.78*d;
      vertex(x,y,z);
      uv.push(.5-x/.01145/64,b<0?.98:clamp((y-.945)/.0122/64+.125,.01,.99));
    }
    if(i)strip(base-sides,sides);
  }
  const face=attach(body,'Face',0,0,0,true);
  for(const s of [-1,1]){
    egg(skin,s*faceWidth,1.174,-.05,.056,.069,.054);
    egg(mix(skin,'#e6795e',.5),s*(faceWidth+.015),1.172,-.085,.028,.037,.017);
    if(p.hair===1||p.hair===3)egg(brass,s*(faceWidth+.023),1.111,-.077,.022,.025,.019,0,8,5);
  }
  const fw=faceWidth+.043;
  // Shaped nape, temples and crown, lower at the back than above the eyes.
  rgb.set(tuft);
  for(let i=0;i<=12;i++){
    for(const [a,b] of circle(28)){
      const h=1.28,edge=(p.hair===1?.865:1.025)+.4*smooth((b-.06)/.83)+(p.hair===1?.163:0)*smooth((b-.19)/.48);
      const phi=Math.acos(clamp((edge-h)/.414,-1,1))*min(1,(12-i)/10);
      const rr=i===0?.63:i===1?.928:1;
      const hh=p.hat===3?.357:p.hat===1?.382:.414;
      vertex(a*fw*sin(phi)*rr,h+min(0,.414*cos(phi))+max(0,hh*cos(phi))+(i===0?.037:0),.043-.402*b*sin(phi)*rr);
    }
    if(i)strip(pos.length/3-56,28);
  }
  const highlight=mix(hair,canvas,.014);
  for(const s of [-1,1]){
    const w=faceWidth;
    sweep(hair,[[s*(w-.02),p.hair===1?.965:1.134,-.134,.002],[s*(w-.011),1.217,-.151,.044,.061],
      [s*(w-.049),1.37,-.15,.076,.101],[s*.218,1.501,-.123,.085,.106],[s*.135,1.565,-.083,.07,.074]],10);
    if(p.hair===3){
      egg(hair,s*.329,p.hat===3?1.283:1.436,.228,.132,.14,.148,0,14,8);
      egg(scarf,s*.34,p.hat===3?1.28:1.409,.128,.071,.025,.076,s*.76);
    }
    if(p.hair===1){
      egg(hair,s*.29,1.19,.094,.108,.268,.246,s*.116,14,8);
    }
  }
  if(p.hair===0){
    sweep(hair,[[.278,1.313,-.21,0],[.202,1.36,-.27,.051,.062],[.119,1.452,-.266,.09,.094],[.04,1.53,-.16,.08,.106],[-.045,1.562,-.121,0]],10);
    sweep(hair,[[.021,1.35,-.337,0],[.114,1.382,-.324,.035,.05],[.174,1.487,-.241,.073,.061],[.118,1.58,-.132,.072,.07]],10);
    sweep(highlight,[[-.228,1.365,-.25,.008],[-.162,1.50,-.225,.061,.064],[-.077,1.544,-.2,.071,.045],[.009,1.553,-.18,.007]],9);
    sweep(hair,[[-.052,1.598,-.113,.03],[-.038,1.496,-.281,.097,.073],[.023,1.404,-.31,.06,.062],[.158,1.332,-.306,.001]],12);
  }else if(p.hair===1){
    for(let i=-2;i<=2;i++)sweep(i===-1?highlight:hair,
      [[i*.103,1.338+abs(i)*.008,-.343+i*i*.018,.049,.015],[i*.104,1.41,-.313+i*i*.017,.077,.066],[i*.08,1.547,-.193,.086,.06],[i*.064,1.602,-.106,.02]],10);
  }else if(p.hair===2){
    for(let i=-2;i<=2;i++)sweep(i%2?hair:highlight,[[i*.109+.032,1.372+abs(i)*.019,-.334+i*i*.019,.002],
      [i*.108,1.439,-.282+i*i*.017,.076,.064],[i*.076,1.527,-.217,.085,.068],[i*.094-.063,1.62,-.115,.013]],9);
  }else{
    for(const s of [-1,1])sweep(hair,[[s*.282,1.3,-.2,.002],[s*.23,1.381,-.25,.057,.059],
      [s*.12,1.441,-.276,.093,.092],[s*.04,1.5,-.252,.069,.05],[0,1.561,-.163,.03]],12);
  }
  // A distinct silhouette from the front and back, not a painted-on hat.
  if(p.hat===0){
    for(const a of [-.8,.54])egg(scarf,-.285,1.415,-.24,.031,.071,.027,a);
    egg(brass,-.286,1.418,-.267,.022,.026,.012);
  }else if(p.hat===1){
    rings(dark,[[-.062,.337],[-.04,.39],[.008,.406],[.024,.369]],24,-.12,0,1.48,.023);
    rings(coat,[[-.024,.385],[-.009,.427],[.019,.446],[.054,.447],[.084,.431],[.122,.385],[.16,.29],[.187,.163],[.195,.11],[.2,0]],24,-.138,.021,1.488,.036);
    egg(dark,.061,1.691,.047,.043,.042,.046,.2);
    egg(scarf,-.237,1.572,-.344,.063,.062,.019,.2);
    for(const a of [0,1.57])egg(brass,-.236,1.571,-.365,.012,.056,.012,a+.29);
  }else if(p.hat===2){
    rings(leather,[[1.417,.356,.392,0,.03],[1.429,.373,.41,0,.03],[1.506,.336,.357,0,.03],[1.526,.3,.31,0,.03]],22);
    for(const s of [-1,1]){
      egg(brass,s*.156,1.478,-.293,.127,.117,.077,0,16,10);
      egg('#285070',s*.156,1.486,-.316,.106,.095,.072,0,16,10);
      egg('#b4f7e7',s*.156+.029,1.509,-.381,.012,.043,.008,.64);
    }
  }else{
    rings('#d69343',[[-.04,.352],[-.018,.511],[0,.529],[.045,.357]],25,0,0,1.442,.032);
    rings('#ffda8f',[[-.004,.528],[.01,.531],[.03,.456],[.048,.4],[.157,.353],[.22,.261],[.247,0]],25,0,0,1.442,.032);
    rings(scarf,[[0,.411],[.068,.377]],24,0,0,1.488,.032);
    egg(brass,-.25,1.523,-.271,.043,.043,.037);
  }
  const hairMesh=attach(body,'Crown');
  const arms=[],legs=[];
  sweep(scarf,[[0,0,0,.05,.043],[.051,.014,.158,.085,.032],[.058,-.021,.294,.069,.026],[.113,-.017,.445,.086,.018],[.133,.013,.50,.067,.006],[.143,.024,.501,.001,.001]]);
  sweep(brass,[[.11,-.018,.438,.093,.025],[.122,-.007,.455,.089,.024]]);
  const ribbon=attach(body,'Scarf',.20,.895,.154);
  for(const s of [-1,1]){
    rings(coat,[[-.329,0],[-.303,.091],[-.25,.098],[-.145,.087],[-.067,.103],[.011,.087],[.052,.05],[.065,0]],10);
    rings(dark,[[-.34,0],[-.329,.088],[-.283,.092],[-.275,.07]],10);
    rings(canvas,[[-.29,.098],[-.264,.099]],10);
    egg(skin,0,-.362,-.005,.072,.077,.076);
    egg(skin,-s*.039,-.347,-.063,.035,.044,.031,0,7,4);
    const arm=attach(body,'Sleeve',s*.251,.836,0);arm.rotation.z=s*.173;arms.push(arm);
    rings('#3e4d60',[[-.309,.078],[-.206,.089],[-.174,.103],[-.064,.1],[0,.073],[.012,0]],10);
    rings(boot,[[-.405,0],[-.384,.097],[-.261,.103],[-.232,.107],[-.215,.091]],10);
    rings('#ae683a',[[-.272,.107],[-.239,.112],[-.222,.108]],10);
    egg(boot,0,-.365,-.047,.12,.086,.16,0,12);
    egg(sole,0,-.423,-.045,.126,.055,.169,0,14,8);
    for(const y of [-.327,-.304])egg('#e5ad6b',0,y,-.123,.073,.011,.03,0,8,4);
    legs.push(attach(person,'Boot',s*.129,.478,0));
  }
  function setContour(look){
    const {width,length,chin}=contour(look);
    const custom=width||length||chin;
    for(const {geo,base,weights,col,face} of movable){
      const attr=geo.attributes.position,a=attr.array;
      if(!custom)a.set(base);
      else for(let i=0;i<a.length;i+=3){
        a[i]=base[i]*(1+width*weights[i]+chin*weights[i+2]);
        a[i+1]=base[i+1]+length*weights[i+1];
      }
      // Z and UV remain fixed; the painted expression follows the skin.
      attr.needsUpdate=true;
      geo.computeVertexNormals();
      lightVertices(geo,col,face);
      geo.computeBoundingSphere();
    }
  }
  if(altered(contour(p)))setContour(p);
  function destroy(){
    for(const m of [body,face,hairMesh,ribbon,...arms,...legs])m.geometry.dispose();
    colorMaterial.dispose();if(pale){pale.dispose();faceMaterial.dispose()}
    person.clear();
  }
  return {body,face,hairMesh,arms,legs,ribbon,pale,setContour,destroy};
}

// Keep the original root/person anchors: collision, camera and gestures use them.
// Preview figures never subscribe to wardrobe changes or write a draft.
export function createFigure(T,world,id,{look=loadLook(),preview=false}={}){
  const root=new T.Group(),person=new T.Group();
  root.name='LVYOU.Traveler';person.name='LVYOU.Traveler.Person';
  world.add(root);root.add(person);
  let current=sanitizeLook(look),kit=sculpt(T,person,id,current);
  const blob=new T.Mesh(new T.PlaneGeometry(1.19,.95),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.028,.03,.05,.43*(1.-smoothstep(.006,.248,dot(v,v))));}'
  }));
  blob.rotation.x=-PI/2;blob.position.y=id==='base'?.065:id==='song'?.038:.012;root.add(blob);
  let cycle=0,gait=0,elapsed=0,wave=-1;
  const small=id!=='base'&&id!=='song';
  function setLook(data){
    const next=sanitizeLook(data);
    if(wardrobeKeys.every(k=>current[k]===next[k])){
      if(tuningKeys.some(k=>current[k]!==next[k]))kit.setContour(next);
    }else{
      kit.destroy();kit=sculpt(T,person,id,next);
      pose(0,0,false);
    }
    current=next;
  }
  function refresh(e){setLook(e?.detail||loadLook())}
  function sync(e){if(e.key===key||e.key===null){volatile=null;setLook(loadLook())}}
  function wake(e){if(e.persisted)setLook(loadLook())}
  if(!preview&&typeof window!=='undefined'){
    window.addEventListener('lvyou:avatar',refresh);
    window.addEventListener('storage',sync);
    window.addEventListener('pageshow',wake);
    root.addEventListener('removed',()=>{
      window.removeEventListener('lvyou:avatar',refresh);
      window.removeEventListener('storage',sync);
      window.removeEventListener('pageshow',wake);
    });
  }
  function dispose(){root.removeFromParent();kit.destroy();blob.geometry.dispose();blob.material.dispose()}
  function rest(){cycle=gait=0;wave=-1}
  function greet(){wave=0}
  function pose(dist,dt,reduced,slope=0){
    const {body,arms,legs,ribbon,pale}=kit;
    const sec=clamp(dt,0,.1),pace=sec?dist/sec:0;
    cycle=(cycle+min(dist*(small?6.5:2.42),16*sec))%(PI*2);
    gait+=(min(1,pace/(small?2:4))-gait)*(1-exp(-sec*(dist?26:36)));
    if(reduced&&!dist)gait=0;
    if(!reduced)elapsed+=sec;
    if(dist||reduced||wave>=1.2)wave=-1;
    const hello=wave>=0?smooth((wave+.03)/.23)*smooth((1.2-wave)/.28):0;
    if(wave>=0)wave+=sec;
    const swing=sin(cycle)*gait*(reduced?.55:1);
    body.position.y=reduced?0:.048*abs(swing)+.009*sin(elapsed*2.5)+hello*.026;
    body.rotation.z=reduced?0:swing*.048+.047*hello;
    body.rotation.x=reduced?0:-.073*gait;
    body.rotation.y=reduced?0:swing*.112;
    if(pale)pale.offset.y=!reduced&&elapsed%4.7>4.55?0:.5;
    ribbon.rotation.x=reduced?.5:.54-.55*gait+.15*sin(elapsed*5.1)+swing*.16;
    ribbon.rotation.y=reduced?.52:.52-.33*gait+.16*sin(elapsed*3.4);
    for(let i=0;i<2;i++){
      const side=i?1:-1,angle=-side*.79*swing;
      legs[i].rotation.x=angle;
      const toe=sin(angle),up=cos(angle);
      const lift=.10*max(0,-side*cos(cycle))*gait;
      legs[i].scale.y=(.478+.045*toe-hypot(.055*up,.169*toe)-lift)/(.423*up);
      arms[i].rotation.x=side*.61*swing-(i?.24*hello:0);
      arms[i].rotation.z=side*.173+(i?hello*(2.01+.24*sin(wave*24)):0);
    }
    blob.rotation.x=-PI/2-atan(slope);
    return hello;
  }
  return {root,person,pose,rest,greet,setLook,dispose};
}
