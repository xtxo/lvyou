// Along the River: little vignettes in 3-D, no HUD or camera override.
// Museum reference for the rig coming down at the arch:
// https://www.dpm.org.cn/collection/paint/228226.html
import * as T from '../assets/three.module.min.js';

const {PI,cos,sin,abs,max,min,atan}=Math;
const TAU=2*PI,ink='#312c2a',shoe='#3e2f27',hemp='#b29a71',rope='#8c704c';
const coat=new T.CylinderGeometry(.73,1,1,9,1,true);
const face=new T.LatheGeometry([[-.01,-1],[.72,-.65],[1,.08],[.91,.7],[.1,1]].map(([r,y])=>new T.Vector2(max(.01,r),y)),9);
const hatTop=new T.CylinderGeometry(.26,1,1,12);
const tinted=(c,v)=>new T.Color(c).multiplyScalar(v);

// Shared by the static market, bridge procession and deck crews. Local +Z faces
// forwards. Clothing stays below the bridge's lowest safe headroom in motion.
export function person(k,x,y,z,angle,c,s=1,hat=1,role){
  const walking=role==='walk'||role==='porter';
  const gesture=role||['idle','talk','rest','idle','carry'][Math.floor(abs(x*3.7+y+z*2+hat))%5];
  k.transform(x,y,z,angle,()=>{
    const dark=tinted(c,.66),light=tinted(c,1.14),skin='#cc9268';
    const trim=hat===1?'#c4ae8c':hat===2?'#ae8954':hat===3?'#adc0ae':'#e0c9a5';
    if(!walking)for(const f of [-1,1]){
      k.B(shoe,.094*f,.054,.04,.117,.108,.228);
      k.B('#6e6352',.094*f,.146,0,.093,.144,.1);
    }
    // A wrapped robe with a darker hem, crossover collar, sash and cuffs.
    const lean=gesture==='lean'?.161:gesture==='oars'?.09:0;
    k.put(coat,c,0,.62,0,.244,.95,.196);
    k.C(dark,0,.162,0,.258,.043,.208);
    k.put(coat,light,0,.954,lean*.42,.205,.335,.173,0,lean*1.88);
    k.C('#614633',0,.771,.009,.225,.079,.187);
    k.B(dark,.125,.581,.144,.028,.369,.02,.098);
    k.S(light,0,1.095,.016+lean*.79,.165,.093,.136);
    k.S(skin,0,1.132,.023+lean,.082,.094,.084);
    if(hat===2){
      k.C(trim,0,1.137,.021+lean,.123,.03,.117);
      k.B(dark,0,.952,.158+lean*.52,.031,.27,.025);
    }else{
      k.rod(tinted(c,.9),[-.092,1.11,.098+lean],[.012,.993,.143+lean*.58],.037,true);
      k.rod(trim,[.099,1.12,.1+lean],[-.102,.83,.161+lean*.2],.034,true);
    }
    if(hat===0&&!walking)k.C(dark,0,.926,lean*.34,.206,.033,.179);
    if(gesture==='carry'){
      k.B('#af8a5a',0,.769,.326,.335,.222,.222);
      k.B('#c9b38a',0,.805,.326,.031,.17,.236);
    }
    for(const f of [-1,1]){
      if(gesture==='oars'||walking){
        k.S(c,f*.154,1.034,lean*.82,.11,.096,.104);
        continue;
      }
      const reach=gesture==='talk'&&f>0||gesture==='lean';
      const loose=gesture==='idle'||(gesture==='talk'&&f<0);
      const hand=loose?[f*.247,.614,.032]:reach?[f*.216,lean?.917:1.049,.422]:
        gesture==='carry'?[f*.148,.693,.342]:[f*.067,.867,.221];
      const elbow=loose?[.222*f,.838,0]:[.211*f,.824,.108+lean*.47];
      k.rod(c,[f*.141,1.038,lean*.79],elbow,.091);
      k.S(light,...elbow,.089,.091,.087);
      k.rod(light,elbow,hand,.082);
      k.S(skin,...hand,.059,.057,.057);
    }
    if(gesture==='porter'){
      k.C('#987347',0,.824,-.269,.188,.436,.181);
      for(const h of [.69,.995])k.C('#564133',0,h,-.269,.195,.041,.193);
      k.S('#c8a56b',0,1.076,-.269,.157,.11,.158);
      for(const f of [-1,1])k.rod(hemp,[.13*f,1,-.268],[.14*f,1.133,.074],.017);
    }
    // The face has a softer jaw than the fruit-and-gravel icosahedra.
    const head=lean*1.48;
    k.put(face,skin,0,1.271,.023+head,.139,.172,.137,0,lean*1.22);
    k.S(ink,0,1.362,-.026+head,.16,.126,.156);
    k.C(ink,0,1.354,-.005+head,.143,.038,.142);
    k.B('#b47c55',0,1.247,.153+head,.027,.034,.021);
    for(const f of [-1,1]){
      k.S('#583a30',f*.049,1.28,.145+head,.015,.016,.012);
      k.S(ink,f*.117,1.337,.033+head,.027,.074,.042);
    }
    k.B('#955732',0,1.214,.142+head,.044,.01,.014);
    if(hat===1){
      k.C('#846138',0,1.391,head,.3,.02,.285);
      k.put(hatTop,'#bc975e',0,1.468,head,.301,.136,.286);
      k.C('#86643f',0,1.546,head,.078,.019,.074);
    }else if(hat===2){
      k.C('#36383c',0,1.429,head,.155,.151,.143);
      k.B(ink,0,1.413,-.111+head,.456,.042,.035);
    }else{
      k.S(ink,0,1.481,-.026+head,.077,.082,.079);
      k.C(hat===3?'#c3b79a':'#4f4844',0,1.376,head,.154,hat===3?.081:.033,.146);
      if(hat===3)k.B('#baaa8e',.033,1.258,-.148+head,.065,.245,.038,.14);
    }
  },s);
}

// Fuse moving rigid sections once. A detailed changing set of parts would cost
// one draw per material/geometry per body if built from static town batches.
const paint=new T.MeshLambertMaterial({vertexColors:true});
function fuse(kit,build){
  const tmp=new T.Group(),k=kit(tmp);
  build(k);k.finish();
  let vertices=0,indices=0;
  for(const m of tmp.children){
    const g=m.geometry,n=g.attributes.position.count;
    vertices+=n*m.count;indices+=(g.index?.count??n)*m.count;
  }
  const p=new Float32Array(vertices*3),n=new Float32Array(p.length),c=new Float32Array(p.length);
  const ids=vertices<65536?new Uint16Array(indices):new Uint32Array(indices);
  const v=new T.Vector3(),M=new T.Matrix4(),normal=new T.Matrix3(),color=new T.Color();
  let offset=0,l=0;
  for(const m of tmp.children){
    const g=m.geometry,a=g.attributes.position,b=g.attributes.normal,pigment=g.attributes.color;
    for(let j=0;j<m.count;j++){
      m.getMatrixAt(j,M);m.getColorAt(j,color);
      normal.getNormalMatrix(M);
      for(let i=0;i<a.count;i++){
        const idx=(offset+i)*3;
        v.fromBufferAttribute(a,i).applyMatrix4(M).toArray(p,idx);
        v.fromBufferAttribute(b,i).applyNormalMatrix(normal).toArray(n,idx);
        if(pigment){
          v.fromBufferAttribute(pigment,i);
          c[idx]=v.x*color.r;c[idx+1]=v.y*color.g;c[idx+2]=v.z*color.b;
        }else color.toArray(c,idx);
      }
      if(g.index)for(const id of g.index.array)ids[l++]=offset+id;
      else for(let i=0;i<a.count;i++)ids[l++]=offset+i;
      offset+=a.count;
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',p],['normal',n],['color',c]])
    g.setAttribute(name,new T.BufferAttribute(data,3));
  g.setIndex(new T.BufferAttribute(ids,1));
  return g;
}
function part(parent,geo){
  const m=new T.Mesh(geo,paint);m.receiveShadow=true;parent.add(m);return m;
}

// One narrow strip swept from bow to stern. Closed cross-sections have real
// thickness, so even the curved roofs have a dark timber interior when seen low.
function sweep(path,ring){
  const p=[],ids=[];
  for(const row of path){
    const r=ring(...row);
    for(const v of r)p.push(...v);
    const n=r.length,offset=p.length/3-n;
    if(!offset)continue;
    for(let j=0;j<n;j++){
      const a=offset+j,b=offset+(j+1)%n;
      ids.push(a-n,a,b-n,b-n,a,b);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);
  g.computeVertexNormals();
  return g;
}
const sheer=[[-3.14,.381,.264],[-2.65,.601,.129],[-1.96,.761,.024],[-1.21,.795,0],
  [.8,.806,0],[1.66,.765,.021],[2.31,.68,.096],[2.88,.472,.233],[3.29,.254,.36]];
const hull=sweep(sheer,(x,z,h)=>[[x,h-.178,-z*.74],[x,h-.178,z*.74],[x,h+.474,z],[x,h+.474,-z]]);
function rail(f,y,h,w){
  return sweep(sheer,(x,z,a)=>{
    const m=z*f;
    return [[x,a+y,m-w],[x,a+y,m+w],[x,a+y+h,m+w],[x,a+y+h,m-w]];
  });
}
function canopyArc(x,r,y){
  const a=[];
  for(let i=0;i<=14;i++)a.push([x,y+.87*r*sin(i*PI/14),r*cos(i*PI/14)]);
  for(let i=14;i>=0;i--)a.push([x,y+.87*(r-.035)*sin(i*PI/14),(r-.035)*cos(i*PI/14)]);
  return a;
}
const awning=sweep([[-1.132,.73,.675],[1.132,.73,.675]],canopyArc);
const rib=sweep([[-.027,.748,.675],[.027,.748,.675]],canopyArc);

// Boat timbers are end grain at bow and transverse planks at the stern.
// The profile joins the shell and closes all the way beneath the waterline.
const sternBoardColor=['#523420','#62412b','#694934','#745037','#765238'];
function transom(){
  const p=[],c=[],ids=[],N=32,H=7;
  const length=sternBoardColor.length;
  const timber=sternBoardColor.map(color=>new T.Color(color));
  const socket=new T.Color('#3b271c');
  for(let b=0;b<length;b++){
    const n=p.length/3;
    for(let i=0;i<=H;i++){
      const v=(b+i/H)/length,y=.086+.651*v;
      for(let j=0;j<=N;j++){
        const u=j/N*2-1,w=.381*(.74+.26*v);
        const x=-3.143-.044*(1-u*u)+.019*(1-v);
        const z=u*w;
        p.push(x,y,z);
        const hue=timber[b],grain=.028*sin(y*399+.7*sin(u*3))+.028*sin(y*719+.4*cos(u*5));
        const faded=.102*v+.068*sin(u*11+v*29)*sin(u*7-v*16);
        const strength=.775+.197*v+grain+faded-.095*abs(u);
        const edge=i===0||i===H?.66:1;
        const wet=.24*max(0,1-v*3.42);
        c.push(
          hue.r*strength*edge*(1-wet)+socket.r*wet,
          hue.g*strength*edge*(1-wet)+socket.g*wet,
          hue.b*strength*edge*(1-wet)+socket.b*wet
        );
        if(i&&j){
          const a=n+i*(N+1)+j,d=a-1,e=a-(N+1),f=e-1;
          ids.push(f,e,d,e,a,d);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geo.setIndex(ids);geo.computeVertexNormals();return geo;
}
const stern=transom(),ironEye=new T.TorusGeometry(1,.167,6,14);
function sternFittings(k){
  const {B,C,rod,put}=k;
  put(stern,'#fff',0,0,0,1,1,1);
  B('#6f4d33',-3.155,.746,0,.122,.066,.802);
  B('#876341',-3.177,.781,0,.134,.051,.794);
  // Trimmed sternpost and weathered scarfs, faint rivets rather than ornaments.
  rod('#503624',[-3.183,.114,0],[-3.227,.729,0],.139,true);
  rod('#705238',[-3.251,.15,-.031],[-3.296,.693,-.028],.027,true);
  for(const f of [-1,1]){
    rod('#65462f',[-3.169,.238,f*.241],[-3.207,.726,f*.299],.055,true);
    rod('#886548',[-3.194,.31,f*.256],[-3.235,.722,f*.299],.013,true);
    for(const y of [.381,.648])C('#564e3d',-3.234,y,f*(.242+(y-.238)*.124),.018,.031,.019,PI/2);
  }
  B('#6c5035',-3.223,.612,-.138,.044,.115,.083);
  put(ironEye,'#706557',-3.257,.604,-.138,.036,.044,.038,0,0,PI/2);
  put(ironEye,'#a49471',-3.274,.616,-.136,.038,.064,.037,0,-.27,PI/2);
  put(ironEye,'#9f8b67',-3.274,.609,-.141,.041,.059,.039,0,.43,PI/2);
  rod('#b6a07a',[-3.297,.612,-.152],[-3.262,.764,-.235],.023);
  rod('#baa681',[-3.262,.764,-.235],[-3.082,.809,-.258],.023);
  B('#704f35',-2.998,.778,-.257,.214,.056,.075);
  for(const y of [.816,.849])put(ironEye,'#a89572',-2.964,y,-.247,.099,.125,.027,0,PI/2);
}
function deck(k,hero,shade){
  const {B,C,S,rod,put}=k;
  put(hull,'#63412b',0,0,0,1,1,1);
  for(const f of [-1,1]){
    put(rail(f,.382,.128,.044),'#8c5b39',0,0,0,1,1,1);
    put(rail(f,.527,.073,.049),'#c19a63',0,0,0,1,1,1);
    put(rail(f,.218,.032,.027),'#392c22',0,0,0,1,1,1);
    for(let i=0;i<8;i++){
      const [x,z,h]=sheer[i];
      B('#5d3923',x,h+.483,z*f,.088,.309,.072);
      B('#ba8850',x,h+.632,z*f,.094,.035,.082);
    }
    for(const j of [-1,1])B('#795738',j*2.16,.616,f*.531,.095,.35,.085);
  }
  if(hero)sternFittings(k);
  else{
    const [x,z,h]=sheer[0];
    B('#6d4b33',x,h+.33,0,.09,.34,2*z);
    B('#473221',x,h+.192,0,.093,.026,2*z);
    B('#785539',x-.009,h+.096,0,.09,.172,1.63*z);
    B('#aa8256',x,h+.508,0,.113,.084,2*z+.038);
  }
  const [x,z,h]=sheer.at(-1);
  B('#694328',x,h+.18,0,.09,.64,2*z);
  B('#b0865c',x,h+.508,0,.113,.111,2*z+.072);
  B('#6e4932',0,.465,0,4.42,.029,1.309);
  for(let i=-4;i<=4;i++)B(i%2?'#a17a51':'#906648',0,.493,i*.145,4.225,.034,.14);
  for(const f of [-1,1]){
    B('#936344',f*2.424,.578,0,.744,.054,1.089,f*.21);
    B('#5a4134',f*2.461,.651,0,.082,.104,1.169,f*.21);
  }
  // Wet planking and a cleat at each end, coils of mooring line.
  for(let i=0;i<3;i++){
    C(hemp,-1.274,.535+i*.046,-.415,.193,.046,.185);
    C('#5d4532',-1.274,.56+i*.046,-.415,.077,.022,.077);
  }
  for(let i=-1;i<=1;i++)B('#7f563b',2.761+i*.115,.886,.03,.072,.095,.573);
  if(hero){
    // The mast folds along a clear strip of starboard decking; the low loads
    // stay to port, and the deckhands work on the other side of the hinge.
    for(let i=0;i<4;i++){
      const x=-.983+i*.463;
      if(i===1){
        for(const y of [.631,.846]){
          put(face,'#ceb583',x,y,-.345,.247,.149,.243);
          for(const d of [-.086,.086])B(rope,x+d,y+.119,-.345,.033,.042,.284);
        }
        continue;
      }
      if(i===3){
        B('#88613a',x,.714,-.367,.423,.407,.46);
        for(const f of [-1,1]){
          B('#cdac7a',x+f*.111,.713,-.367,.034,.432,.488);
          B('#b48f65',x,.717+f*.137,-.367,.441,.028,.49);
        }
        B('#573e2b',x,.899,-.367,.447,.055,.487);
        continue;
      }
      C(i%2?'#ab8051':'#bc9966',x,.776,-.37,.203,.52,.215);
      C('#564232',x,.611,-.37,.207,.051,.223);
      C('#644c36',x,.96,-.37,.207,.044,.225);
      C('#ddbd84',x,1.033,-.37,.216,.031,.225);
      B(rope,x,1.057,-.37,.044,.024,.438);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        B('#96734a',x+.194*sin(a),.783,-.37+.207*cos(a),.012,.32,.019,0,0,a);
      }
    }
    for(const z of [.17,.491])B('#60402d',1.194,.711,z,.203,.613,.088);
    B('#472f23',1.185,.76,.333,.74,.146,.09,.435);
    C('#946443',1.195,.82,.33,.078,.533,.078,0,PI/2);
    for(const f of [-1,1])B('#71442f',-2.117,.796,.305+.124*f,.083,.659,.072);
    B('#b18b5b',-2.117,1.051,.305,.122,.07,.322);
    person(k,.837,.506,-.328,1.04,'#867858',.964,3,'lean');
    person(k,1.812,.505,.017,-1.181,shade,.982,0,'rest');
    rod(hemp,[1.292,1.391,-.301],[1.085,1.39,.054],.022);
    rod(hemp,[1.085,1.39,.054],[1.21,.913,.316],.021);
    rod(hemp,[1.292,1.391,-.301],[1.522,.673,-.472],.021);
    rod(rope,[1.549,1.331,.104],[1.214,.945,.382],.021);
    rod(rope,[1.543,1.337,.104],[2.58,.834,.024],.018);
  }else{
    put(awning,'#ba9e74',.09,0,0,1,1,1);
    for(let j=-3;j<=3;j++)put(rib,j%3?'#966b3f':'#4a3928',.09+j*.377,0,0,1,1,1);
    for(const f of [-1,1]){
      B('#5c3c27',.09,.676,f*.722,2.395,.215,.07);
      B('#d6b472',.09,.777,f*.722,2.468,.034,.082);
    }
    for(const x of [-.82,1.008])B('#473528',x,.812,0,.086,.582,1.02);
    C('#956b3c',1.585,.752,-.385,.229,.441,.237);
    C('#6f4e34',1.585,.946,-.385,.236,.067,.248);
    S('#c29961',1.585,1.011,-.385,.227,.093,.228);
  }
  person(k,-1.68,.51,.003,PI,shade,.955,1,'oars');
  B('#8b5e38',-1.652,.737,-.764,.107,.548,.094);
  for(const f of [-1,1])C(rope,-1.652+f*.085,.967,-.764,.043,.224,.054);
}
function flagGeometry(){
  // A small split swallowtail, not an upright sail: catches the wind at any tilt.
  const p=[],c=[],idx=[];
  for(let i=0;i<=10;i++){
    const t=i/10,x=-t*.857,z=.063*sin(8*t);
    for(const h of [0,.12,.21,.265,.38,.5]){
      const r=min(1,abs(h-.25)*4),y=.088*sin(3.62*t)*t-h*(1-t*.22);
      const n=p.length/3;
      p.push(x+(1-r)*max(0,t-.64)*.93,y,z);
      c.push(...new T.Color(h<.12||h>.38?'#d0a55f':'#a73b28').toArray());
      if(n>=6&&h>0)idx.push(n-7,n-1,n,n-7,n,n-6);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
function rig(k){
  const {C,B,S}=k;
  C('#774829',0,1.937,0,.061,3.914,.061);
  C('#ad7a44',0,3.223,0,.046,1.623,.047);
  S('#bc8845',0,4.06,0,.077,.074,.074);
  for(const y of [.24,.304,.39,1.966,3.261,3.4,3.939])C(rope,0,y,0,.071,.052,.072);
  // Wrapped, stowed canvas bound to the spar.
  C('#c9b28b',.02,2.667,0,.104,1.464,.118);
  for(const y of [2,2.31,2.82,3.245])C('#684c31',.02,y,0,.117,.039,.125);
  B('#6d4d35',0,3.514,0,.095,.076,.513);
}
function paddle(k){
  k.C('#764830',0,0,-.228,.032,1.721,.032,0,PI/2);
  k.B('#ad7b4e',0,0,-1.16,.148,.046,.491);
  k.B('#714e35',0,0,-1.081,.181,.049,.291);
  k.B('#c6b080',0,0,.053,.088,.073,.154);
  for(const h of [.364,.524])k.S('#ce906b',0,0,h,.063,.063,.074);
}

function flotilla(scene,kit,height){
  const decks=[fuse(kit,k=>deck(k,true,'#3d6869')),fuse(kit,k=>deck(k,false,'#785345'))];
  const mast=fuse(kit,rig),flag=flagGeometry(),oar=fuse(kit,paddle);
  const bannerPaint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const boats=scene.userData.songBoats=[];
  const rigging=new T.InstancedMesh(new T.CylinderGeometry(.013,.013,1,6),
    new T.MeshLambertMaterial({color:'#715741'}),4);
  rigging.frustumCulled=false;scene.add(rigging);
  const arms=new T.InstancedMesh(fuse(kit,k=>{
    k.put(coat,'#ffffff',0,.044,0,.093,1,.096);
    k.C('#d0c3a7',0,-.387,0,.098,.11,.101);
  }),paint,8);
  arms.frustumCulled=false;arms.receiveShadow=true;scene.add(arms);
  const pin=new T.Object3D(),a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
  function stay(batch,index){
    pin.position.addVectors(a,b).multiplyScalar(.5);dir.subVectors(a,b);
    pin.scale.y=dir.length();pin.quaternion.setFromUnitVectors(up,dir.normalize());
    pin.updateMatrix();batch.setMatrixAt(index,pin.matrix);
  }
  const flotilla=[
    [9.2,1.39,1.079,-1,true],[-12.1,-1.45,1.029,1,true],
    [-23.6,1.39,.882,-1,false],[21.14,-1.45,.917,1,false]
  ].map(([start,z,scale,sign,hero],id)=>{
    const g=new T.Group();boats.push(g);scene.add(g);
    g.name=hero?'汴河 · 收桅漕船':'汴河 · 篷船';
    const data=g.userData;
    const clothColor=new T.Color(hero?'#3d6869':'#785345');
    arms.setColorAt(id*2,clothColor);arms.setColorAt(id*2+1,clothColor);
    data.hero=hero;data.songWake={dir:sign,scale};
    g.rotation.y=sign>0?0:PI;g.scale.setScalar(scale);
    part(g,decks[hero?0:1]);
    const blade=part(g,oar);blade.name='song-oar';blade.position.set(-1.652,.953,-.764);
    const spar=hero&&part(g,mast),cloth=hero&&new T.Mesh(flag,bannerPaint);
    if(hero){g.add(cloth);spar.position.set(1.195,.82,.33)}
    return t=>{
      // The whole spar is stowed before its hinge enters the bridge footprint.
      // It stays down until even the pennant has cleared the far edge.
      const x=((start+33+((sign*.94*t)%66)+66)%66)-33,d=-x*sign;
      g.position.set(x,-1.329+.017*sin(t*1.84+id),z);
      g.rotation.z=.007*sin(t*1.61+id);
      const wave=t*(.328+.019*id)+id*.51;
      blade.rotation.set(-.659-.287*sin(wave*TAU),-.519*cos(wave*TAU),0,'YXZ');
      data.stroke=Math.floor(wave-.059);
      // Attach sleeves to the *actual* grip points throughout the stroke.
      g.updateMatrix();blade.updateMatrix();
      for(let j=0;j<2;j++){
        a.set(-1.68+(j?-.165:.165),1.495,-.065).applyMatrix4(g.matrix);
        b.set(0,0,j?.524:.364).applyMatrix4(blade.matrix).applyMatrix4(g.matrix);
        stay(arms,id*2+j);
      }
      if(!hero)return;
      const f=1-T.MathUtils.smoothstep(d,3.8,8.5)-T.MathUtils.smoothstep(-d,8,12.5);
      const angle=.063+1.395*f;
      data.fold=f;data.mast=f>.96;
      spar.rotation.z=angle;
      cloth.position.set(1.195-3.97*sin(angle),.82+3.97*cos(angle),.33);
      cloth.rotation.set(.168*sin(t*4.1+id),.234*sin(t*3.7+id),-.09-.087*cos(t*5));
      for(let j=0;j<2;j++){
        a.set(1.195-3.51*sin(angle),.82+3.51*cos(angle),.33+(j?-.249:.249)).applyMatrix4(g.matrix);
        b.set(2.49,.851,j?.164:.533).applyMatrix4(g.matrix);
        stay(rigging,id*2+j);
      }
    };
  });
  return t=>{for(const advance of flotilla)advance(t);rigging.instanceMatrix.needsUpdate=arms.instanceMatrix.needsUpdate=true};
}
function commuters(scene,kit,height){
  const specs=[[11.43,'#924e37',1],[21.3,'#486b68',0],[41.6,'#96693d',3],
    [64.3,'#63424b',2],[79.1,'#4d5d72',0],[94.7,'#89714f',1]];
  const radius=1.55,end=26,bend=PI*radius,leg=2*end+bend;
  const boots=new T.InstancedMesh(fuse(kit,k=>{
    k.B(shoe,0,.05,.033,.113,.091,.236);
    k.B('#88735b',0,.019,.033,.113,.027,.237);
    k.B('#645348',0,.145,0,.098,.131,.117);
  }),paint,specs.length*2);
  const sleeves=new T.InstancedMesh(fuse(kit,k=>{
    k.rod('#ffffff',[0,0,0],[0,-.37,.042],.08);
    k.C('#c6ac83',0,-.36,.042,.081,.041,.083);
    k.S('#e5bf98',0,-.419,.048,.053,.062,.054);
  }),paint,specs.length*2);
  sleeves.frustumCulled=false;sleeves.receiveShadow=true;scene.add(sleeves);
  boots.frustumCulled=false;boots.receiveShadow=true;scene.add(boots);
  const foot=new T.Object3D();
  const people=specs.map(([phase,c,hat],i)=>{
    const body=part(scene,fuse(kit,k=>person(k,0,0,0,0,c,1,hat,i%2?'walk':'porter')));
    body.name='虹桥 · 行人';body.userData.songWalker=true;
    const scale=.94+(i%4)*.036;
    body.scale.setScalar(scale);
    sleeves.setColorAt(i*2,new T.Color(c));
    sleeves.setColorAt(i*2+1,new T.Color(c));
    return t=>{
      // Two one-way lanes with turns beyond the gates, not through-body
      // ping-pong walks. The shoe lands on the slope under it, not at root Y.
      const d=phase+t*.848,a=d%(leg*2),u=a%leg,s=a>=leg?-1:1;
      const turn=max(0,u-end*2)/radius,angle=-turn-(s<0?PI:0);
      const z=s*(min(u,end*2)-end+radius*sin(turn));
      const x=s*(1.746-.196*T.MathUtils.smoothstep(abs(z),17,20))*cos(turn);
      const swing=TAU*(d/.978),step=sin(swing),slope=(height(z+.04)-height(z-.04))/.08;
      body.position.set(x,height(z)+.012*abs(step),z);
      body.rotation.set(.076*abs(slope),angle+step*.059,step*.032,'YXZ');
      for(let j=0;j<2;j++){
        const f=j?1:-1,span=.167*f*step;
        const fx=x+.089*f*cos(angle)+span*sin(angle),fz=z+span*cos(angle)-.089*f*sin(angle);
        foot.position.set(fx,height(fz)+.055*max(0,f*cos(swing)),fz);
        foot.scale.setScalar(scale);foot.rotation.set(-atan(slope)*cos(angle),angle,0,'YXZ');
        foot.updateMatrix();boots.setMatrixAt(i*2+j,foot.matrix);
        foot.position.set(x+.194*scale*f*cos(angle),body.position.y+1.029*scale,z-.194*scale*f*sin(angle));
        foot.rotation.set(f*step*(i%2?.369:.194),angle,f*.149,'YXZ');
        foot.updateMatrix();sleeves.setMatrixAt(i*2+j,foot.matrix);
      }
    };
  });
  return t=>{for(const walk of people)walk(t);boots.instanceMatrix.needsUpdate=sleeves.instanceMatrix.needsUpdate=true};
}
export function riverLife(scene,cam,kit,height){
  const vessels=flotilla(scene,kit,height),walkers=commuters(scene,kit,height);
  return (t,shipTime=t)=>{walkers(t);vessels(shipTime)};
}
