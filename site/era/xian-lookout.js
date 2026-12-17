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

  const uniforms={light:{value:0}};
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
  return {layers,brightness:uniforms.light};
}

// The first couplet of Li Bai's ancient poem in Quan Tang Shi, vol. 165.
// https://zh.wikisource.org/wiki/子夜吳歌/秋歌
export function cityLookout(T,scene,un){
  let active=false,exiting=false,keepsLamps=false,city,started=0,verse=0,pan=0,toPan=0,drag=null,lastRender=0;
  let trigger,controls,curtain,clearWalk,poem,read,view,back,tip;
  const original=un.lunarDir.value.clone(),eye=new T.Vector3();
  const body=document.body;
  function paintVerse(value){
    verse=value;
    if(verse===3)keepsLamps=true;
    if(verse===1)keepsLamps=false;
    poem.hidden=value===0;
    controls.dataset.verse=value;
    read.textContent=['念诗点灯','念完，点亮长街','念完，点亮万家','再念一遍'][value];
    tip.textContent=['左右拖动看城景','读出这一句，再点灯','捣（dǎo）衣，就是用木杵捶打衣料',''][value];
    tip.hidden=value===3;
    view.hidden=!value;
    if(value===0&&!keepsLamps)city.brightness.value=.08;
  }
  function finish(){
    if(!active)return;
    active=exiting=false;drag=null;
    body.classList.remove('xi-above');
    un.vista.value=0;un.lunarDir.value.copy(original);
    city.layers.visible=false;
    controls.hidden=true;
    curtain.style.opacity='0';
    if(body.classList.contains('ready')&&!document.querySelector('dialog[open]'))trigger.focus({preventScroll:true});
    clearWalk();
  }
  function close(){
    if(!active||exiting)return;
    exiting=true;started=performance.now();
    clearWalk();drag=null;
  }
  function mount({stops,blocked,stop}){
    clearWalk=stop;
    trigger=document.createElement('button');
    trigger.id='xian-lookout';trigger.type='button';
    trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 16h18M6 16v-5h12v5M2 10q7 1 10-6 3 7 10 6m-15 2H3m14 0h4M12 4V2M4 20h16"/></svg>俯瞰西安';
    trigger.title='俯瞰西安，念诗点灯';
    stops.append(trigger);
    controls=document.createElement('section');
    controls.className='xi-lookout';
    controls.setAttribute('aria-label','俯瞰西安');
    controls.hidden=true;
    controls.innerHTML=`
      <div class="xi-horizon" aria-hidden="true"></div>
      <div class="xi-overline">永宁门 · 长安月夜</div>
      <div class="xi-aria">
        <div class="xi-couplet" aria-live="polite" hidden>
          <small>唐 · 李白《子夜吴歌·秋歌》节选</small>
          <div><span>长安一片月，</span><span>万户捣衣声。</span></div>
        </div>
        <div class="xi-guide"></div>
        <div class="xi-tools">
          <button type="button" id="xi-walk">回到旅人</button>
          <button type="button" id="xi-night">只看夜景</button>
          <button type="button" id="xi-read">念诗点灯</button>
        </div>
      </div>`;
    curtain=document.createElement('div');
    curtain.className='xi-night-cut';
    document.querySelector('main').append(controls,curtain);
    poem=controls.querySelector('.xi-couplet');tip=controls.querySelector('.xi-guide');
    read=controls.querySelector('#xi-read');view=controls.querySelector('#xi-night');back=controls.querySelector('#xi-walk');
    const surface=controls.querySelector('.xi-horizon');
    const occupied=()=>document.hidden||document.querySelector('dialog[open], #lv-flight:not([hidden])');
    trigger.addEventListener('click',()=>{
      if(active||blocked()||occupied()||!body.classList.contains('ready'))return;
      city??=district(T,scene);
      clearWalk();
      window.dispatchEvent(new Event('lvyou:xian-abort'));
      controls.hidden=false;city.layers.visible=true;
      started=lastRender=performance.now();toPan=pan=0;active=true;keepsLamps=false;
      paintVerse(0);
      body.classList.add('xi-above');
      read.focus({preventScroll:true});
    });
    read.addEventListener('click',()=>{
      if(exiting||!active)return;
      if(keepsLamps)city.brightness.value=.08;
      paintVerse(verse===3?1:verse+1);
      window.dispatchEvent(new CustomEvent('lvyou:xian-verse',{detail:{verse}}));
    });
    back.addEventListener('click',close);
    view.addEventListener('click',()=>{paintVerse(0);read.focus({preventScroll:true});});
    surface.addEventListener('pointerdown',e=>{
      if(e.button!==0||drag)return;
      drag={id:e.pointerId,x:e.clientX,pan:toPan};
      surface.setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove',e=>{
      if(drag?.id===e.pointerId)toPan=Math.max(-1,Math.min(1,drag.pan+(drag.x-e.clientX)/Math.min(320,innerWidth*.55)));
    });
    for(const event of ['pointercancel','pointerup','lostpointercapture']){
      surface.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
    }
    window.addEventListener('keydown',e=>{
      if(!active||occupied()||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='Escape')close();
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')toPan=Math.max(-1,Math.min(1,toPan+(e.key==='ArrowRight'?1:-1)*.2));
      else return;
      e.preventDefault();e.stopPropagation();
    },true);
    window.addEventListener('pagehide',finish);
  }
  function frame(cam,dt,reduced){
    if(!active)return;
    const now=performance.now(),ms=now-started;
    dt=Math.min(.5,Math.max(dt,(now-lastRender)/1000));
    lastRender=now;
    if(exiting&&(ms>=380||reduced)){finish();return;}
    // Dip to midnight before the crane move. This avoids a cut through an
    // arch even if the visitor triggered the lookout inside the gate tunnel.
    const lit=exiting?ease(ms/185):1-ease(ms/335);
    curtain.style.opacity=String(reduced?0:exiting&&ms>=185?1-ease((ms-185)/188):lit);
    if(exiting&&ms>=185){
      city.layers.visible=false;un.vista.value=0;un.lunarDir.value.copy(original);return;
    }
    const t=reduced||exiting?1:ease(ms/1900);
    pan=reduced?toPan:pan+(toPan-pan)*(1-Math.exp(-10*dt));
    const tall=cam.aspect<.92;
    const target=[keepsLamps?1:.33,.31,.67,1][verse];
    city.brightness.value=reduced?target:city.brightness.value+(target-city.brightness.value)*(1-Math.exp(-dt*2.4));
    const radius=tall?32:41;
    const px=(tall?15:31)+radius*pan;
    const eyeHeight=(tall?43:47)-Math.abs(pan)*3;
    const pz=tall?47:58;
    const destX=tall?-4:-13;
    cam.position.set(34+(px-34)*t,12.5+(eyeHeight-12.5)*t,6.8+(pz-6.8)*t);
    eye.set(3+(destX-3)*t+pan*(tall?50:97),13+t*(tall?-1:1),-31-t*(tall?12:28));
    un.vista.value=1;un.lunarDir.value.set(tall?-.116:-.124,tall?.101:.081,-1).normalize();
    cam.lookAt(eye);cam.updateMatrixWorld();
  }
  return {get active(){return active;},mount,frame,finish};
}
