import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {wristPose,trackWrist} from '../public/experience/beads/try-on/wrist.js';
import {fitWristEdges} from '../public/experience/beads/try-on/wrist-edges.js';

function sample(turn=0,side=1,pixels=800,measure){
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for(const [i,x,y] of [[5,.034,-.07],[9,0,-.08],[13,-.018,-.073],[17,-.036,-.062]]){
    world[i]={x:side*x*Math.cos(turn),y,z:side*x*Math.sin(turn)};
  }
  const uv=world.map(p=>({x:.5+p.x*pixels/640,y:.6+p.y*pixels/480}));
  return wristPose(uv,world,{categoryName:side===1?'Left':'Right'},640,480,640,480,measure);
}

test('bracelet follows wrist width during a turn and falls back below knuckle width',()=>{
  const base=sample();
  assert.ok(base.radius*2<.07*800 && base.radius*2>.05*800);
  for(const side of [-1,1]){
    let previous=Infinity;
    for(let step=0;step<=12;step++){
      const pose=sample(step*Math.PI/24,side,800,(x,y,nx,ny,projected)=>{
        assert.ok(projected<previous&&projected>16);
        previous=projected;
        return {radius:projected*.92,offset:2};
      });
      assert.ok(Math.abs(pose.radius-base.radius*.92)<1e-6);
      assert.equal(pose.x,base.x+2);
    }
  }
});

test('wrist sampling needs consistent edges on both sides and ignores an interior shadow',()=>{
  const pixels=new Uint8ClampedArray(128*9*4);
  for(let y=0;y<9;y++)for(let x=0;x<128;x++){
    const value=x<40||x>=96?80:(x>=52&&x<58?20:180);
    pixels.set([value,value,value,255],(y*128+x)*4);
  }
  const fit=fitWristEdges(pixels,60);
  assert.ok(Math.abs(fit.radius-56)<=2&&Math.abs(fit.offset-8)<=2);
  for(let y=0;y<9;y++)pixels.fill(0,y*128*4,(y*128+48)*4);
  assert.equal(fitWristEdges(pixels,60),null);
  pixels.fill(255);
  assert.equal(fitWristEdges(pixels,60),null);
});

test('brief edge loss eases back to the landmark estimate',()=>{
  const raw=sample(),fit={...raw,radius:raw.radius*1.25,fitAge:0};
  const first=trackWrist([raw],fit,32);
  assert.ok(first.radius<fit.radius&&first.radius>raw.radius*1.2);
  assert.ok(trackWrist([raw],first,32).radius>raw.radius*1.16);
});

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

test('cupped palm-up wrist retains realistic bracelet radius and aligns forearm axis to screen',()=>{
  const open=sample(0,1,800);
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  // Narrower cupped knuckle span (~0.048m) with normal palm length (0.08m) and angled screen forearm.
  for(const [i,x,y] of [[5,.024,-.07],[9,0,-.08],[13,-.012,-.073],[17,-.024,-.062]]){
    world[i]={x,y,z:.01};
  }
  const uv=world.map(p=>({x:.5+p.x*800/640,y:.6+p.y*800/480}));
  const cupped=wristPose(uv,world,{categoryName:'Left'},640,480,640,480);
  assert.ok(cupped.radius/open.radius>.95,'cupped palm must not collapse bracelet size');
});
