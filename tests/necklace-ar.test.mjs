import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {neckPose} from '../public/experience/beads/try-on/neck.js';

function torso(yaw=0){
  const world=[],uv=[];
  for(const [i,x,y] of [[11,.18,0],[12,-.18,0],[23,.14,.45],[24,-.14,.45]]){
    world[i]={x:x*Math.cos(yaw),y,z:-x*Math.sin(yaw)};
    uv[i]={x:.5+world[i].x*500/640,y:.39+y*500/480,visibility:.98};
  }
  return {uv,world};
}
test('necklace anchors at the base of the neck and retains scale on a shoulder turn',()=>{
  for(const yaw of [0,.8,Math.PI/2]){
    const {uv,world}=torso(yaw);
    const p=neckPose(uv,world,640,480,640,480);
    assert.ok(Math.abs(p.x-320)<.001&&p.y<.39*480);
    assert.ok(Math.abs(p.radius-.36*.18*500)<.001);
    assert.ok(Math.abs(new Vector3(1,0,0).applyQuaternion(p.basis).z+Math.sin(yaw))<1e-6);
  }
  const {uv,world}=torso();
  uv[12].visibility=.2;
  assert.equal(neckPose(uv,world,640,480,640,480),null);

  const withFace=torso(0);
  withFace.world[9]={x:.03,y:-.22,z:0};withFace.world[10]={x:-.03,y:-.22,z:0};
  withFace.uv[9]={x:.5+.03*500/640,y:.39-.22*500/480,visibility:.98};
  withFace.uv[10]={x:.5-.03*500/640,y:.39-.22*500/480,visibility:.98};
  const raised=neckPose(withFace.uv,withFace.world,640,480,640,480);
  assert.ok(raised.y<.39*480-raised.radius*.9,'necklace anchor should sit at the true base of the neck');
});
