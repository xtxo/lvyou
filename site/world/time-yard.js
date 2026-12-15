// Standalone atlas gate, drawn inside the existing 3D island hub.
export function timeGate(T,world,x,z){
  const portal=new T.Group();portal.position.set(x,1.88,z);world.add(portal);
  const base=new T.MeshStandardMaterial({color:'#4f6170',roughness:.55,metalness:.12});
  const stone=new T.MeshStandardMaterial({color:'#83949a',roughness:.85});
  const brass=new T.MeshStandardMaterial({color:'#e6c179',metalness:.32,roughness:.3,emissive:'#4c2610',emissiveIntensity:.7});
  const edge=new T.MeshBasicMaterial({color:'#ffe0a1'});
  function mesh(g,m,y,d=0){const b=new T.Mesh(g,m);b.position.set(0,y,d);portal.add(b);return b}
  mesh(new T.CylinderGeometry(2.24,2.42,.22,32),base,-1.93);
  mesh(new T.CylinderGeometry(1.91,2.13,.17,32),stone,-1.8);
  mesh(new T.TorusGeometry(1.62,.145,9,64),base,0);
  for(const q of [-.119,.119]){
    mesh(new T.TorusGeometry(1.62,.038,7,56),brass,0,q);
    mesh(new T.TorusGeometry(1.43,.021,5,48),edge,0,q);
  }
  const uniforms={time:{value:0}};
  mesh(new T.CircleGeometry(1.55,48),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p;void main(){p=position.xy/1.55;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float time;
      void main(){float r=length(p);float a=atan(p.y,p.x);float n=.5+.5*sin(14.*r+5.*a+1.6*time)+.2*cos(28.*r-9.*a-.7*time);
      float edge=smoothstep(.65,1.,r);float spiral=pow(clamp(n*.63,0.,1.),3.);
      vec3 c=mix(vec3(.1,.37,.51),vec3(.99,.7,.36),clamp(edge+spiral*.37,0.,1.));
      gl_FragColor=vec4(c,(.46+spiral*.35+edge*.12)*(1.-smoothstep(.97,1.,r)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  }),0);
  const gems=new T.InstancedMesh(new T.OctahedronGeometry(.061,0),edge,18);portal.add(gems);
  const matrix=new T.Matrix4();
  for(let i=0;i<18;i++){const a=i*Math.PI/9;matrix.makeTranslation(1.66*Math.cos(a),1.66*Math.sin(a),.13);gems.setMatrixAt(i,matrix)}
  const buoy=new T.Mesh(new T.OctahedronGeometry(.24,0),brass);portal.add(buoy);buoy.position.y=2.05;
  return t=>{uniforms.time.value=t;buoy.rotation.y=t*.62;buoy.position.y=2.05+Math.sin(t*1.55)*.15};
}
