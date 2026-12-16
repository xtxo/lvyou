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
  let state='idle',camera,flight,eye,forward,right,yaw,elapsed=0,start,depart,reduced;
  const fire={value:0};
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
    const shader=new T.ShaderMaterial({toneMapped:false,side:T.DoubleSide,
      uniforms:{paper:{value:silk()},fire},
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
        uniform sampler2D paper; uniform float fire;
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
          gl_FragColor=vec4(col,1.);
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
    finish(object,'lantern-shell');
    spin([[.008,-.101],[.008,0]],0xe49026,10);
    spin([[.01,-.073],[.022,-.059],[.022,-.043],[.01,-.026]],0xf1401e,14);
    spin([[.009,-.111],[.023,-.102],[.02,-.085],[.008,-.079]],0xf7b441,12);
    for(let i=0;i<12;i++)spin([[.006,-.239-.011*sin(i*4)],[.008,-.121],[.003,-.101]],
      i%4===1?0xf7a636:0xe93312,5,.015*sin(i*tau/12),.015*cos(i*tau/12));
    finish(pendant,'silk-fringe');
    // Additive falloff on a world sphere, depth-tested like the silk itself.
    const glow=new T.Mesh(new T.SphereGeometry(.59,22,14),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{fire},
      vertexShader:`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec3 n,v;uniform float fire;void main(){
        float a=max(.0,dot(normalize(n),normalize(v)));
        gl_FragColor=vec4(1.,.41,.067,(.16+.22*fire)*pow(a,8.));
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
  let embers;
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
    state='idle';object.visible=false;if(embers)embers.visible=false;
    faces.length=0;
  }
  function abort(){reset();send('abort')}
  function launch(cam,rest){
    if(!cam){abort();return;}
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
  function release(){
    if(state!=='waiting')return;
    if(reduced){reset();return;}
    depart=object.position.clone();state='departure';elapsed=0;start=performance.now();embers.visible=false;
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
    // Preserve the arc rather than jumping straight to the destination if
    // shader compilation or a busy browser delays an individual frame.
    const age=(performance.now()-start)/1000;
    elapsed=min(age,elapsed+.184);
    if(rest)reduced=true;
    if(state==='departure'){
      const t=elapsed/1.5;
      if(t>=1||reduced){reset();return;}
      object.position.copy(depart).addScaledVector(forward,2.5*t*t).addScaledVector(right,.52*t);
      object.position.y+=t*(.61+5.6*t);
      object.rotation.y=yaw+t*1.32;fire.value=.9;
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
  window.addEventListener('lvyou:xian-received',release);
  window.addEventListener('lvyou:xian-reset',reset);
  return {object,launch,update,hover:pick,
    tap(ray){if(pick(ray)){request();return true;}return state!=='idle';}};
}
