// One physical traveler: scene-local X/Z is both the feet anchor and the interact/collision position.
const {sin,cos,exp,abs,atan,atan2,max,min,hypot,PI}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const free=()=>true;

// Input arrives in *screen* axes. Integrate the differential equation rather
// than applying a fixed lerp/frame, so 30 Hz and 120 Hz see the same distance.
// No timer or residual motion survives a lost pointer, blur, lift or teleport.
export function createStride(){
  let vx=0,vz=0;
  function stop(){vx=vz=0;}
  function walk({x,z,yaw,forward=0,right=0,speed=3.8,dt,canWalk=free}){
    const f=sin(yaw),g=cos(yaw),power=hypot(forward,right);
    const gain=power>.035?speed*min(1,(power-.035)/.965)/power:0;
    const tx=(f*forward-g*right)*gain,tz=(g*forward+f*right)*gain;
    const sec=clamp(dt,0,.1);
    const tau=!gain ? .019 : vx*tx+vz*tz<0 ? .024 : .042;
    const mix=-Math.expm1(-sec/tau);
    let dx=tx*sec+(vx-tx)*tau*mix, dz=tz*sec+(vz-tz)*tau*mix;
    vx+=(tx-vx)*mix;vz+=(tz-vz)*mix;
    if(!gain&&vx*vx+vz*vz<.0001)stop();
    const nx=x,nz=z;
    // Reject blocked components individually, slide along the free tangent,
    // and sweep in short steps (a whole frame can cross a thin balustrade).
    const n=Math.ceil(hypot(dx,dz)/.035);
    if(n){
      dx/=n;dz/=n;
      for(let i=0;i<n;i++){
        if(dx&&canWalk(x+dx,z))x+=dx;else if(dx)vx=0;
        if(dz&&canWalk(x,z+dz))z+=dz;else if(dz)vz=0;
      }
    }
    return {x,z,dx:x-nx,dz:z-nz};
  }
  return {walk,stop};
}

// Match the harbor and Song traveler: turned-up straw brim, vermilion coat,
// slate boots and a little jade satchel with a brass clasp. Batch each moving
// piece at build time. Baked light works in the night scenes without lights.
export function createFigure(T,world,id){
  const root=new T.Group(),person=new T.Group();
  root.name='LVYOU.Traveler';person.name='LVYOU.Traveler.Person';
  world.add(root);root.add(person);
  const ball=new T.SphereGeometry(1,12,7), button=new T.SphereGeometry(1,7,4);
  const drum=new T.CylinderGeometry(1,1,1,16),box=new T.BoxGeometry();
  const shade=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});
  const sun=new T.Vector3(-.42,.75,.51).normalize(),normal=new T.Vector3(),c=new T.Color();
  const amber=id==='xian'||id==='spring';
  let positions=[],colors=[],indices=[];
  function part(shape,col,x,y,z,w,h,d){
    const {position:p,normal:n}=shape.attributes,base=positions.length/3;
    c.set(col);
    for(let i=0;i<p.count;i++){
      positions.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d);
      normal.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize();
      const key=normal.dot(sun), light=.48+.49*max(0,key)+.15*normal.y;
      const rim=max(0,-normal.x-.47)*.18;
      colors.push(c.r*(light+rim),c.g*(light+.55*rim)*(amber ? .84 : 1),c.b*(light+.42*rim)*(amber ? .78 : 1));
    }
    for(const i of shape.index.array)indices.push(base+i);
  }
  function joint(parent,x=0,y=0,z=0){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,shade);mesh.position.set(x,y,z);parent.add(mesh);
    positions=[];colors=[];indices=[];
    return mesh;
  }
  const coat=0xf96934,hair=0x422b26,straw=0xffdd95,skin=0xffc58c;
  part(ball,coat,0,.74,0,.327,.36,.248);
  part(drum,0xb84026,0,.53,0,.292,.079,.223);
  part(drum,0xffaf49,0,1,0,.261,.13,.247);
  part(ball,hair,0,1.259,0,.357,.314,.342);
  part(ball,skin,0,1.219,-.158,.306,.246,.227);
  for(const s of [-1,1]){
    part(button,hair,s*.116,1.23,-.368,.026,.042,.019);
    part(button,0xf88862,s*.163,1.168,-.337,.043,.019,.013);
    part(button,hair,s*.294,1.277,-.098,.067,.144,.142);
    part(box,0x247474,s*.149,.843,.191,.066,.352,.07);
  }
  // A hat pin, a two-tone straw edge and a small rolled map, all baked
  // into the existing body mesh. The ribbon is the only extra moving part.
  part(button,0x583127,0,1.16,-.381,.049,.014,.011);
  part(drum,0xc07838,0,1.412,0,.493,.043,.493);
  part(drum,straw,0,1.438,0,.501,.043,.501);
  part(ball,0xffcf78,0,1.477,0,.351,.229,.356);
  part(drum,0x13757a,0,1.505,0,.354,.078,.357);
  part(button,0xf7502c,.314,1.53,.151,.071,.089,.065);
  part(button,0xffef9a,.349,1.538,.195,.036,.048,.031);
  part(ball,0x279697,0,.76,.235,.258,.294,.143);
  part(button,0xffdc94,0,.955,.328,.28,.065,.072);
  for(const s of [-1,1])part(button,0x863e26,s*.144,.955,.328,.033,.074,.079);
  part(box,0x266367,0,.708,.312,.366,.275,.128);
  part(box,0xefad58,0,.815,.385,.376,.071,.041);
  part(box,0xffdb8c,0,.767,.411,.077,.109,.034);
  const body=joint(person),arms=[],legs=[];
  part(ball,0xe43423,.093,0,.213,.094,.041,.312);
  part(button,0xffac50,.126,0,.412,.075,.048,.035);
  const ribbon=joint(body,.21,1.013,.171);
  ribbon.name='LVYOU.Scarf';
  for(const s of [-1,1]){
    part(ball,coat,0,-.155,0,.11,.217,.116);
    part(drum,0xffbc59,0,-.281,0,.102,.066,.108);
    part(button,straw,0,-.335,0,.08,.098,.088);
    const arm=joint(body,s*.266,.893,0);arm.rotation.z=s*.173;arms.push(arm);
    part(drum,0x426579,0,-.164,0,.089,.322,.096);
    part(button,0x733c20,0,-.349,-.042,.127,.111,.165);
    part(button,0x302a2b,0,-.423,-.045,.126,.055,.169);
    legs.push(joint(person,s*.133,.478,0));
  }
  for(const g of [ball,button,drum,box])g.dispose();
  // Soft ground contact, without shadow maps, external textures or DOM.
  const blob=new T.Mesh(new T.PlaneGeometry(1.19,.95),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.028,.03,.05,.48*(1.-smoothstep(.006,.248,dot(v,v))));}'
  }));
  blob.rotation.x=-PI/2;blob.position.y=id==='base'?.065:id==='song'?.038:.012;root.add(blob);
  let cycle=0,gait=0,elapsed=0,wave=-1;
  const small=id!=='base'&&id!=='song';
  function rest(){cycle=gait=0;wave=-1;}
  function greet(){wave=0;}
  function pose(dist,dt,reduced,slope=0){
    const sec=clamp(dt,0,.1),pace=sec?dist/sec:0;
    // Run cadence follows *ground gained*. No treadmill against the wall.
    // Limit high-speed strides and automate limb return at a stop.
    cycle=(cycle+min(dist*(small?6.5:2.42),16*sec))%(PI*2);
    gait+=(min(1,pace/(small?2:4))-gait)*(1-exp(-sec*(dist?26:36)));
    if(reduced&&!dist)gait=0;
    if(!reduced)elapsed+=sec;
    if(dist||reduced||wave>=1.2)wave=-1;
    const hello=wave>=0?smooth((wave+.03)/.23)*smooth((1.2-wave)/.28):0;
    if(wave>=0)wave+=sec;
    const swing=sin(cycle)*gait*(reduced?.55:1);
    body.position.y=reduced?0:.048*abs(swing)+.012*sin(elapsed*2.5)+hello*.026;
    body.rotation.z=reduced?0:swing*.048+.057*hello;
    body.rotation.x=reduced?0:-.083*gait;
    body.rotation.y=reduced?0:swing*.121;
    ribbon.rotation.x=reduced?.5:.54-.55*gait+.15*sin(elapsed*5.1)+swing*.16;
    ribbon.rotation.y=reduced?.52:.52-.33*gait+.16*sin(elapsed*3.4);
    for(let i=0;i<2;i++){
      const side=i?1:-1,angle=-side*.79*swing;
      // Anchor the loaded shoe; lift only the recovering one.
      legs[i].rotation.x=angle;
      const toe=sin(angle),up=cos(angle);
      const lift=.10*max(0,-side*cos(cycle))*gait;
      legs[i].scale.y=(.478+.045*toe-hypot(.055*up,.169*toe)-lift)/(.423*up);
      arms[i].rotation.x=side*.61*swing;
      arms[i].rotation.z=side*.173+(i?hello*(2.27+.34*sin(wave*24)):0);
    }
    blob.rotation.x=-PI/2-atan(slope);
    return hello;
  }
  return {root,person,pose,rest,greet};
}

export function createTraveler(T,world,{id=''}={}){
  const {root,person,pose,rest}=createFigure(T,world,id);
  const stride=createStride(),look=new T.Vector3();
  let heading=NaN,target=NaN,dist=0,boom=NaN;
  function stop(){stride.stop();dist=0;rest();}
  function reset(){stop();heading=target=boom=NaN;}
  function walk(input){
    const leg=stride.walk(input);
    dist=hypot(leg.dx,leg.dz);
    if(dist>.00015)target=atan2(-leg.dx,-leg.dz);
    return leg;
  }
  function frame(cam,{x,z,y,yaw,pitch=0,dt=0,reduced=false,ride=false,camera=true,canWalk=free,ground=()=>y}){
    if(ride){root.visible=false;boom=NaN;return;}
    root.visible=true;
    const sec=clamp(dt,0,.1);
    if(!Number.isFinite(heading))heading=yaw+PI;
    if(!Number.isFinite(target))target=heading;
    const turn=atan2(sin(target-heading),cos(target-heading));
    heading+=turn*(1-exp(-sec*23));
    person.rotation.y=heading;
    const stair=id==='xian'&&y>.001&&y<7.449;
    const floor=id==='xian'?(stair ? .085 : y>=7.449 ? .035 : .005):.005;
    root.position.set(x,y+floor,z);
    // Level along sloping paths. Only the soft contact follows the ground;
    // traveler remains upright and the camera doesn't bob with a stride.
    const slope=clamp((ground(x,z+.09)-ground(x,z-.09))/.18,-.5,.5);
    pose(dist,sec,reduced,slope);dist=0;
    const normalDistance=id==='spring'?1.93:id==='xian'?2.84:2.61;
    const size=normalDistance*(id==='eiffel' ? .138 : .118);
    root.scale.setScalar(size);
    if(!camera)return;

    const dx=sin(yaw),dz=cos(yaw);
    // Aim remains parallel to the player's own heading. Keeping the small
    // figure on the right shoulder leaves the lantern and touch stick clear.
    const side=min(.194,cam.aspect*.265);
    const bx=-dx+side*dz,bz=-dz-side*dx;
    const inside=id==='spring'&&z<-.34;
    const outside=id==='spring'&&z>.34;
    const maxBoom=inside?1.52:normalDistance;
    const step=maxBoom/30;
    let d=0,hi=0;
    for(let n=1;n<=30;n++){
      const trial=step*n,sx=x+bx*trial,sz=z+bz*trial;
      if((inside&&sz>-.34)||(outside&&sz<.34)||!canWalk(sx,sz))break;
      const height=ground(sx,sz)-y;
      // Do not cut through a raised terrace on the opposite side of a rail.
      if(abs(height)>trial*.52+.25)break;
      hi=max(hi,height);d=trial;
    }
    if(d<maxBoom-.001)d=max(0,d-.055);
    // Collapse before a collision; extend with a critically short tail so a
    // post at the edge of the path cannot cause rapid zoom in/zoom out.
    boom=!Number.isFinite(boom)||boom>d?d:boom+(d-boom)*(1-exp(-sec*11));
    const reach=smooth((boom-.29)/1.02);
    // Let deliberate sky/ground looks naturally pan past the figure.
    const lens=Math.tan(cam.fov*PI/360),feet=atan(.527*lens);
    const aim=clamp(pitch-(id==='eiffel' ? .155 : .116),-.99,1.15);
    const h=clamp(boom*Math.tan(clamp(feet-aim,-.3,.83)),max(.70,hi+.36),1.97);
    const tilt=clamp(feet-atan2(h,boom),aim-.25,aim+.09);
    let angle=pitch+(tilt-pitch)*reach;
    const depth=boom*reach;
    cam.position.set(x+bx*depth,y+1.65+(h-1.65)*reach,z+bz*depth);
    let modelScale=min(size,(boom+.1)*.134);
    {
      // At the edge you are still on solid ground, but the camera has run
      // out of room behind you. Move over the shoulder and look down at the
      // same traveler instead of switching to an empty first-person view.
      const close=1-smooth((depth-.96)/1.05);
      if(close>0){
        const eye=cam.position.y-y;
        modelScale+=(size*.82-modelScale)*close;
        const track=atan2(floor+modelScale*.84-eye,Math.max(.001,depth))+.17+pitch*.15;
        angle+=(clamp(track,-1.48,1.15)-angle)*close;
      }
    }
    look.set(cam.position.x+dx*cos(angle),cam.position.y+sin(angle),cam.position.z+dz*cos(angle));
    cam.lookAt(look);cam.updateMatrixWorld();
    root.scale.setScalar(modelScale);
  }
  return {root,walk,frame,stop,reset};
}
