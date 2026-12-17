// A moonlit, compressed impression of the city, not a survey of Xi'an.
// The extra district is built only on first ascent: two batches, no downloads.
const ease = t => (t=Math.min(1,Math.max(0,t)), t*t*(3-2*t));
function district(T,scene){
  const layers=new T.Group();
  layers.name='长安灯市 · 登临意景';
  const position=[],pigment=[],index=[],lamps=[],energy=[];
  let seed=1250;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function quad(a,b,c,d,hex,intensity=1,power=0){
    const n=position.length/3;
    for(const p of [a,b,c,d]){
      position.push(...p);
      pigment.push((hex>>16)/255*intensity,(hex>>8&255)/255*intensity,(hex&255)/255*intensity,power);
    }
    index.push(n,n+1,n+2,n,n+2,n+3);
  }
  function tile(x,y,z,w,d,c,l=1,p=0){
    quad([x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d],c,l,p);
  }
  function box(x,y,z,w,h,d,c,l=1,p=0){
    const ring=[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];
    for(let i=0;i<4;i++){
      const [u,v]=ring[i],[a,b]=ring[(i+1)%4];
      quad([u,y,v],[a,y,b],[a,y+h,b],[u,y+h,v],c,l*[.54,.73,1,.67][i],p);
    }
    tile(x,y+h,z,w,d,c,l*1.1,p);
  }
  function glow(x,y,z,size,power=1){
    lamps.push(x,y,z);energy.push(size,power);
  }
  const tones=[0x25304a,0x38435e,0x233146,0x45475c,0x273652,0x262d41];
  // Courtyard silhouettes, paired roof planes, and unevenly lit side windows.
  function house(x,z,w,d,h,run){
    const tint=tones[Math.floor(rnd()*tones.length)], rise=.65+rnd()*1.18;
    box(x,0,z,w,h,d,0x353043,.78+rnd()*.57);
    const a=x-w-.36,b=x+w+.36,u=z-d-.37,v=z+d+.37;
    const left=[a+.52,h+rise,z],right=[b-.52,h+rise,z];
    quad([a,h,u],[b,h,u],right,left,tint,1.16);
    quad([a,h,v],[b,h,v],right,left,tint,.97);
    quad([a,h,u],[a,h,v],left,left,tint,.94);
    quad([b,h,u],[b,h,v],right,right,tint,.72);
    tile(x,h+rise+.025,z,w-.07,.069,0x686379);
    if(rnd()>.26){
      const hot=.64+rnd()*.66;
      const row=z+d+.08;
      if(rnd()<.58)quad([a,h-.19,row],[b,h-.19,row],[b,h-.024,row],[a,h-.024,row],0xffae6a,.8,1);
      for(let i=0;i<4;i++){
        if(rnd()<.24)continue;
        const o=x+w*(i-1.55)*.45;
        quad([o-.38,h*.58,z+d+.035],[o+.38,h*.58,z+d+.035],[o+.38,h-.46,z+d+.035],[o-.38,h-.46,z+d+.035],0xffad61,hot,1);
      }
      glow(x,h*.7,z+d+.42,6.7*hot,.72);
      glow(a+.59,h-.38,v,3.29,1.09);
      glow(b-.57,h-.38,v,3.19,1.11);
    }
    if(run){
      const e=x-Math.sign(x)*(w+.04);
      quad([e,.63,z-d+.45],[e,.63,z+d-.45],[e,h-.55,z+d-.45],[e,h-.55,z-d+.45],0xee9a51,.8,1);
      glow(e,h*.4,z,8.1,.82);
    }
  }
  function pavilion(x,z,base,r,levels,pagoda=false){
    const colors=[0x344366,0x555575,0x4e4c62];
    box(x,0,z,r*.84,base,r*.84,0x4a4350);
    for(const s of [-1,1]){
      box(x+s*r*.51,0,z+r*.85,.48,base,.57,0x413343);
      glow(x+s*r*.54,.61,z+r*.87,10,1);
      glow(x+s*r*.86,.88,z+r*.82,8,.94);
    }
    box(x,0,z+r*.845,1.52,base*.67,.11,0x181725);
    box(x,base,z,r*.91,.24,r*.91,0xffad60,1,.36);
    let y=base+.27;
    for(let k=0;k<levels;k++){
      const w=r*(1-k/(levels+1)*(pagoda?.65:.48)),h=pagoda?2.7:3.32;
      box(x,y,z,w*.71,h,w*.71,0xb4552b);
      for(const s of [-1,1]){
        box(x,y+h*.48,z+s*w*.72,w*.62,h*.38,.025,0xffbd69,1,.45);
        box(x+s*w*.72,y+h*.48,z,.025,h*.38,w*.62,0xffa75d,1,.45);
        for(let j=-3;j<=3;j++){
          const off=j*w*.218;
          box(x+off,y,z+s*w*.75,.116,h,.116,0x681f19);
          box(x+s*w*.75,y,z+off,.116,h,.116,0x681f19);
        }
      }
      for(let j=-2;j<=2;j++){
        for(const sign of [-1,1]){
          const a=x+j*w*.26;
          glow(a,y+1.2,z+sign*w*.75,4.76,.58);
          box(a,y+.64,z+sign*w*.747,w*.072,1.56,.06,0xffd789,1.31,.8);
        }
      }
      y+=h;
      const top=k===levels-1,cap=top?.04:w*.54,rise=top?(pagoda?2.8:4.9):1.53;
      for(let side=0;side<4;side++){
        const turn=(a,y1,b)=>[x+[a,-b,-a,b][side],y1,z+[b,a,-b,-a][side]];
        const eave=(q,t)=>turn(q*(w*(1-t)+cap*t),y+rise*(.27*t+.73*t*t)+(.45+.11*w)*q**6*(1-t),w*(1-t)+cap*t);
        for(let i=-6;i<6;i++){
          const l=i/6,b=(i+1)/6;
          for(let step=0;step<3;step++){
            const t=step/3;
            quad(eave(l,t),eave(b,t),eave(b,t+1/3),eave(l,t+1/3),colors[step],1+.14*side);
          }
          const L=eave(l,0),R=eave(b,0),down=p=>[p[0],p[1]-.23,p[2]];
          quad(L,R,down(R),down(L),0xffc377,1.21,.3);
        }
        const corner=eave(-1,0);
        glow(...corner,7,.9);
        for(let j=0;j<5;j++){
          const a=eave(-1,j/5),b=eave(-1,(j+1)/5);
          quad(a,b,[b[0]+.17,b[1]+.08,b[2]],[a[0]+.17,a[1]+.08,a[2]],0xffae52);
        }
      }
      y+=rise;
    }
    box(x,y,z,.17,1.2,.17,0xffcc77);glow(x,y+1.2,z,8,.95);
  }
  // Main street continues the axis through the north door. Figure and wall
  // stay at their real coordinates: no movement, collision, or stamp here.
  for(let j=-16;j<17;j++)for(let i=0;i<14;i++)
    tile(j*22,-.16,-11-i*22,11,11,0x191f32);
  for(const s of [-1,1]){
    // The old wall is a short walkable fragment. Beyond its ends the
    // silhouettes and pinpoints continue towards the two vanishing points.
    for(const z of [0,-34]){
      for(let i=0;i<9;i++){
        const x=s*((z===0?100:92)+i*20);
        box(x,0,z,10,7.44,3.99,0x61505b);
        box(x,7.44,z+3.76,10,.65,.22,0x54485a);
        tile(x,7.52,z+4.02,10,.08,0xff923a,.52,.64);
        for(let j=0;j<12;j++){
          const a=x+(j-5.5)*20/12;
          box(a,8.09,z+3.76,.46,.52,.25,0x524956);
          if(j%3===1){
            glow(a,8.3,z+3.99,4.9,.84);
            glow(a,1.1,z+4.15,8.7,.42);
          }
        }
      }
    }
    // Carry the outer bank under the distant water at the wide orbit ends.
    // These silhouettes aren't present in the interactive ground scene.
    for(let i=0;i<9;i++){
      const x=s*(99+i*20);
      tile(x,-.035,55,10,20.92,0x394358);
      box(x,-1.5,34,10,1.465,.118,0x4b4655);
      tile(x,-.026,35,10,.31,0x594952);
      for(let j=-1;j<=1;j++){
        const a=x+j*5.75;
        box(a,-.035,35.39,.19,.62,.19,0x3e3445);
        glow(a,.58,35.1,5.1,.53);
      }
    }
    // The inner lanes and their trees are behind the rampart, clear of
    // the stairs; do not fill in the real walkable barbican.
    for(let i=0;i<22;i++){
      const x=s*(30+i*8.3);
      for(const z of [-11,-21]){
        house(x,z,2.3+rnd()*.94,2.86,2.8+rnd()*1.84,false);
        for(const sign of [-1,1]){
          const tx=x+sign*3.67,th=rnd()*2.19+2;
          box(tx,0,z,.24,th,.24,0x3e3031);
          box(tx,th-.94,z,.97,1.43,.95,0x223b41);
          box(tx,th+.47,z,.61,.67,.56,0x32494e);
        }
      }
    }
  }
  for(let i=0;i<11;i++){
    const z=-55-i*20;
    tile(0,.022,z,255,1.72,0x493c43);
    for(const s of [-1,1]){
      for(let j=0;j<12;j++){
        const x=s*(20+20*j);
        if(!(i===3&&j===0)&&!(i===5&&j===2)&&!(i===2&&j===2)&&!(i===7&&j===1)){
          const h=1.9+rnd()*3.18;
          for(let k=0;k<2;k++)for(let row=0;row<2;row++){
            const tx=x+(k-.5)*8.7,tz=z+(row-.5)*7.58;
            house(tx,tz,2.14+rnd()*1.62,1.68+rnd()*1.18,h*(.76+.33*rnd()),j===0&&k===(s<0?1:0));
          }
        }
        const lane=x+s*10;
        tile(lane,.027,z,1.45,10,0x473e49);
        for(let m=0;m<4;m++){
          const a=x+5*m-7.5,b=z+9;
          glow(a,.78,b,3.4+rnd()*2.41,.8);
          if(m%2===0)glow(lane,1.06,z+m*5-6,3.2+rnd()*3.3,.94);
        }
      }
    }
  }
  for(let i=0;i<22;i++)
    tile(0,.052,-51-i*10,10,5,0x373340);
  for(const s of [-1,1]){
    tile(s*6.9,.066,-158,.9,112,0x654633);
    for(let i=0;i<110;i++){
      const z=-46.65-i*2;
      glow(s*6.8,1.81,z,6.4,1);
      tile(s*6.8,.081,z,.53,.56,0xff843c,.78,.85);
      box(s*6.8,1.51,z,.16,.46,.16,0xffbd69,1,.67);
      if(i%3===0)glow(s*2,.4,z,.77+rnd()*1.55,.84);
    }
  }
  pavilion(0,-115,5.12,10.4,3);
  pavilion(-47,-96,1.84,4.58,5,true);
  pavilion(51,-154,2.6,5.79,4,true);
  pavilion(49,-95,1.57,7.3,2);
  pavilion(34,-197,3.44,7.6,2);
  pavilion(-49,-154,2.55,8.03,2);
  pavilion(-30,-195,1.57,6,3);
  for(const s of [-1,1])for(let i=0;i<50;i++){
    const x=s*(6+rnd()*189),z=-255-rnd()*19;
    const width=1.34+rnd()*3.42;
    box(x,0,z,width,rnd()*11+1,width,0x3c4561);
  }

  const uniforms={light:{value:.62}};
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('tone',new T.Float32BufferAttribute(pigment,4));
  geometry.setIndex(index);
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,toneMapped:false,
    vertexShader:`
      attribute vec4 tone;
      uniform float light;
      varying vec3 rgb;
      void main(){
        float r=length(position-cameraPosition);
        float haze=smoothstep(85.,345.,r);
        float pulse=smoothstep(.0,1.,light*1.66+.14-(abs(position.z)+abs(position.x)*.27)/310.);
        vec3 shade=tone.rgb*mix(1.,.53+.71*pulse,tone.a);
        vec3 fog=mix(vec3(.21,.244,.364),vec3(.235,.266,.394),haze);
        rgb=mix(shade,fog,haze*(.96-.38*tone.a));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:'varying vec3 rgb; void main(){gl_FragColor=vec4(rgb,1.);}'
  });
  layers.add(new T.Mesh(geometry,mat));
  const lights=new T.BufferGeometry();
  lights.setAttribute('position',new T.Float32BufferAttribute(lamps,3));
  lights.setAttribute('energy',new T.Float32BufferAttribute(energy,2));
  const fire=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      attribute vec2 energy;
      uniform float light;
      varying float power;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        float r=length(v.xyz);
        float pulse=smoothstep(.0,1.,light*1.66+.14-(abs(position.z)+abs(position.x)*.27)/310.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(energy.x*497./r,2.,56.);
        power=energy.y*(.57+.76*pulse)*(1.-smoothstep(109.,352.,r));
      }`,
    fragmentShader:`
      varying float power;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float flare=pow(max(.0,1.-d),3.1);
        float core=1.-smoothstep(.036,.093,d);
        gl_FragColor=vec4(vec3(1.,.418,.112)*(flare+core*.56),power);
      }`
  });
  const sparks=new T.Points(lights,fire);
  sparks.renderOrder=4;
  layers.add(sparks);scene.add(layers);
  return layers;
}

// Stay on the south side of Yongning Gate: beyond this arc, the camera
// would expose the unbuilt outskirts rather than more of the walled city.
const RAD=Math.PI/180,ARC=58*RAD,TILT_MIN=-20*RAD,TILT_MAX=-6*RAD;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
const wideView=[32.4,30.8,34,-5.5,13.5,-46];
const tallView=[14.5,29.7,44,-13.8,12.25,-50];

export function cityLookout(T,scene,un){
  let active=false,exiting=false,city,started=0,lastRender=0,rise=0,drag=null;
  let az=0,tilt=0,toAz=0,toTilt=0,profile;
  let trigger,controls,curtain,clearWalk,surface,left,right,reset,back;
  const original=un.lunarDir.value.clone(),eye=new T.Vector3();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const body=document.body;
  function syncControls(){
    left.setAttribute('aria-disabled',String(profile.bearing+toAz>=ARC-.001));
    right.setAttribute('aria-disabled',String(profile.bearing+toAz<=-ARC+.001));
  }
  function setAim(a,p){
    if(!profile)return;
    toAz=clamp(a,-ARC-profile.bearing,ARC-profile.bearing);
    toTilt=clamp(p,TILT_MIN-profile.pitch,TILT_MAX-profile.pitch);
    syncControls();
  }
  function lens(aspect){
    if(profile?.aspect===aspect)return;
    const narrow=ease((.94-aspect)/.39);
    const [x,y,z,tx,ty,tz]=wideView.map((v,i)=>mix(v,tallView[i],narrow));
    const bearing=Math.atan2(x,z+15),radius=Math.hypot(x,z+15);
    const heading=Math.atan2(x-tx,z-tz),distance=Math.hypot(tx-x,tz-z);
    const pitch=Math.atan2(ty-y,distance);
    profile={aspect,narrow,bearing,radius,y,heading,pitch,distance};
    az=clamp(az,-ARC-bearing,ARC-bearing);
    tilt=clamp(tilt,TILT_MIN-pitch,TILT_MAX-pitch);
    setAim(toAz,toTilt);
  }
  function releaseDrag(coast=false){
    if(!drag)return;
    const d=drag;drag=null;
    if(surface.hasPointerCapture(d.id))surface.releasePointerCapture(d.id);
    if(coast&&!reduce.matches&&performance.now()-d.at<85){
      setAim(toAz+clamp(d.va*70,-.13,.13),toTilt+clamp(d.vp*52,-.036,.036));
    }
  }
  function restoreSky(){
    city.visible=false;
    un.vista.value=0;
    un.lunarDir.value.copy(original);
  }
  function finish(){
    if(!active)return;
    active=exiting=false;releaseDrag();
    body.classList.remove('xi-above');
    restoreSky();
    controls.hidden=true;
    curtain.style.opacity='0';
    if(body.classList.contains('ready')&&!document.querySelector('dialog[open]'))trigger.focus({preventScroll:true});
    clearWalk();
  }
  function close(){
    if(!active||exiting)return;
    exiting=true;started=performance.now();
    clearWalk();releaseDrag();
  }
  function mount({stops,blocked,stop}){
    clearWalk=stop;
    trigger=document.createElement('button');
    trigger.id='xian-lookout';trigger.type='button';
    trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 16h18M6 16v-5h12v5M2 10q7 1 10-6 3 7 10 6m-15 2H3m14 0h4M12 4V2M4 20h16"/></svg>俯瞰西安';
    trigger.title='从永宁门看西安夜景';
    stops.append(trigger);
    controls=document.createElement('section');
    controls.className='xi-lookout';
    controls.setAttribute('aria-label','俯瞰西安');
    controls.setAttribute('aria-describedby','xi-orbit-guide');
    controls.hidden=true;
    controls.innerHTML=`
      <div class="xi-horizon" aria-hidden="true"></div>
      <div class="xi-overline">永宁门 · 长安月夜</div>
      <div class="xi-dock">
        <div class="xi-guide" id="xi-orbit-guide">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12a9 5 0 0 0 17.6 1.5M21 12A9 5 0 0 0 3.4 10.5M3 6.5v4h4m14 7v-4h-4"/></svg>
          <span class="xi-mouse">左右拖动旋转 <span aria-hidden="true">·</span> 方向键也可以</span>
          <span class="xi-touch">手指左右滑动旋转</span>
        </div>
        <div class="xi-tools" role="group" aria-label="观景视角">
          <button type="button" id="xi-turn-left" aria-label="向左旋转" title="向左旋转"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg></button>
          <button type="button" id="xi-center" aria-label="还原初始视角" title="还原初始视角"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3M4.5 7v5H9"/><circle cx="12" cy="12" r="1.3"/></svg></button>
          <button type="button" id="xi-turn-right" aria-label="向右旋转" title="向右旋转"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m10 6 6 6-6 6"/></svg></button>
          <button type="button" id="xi-walk">回到旅人</button>
        </div>
      </div>`;
    curtain=document.createElement('div');
    curtain.className='xi-night-cut';
    document.querySelector('main').append(controls,curtain);
    surface=controls.querySelector('.xi-horizon');
    left=controls.querySelector('#xi-turn-left');right=controls.querySelector('#xi-turn-right');
    reset=controls.querySelector('#xi-center');back=controls.querySelector('#xi-walk');
    const occupied=()=>document.hidden||document.querySelector('dialog[open], #lv-flight:not([hidden])');
    const canAim=()=>active&&!exiting&&!occupied();
    trigger.addEventListener('click',()=>{
      if(active||blocked()||occupied()||!body.classList.contains('ready'))return;
      city??=district(T,scene);
      clearWalk();
      window.dispatchEvent(new Event('lvyou:xian-abort'));
      controls.hidden=false;city.visible=false;
      started=lastRender=performance.now();rise=0;active=true;profile=null;
      az=tilt=toAz=toTilt=0;
      left.setAttribute('aria-disabled','false');right.setAttribute('aria-disabled','false');
      body.classList.add('xi-above');
      back.focus({preventScroll:true});
    });
    back.addEventListener('click',()=>{if(canAim())close()});
    left.addEventListener('click',()=>{if(canAim())setAim(toAz+13*RAD,toTilt)});
    right.addEventListener('click',()=>{if(canAim())setAim(toAz-13*RAD,toTilt)});
    reset.addEventListener('click',()=>{if(canAim())setAim(0,0)});
    surface.addEventListener('pointerdown',e=>{
      if(!canAim()||e.button!==0||e.isPrimary===false||drag)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),va:0,vp:0};
      surface.setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove',e=>{
      if(!canAim()||drag?.id!==e.pointerId)return;
      const now=performance.now(),dt=clamp(now-drag.at,8,80);
      const gain=1.63/clamp(innerWidth*.65,245,500);
      const a=toAz,p=toTilt;
      setAim(a+(e.clientX-drag.x)*gain,p+(e.clientY-drag.y)*gain*.47);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:now,va:(toAz-a)/dt,vp:(toTilt-p)/dt};
    });
    for(const event of ['pointercancel','pointerup','lostpointercapture']){
      surface.addEventListener(event,e=>{
        if(drag?.id===e.pointerId)releaseDrag(event==='pointerup'&&canAim());
      });
    }
    window.addEventListener('keydown',e=>{
      if(!canAim()||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
      if(e.key==='Escape')close();
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')setAim(toAz+(e.key==='ArrowLeft'?1:-1)*8*RAD,toTilt);
      else if(e.key==='ArrowUp'||e.key==='ArrowDown')setAim(toAz,toTilt+(e.key==='ArrowUp'?1:-1)*3*RAD);
      else if(e.key==='Home')setAim(0,0);
      else return;
      e.preventDefault();e.stopPropagation();
    },true);
    window.addEventListener('blur',()=>releaseDrag());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseDrag()});
    window.addEventListener('pagehide',finish);
  }
  function frame(cam,dt,reduced){
    if(!active)return;
    const now=performance.now(),ms=now-started;
    dt=clamp(Math.max(dt,(now-lastRender)/1000),0,.15);
    lastRender=now;
    if(exiting&&(ms>=380||reduced)){finish();return;}
    // Fade back to the exact walking camera rather than flying through the
    // roofs or startling someone who backed out before reaching the lookout.
    if(exiting&&ms>=185){
      curtain.style.opacity=String(1-ease((ms-185)/195));
      restoreSky();return;
    }
    curtain.style.opacity=String(reduced?0:exiting?ease(ms/185):1-ease(ms/325));
    if(!exiting){
      city.visible=true;
      rise=reduced?1:ease(ms/1475);
      lens(cam.aspect);
      const w=reduced?1:1-Math.exp(-(drag?23:13)*dt);
      az+=(toAz-az)*w;tilt+=(toTilt-tilt)*w;
    }
    if(!profile)return;
    const {bearing,radius,heading,pitch,y,distance,narrow}=profile;
    const orbit=bearing+az,lookYaw=heading+.89*az,lookPitch=pitch+tilt;
    const x=Math.sin(orbit)*radius,z=-15+Math.cos(orbit)*radius;
    cam.position.set(mix(34,x,rise),mix(12.5,y,rise),mix(6.8,z,rise));
    eye.set(mix(3,x-Math.sin(lookYaw)*distance,rise),mix(13,y+Math.tan(lookPitch)*distance,rise),mix(-31,z-Math.cos(lookYaw)*distance,rise));
    un.vista.value=1;
    un.lunarDir.value.set(mix(-.124,-.116,narrow),mix(.081,.101,narrow),-1).normalize();
    cam.lookAt(eye);cam.updateMatrixWorld();
  }
  return {get active(){return active;},mount,frame,finish};
}
