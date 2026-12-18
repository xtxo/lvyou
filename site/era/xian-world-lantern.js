import {makeRibbon} from './xian-lantern-ribbon.js?v=1';

// A lantern in the same coordinates, depth buffer and reflection pass as the gate.
// The initial view determines a flight path only once. Neither the destination
// nor its ornaments are subsequently attached to the camera.
export function makeCourier(T,scene,blockers){
  const {sin,cos,PI,min,max,abs}=Math, tau=2*PI;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  const object=new T.Group(),pendant=new T.Group();
  object.name='xian-courier';object.visible=false;scene.add(object);
  object.add(pendant);pendant.position.y=-.175;
  let state='idle',camera,flight,eye,forward,right,yaw,elapsed=0,start,reduced;
  const fire={value:0},fade={value:1},assembly={value:0};
  const tRead=.95,tWait=4.45,tReturn=5.56;
  let ribbon,escort,shell,returnFlight,parked,readAge,readable,early,lockedYaw;
  let returningStart,formationDepth=0,detachY,detachPitch,detachRoll;
  const trail=V(),spread=V(),tmp=new T.Object3D();
  function escortDesign(paper){
    const group=new T.Group();group.name='xian-flock-return';group.visible=false;scene.add(group);
    // Distant companions are genuine small volumes, not screen overlays. Draw
    // the entire formation with just two calls and reuse the painted silk.
    const size=13;
    const bodyGeo=new T.LatheGeometry([[0,-.16],[.081,-.16],[.112,-.109],[.153,-.043],
      [.158,.027],[.13,.091],[.082,.153],[0,.153]].map(([x,y])=>new T.Vector2(x,y)),12);
    const lit=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
      uniforms:{paper:{value:paper},assembly},
      vertexShader:`
        varying vec2 cloth;varying vec3 n;
        void main(){cloth=uv;n=mat3(modelViewMatrix)*mat3(instanceMatrix)*normal;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        uniform sampler2D paper;uniform float assembly;varying vec2 cloth;varying vec3 n;
        void main(){vec3 c=texture2D(paper,cloth).rgb*(.67+.35*abs(normalize(n).z));
          gl_FragColor=vec4(mix(c,vec3(1.,.594,.251),.47),assembly);}
      `});
    const halo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{assembly},
      vertexShader:`varying vec3 n,v;void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        n=mat3(modelViewMatrix)*mat3(instanceMatrix)*normal;v=-p.xyz;
        gl_Position=projectionMatrix*p;}
      `,
      fragmentShader:`varying vec3 n,v;uniform float assembly;void main(){
        float a=max(0.,dot(normalize(n),normalize(v)));
        gl_FragColor=vec4(1.,.51,.14,assembly*.35*pow(a,7.));}
      `});
    const bodies=new T.InstancedMesh(bodyGeo,lit,size),lanternGlows=new T.InstancedMesh(new T.SphereGeometry(.42,10,6),halo,size);
    bodies.frustumCulled=lanternGlows.frustumCulled=false;lanternGlows.renderOrder=4;group.add(bodies,lanternGlows);
    return {group,bodies,lanternGlows,size};
  }
  const send=(name,detail={})=>window.dispatchEvent(new CustomEvent('lvyou:xian-'+name,{detail}));

  // Hand-painted medallions on a continuous silk texture. The body, beads,
  // crown, foot, gold thread and the trailing fringe all have actual depth.
  function silk(){
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=256;
    const c=canvas.getContext('2d');
    const wash=c.createLinearGradient(0,0,0,256);
    ['#891719','#db3820','#ff732c','#ffa33e','#ff7526','#d7321c','#7b1513'].forEach((color,i)=>wash.addColorStop(i/6,color));
    c.fillStyle=wash;c.fillRect(0,0,1024,256);
    for(let x=0;x<1024;x+=64){
      const shade=c.createLinearGradient(x,0,x+64,0);
      shade.addColorStop(0,'#890d09a6');shade.addColorStop(.06,'#bc21143a');
      shade.addColorStop(.4,'#fff3a028');shade.addColorStop(.9,'#ec531505');shade.addColorStop(1,'#870e107a');
      c.fillStyle=shade;c.fillRect(x,0,64,256);
      c.fillStyle='#ffc15c';c.fillRect(x,0,1.5,256);
    }
    for(let y=0;y<256;y+=4){
      c.fillStyle='#8b1c1426';c.fillRect(0,y,1024,1.2);
      c.fillStyle='#ffdb8166';c.fillRect(0,y+2,1024,.8);
    }
    for(const y of [26,230]){
      c.fillStyle='#ae2214';c.fillRect(0,y-8,1024,16);
      c.fillStyle='#ffcd62';
      for(const d of [-9,-5,5,9])c.fillRect(0,y+d,1024,2);
      for(let x=0;x<1024;x+=16)c.fillRect(x,y-2,5,4);
    }
    for(const x of [128,384,640,896]){
      c.save();c.translate(x,128);c.rotate(PI/4);
      c.fillStyle='#a92215';c.fillRect(-46,-46,92,92);
      c.strokeStyle='#ffdf84';c.lineWidth=3;c.strokeRect(-46,-46,92,92);
      c.lineWidth=1.4;c.strokeRect(-40,-40,80,80);c.restore();
      c.save();c.translate(x,128);c.scale(.97,.94);
      c.strokeStyle='#ffeba4';c.lineWidth=5.6;c.lineCap='round';c.lineJoin='round';
      c.stroke(new Path2D('M-4 -31L2 -26 M-22 -15L-19 -22L21 -22L18 -15 M4 -15L-10 7Q5 10 20 23 M-23 -1L23 -1 M12 -1Q7 17 -18 23'));
      c.restore();
    }
    const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;
    return tex;
  }

  function model(){
    const paper=silk();escort=escortDesign(paper);
    const shader=new T.ShaderMaterial({toneMapped:false,side:T.DoubleSide,
      uniforms:{paper:{value:paper},fire,fade},
      vertexShader:`
        varying vec3 paint,n,v; varying vec2 uv0;
        attribute vec3 tint;
        void main(){
          paint=tint;uv0=uv;n=normalMatrix*normal;
          vec4 p=modelViewMatrix*vec4(position,1.);
          v=-p.xyz;gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 paint,n,v; varying vec2 uv0;
        uniform sampler2D paper; uniform float fire,fade;
        void main(){
          vec3 normal=normalize(n);
          float facing=abs(dot(normal,normalize(v)));
          vec3 col=paint;
          if(uv0.y>-.01){
            col=texture2D(paper,uv0).rgb*(.63+.4*pow(facing,.62));
            col+=vec3(.15,.067,.012)*pow(1.-facing,3.);
            col+=vec3(.065,.18,.092)*fire*(.46+.54*facing);
          }else{
            float sheen=pow(max(.0,dot(normal,normalize(vec3(-.32,.25,.9)))),9.);
            col*=.67+.3*facing+.24*normal.y;
            col+=vec3(.72,.53,.32)*sheen*(.33+.6*col.g);
          }
          gl_FragColor=vec4(col,fade);
        }`});
    let pos=[],uv=[],paint=[],idx=[];
    function spin(profile,tint,n=32,dx=0,dz=0){
      const base=pos.length/3,m=profile.length;
      for(let i=0;i<=n;i++){
        const angle=tau*(i/n-.375),flute=tint===null?1-.024*cos(16*angle):1;
        for(let j=0;j<m;j++){
          const [r,h,y=-1]=profile[j];
          pos.push(dx+sin(angle)*r*flute,h,dz+cos(angle)*r*flute);uv.push(i/n,y);
          const hex=tint??0;paint.push((hex>>16)/255,(hex>>8&255)/255,(hex&255)/255);
          if(i&&j){const a=base+i*m+j;idx.push(a-m-1,a-1,a,a-m-1,a,a-m);}
        }
      }
    }
    function finish(group,name){
      const g=new T.BufferGeometry();
      for(const [key,list,n] of [['position',pos,3],['uv',uv,2],['tint',paint,3]])g.setAttribute(key,new T.Float32BufferAttribute(list,n));
      g.setIndex(idx);g.computeVertexNormals();
      const o=new T.Mesh(g,shader);o.name=name;group.add(o);
      pos=[];uv=[];paint=[];idx=[];
    }
    spin([[.07,-.16,0],[.119,-.135,.095],[.16,-.09,.225],[.186,-.035,.39],
      [.187,.025,.573],[.164,.09,.776],[.118,.139,.91],[.07,.159,1]],null,80);
    for(const d of [-1,1]){
      const levels=(col,p)=>spin((d>0?p:p.slice().reverse()).map(([r,h])=>[r,h*d]),col);
      levels(0x692019,[[0,.15],[.083,.15],[.076,.18],[0,.18]]);
      levels(0xfab855,[[.079,.147],[.09,.152],[.088,.157],[.076,.158]]);
      levels(0xe59f42,[[.074,.169],[.081,.171],[.081,.178],[.073,.182],[0,.182]]);
    }
    spin([[.019,.174],[.019,.213],[0,.22]],0xaf3119);
    spin([[.019,.19],[.026,.195],[.024,.204],[.018,.207]],0xffc553);
    finish(object,'lantern-shell');shell=shader;
    spin([[.008,-.101],[.008,0]],0xe49026,10);
    spin([[.01,-.073],[.022,-.059],[.022,-.043],[.01,-.026]],0xf1401e,14);
    spin([[.009,-.111],[.023,-.102],[.02,-.085],[.008,-.079]],0xf7b441,12);
    for(let i=0;i<12;i++)spin([[.006,-.239-.011*sin(i*4)],[.008,-.121],[.003,-.101]],
      i%4===1?0xf7a636:0xe93312,5,.015*sin(i*tau/12),.015*cos(i*tau/12));
    finish(pendant,'silk-fringe');
    // Additive falloff on a world sphere, depth-tested like the silk itself.
    const glow=new T.Mesh(new T.SphereGeometry(.59,22,14),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{fire,fade},
      vertexShader:`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec3 n,v;uniform float fire,fade;void main(){
        float a=max(.0,dot(normalize(n),normalize(v)));
        gl_FragColor=vec4(1.,.41,.067,fade*(.16+.22*fire)*pow(a,8.));
      }`
    }));
    glow.name='warmth';glow.renderOrder=5;object.add(glow);
    // Delayed embers behind the same trajectory, not fixed to the viewport.
    const g=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(30*3),3);
    g.setAttribute('position',positions);g.setAttribute('flux',new T.BufferAttribute(new Float32Array(30),1));
    const embers=new T.Points(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute float flux;varying float a;
        void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(39./max(.5,-p.z),2.,13.)*(.4+flux*.67);a=flux;}`,
      fragmentShader:`varying float a;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;
        float v=1.-smoothstep(.01,.85,1.4*p.x*p.y+.22*length(p));
        gl_FragColor=vec4(1.,.72,.25,a*v*v);}`
    }));
    embers.name='sparks';embers.frustumCulled=false;embers.renderOrder=6;scene.add(embers);
    return embers;
  }
  let embers,pool,anchor,groundAge=0,clockAt=0,seekReduced=false;
  const groundCenter=V(),groundHit=V();
  const groundCore=new T.Sphere(groundCenter,.56);
  function makePool(){
    // A low amber spill across the actual brick; the paper body above it casts
    // its own contact shadow. Both disappear when the light leaves the stones.
    const c=document.createElement('canvas');c.width=c.height=128;
    const ck=c.getContext('2d'),g=ck.createRadialGradient(64,64,0,64,64,64);
    for(const [k,color] of [[0,'rgba(30,10,6,.55)'],[.20,'rgba(60,25,9,.43)'],
      [.36,'rgba(255,157,55,.57)'],[.56,'rgba(255,163,70,.26)'],[1,'rgba(255,167,75,0)']])g.addColorStop(k,color);
    ck.fillStyle=g;ck.fillRect(0,0,128,128);
    const texture=new T.CanvasTexture(c);
    const m=new T.Mesh(new T.PlaneGeometry(2.8,2.8),new T.MeshBasicMaterial({
      map:texture,transparent:true,depthWrite:false,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    m.name='xi-light-on-bricks';m.rotation.x=-PI/2;m.renderOrder=2;scene.add(m);return m;
  }
  function seek(x,y,z){
    reset();
    if(!embers)embers=model();if(!pool)pool=makePool();
    anchor=V(x,y,z);groundAge=0;clockAt=performance.now();
    object.scale.setScalar(2.45);object.position.set(x,y+.446,z);
    object.rotation.set(0,.3,0);pendant.visible=false;
    groundCenter.copy(object.position);
    pool.position.set(x,y+.012,z);pool.visible=true;pool.material.opacity=.85;
    fire.value=.06;object.visible=true;embers.visible=false;state='ground';
  }
  function canTouchGround(){
    return !document.hidden&&!document.querySelector('dialog[open],#lv-flight:not([hidden])')&&!document.body.classList.contains('xi-above');
  }
  function pickGround(ray){
    return state==='ground'&&canTouchGround()&&ray.ray.origin.distanceToSquared(groundCenter)<13*13&&
      !!ray.ray.intersectSphere(groundCore,groundHit);
  }
  function kindle(){
    if(state!=='ground'||!canTouchGround())return;
    state='rising';groundAge=0;clockAt=performance.now();
    send('ground-kindled');
  }
  function advanceGround(rest){
    const at=performance.now();
    groundAge+=min(state==='rising'?.65:.12,max(0,(at-clockAt)/1000));clockAt=at;
    if(state==='ground'){
      const breath=rest?0:(1-cos(groundAge*2.0))*.5;
      pool.material.opacity=.78+.22*breath;fire.value=.06+.09*breath;return;
    }
    const t=groundAge,life=rest?.8:2.6;
    const u=ease((t-(rest?.16:.42))/(life-(rest?.16:.42)));
    const ember=ease(t/(rest?.16:.4));
    fire.value=.08+1.15*ember;
    const rise=rest?.62:3.15;
    object.position.set(anchor.x-u*(rest?.12:1.55),anchor.y+.446+rise*u,
      anchor.z+u*(rest?.03:.22));
    object.rotation.z=rest?0:.065*sin(u*PI*2);object.rotation.y=.3+(rest?.06:.57)*u;
    object.scale.setScalar(2.45*(1-.16*u));pool.material.opacity=1-.98*u;
    // Let the still-burning lantern recede behind the wall before the original
    // fleet arrives from the moat. This also avoids a one-frame mesh teleport.
    if(u>.62){shell.transparent=true;shell.depthWrite=false;fade.value=1-ease((u-.62)/.38);}
    if(t>=life){reset();send('ground-released',{reduced:rest});}
  }
  // Cull the large static mesh once per launch. Only triangles in the local
  // walkable space are relevant to the hit test (posts, crenellations etc).
  const faces=[],a=V(),b=V(),c=V(),hit=V(),probe=new T.Ray(),dir=V();
  function shortlist(){
    faces.length=0;
    for(const mesh of blockers){
      const g=mesh.geometry,p=g.attributes.position.array,ix=g.index.array;
      for(let i=0;i<ix.length;i+=3){
        const u=ix[i]*3,v=ix[i+1]*3,w=ix[i+2]*3;
        if(max(p[u+1],p[v+1],p[w+1])<eye.y-1.55||min(p[u+1],p[v+1],p[w+1])>eye.y+3)continue;
        if(max(p[u],p[v],p[w])<eye.x-13||min(p[u],p[v],p[w])>eye.x+13)continue;
        if(max(p[u+2],p[v+2],p[w+2])<eye.z-13||min(p[u+2],p[v+2],p[w+2])>eye.z+13)continue;
        faces.push(p,u,v,w);
      }
    }
  }
  function clear(ray,end){
    const d=ray.origin.distanceToSquared(end);
    for(let i=0;i<faces.length;i+=4){
      const p=faces[i];
      a.fromArray(p,faces[i+1]);b.fromArray(p,faces[i+2]);c.fromArray(p,faces[i+3]);
      if(ray.intersectTriangle(a,b,c,false,hit)&&ray.origin.distanceToSquared(hit)<d-.0001)return false;
    }
    return true;
  }
  const core=new T.Sphere(object.position,.204),contact=V(),screen=V(),pickRay=new T.Raycaster();
  function pick(ray){
    if(state!=='waiting'||!object.visible||ray.ray.origin.distanceToSquared(object.position)>64
        ||!ray.ray.intersectSphere(core,contact))return false;
    return clear(ray.ray,contact);
  }
  function coords(){
    screen.copy(object.position).project(camera);
    const rect=document.getElementById('stage')?.getBoundingClientRect()??{left:0,top:0,width:innerWidth,height:innerHeight};
    return {x:rect.left+(screen.x+1)*rect.width/2,y:rect.top+(1-screen.y)*rect.height/2};
  }
  function request(){
    if(state!=='waiting'||document.hidden)return;
    send('claim',coords());
  }
  function key(){
    if(state!=='waiting'||!camera)return;
    // Same visibility and obstruction tests for an accessible activation.
    screen.copy(object.position).project(camera);
    if(max(abs(screen.x),abs(screen.y),abs(screen.z))>=1)return;
    pickRay.setFromCamera(screen,camera);
    if(pick(pickRay))request();
  }
  function reset(){
    state='idle';object.visible=false;object.scale.setScalar(1);if(embers)embers.visible=false;if(pool)pool.visible=false;
    ribbon?.hide();
    if(escort)escort.group.visible=false;
    if(shell){shell.transparent=false;shell.depthWrite=true;}
    pendant.visible=true;fade.value=1;assembly.value=0;
    faces.length=0;
  }
  function abort(){reset();send('abort')}
  function launch(cam,rest){
    if(!cam){abort();return;}
    reset();
    if(!embers)embers=model();
    camera=cam;eye=cam.position.clone();forward=cam.getWorldDirection(V());
    const elevation=Math.asin(forward.y);
    forward.y=0;forward.normalize();right=V(-forward.z,0,forward.x);
    yaw=Math.atan2(-forward.x,-forward.z);
    const point=(z,x,h)=>eye.clone().addScaledVector(forward,z).addScaledVector(right,x).add(V(0,h,0));
    const narrow=min(1,cam.aspect/.47),lens=Math.tan(cam.fov*PI/360);
    const pitch=min(1.21,max(-.66,elevation+Math.atan(.13*lens)));
    const range=pitch<-.43?1.58:2.15;
    const depth=cos(pitch)*range,up=sin(pitch)*range;
    shortlist();
    probe.origin.copy(eye);
    let end;
    for(const x of [0,.085,-.085,.17,-.17]){
      const goal=point(depth,x*depth*narrow,up);
      probe.direction.copy(goal).sub(eye).normalize();
      if(clear(probe,goal)){end=goal;break;}
    }
    if(!end){abort();return;}
    // The canonical wall view looks along the lantern row towards the roofs.
    // Lift out of the moat on the left, pass the eave and break to the right.
    // Free walking gets a shorter arc along the visitor's chosen sight line.
    const gate=eye.x>32&&eye.x<44&&abs(eye.z)<2.5&&forward.x<-.997&&abs(elevation-.11)<.18;
    const points=gate?[
      point(23,-4.1*narrow,-6.9),point(22,-4.4*narrow,1.8),
      point(17,-2.9*narrow,7.1),point(10.8,-.25*narrow,5.2),
      point(5.62,.76*narrow,2.06),point(3.16,.33*narrow,up+.27),
      point(depth+.13,-.032,up-.029),end
    ]:[
      point(12,-1.6*narrow,-4),point(11,-1.6*narrow,1.75),
      point(8,-.85*narrow,4.9),point(5,.24*narrow,4.2),
      point(3.67,.54*narrow,max(up+1.1,2.45)),point(depth+.57,.15*narrow,up+.58),
      point(depth+.07,-.02,up+.025),end
    ];
    flight=new T.CatmullRomCurve3(points,false,'centripetal');
    elapsed=0;start=performance.now();state='flight';reduced=rest;
    object.visible=true;embers.visible=!rest;
  }
  function escortPath(){
    // The friendly flotilla stays in world space and converges on the same
    // flight corridor. The final turn is in depth, not off the screen's top.
    const lens=V().copy(parked).sub(eye).dot(right);
    const space=min(1,camera.aspect/.47);
    const aim=(depth,lane,height)=>parked.clone().addScaledVector(forward,depth)
      .addScaledVector(right,lane*space-lens*ease(depth/8)).add(V(0,height,0));
    return new T.CatmullRomCurve3([
      parked.clone(),aim(.49,.075,.22),aim(2.48,.51,1.02),
      aim(6.1,1.37,2.45),aim(12.1,1.47,4.92),aim(21.3,-.11,8.63),
      aim(38.7,-3.8,15.22),aim(75,-7.7,30.58)
    ],false,'centripetal');
  }
  function formation(t,center,opacity){
    assembly.value=opacity;escort.group.visible=opacity>.001;
    if(!escort.group.visible)return;
    for(let i=0;i<escort.size;i++){
      const side=i%2?1:-1,z=((i*13)%9-4)/4,phase=i*2.583;
      const fill=.72+center*.36;
      returnFlight.getPoint(min(1,max(.2,center+z*.082)),trail);
      const dx=side*(.66+((i*61)%11)*.43)*fill;
      const rise=(((i*71)%13)-5)*.42*fill;
      spread.copy(trail).addScaledVector(right,dx+.46*sin(t*.57+phase))
        .addScaledVector(forward,1.26+.93*cos(phase+t*.38));
      spread.y+=rise+.33*sin(t*.54+phase)+(.54*z);
      // Keep these wayfinding lights above the wall rather than under the
      // reader's scroll. Use a soft floor so no lamp makes a hard turn.
      const depth=(spread.x-eye.x)*forward.x+(spread.z-eye.z)*forward.z;
      const floor=eye.y+max(1.72,.304*depth),diff=spread.y-floor;
      spread.y=.5*(spread.y+floor+Math.sqrt(diff*diff+.14));
      tmp.position.copy(spread);
      tmp.rotation.set(.10*sin(phase+t),phase+t*.34,.14*sin(t*.94+phase));
      tmp.scale.setScalar(.72+((i*11)%13)*.029);
      tmp.updateMatrix();
      escort.bodies.setMatrixAt(i,tmp.matrix);escort.lanternGlows.setMatrixAt(i,tmp.matrix);
    }
    escort.bodies.instanceMatrix.needsUpdate=escort.lanternGlows.instanceMatrix.needsUpdate=true;
  }
  function read(){
    if(state!=='waiting')return;
    if(!ribbon){
      ribbon=makeRibbon(T);ribbon.object.name='xian-ribbon';
      ribbon.object.position.y=-.181;object.add(ribbon.object);
    }
    state='reading';start=performance.now();elapsed=readAge=0;
    parked=object.position.clone();lockedYaw=object.rotation.y;
    returnFlight=escortPath();
    readable=early=false;embers.visible=false;pendant.visible=false;
    ribbon.object.visible=true;ribbon.update(0,{reduced,returning:false,sway:0,opacity:1});
  }
  function departNow(){
    readAge=elapsed;start=performance.now();elapsed=0;state='departure';
    returningStart=formationDepth;
    detachY=object.position.y-parked.y;detachPitch=object.rotation.x;detachRoll=object.rotation.z;
    send('depart',{reduced});
  }
  function dismiss(){
    if(state==='reading'){
      early=true;
      if(readable)departNow();
    }
  }
  function rejoin(){
    const rest=reduced;
    reset();send('rejoined',{reduced:rest});
  }
  function carry(t){
    if(reduced){
      // Same time to read, then a quiet dissolve without motion.
      fade.value=1-ease(t/.55);
      shell.transparent=true;shell.depthWrite=false;
      ribbon.update(readAge,{reduced:true,returning:true,sway:0,opacity:fade.value});
      if(t>=.55)rejoin();
      return;
    }
    const k=min(1,t/tReturn);
    const power=k<.18?k*k/(.36*(1-.09)):(k-.09)/(1-.09);
    returnFlight.getPoint(power,object.position);
    const turn=ease((k-.05)/.37),wind=sin(t*1.72);
    const inertia=1-ease(t/.82);
    object.position.y+=detachY*inertia;
    object.rotation.set(detachPitch*inertia+.09*sin(t*1.55)*turn,
      lockedYaw+turn*(.25+.55*sin(t*.64)),detachRoll*inertia+.084*wind*turn,'YXZ');
    fire.value=.61+.11*sin(t*3.12);
    fade.value=1-ease((k-.826)/.151);
    if(fade.value<1){shell.transparent=true;shell.depthWrite=false;}
    ribbon.update(readAge+t,{reduced:false,returning:true,sway:.27+.73*turn,opacity:fade.value});
    formation(readAge+t,returningStart+(1-returningStart)*(k*.99)**1.72,.98*(1-ease((k-.86)/.14)));
    if(k>=1)rejoin();
  }
  const duration=4.85;
  const path=(t,p)=>flight.getPoint(max(0,min(1,(t-.55)/(duration-.55))),p);
  function glimmers(t){
    const g=embers.geometry,xyz=g.attributes.position,flux=g.attributes.flux;
    for(let i=0;i<xyz.count;i++){
      const f=(t*1.42+i*.618)%1,angle=i*2.46+t*1.3;
      path(t-f*.725,dir);
      const radius=.19+f*(.24+.08*cos(i*3.5));
      dir.addScaledVector(right,radius*sin(angle)).addScaledVector(forward,.16*cos(angle*3));
      dir.y+=radius*cos(angle)+.21*f;
      xyz.setXYZ(i,dir.x,dir.y,dir.z);
      flux.setX(i,max(0,(1-f)*(.67+.32*cos(i*2.8+t*7))*(1-.81*ease((t-duration)/1.33))));
    }
    xyz.needsUpdate=flux.needsUpdate=true;
  }
  function update(cam,rest){
    camera=cam;
    if(state==='idle')return;
    if(!camera){abort();return;}
    if(state==='ground'||state==='rising'){advanceGround(rest);return;}
    // Preserve the arc rather than jumping straight to the destination if
    // shader compilation or a busy browser delays an individual frame.
    const age=(performance.now()-start)/1000;
    elapsed=min(age,elapsed+.184);
    if(rest)reduced=true;
    if(state==='departure'){carry(elapsed);return;}
    if(state==='reading'){
      const t=elapsed;
      // The note stays on the silk body's hardware, with no camera tracking.
      object.position.copy(parked);
      const sway=reduced?0:ease(t)*sin(t*1.72);
      object.position.y+=.019*sway;
      object.rotation.set(.023*sway,lockedYaw,.031*sway,'YXZ');
      fire.value=.54+.085*(reduced?0:sin(t*3.02));
      ribbon.update(t,{reduced,returning:false,sway,opacity:1});
      formationDepth=.327+.11*ease(t/tWait);
      if(!reduced)formation(t,formationDepth,.98*ease((t-.49)/1.3));
      else escort.group.visible=false;
      if(!readable&&(t>=tRead||reduced)){readable=true;send('ribbon-readable',{reduced});}
      if(state==='reading'&&(t>=tWait||readable&&early))departNow();
      return;
    }
    const t=reduced?duration:elapsed,k=max(0,t-duration);
    path(t,object.position);
    const wind=reduced?0:1;
    const sway=wind*ease(k/.68);
    object.position.addScaledVector(right,.026*sin(k*1.56)*sway);
    object.position.y+=.033*sin(k*2.18)*sway;
    if(camera.position.distanceToSquared(eye)>100||camera.position.distanceToSquared(object.position)<.42**2){abort();return;}
    const gust=wind*(1-ease((t-2.9)/2.15));
    object.rotation.set(.09*sin(t*3.08)*gust+.044*sway*sin(k*2.07),
      yaw+gust*(1.59*sin(t*1.21)+.33*cos(t*2.54))+.128*sway*sin(k*1.7),
      .188*gust*sin(t*3.22)+.039*sway*cos(k*2.2),'YXZ');
    pendant.rotation.z=.44*gust*sin(t*3.22-1.67)+.14*sway*cos(k*2.2-1.18);
    pendant.rotation.x=.32*gust*cos(t*2)+.075*sway*sin(k*1.81);
    fire.value=reduced?.62:.25+.12*sin(4*t)+.55*ease((t-duration+.18)/.21)*(1-ease(k/.78))+.12*cos(2.7*t);
    embers.visible=!reduced&&t>.67;if(embers.visible)glimmers(t);
    if(t>=duration&&state==='flight'){state='waiting';send('landed',coords());}
  }
  window.addEventListener('lvyou:xian-claim-key',key);
  window.addEventListener('lvyou:xian-received',read);
  window.addEventListener('lvyou:xian-dismiss',dismiss);
  window.addEventListener('lvyou:xian-reset',reset);
  window.addEventListener('lvyou:xian-ground-key',()=>{
    if(state==='ground'&&canTouchGround()&&camera&&camera.position.distanceToSquared(groundCenter)<13*13)kindle();
  });
  return {object,launch,update,seek,contact(x,z){if(state==='ground'&&Math.hypot(x-anchor.x,z-anchor.z)<.79)kindle();},
    hover(ray){return pickGround(ray)||pick(ray);},
    tap(ray){if(pickGround(ray)){kindle();return true;}if(pick(ray)){request();return true;}return state!=='idle';}};
}
