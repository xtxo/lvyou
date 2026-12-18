// 西安 · 永宁门 | Original nocturne, not a measured survey. Distances are
// compressed so visitors can walk from the bank through the court to the wall.
// Background reading: https://qjxq.xa.gov.cn/zjqj/gyqj/tsqj/5df21c5565cbd81235fc1efa.html
import {makeCourier} from './xian-world-lantern.js?v=seek1';
import {cityLookout} from './xian-lookout.js?v=midturn2';
import {night} from './xian-night.js?v=midturn2';

// The gate vaults and the galleries above occupy the same X/Z. Only a
// staircase or an explicit viewpoint change can switch floors. Camera probes
// and the position tests performed by the stride solver are read-only.
export function gatePaths(H=7.45){
  const {abs,round}=Math;
  let deck=false;
  function selectLayer(spot){deck=spot?.altitude===H;}
  function followLayer(x,z){
    const a=abs(x);
    if(a>=14.83&&a<=17.4&&z>=-25.2&&z<=-5.12)deck=z<=-24;
  }
  function ramp(x,z){return abs(x)>=14.35&&abs(x)<=17.9&&z< -6.4&&z> -24;}
  function ground(x,z){
    if(ramp(x,z))return H*(-6.4-z)/17.6;
    // The last tread is shared with the landing, including during the
    // guided ascent before the destination viewpoint has been committed.
    if(abs(x)>=14.35&&abs(x)<=17.9&&z<=-24)return H;
    return deck?H:0;
  }
  function permit(x,z,p){
    const a=abs(x);
    // The narrow side of a stair shares a rail with the elevated lane.
    // Its projecting foot is at eye level part way up the stairs.
    if(a>=14.83-p&&a<=17.4+Math.min(p,.35)&&z>=-25.2-p&&z<=-5.12+p)return true;
    if(deck){
      // Through both timber galleries, along the side walls and across
      // the two stair landings. The open center of the court is not a floor.
      if(a<=80.92+p&&(abs(z)<=2.32+p||abs(z+34)<=2.55+p))return true;
      if(a>22.45+p||z< -34||z>0)return false;
      return a>=18.99-p||(a>=14.83-p&&z<=-24.1+p);
    }
    if(z>=34.84-p){
      if(z>(p?44:40.8)||a>(p?35.3:32))return false;
      return abs(z-35.9)>=.70-p||abs(a-4.2-round((a-4.2)/14.24)*14.24)>=.69-p;
    }
    if(z>=4.76-p)return a<=2.46+p;
    if(a<=1.78+p&&(abs(z)<=5+p||abs(z+34)<=5+p))return true;
    if(z<=-38.72+p)return z>=-44.14-p&&a<=8.54+p;
    if(z< -29.25-p||z> -4.74+p)return false;
    if(z>=-5.78-p&&a<=17.4+p)return true;
    if(a>13.4+p)return false;
    const row=round((-z-8.96)/6);
    return row<0||row>=4||abs(z+8.96+row*6)>=.82-p||
      (abs(a-11.85)>=.82-p&&abs(a-13.34)>=.82-p);
  }
  // A shoulder-width reserve keeps a clear line of sight at every edge
  // without allowing the player to step through masonry, posts or doors.
  return {selectLayer,followLayer,ramp,ground,
    canWalk:(x,z)=>permit(x,z,0),canCamera:(x,z)=>permit(x,z,.46)};
}

export function build(T,scene){
  const {sin,cos,PI,abs,hypot,min,max}=Math,TAU=PI*2;
  let seed=1428;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const mix=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>mix(a,b,rnd());
  const {mat,un,texture,moat,halos,material}=night(T,scene,rnd);
  const dark=0x211b28,red=0xa83823,teal=0x18404a,bronze=0x72412a,stone=0x323645,
        step=0x4f5261,slate=0x303a4a,gold=0xe2a05a,lit=0xffbb6a,amber=0xf9843f;
  const H=7.45,sides=[-1,1];
  const lights=[],targets=[];
  // Batch opaque geometry by architectural unit; per-face UVs preserve
  // continuous coursing around buttresses, arches and the inside of the vaults.
  let points=[],colors=[],uvs=[],types=[],idx=[];
  function flush(){
    if(!points.length)return;
    const g=new T.BufferGeometry();
    for(const [key,array,size] of [['position',points,3],['pigment',colors,3],['uv',uvs,2],['surface',types,1]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,size));
    g.setIndex(idx);scene.add(new T.Mesh(g,mat));
    points=[];colors=[];uvs=[];types=[];idx=[];
  }
  function quad(a,b,c,d,col,k=0,scale=1){
    const i=points.length/3;
    const r=(col>>16)*scale/255,g=(col>>8&255)*scale/255,bl=(col&255)*scale/255;
    const side=abs(a[0]-b[0])<abs(a[2]-b[2]);
    for(const v of [a,b,c,d]){
      points.push(v[0],v[1],v[2]);colors.push(r,g,bl);
      types.push(k);
      if(v.length>3)uvs.push(v[3],v[4]);
      else if(k===2||(a[1]===b[1]&&b[1]===c[1]))uvs.push(v[0],v[2]);
      else uvs.push(v[side?2:0],v[1]);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function box(x,y,z,w,h,d,col,k=0,f=1){
    const l=x-w/2,r=x+w/2,u=y+h/2,b=y-h/2,n=z-d/2,s=z+d/2;
    const a=[l,b,n],B=[r,b,n],c=[r,b,s],D=[l,b,s],e=[l,u,n],F=[r,u,n],g=[r,u,s],J=[l,u,s];
    quad(D,c,g,J,col,k,f);
    quad(a,B,F,e,col,k,.87*f);
    quad(B,c,g,F,col,k,.73*f);
    quad(a,D,J,e,col,k,.91*f);
    quad(e,F,g,J,col,k,1.075*f);
    if(b>0)quad(a,B,c,D,col,k,.5*f);
  }
  // A folded cross section avoids a cylinder's triangle cost on thin trim.
  function bar(a,b,r,col,k=0){
    const f=(q,x,y,z)=>[q[0]+x,q[1]+y,q[2]+z];
    const dx=b[0]-a[0],dz=b[2]-a[2],norm=hypot(dx,dz);
    const x=norm?r*dz/norm:r,z=norm?-r*dx/norm:0;
    quad(f(a,x,0,z),f(b,x,0,z),f(b,-x,0,-z),f(a,-x,0,-z),col,k);
    const h=norm?r:0,D=norm?0:r;
    quad(f(a,0,h,D),f(b,0,h,D),f(b,0,-h,-D),f(a,0,-h,-D),col,k,.95);
  }
  function lathe(x,y,z,profile,col,k,n=10,litSide=true){
    for(let i=0;i<n;i++){
      const f=i/n,a=f*TAU,b=(i+1)*TAU/n;
      const p=([r,h,v],angle,uv)=>[x+r*cos(angle),y+h,z+r*sin(angle),uv,v??h];
      for(let j=1;j<profile.length;j++){
        const h=profile[j-1],v=profile[j];
        quad(p(h,a,f),p(h,b,(i+1)/n),p(v,b,(i+1)/n),p(v,a,f),col,k,litSide?.77+.23*sin(a+.53):1);
      }
    }
  }
  const simple=(x,y,z,rad,h,c,n=8)=>lathe(x,y,z,[[rad,0],[rad,h]],c,0,n);
  function light(x,y,z,size,alpha=.47){lights.push([x,y,z,size,alpha])}
  function lantern(x,y,z,r=.38,tappable=false,detail=true){
    const p=detail?[[.46,-1.01,0],[.84,-.73,.155],[1,-.24,.37],[1,.27,.65],[.8,.79,.91],[.44,1.01,1]]:
       [[.47,-1,0],[1,-.53,.24],[1,.53,.76],[.47,1,1]];
    lathe(x,y,z,p.map(([a,b,t])=>[a*r,b*r,t]),0xfff2e6,4,detail?12:8,false);
    for(const d of sides)box(x,y+d*r,z,r*.87,r*.18,r*.87,bronze);
    bar([x,y-r,z],[x,y-1.74*r,z],r*.067,amber,7);
    if(detail){
      for(let i=-1;i<=1;i++)bar([x+i*r*.07,y-1.46*r,z],[x+i*r*.135,y-r*2.33,z],r*.043,i?red:gold);
      for(let j=0;j<8;j++){
        const a=j*PI/4;
        const px=x+cos(a)*1.012*r,pz=z+sin(a)*1.012*r;
        bar([px,y-.01*r,pz],[px,y+.29*r,pz],.009,lit,7);
      }
    }
    light(x,y,z,r*8,.49);
    if(tappable)targets.push(new T.Sphere(new T.Vector3(x,y,z),r*1.43));
  }
  function pier(x,base,z,h,rad=.12){
    box(x,base+.11,z,rad*3.8,.22,rad*3.8,step);
    box(x,base+.23,z,rad*3.35,.08,rad*3.35,0x86817d);
    simple(x,base+.27,z,rad,h-.27,red);
    for(const y of [.33,h-.11])box(x,base+y,z,rad*2.15,.078,rad*2.15,gold);
  }
  function post(x,base,z,dir,col=red){
    const h=base+3.49;
    box(x,base+.26,z,.32,.52,.32,step,1);
    box(x,base+1.97,z,.115,3.14,.115,col,6);
    box(x+dir*.29,h,z,.97,.106,.117,col,6);
    box(x+dir*.75,h,z,.067,.117,.123,gold);
    box(x,h+.14,z,.17,.14,.17,gold);
    bar([x,h-.5,z],[x+.56*dir,h,z],.035,bronze);
    bar([x+.575*dir,h,z],[x+.575*dir,h-.18,z],.018,gold);
    lantern(x+.575*dir,h-.59,z,.421,base>6);
    light(x+.56*dir,h-.66,z+.36,2.25,.25);
  }
  // Four separate, matched roof slopes: swept corners, lime of the ridges,
  // double rafter end, gold drip edge and small pottery terminal figures.
  function roof(z,y,w,d,tw,td,rise,lift,fine=true){
    function profile(s,t,i,j){
      const X=i?s:i===0?j:s,Z=i?j:s;
      const overlap=Math.pow(abs(X*Z),4.4);
      const eave=lift*overlap*(1.-t*.72);
      return [X*mix(w,tw,t),y+rise*(.29*t+.71*t*t)+eave,z+Z*mix(d,td,t),s*(i?w:d),t*rise*1.6];
    }
    for(const i of [1,0])for(const j of sides){
      const n=fine?(i?46:22):12,m=fine?6:2;
      const point=(s,t)=>profile(s,t,i,j),down=(p,delta)=>[p[0],p[1]-delta,p[2]];
      for(let k=0;k<n;k++){
        const s=-1+2*k/n,b=s+2/n;
        for(let l=0;l<m;l++){
          const a=l/m,t=(l+1)/m;
          quad(point(s,a),point(b,a),point(b,t),point(s,t),i?0x425260:slate,5,1.07-.21*a);
        }
        const A=point(s,0),B=point(b,0);
        quad(A,B,down(B,.23),down(A,.23),red);
        bar(down(A,.04),down(B,.04),fine?.063:.042,lit,7);
        bar(down(A,.204),down(B,.204),.033,gold,7);
        quad(down(A,.225),down(B,.225),[0,y-.19,z],[0,y-.19,z],0x442323);
        if(fine){
          const C=point(s,.27);
          bar(down(A,.24),down(C,.47),.025,bronze);
          if(k%4===0)light(A[0],A[1]+.04,A[2],1.55,.18);
        }
      }
    }
    for(const j of sides)for(const b of sides){
      const ridge=t=>profile(b,t,1,j),above=(p,h)=>[p[0],p[1]+h,p[2]];
      for(let k=0;k<10;k++){
        const a=ridge(k/10),l=ridge((k+1)/10);
        bar(above(a,.098),above(l,.098),.12,0x986335);
        bar(above(a,.219),above(l,.219),.032,gold,7);
        if(fine&&k<4){
          box(a[0],a[1]+.33,a[2],.12,.21,.14,bronze);
          box(a[0]+.06*b,a[1]+.46,a[2]+.035*j,.145,.092,.12,gold);
        }
      }
      const ex=ridge(0);
      bar(above(ex,.165),[ex[0]+b*.137,ex[1]+.693,ex[2]+j*.14],.073,bronze);
      light(ex[0],ex[1]+.18,ex[2],1.7,.26);
    }
    if(td<.05){
      box(0,y+rise+.18,z,tw*2+.23,.39,.34,0x734434);
      box(0,y+rise+.409,z,tw*2+.49,.078,.43,gold,7);
      for(const j of sides){
        const x=j*tw;
        for(let k=0;k<4;k++){
          const f=k*.16;
          box(x+j*1.8*f,y+rise+.31+.79*f,z,.59-f*.6,.56,.45-f*.37,0x8f5933);
          box(x+j*1.8*f,y+rise+.59+.76*f,z,.48-f*.45,.067,.35,gold,7);
        }
        bar([x+j*.31,y+rise+.61,z],[x-j*.48,y+rise+1.31,z],.076,bronze);
      }
    }
  }
  function tower(z,scale,levels=2){
    let y=H+.21;
    const width=8.86*scale,depth=3.16*scale;
    // Flush paving joins both wings over the vault. A lantern gallery,
    // not a solid model with collision disabled, connects east and west.
    box(0,H+.001,z,22,.062,7.62,0x4c4750,2);
    for(const dir of sides){
      box(0,H+.151,z+dir*(depth-.17),width*2+.3,.246,.39,0x665342);
      box(0,H+.043,z+dir*(depth-.43),width*2,.018,.066,gold,7);
    }
    for(let level=0;level<levels;level++){
      const g=level===levels-1;
      const w=width-1.27*level,d=depth-.48*level,h=(g?2.77:3.12)*scale;
      if(level===0){
        box(0,y+h-.08,z,2*w,.16,2*d,dark);
        for(const x of [-w*.7,0,w*.7]){
          box(x,y+h-.23,z,.18,.2,2*d,red,6);
          for(const dir of sides){
            const zz=z+dir*(d-.73);
            bar([x,y+h-.31,zz],[x,y+h-.55,zz],.024,bronze);
            lantern(x,y+h-.79,zz,.24,false,false);
          }
        }
      }else box(0,y+h*.49,z,w*2-.71,h*.98,d*2-.69,dark);
      const bays=level===0?9:7;
      for(const dir of sides){
        const zz=z+dir*d;
        const space=2*w/bays;
        for(let i=0;i<=bays;i++){
          const x=-w+space*i;
          pier(x,y,zz,h,.151*scale);
          if(i<bays){
            const Q=x+space-.13,l=x+.13,m=(l+Q)*.5;
            const tx=zz-dir*.189;
            quad([l,y+.63,tx,0,0],[Q,y+.63,tx,1,0],[Q,y+h-.55,tx,1,1],[l,y+h-.55,tx,0,1],
              (i+level)%4?0xff9a44:0xe67031,3);
            box(m,y+.361,tx,space-.14,.604,.15,0x842c22,6);
            box(m,y+.69,zz,space-.17,.077,.13,bronze);
            box(m,y+h-.484,zz,space-.19,.094,.188,teal);
            if(!g&&i%2===0){
              bar([m,y+h,zz+dir*.65],[m,y+h-.4,zz+dir*.65],.018,gold);
              lantern(m,y+h-.83,zz+dir*.65,.36,false,false);
            }
          }
          // Bracket sets are assembled as stacked cantilevers.
          box(x,y+h-.178,zz,.36,.24,.59,red);
          box(x,y+h+.029,zz+dir*.27,.63,.154,1.08,teal);
          box(x,y+h+.212,zz+dir*.53,.88,.147,1.42,0xb4542f);
          box(x,y+h+.397,zz+dir*.61,.42,.204,1.77,teal);
          for(const e of sides)
            bar([x,y+h-.07,zz+dir*.79],[x+e*.52,y+h+.278,zz+dir*1.28],.054,0xcc7336);
          light(x,y+.48,zz+dir*.18,2.2,.33);
        }
        box(0,y+h-.29,zz,w*2+.26,.28,.28,red);
        box(0,y+h+.15,zz+dir*.81,w*2+.72,.163,.16,bronze);
        box(0,y+h+.39,zz+dir*1.41,w*2+1.43,.16,.213,0x853f31);
        const mid=dir*(w-.146);
        if(level===0){
          box(mid,y+h-.28,z,.29,.48,d*2,teal);
          box(mid,y+h-.54,z,.32,.05,d*2,gold,7);
          continue;
        }
        for(let i=0;i<3;i++){
          const m=z-d+d*2*i/3,b=m+d*2/3;
          quad([mid,y+.67,m,0,0],[mid,y+.67,b,1,0],[mid,y+h-.53,b,1,1],[mid,y+h-.53,m,0,1],0xea7c31,3);
          if(i>0)pier(dir*w,y,m,h,.13);
        }
        box(mid,y+.37,z,.145,.67,d*2,red);
        box(mid,y+h-.28,z,.19,.48,d*2,teal);
      }
      const roofY=y+h+.59;
      roof(z,roofY,w+2.04,d+1.94,g?w-2.18:w-1.24,g?.006:d-.45,g?3.14*scale:1.11,g?.94:.75);
      y=roofY+1.096;
    }
    flush();
  }

  const plaque=texture(768,192,(ctx,w,h)=>{
    ctx.fillStyle='#2c1a19';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#d19143';ctx.lineWidth=5;ctx.strokeRect(10,10,w-20,h-20);
    ctx.strokeStyle='#975e31';ctx.lineWidth=2;ctx.strokeRect(19,19,w-38,h-38);
    ctx.fillStyle='#ffd491';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 126px "Noto Serif CJK SC","Songti SC","SimSun",serif';
    [...'門寧永'].forEach((s,i)=>ctx.fillText(s,w*(.25+i*.25),h*.5));
  });
  plaque.colorSpace=T.SRGBColorSpace;
  plaque.anisotropy=8;
  // The gold writing is a small, oblique in-world decal. Keep trilinear
  // filtering for motion, but favor a slightly finer mip on this plaque only.
  const plaqueMaterial=new T.MeshBasicMaterial({map:plaque,toneMapped:false});
  plaqueMaterial.onBeforeCompile=shader=>{
    const chunk=T.ShaderChunk.map_fragment;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      chunk.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, -0.55 )'));
  };
  function nameboard(z,y,w){
    box(0,y,z,w+.146,w/4+.19,.114,0x946235);
    const g=new T.PlaneGeometry(w,w/4),m=new T.Mesh(g,plaqueMaterial);
    m.position.set(0,y,z+.058);scene.add(m);
  }
  function arch(z){
    const R=2.6,L=2.71,D=4;
    // South and north wall faces wrap continuously through an actual arch.
    for(const e of sides){
      box(e*17.3,H/2,z,29.4,H,8,stone,1);
      box(e*17.3,H-.205,z,29.4,.268,8.29,step,1);
      box(e*17.3,H-.035,z,29.4,.102,8.14,0x655244);
    }
    for(let i=0;i<36;i++){
      const p=(t,m,d)=>[m*Math.cos(t*PI/36),L+m*Math.sin(t*PI/36),z+d];
      const a=p(i,R,D),b=p(i+1,R,D),c=p(i+1,R,-D),d=p(i,R,-D);
      quad(a,b,c,d,0x29313d,1);
      for(const side of sides){
        const A=p(i,R,side*D),B=p(i+1,R,side*D);
        quad(A,B,[B[0],H,z+D*side],[A[0],H,z+D*side],stone,1);
        const C=p(i+.02,R+.56,side*4.023),E=p(i+.98,R+.56,side*4.023);
        quad(p(i+.02,R,side*4.023),p(i+.98,R,side*4.023),E,C,step,1,rand(.91,1.22));
        bar(p(i,R+.58,side*4.044),p(i+1,R+.58,side*4.044),.061,gold,7);
      }
      for(const line of [-3.62,-1.7,1.7,3.62]){
        bar(p(i,R-.054,line),p(i+1,R-.054,line),.1,bronze);
        bar(p(i,R-.152,line),p(i+1,R-.152,line),.031,lit,7);
      }
    }
    for(const e of sides){
      for(const d of sides){
        box(e*(R+.284),L/2,z+d*4.027,.566,L,.086,step,1);
        box(e*(R+.576),L/2,z+d*4.087,.087,L,.061,gold,7);
        box(e*2.97,L-.038,z+4.125,.87,.14,.24,0xb57743);
        for(let k=0;k<5;k++){
          const x=e*(5.5+k*5.5);
          light(x,.92,z+d*4.19,4.31,.38);
          light(x,H-.25,z+d*4.19,2.04,.224);
        }
        box(e*17.3,H-.32,z+d*4.179,29.4,.053,.051,0xd57834,7);
      }
      for(const line of [-3.62,-1.7,1.7,3.62])
        box(e*(R-.04),L/2,z+line,.154,L,.18,bronze);
      for(const j of [-2.5,0,2.5])lantern(e*2.37,2.89,z+j,.31,false,false);
      // Open vermilion doors on either side of the archway.
      box(e*2.473,1.75,z,.149,3.5,3.02,0x732722,6);
      for(const y of [.17,1.15,2.4,3.31])box(e*2.38,y,z,.051,.116,3.147,0x5e3729);
      for(let i=0;i<7;i++)for(let j=0;j<6;j++)box(e*2.36,.41+i*.433,z-1.23+j*.489,.08,.068,.058,0xe39e43);
    }
    box(0,H-.21,z,5.22,.242,8.29,step,1);
    nameboard(z+4.167,6.48,3.78);
    for(const s of sides)for(const d of sides){
      const x=4.72*s;
      bar([x,H-.32,z+d*4.36],[x,5.46,z+d*4.36],.035,bronze);
      lantern(x,5.45,z+d*4.48,.69);
      light(x,5.32,z+d*5.03,3.65,.36);
    }
    flush();
  }
  function parapet(x,z,dx,dz,n,height=H){
    const a=abs(dx),b=abs(dz);
    box(x,height+.338,z,a+.45,.69,b+.45,stone,1);
    box(x,height+.658,z,a+.53,.09,b+.53,step);
    box(x,height+.044,z,a+.69,.075,b+.69,0xce732e,7);
    const w=hypot(dx,dz)/n*.57;
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5,s=x+dx*t,q=z+dz*t;
      box(s,height+.91,q,a?w:.48,.498,b?w:.48,stone,1);
      box(s,height+1.178,q,a?w+.06:.553,.087,b?w+.06:.553,0x686270);
    }
  }
  arch(0);arch(-34);
  tower(0,1);tower(-34,1.16);
  // Walkable interval of the wall with stairs inside the barbican.
  for(const s of sides){
    box(s*61,H/2,0,58,H,8,stone,1);
    box(s*61,H-.17,0,58,.155,8.32,0x655244);
    box(s*61,H-.346,4.128,58,.086,.09,0xb56434,7);
    box(s*57,H/2,-34,50,H,8,stone,1);
    for(const z of [0,-34]){
      box(s*46.5,H+.012,z,71,.04,7.62,0x4c4750,2);
      const inward=z===0?-1:1;
      parapet(s*45.3,z-inward*3.765,72.6,0,46);
      // Leave real openings at the junctions, including the north landing.
      if(z===0)parapet(s*13.5,-3.765,9,0,6);
      else parapet(s*11.75,-30.235,4.5,0,3);
      parapet(s*52.8,z+inward*3.765,57.6,0,35);
      // The cap has a 0.277 m lip. Keep its inner face outside the camera
      // reserve even when looking parallel to it at an extreme corner.
      parapet(s*81.78,z,0,7.53,5);
    }
    for(let i=0;i<12;i++){
      const x=s*(13+i*6);
      post(x,H+.03,3.283,-s);
      if(i!==1){
        post(x,H+.03,-3.28,s);
        post(x,H+.03,-30.63,s);
      }
    }
    box(s*21,H/2,-17,6,H,26.12,stone,1);
    box(s*21,H+.012,-17,6,.04,26.46,0x4c4750,2);
    parapet(s*23.74,-17,0,26,18);
    parapet(s*18.18,-13.7,0,19.1,12);
    for(let i=0;i<4;i++)post(s*23.22,H+.03,-7-i*6,-s);
    const top=24,low=6.4,run=top-low,n=46;
    for(let i=0;i<n;i++){
      const t=i/n,h=H*(i+1)/n,z=-low-run*(i+.5)/n;
      box(s*16,h*.5,z,3.98,h,run/n,0x5c5560,1);
      box(s*16,h-.026,z+.01,4.07,.057,run/n+.026,0x686572);
      if(i%5===0){
        box(s*14.26,h+.485,z,.185,.945,.182,0x4f4350);
        box(s*14.26,h+.975,z,.223,.12,.23,gold,7);
        light(s*14.26,h+1.09,z,1.187,.42);
      }
    }
    box(s*16,H/2,-27,4,H,6,stone,1);
    bar([s*14.26,1.23,-low],[s*14.26,H+1.23,-top],.065,bronze);
    bar([s*14.26,.62,-low],[s*14.26,H+.62,-top],.035,gold,7);
    // Align the landing parapet with the outer edge of the top tread.
    parapet(s*14.02,-27,0,6,4);
    for(const p of [11.85,13.34]){
      for(let j=0;j<4;j++){
        const z=-8.96-j*6;
        box(s*p,.28,z,.51,.55,.51,bronze);
        box(s*p,.592,z,.42,.267,.42,lit,7);
        box(s*p,.764,z,.57,.097,.57,dark);
        light(s*p,.673,z+.224,1.82,.42);
      }
    }
    flush();
  }
  // Enclosing paving, collar, walkway and ashlar banks.
  box(0,-.194,-26,179,.39,64,0x56505b,2);
  // The second vault opens to a small paved terrace, not an empty drop.
  parapet(0,-45,18.8,0,13,0);
  for(const s of sides)parapet(s*9.4,-41.5,0,7,5,0);
  box(0,-.766,5.94,179,1.533,.22,step,1);
  box(0,-.24,56,178,.48,44,0x414551,2);
  box(0,-.741,34,178,1.49,.18,stone,1);
  box(0,-.087,20,6.55,.18,28.21,0x80614e,2);
  for(const i of sides){
    box(i*3.218,-.251,20,.243,.44,28.03,bronze,6);
    for(let j=0;j<15;j++){
      const z=6+j*2,x=i*3.165;
      box(x,.575,z,.165,1.16,.172,bronze);
      box(x,1.165,z,.202,.1,.211,0xb07b45);
      if(j%3===0)post(x,0,z,-i,0x742c24);
      if(j%2===0){
        box(x,-.84,z,.35,1.73,.38,dark,6);
        box(x,-.326,z,.65,.306,.59,red,6);
      }
    }
    for(const y of [.171,.644,.999])box(i*3.14,y,20,.131,.124,28,0x603728,6);
    for(let j=0;j<56;j++)box(i*3.14,.399,6.25+j*.5,.066,.48,.073,0x73322a);
    for(let j=0;j<12;j++){
      const x=i*(5.49+j*5.49);
      box(x,.145,5.74,.673,.31,.429,dark);
      box(x,.321,5.74,.479,.027,.284,lit,7);
      light(x,.4,5.74,3.1,.54);
    }
    for(let j=0;j<20;j++){
      const x=i*(4.2+j*3.56);
      box(x,.443,34.24,.195,.91,.2,stone);
      box(x,.95,34.24,.276,.153,.255,step);
      if(j%4===0)post(x,.07,35.9,i);
    }
    for(const y of [.245,.731])box(i*38.2,y,34.24,68.4,.104,.135,bronze);
  }
  flush();
  // Both ends of the lantern court are visible through the same vaulted gates.
  for(const [z,peak] of [[-8,7.1],[-18,8.12],[-27.7,7.78]]){
    const t=i=>[i,peak-.97*(1-(i/16)**2),z];
    for(let j=-16;j<16;j++)bar(t(j),t(j+1),.017,bronze);
    for(let j=-14;j<=14;j+=2){
      const [x,y]=t(j);
      bar([x,y,z],[x,y-.34,z],.012,gold);
      lantern(x,y-.67,z,j%4?.29:.435,false,false);
    }
  }
  // Small lotus cups and points of fire on the water, never copies of photos.
  for(let i=0;i<67;i++){
    const x=(rnd()<.5?-1:1)*rand(4.27,53),z=rand(6.8,32.6),r=rand(.09,.253);
    lathe(x,-1.24,z,[[r*.43,0],[r,r*.53]],0xe46b39,7,6);
    light(x,-1.06,z,r*6,.49);
    bar([x,-1.2,z],[x,-1.2+r*.93,z],r*.16,0xffdd97,7);
  }
  flush();halos(lights);moat();

  // Hundreds of small floating lights lift out of the moat when the visitor
  // touches a wall lamp. Their trajectories are anchored in world-space and
  // consequently show up in the same virtual reflection as the architecture.
  const veil=new T.InstancedBufferGeometry();
  veil.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  veil.setIndex([0,1,2,0,2,3]);
  const origins=[],motions=[];
  for(let i=0;i<192;i++){
    origins.push(rand(-32,27),rand(-5,3),rand(4.65,23.2),rand(.32,1.19));
    motions.push(rand(.47,3.61),rand(2.27,5.5),rand(0,TAU),rand(.54,1.26));
  }
  // A first wave rises just beyond the parapet. The deeper lights leave
  // the water later, so even a visitor on the wall sees the flock before
  // the red courier parts from it (most of the moat is below eye level).
  for(let i=0;i<23;i++){
    const j=i*4;
    origins[j]=rand(1,18);origins[j+1]=rand(7.56,8.72);origins[j+2]=rand(5.4,8.4);
    motions[j]=rand(0,.66);motions[j+1]=rand(2.76,4.44);
  }
  veil.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),4));
  veil.setAttribute('motion',new T.InstancedBufferAttribute(new Float32Array(motions),4));
  veil.instanceCount=origins.length/4;
  const flying=new T.Mesh(veil,material(`
    uniform float delay,reflected;attribute vec4 origin,motion;
    varying vec2 p; varying float opacity;
    void main(){
      float t=max(0.,delay-motion.x);
      vec3 q=origin.xyz+vec3(-.43*t+sin(motion.z+t*.78),motion.y*t,.56*sin(motion.z+t));
      vec4 v=modelViewMatrix*vec4(q,1.);
      v.xy+=position.xy*origin.w*1.52;
      p=position.xy*vec2(1.,reflected>.5?-1.:1.);
      opacity=smoothstep(.0,.47,t)*smoothstep(-1.,2.,q.y)*motion.w*(1.-smoothstep(8.7,12.,t));
      gl_Position=projectionMatrix*v;
    }
  `,`
    varying vec2 p; varying float opacity;
    void main(){
      float d=length(p);
      float beam=pow(max(0.,1.-d),3.2);
      float paper=1.-smoothstep(.139,.171,max(abs(p.y)*.72,abs(p.x)*(1.-p.y)));
      float core=1.-smoothstep(.014,.094,length(p+vec2(0.,.092)));
      gl_FragColor=vec4(vec3(1.,.39,.097)*(.68*beam+.85*paper)+vec3(.59,.58,.33)*core,opacity);
    }
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
  flying.visible=false;flying.frustumCulled=false;flying.renderOrder=3;scene.add(flying);

  const flat=innerWidth>=innerHeight*.82;
  // Keep the initial follow camera clear of the plaza bollard.
  const start=flat?[16.85,35.242,PI+.46]:[15.882,38.02,PI+.394];
  const pitch=flat?.093:.142;
  const spots=[
    {label:'护城河',description:'看那道金色的灯影，护城河把一座城楼映成了两座。',x:start[0],z:start[1],heading:start[2],pitch,marker:[3.2,3,20.01]},
    {label:'瓮城',description:'门洞后，层层屋檐围住一方天。沿着两侧的石阶可以登城。',x:-4.43,z:-6.13,heading:PI-.146,pitch:flat?.232:.306,marker:[-.01,2.33,-18]},
    {label:'城墙上',description:'城头有一盏灯，正等你唤醒它。',x:36.4,z:1.773,heading:-1.553,pitch:flat?.096:.144,altitude:H,marker:[26.,10.,1.1]}
  ];
  let near=false,since=-1,rest=false;
  const {ramp,ground,canCamera,canWalk,selectLayer,followLayer}=gatePaths(H);
  const clamp01=v=>min(1,max(0,v));
  const ease=v=>{const t=clamp01(v);return t*t*(3-2*t)};
  const heard=new Set();
  const hit=new T.Vector3();
  let lastX=start[0],lastZ=start[1],strideX=lastX,strideZ=lastZ,
      mileage=0,lastStep=-Infinity,region=null,regionX=0,regionZ=0;
  function notify(kind,detail={}){
    window.dispatchEvent(new CustomEvent('lvyou:xian-journey',{detail:{kind,...detail}}));
  }
  function checkpoint(kind,via){
    if(heard.has(kind))return;
    heard.add(kind);
    notify(kind,{via,surface:kind==='bridge'?'wood':'stone'});
  }
  function reanchor(x,z){
    lastX=strideX=x;lastZ=strideZ=z;mileage=0;region=null;
  }
  function arrive(spot,index){
    selectLayer(spot);
    // A viewpoint selection is not a stride. Reset the travel anchors, not
    // the audio preference or a checkpoint already earned in this journey.
    reanchor(NaN,NaN);
    if(index<0){heard.clear();lastStep=-Infinity;}
    if(index===1)checkpoint('court','view');
    if(index===2)checkpoint('rampart','view');
  }
  const wood=(x,z)=>abs(x)<2.77&&z>6.05&&z<34.09;
  function pose(x,z,now=performance.now()){
    followLayer(x,z);
    const height=ground(x,z);
    // Separate threshold to exit so a slow move across the top tread does
    // not flicker the lamp UI as the player clears the stair.
    const next=height>=(near?H-.16:H-.01);
    if(next!==near){
      near=next;
      window.dispatchEvent(new CustomEvent('lvyou:xian-near',{detail:{near}}));
    }
    const delta=hypot(x-lastX,z-lastZ);
    if(!Number.isFinite(delta)||delta>1.14){reanchor(x,z);return;}
    lastX=x;lastZ=z;
    if(delta<.001)return;
    const onWood=wood(x,z),onStair=ramp(x,z);
    const here=height>=H-.035?'rampart':onStair&&height>.38?'climb':
      onWood&&z<31.7&&z>7?'bridge':height<.06&&z< -5.32&&z> -28.8?'court':null;
    if(region!==here){region=here;regionX=x;regionZ=z;}
    else if(here&&hypot(x-regionX,z-regionZ)>(here==='climb'?.54:.68))checkpoint(here,'walk');

    // Use both arc length and displacement, so stick wobble against a post or
    // pacing a tiny loop on one spot cannot keep generating artificial steps.
    mileage+=delta;
    const stride=onStair?1.46:onWood?1.53:1.68;
    if(mileage>=stride&&hypot(x-strideX,z-strideZ)>=stride*.75&&now-lastStep>=241){
      lastStep=now;strideX=x;strideZ=z;mileage=0;
      notify('step',{surface:onWood?'wood':'stone',via:'walk',stair:onStair});
    }
  }
  function transition(from,to,_,index){
    const fromGround=ground(from.x,from.z);
    if(index!==2||fromGround>=H-.025)return null;
    const side=from.x< -3?-1:1;
    const onAxis=abs(from.x)>14.76&&abs(from.x)<17.36&&from.z< -5.14&&from.z> -24;
    const angle=Math.atan2(sin(from.yaw-PI),cos(from.yaw-PI));
    const follow=onAxis&&abs(angle)<.72&&abs(from.pitch-.18)<.51;
    const ix=onAxis?from.x:16.08*side;
    const iz=onAxis?from.z:-5.17;
    const firstCut=.075,lastCut=.911;
    const actionStart=follow?0:firstCut,actionEnd=.895;
    let called=false;
    return {
      duration:1.96,
      label:'登上永宁门',
      // Occlude jumps only. Frames seen between the edits traverse the same
      // staircase used by keyboard and touch, rather than moving through the
      // walls or flying outside the gate. The closing cut joins the panorama.
      veil(t){
        if(!follow&&t<.173)return t<firstCut?ease(t/firstCut):1-ease((t-firstCut)/(.173-firstCut));
        return t<lastCut?ease((t-.837)/(lastCut-.837)):1-ease((t-lastCut)/(1-lastCut));
      },
      sample(t){
        if(t>=lastCut)return to;
        if(t<=0||(!follow&&t<firstCut))return from;
        const travel=ease((t-actionStart)/(actionEnd-actionStart));
        const x=mix(ix,16.28*side,travel);
        const z=mix(iz,-25.67,travel);
        const height=ground(x,z);
        const turn=ease((travel-.62)/.38),easeIn=ease(travel/.34);
        const roofward=PI+turn*1.055*side;
        const yaw=follow?mix(from.yaw,from.yaw-angle+turn*1.055*side,easeIn):roofward;
        const framing=.176+.077*sin(PI*travel)-.107*turn;
        const pitch=follow?mix(from.pitch,framing,easeIn):framing;
        if(!called&&t>=.221&&height>.39){
          called=true;
          checkpoint('climb','ride');
        }
        return {x,z,y:height+1.65,yaw,pitch};
      }
    };
  }
  const courier=makeCourier(T,scene,scene.children.filter(m=>m.isMesh&&m.material===mat));
  let camera;
  function tap(ray,{x,y}={}){
    if(courier.tap(ray))return;
    if(!near)return;
    for(const s of targets)if(ray.ray.intersectSphere(s,hit)&&ray.ray.origin.distanceToSquared(hit)<14.8**2){
      const detail=Number.isFinite(x)&&Number.isFinite(y)?{x,y}:{};
      window.dispatchEvent(new CustomEvent('lvyou:xian-tap',{detail}));break;
    }
  }
  // The paper lantern sits on the walkable south rampart, between the posts,
  // not on top of the merlon, and never adds a collision obstacle.
  const lampX=31.15,lampZ=1.40;
  window.addEventListener('lvyou:xian-ground-seek',()=>{
    courier.seek(lampX,H+.035,lampZ);
  });
  window.addEventListener('lvyou:xian-light',e=>{
    since=performance.now();rest=!!e.detail?.reduced;courier.launch(camera,rest);
  });
  function update(t,dt,reduced,cam){
    camera=cam;courier.update(cam,reduced);
    if(near&&Number.isFinite(lastX))courier.contact(lastX,lastZ);
    un.now.value=reduced?0:t;
    const age=since<0?-1:(reduced||rest?5.44:(performance.now()-since)/1000);
    un.delay.value=age;
    flying.visible=age>.4&&age<16;
  }
  return {lookout:cityLookout(T,scene,un),start,startPitch:pitch,spots,canWalk,canCamera,ground,pose,arrive,transition,tap,hover:courier.hover,update,speed:5.81};
}

