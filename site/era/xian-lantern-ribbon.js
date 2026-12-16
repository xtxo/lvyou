// The wish is printable waxed silk attached to the lantern, not a UI overlay.
// UVs are physical lengths so ink is revealed from the roll without stretching.
export function makeRibbon(T) {
  const object=new T.Group();
  object.name='xian-ribbon';
  object.visible=false;
  const W=.144,L=.43,neck=.038,cols=6,rows=29;
  const opacity={value:1};
  const clamp=v=>Math.min(1,Math.max(0,v));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const geometry=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array((cols+1)*(rows+1)*3),3).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array((cols+1)*(rows+1)*2),2).setUsage(T.DynamicDrawUsage);
  const indices=[];
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const n=i*(cols+1)+j;
    indices.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2);
  }
  geometry.setAttribute('position',pos);geometry.setAttribute('uv',uv);geometry.setIndex(indices);
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-.225,0),.40);

  function ornament(pts,r,color){
    return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),8,r,5,false),
      new T.MeshBasicMaterial({color,toneMapped:false}));
  }
  for(const s of [-1,1])object.add(ornament([[0,0,0],[s*.025,-.014,.005],[s*.052,-neck,.005]],.0018,0xb86628));
  const knot=new T.Mesh(new T.SphereGeometry(.006,9,5),new T.MeshBasicMaterial({color:0xfbb858,toneMapped:false}));
  knot.position.set(0,-.004,0);object.add(knot);

  const roller=new T.Mesh(new T.CylinderGeometry(1,1,1,20,1),new T.ShaderMaterial({
    toneMapped:false,uniforms:{coil:{value:1},opacity},
    vertexShader:"varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:[
      "varying vec2 p;uniform float coil,opacity;",
      "void main(){",
      "if(opacity<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;",
      "float edge=1.-smoothstep(.035,.12,min(p.y,1.-p.y));",
      "float shine=.55+.31*sin(6.283185*p.x+1.1)+.26*pow(max(0.,sin(6.283185*p.x+1.1)),6.);",
      "vec3 c=mix(vec3(.77,.39,.16),vec3(1.,.84,.49),shine);",
      "c=mix(c,mix(vec3(.45,.16,.062),vec3(1.,.73,.28),shine),edge*.75);",
      "c*=.91+.09*coil;gl_FragColor=vec4(c,1.);}"
    ].join('\n')
  }));
  const axis=new T.Vector3(0,1,0),rod=new T.Vector3();
  object.add(roller);

  let cloth,texture;
  function silk(){
    const c=document.createElement('canvas');
    c.width=256;c.height=1024;
    const g=c.getContext('2d');
    if(!g)return null;
    const wash=g.createLinearGradient(0,0,256,0);
    [[0,'#a55a38'],[.035,'#d98d54'],[.19,'#efbb7d'],[.48,'#ffdfab'],[.82,'#f6c68a'],[1,'#b36b46']].forEach(([p,v])=>wash.addColorStop(p,v));
    g.fillStyle=wash;g.fillRect(0,0,256,1024);
    const blush=g.createLinearGradient(0,0,0,1024);
    blush.addColorStop(0,'#d16b2180');blush.addColorStop(.16,'#ffebc93f');blush.addColorStop(.65,'#ffebc916');blush.addColorStop(1,'#82321b57');
    g.fillStyle=blush;g.fillRect(0,0,256,1024);
    for(let i=3;i<1024;i+=7){
      g.fillStyle=(i%4===0)?'#fff3cd5a':'#a663291d';g.fillRect(0,i,256,2);
    }
    for(let i=2;i<256;i+=5){
      g.fillStyle='#94582714';g.fillRect(i,0,1,1024);
    }
    let seed=291;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<3500;i++){
      g.fillStyle=i%4?'#6b321b18':'#fff3c261';g.fillRect(rand()*256,rand()*1024,rand()*9+.75,rand()*3+.5);
    }
    g.lineWidth=2.2;g.strokeStyle='#96341ed5';g.strokeRect(13,24,230,977);
    g.lineWidth=1.7;g.strokeStyle='#ffe7a1';g.strokeRect(19,32,218,961);
    g.fillStyle='#a1331b';g.fillRect(12,17,232,18);g.fillRect(12,987,232,16);
    g.fillStyle='#eab065';g.fillRect(17,23,222,4);g.fillRect(17,996,222,3);
    for(const y of [61,955]){
      g.save();g.translate(128,y);g.rotate(Math.PI/4);
      g.fillStyle='#9b2c24';g.fillRect(-14,-14,28,28);
      g.strokeStyle='#ffe4a6';g.lineWidth=2;g.strokeRect(-11,-11,22,22);
      g.restore();
    }
    g.fillStyle='#672014';g.textAlign='center';g.textBaseline='middle';
    g.font='700 143px "Kaiti SC","KaiTi","Noto Serif CJK SC","Songti SC","STSong",serif';
    for(const [j,zh] of [...'岁岁平安'].entries())g.fillText(zh,128,174+220*j,204);
    const map=new T.CanvasTexture(c);map.anisotropy=4;
    return map;
  }

  function build(){
    texture=silk();
    if(!texture)return false;
    const mat=new T.ShaderMaterial({
      toneMapped:false,side:T.DoubleSide,uniforms:{print:{value:texture},opacity},
      vertexShader:[
        "varying vec2 p;varying vec3 n,v;",
        "void main(){p=uv;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;",
        "gl_Position=projectionMatrix*q;}"
      ].join('\n'),
      fragmentShader:[
        "uniform sampler2D print;uniform float opacity;varying vec2 p;varying vec3 n,v;",
        "void main(){",
        "if(opacity<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;",
        "vec3 normal=normalize(n);float facing=abs(dot(normal,normalize(v)));",
        "vec2 sam=vec2(gl_FrontFacing?p.x:1.-p.x,p.y);",
        "vec3 ink=texture2D(print,sam).rgb;",
        "vec3 gold=vec3(.37,.16,.032)*max(0.,smoothstep(.69,1.,p.y)-.03);",
        "vec3 light=ink*(.77+.23*facing)+gold*(ink.r*.64+ink.g*.24);",
        "light+=vec3(.071,.028,.004)*pow(1.-facing,2.);",
        "gl_FragColor=vec4(light,1.);}"
      ].join('\n')
    });
    cloth=new T.Mesh(geometry,mat);cloth.name='xian-blessing-cloth';object.add(cloth);
    return true;
  }

  let visible=false;
  function update(t,{reduced=false,returning=false,sway=0,opacity:alpha=1}={}){
    if(!cloth&&!build())return;
    opacity.value=clamp(alpha);
    object.visible=alpha>.008;
    for(let i=0;i<3;i++)object.children[i].visible=alpha>.4;
    const phase=reduced?1:clamp((t-.04)/.91);
    const open=.035+.965*smooth(phase);
    const len=open*L,wind=reduced?0:smooth(t/.58);
    const spring=(1-phase)*Math.sin(t*9)*.045;
    const returnWind=returning?.39:0;
    let y=-neck,z=0,priorAngle=0;
    let tipZero=0,tipSlope=0;
    for(let i=0;i<=rows;i++){
      const q=i/rows,d=q*len,u=d/L;
      const tail=Math.exp(-(len-d)/(.028-.008*phase));
      const turn=tail*((1-phase)*2.08+phase*.17)
        +wind*u*(.118*Math.sin(15*u-4*t)+.095*Math.sin(8*u-5.5*t)+returnWind)
        +spring*q;
      if(i){const a=(priorAngle+turn)*.5,yStep=len/rows;y-=Math.cos(a)*yStep;z+=Math.sin(a)*yStep;}
      priorAngle=turn;
      const shift=(.011*Math.sin(8*u-2.65*t)+.013*Math.cos(4.5*u-1.9*t)+Math.max(-.013,Math.min(.013,sway)))*u*u*wind
          +(returning?.013:0)*u*u;
      const twist=wind*u*u*(.132*Math.sin(6.4*u-4.35*t)+.088*Math.cos(15*u-1.78*t)+returnWind*.32);
      for(let j=0;j<=cols;j++){
        const x=j/cols*2-1;
        const sx=W*.5*x;
        const p=i*(cols+1)+j;
        pos.setXYZ(p,sx+shift,y-.010*x*x*u*wind*(1-smooth((q-.82)/.18)),z+sx*twist+.016*Math.sin(13*u-2.9*t)*(1-x*x)*u*wind*(1-smooth((q-.82)/.18)));
        uv.setXY(p,j/cols,1-u);
      }
      tipZero=shift;
      tipSlope=twist;
    }
    pos.needsUpdate=true;uv.needsUpdate=true;
    geometry.computeVertexNormals();
    const radius=Math.sqrt(.024**2*(1-phase)+.0048**2);
    roller.position.set(tipZero,y-radius*.25,z+.002);
    roller.scale.set(radius,W*1.045,radius);
    roller.quaternion.setFromUnitVectors(axis,rod.set(1,0,tipSlope).normalize());
    roller.material.uniforms.coil.value=1-phase;
    visible=object.visible;
  }

  function hide(){
    object.visible=false;visible=false;
  }
  return {object,update,hide,get visible(){return visible;}};
}

