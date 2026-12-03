import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAN_DIAMETER_M,palmPose,selectPalm,smoothPose} from '../public/experience/palm/tracking.js';
import {recoverHighlights} from '../public/experience/palm/exposure.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`);

// Rotate an open palm around the camera x axis and project at 1800 px/m.
function poseAt(angle,side=1,mirror=false) {
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for (const [i,x,y] of [[5,.035,-.075],[9,.012,-.08],[13,-.012,-.076],[17,-.034,-.064]]) {
    world[i]={x:side*x,y:y*Math.cos(angle),z:-y*Math.sin(angle)};
  }
  const uv=world.map(({x,y})=>({x:.58+x*1800/640,y:.7+y*1800/480}));
  return palmPose(uv,world,{categoryName:side===1?'Right':'Left',score:.92},640,480,300,600,mirror);
}

test('can diameter follows metric scale at arbitrary camera angles including edge-on, for both hands',()=>{
  for (const side of [1,-1]) {
    for (const angle of [0,.5,Math.PI/2,-.6]) {
      const p=poseAt(angle,side);
      close(p.diameter,CAN_DIAMETER_M*1800*1.25);
      close(p.normal.x,0);
      close(p.normal.y,Math.sin(angle));
      close(p.normal.z,Math.cos(angle));
      const mirrored=poseAt(angle,side,true);
      close(mirrored.x,300-p.x);
      close(mirrored.y,p.y);
      close(mirrored.diameter,p.diameter);
    }
    assert.equal(poseAt(Math.PI,side),null);
  }
});

test('selfie view reflects the lateral component of the support normal',()=>{
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for (const [i,x] of [[5,.03],[9,.01],[13,-.01],[17,-.03]]) world[i]={x,y:-.08,z:x};
  const uv=world.map(p=>({x:.5+p.x*3,y:.7+p.y*3}));
  const args=[uv,world,{categoryName:'Right',score:.99},640,480,640,480];
  const a=palmPose(...args,false), b=palmPose(...args,true);
  assert.ok(Math.abs(a.normal.x)>.6);
  close(a.normal.x,-b.normal.x);
  close(a.normal.z,b.normal.z);
});

test('holds the active hand, smooths its normal, and resets on hand change or loss',()=>{
  const a=poseAt(.1), b=poseAt(.8), other={...b,hand:'Left',diameter:b.diameter*2};
  assert.equal(selectPalm([other,b],a),b);
  assert.equal(selectPalm([other,b],null),other);
  assert.equal(smoothPose(a,other,40),other);
  assert.equal(smoothPose(a,null,50),null);
  const mixed=smoothPose(a,b,40);
  assert.ok(mixed.normal.y>a.normal.y && mixed.normal.y<b.normal.y);
  close(Math.hypot(...Object.values(mixed.normal)),1);
});

test('exposure recovery expands residual detail within a washed-out highlight',()=>{
  const w=120,h=80, pixels=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=(y*w+x)*4, v=x%4<2?226:249;
    pixels.set([v,v,v,255],i);
  }
  const clipped=recoverHighlights(pixels,w,h);
  close(clipped,.5);
  assert.ok(pixels[8]-pixels[0]>55);
  assert.equal(pixels[3],255);
});
