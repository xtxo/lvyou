// Run with Node 22.12+ or node --experimental-default-type=module.
import assert from 'node:assert/strict';
import * as T from '../site/assets/three.core.min.js';
import {createTraveler,createStride} from '../site/assets/traveler-avatar.js';
import {gatePaths} from '../site/era/xian.js';

const H=7.45, speed=5.81;
let frames=0, views=0;
for(const fps of [30,60,120])for(const sign of [-1,1]){
  const route=gatePaths(), stride=createStride();
  const dt=1/fps;
  let x=0,z=40,y=0;
  // Walk with the shipped collision integrator, not a graph of hand-picked
  // reachable points. Crossing under a tower must not teleport to its roof.
  function walk(tx,tz,ty){
    stride.stop();
    for(let frame=0;frame<fps*32;frame++){
      const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);
      if(d<.12)break;
      const step=stride.walk({x,z,yaw:Math.atan2(dx,dz),forward:1,speed,dt,canWalk:route.canWalk});
      x=step.x;z=step.z;frames++;
      route.followLayer(x,z);
      const next=route.ground(x,z);
      assert.ok(route.canWalk(x,z)&&Math.abs(next-y)<speed*dt*.43+.001,'step outside route or interrupted height');
      y=next;
      assert.ok(Math.hypot(step.dx,step.dz)>.000001,'stuck at '+[x,z]+' toward '+[tx,tz]);
    }
    assert.ok(Math.hypot(tx-x,tz-z)<.12&&Math.abs(y-ty)<.01,'missed destination '+[tx,tz,ty]);
  }
  walk(0,-44,0);walk(0,-5.27,0);
  walk(sign*16,-5.27,0);walk(sign*16,-34,H);
  assert.ok(!route.canWalk(0,-7)&&!route.canWalk(-16,-2.95)&&!route.canWalk(18.1,-19));
  walk(sign*80.75,-34,H);walk(-sign*80.75,-34,H);
  walk(-sign*20.55,-34,H);walk(-sign*20.55,0,H);
  walk(-sign*80.75,0,H);walk(sign*80.75,0,H);
  walk(sign*20.55,0,H);walk(sign*20.55,-34,H);
  walk(-sign*16,-34,H);walk(-sign*16,-5.27,0);
  walk(0,-5.27,0);walk(0,40,0);
  assert.ok(!route.canWalk(3.2,-34)&&!route.canWalk(20,0)&&!route.canWalk(13.34,-8.96));
}

const probes=[
 [1.77,.05,0],[1.77,-34,0],[8.53,-38.73,0],[8.53,-44.13,0],[2.45,7,0],
 [11,-8.97,0],[13.39,-4.75,0],[16,-5.2,0],[14.84,-13,0],[17.39,-23.99,0],
 [0,0,H],[0,-34,H],[51,2.31,H],[13,2.31,H],[22.44,-7,H],[21,-29.25,H],
 [80.91,2.31,H],[80.91,-36.54,H],[80.91,-31.46,H],[8.72,2.31,H],
 [8.72,-2.31,H],[14.84,-24.13,H],[18.995,-3.29,H],[22.44,-3.31,H]
];
for(const aspect of [1.76,.462,.39]){
  const route=gatePaths(), avatar=createTraveler(T,new T.Scene(),{id:'xian'});
  const cam=new T.PerspectiveCamera(aspect<.9?68:57,aspect,.045,420);
  const point=new T.Vector3();
  for(const [a,z,altitude] of probes)for(const sign of [-1,1]){
    const x=sign*a;
    route.selectLayer({altitude});
    assert.ok(route.canWalk(x,z),'invalid probe '+[x,z,altitude]);
    const y=route.ground(x,z);
    for(let n=0;n<32;n++)for(const pitch of [-1.1,-.6,0,.16,.6,1.1]){
      avatar.reset();
      avatar.frame(cam,{x,z,y,yaw:n*Math.PI/16,pitch,dt:1/60,reduced:true,canWalk:route.canCamera,ground:route.ground});
      const cx=cam.position.x,cz=cam.position.z;
      assert.ok(Math.hypot(cx-x,cz-z)>.23&&route.canCamera(cx,cz),'camera collapsed at '+[x,z,n]);
      for(const height of [.05,.85,1.85]){
        point.copy(avatar.root.position);point.y+=height*avatar.root.scale.y;point.project(cam);
        assert.ok(avatar.root.visible&&Math.abs(point.x)<.94&&Math.abs(point.y)<.94&&Math.abs(point.z)<1,
          'lost traveler at '+[x,z,n,pitch,aspect,height]+' '+point.toArray());
      }
      views++;
    }
  }
}
console.log('Xi’an: '+frames+' connected steps across both tiers at 30/60/120 Hz; '+views+' valid edge views');
