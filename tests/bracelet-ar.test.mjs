import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {wristPose,trackWrist} from '../public/experience/beads/try-on/wrist.js';

function sample(turn=0,side=1,pixels=800){
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for(const [i,x,y] of [[5,.034,-.07],[9,0,-.08],[13,-.018,-.073],[17,-.036,-.062]]){
    world[i]={x:side*x*Math.cos(turn),y,z:side*x*Math.sin(turn)};
  }
  const uv=world.map(p=>({x:.5+p.x*pixels/640,y:.6+p.y*pixels/480}));
  return wristPose(uv,world,{categoryName:side===1?'Left':'Right'},640,480,640,480);
}

test('bracelet lands on the forearm and rotates around either wrist without collapsing edge-on',()=>{
  for(const side of [-1,1]){
    const front=sample(0,side),edge=sample(Math.PI/2,side);
    assert.ok(front.y>480*.6 && front.x===320);
    assert.ok(Math.abs(edge.radius-front.radius)<1e-6);
    assert.ok(Math.abs(sample(0,side,1200).radius/front.radius-1.5)<1e-6);
    assert.ok(new Vector3(1,0,0).applyQuaternion(edge.basis).z*side>.99);
  }
});

test('wrist selection stays near the wearer and reacquires after a gap',()=>{
  const active=sample(),far={...sample(0,-1),x:active.x+250,radius:active.radius*1.4};
  const next={...active,x:active.x+10};
  assert.equal(trackWrist([active,far],null,0),far);
  const smooth=trackWrist([far,next],active,32);
  assert.ok(smooth.x>active.x && smooth.x<next.x);
  assert.equal(trackWrist([],active,32),null);
  assert.equal(trackWrist([next],active,400),next);
});
