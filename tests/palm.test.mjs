import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAN_DIAMETER_M,palmPose,selectPalm,smoothPose} from '../public/experience/palm/tracking.js';
import {recoverHighlights} from '../public/experience/palm/exposure.js';
import {createAnchorFilter,heartAnchor,shoulderAnchor} from '../public/experience/palm/anchors.js';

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
    for (const angle of [0,.5,Math.PI/2,-.6,Math.PI,Math.PI+.5]) {
      const p=poseAt(angle,side);
      close(p.diameter,CAN_DIAMETER_M*1800*1.25);
      close(p.normal.x,0);
      assert.ok(p.normal.y>=Math.cos(Math.PI/6)-1e-8);
      close(Math.hypot(...Object.values(p.normal)),1);
      const mirrored=poseAt(angle,side,true);
      close(mirrored.x,300-p.x);
      close(mirrored.y,p.y);
      close(mirrored.diameter,p.diameter);
    }
    close(poseAt(.5,side).normal.z,poseAt(Math.PI+.5,side).normal.z);
  }
});

test('selfie view reflects the lateral component of the support normal',()=>{
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for (const [i,x] of [[5,.03],[9,.01],[13,-.01],[17,-.03]]) world[i]={x,y:-.08,z:x+.04};
  const uv=world.map(p=>({x:.5+p.x*3,y:.7+p.y*3}));
  const args=[uv,world,{categoryName:'Right',score:.99},640,480,640,480];
  const a=palmPose(...args,false), b=palmPose(...args,true);
  assert.ok(Math.abs(a.normal.x)>.2);
  close(a.normal.x,-b.normal.x);
  close(a.normal.z,b.normal.z);
});

test('holds the active hand and smooths the normal when handedness flickers',()=>{
  const a=poseAt(.01), b=poseAt(.8), other={...b,hand:'Left',diameter:b.diameter*2};
  assert.equal(selectPalm([other,b],a),b);
  assert.equal(selectPalm([other,b],null),other);
  assert.ok(smoothPose(a,other,40).diameter<other.diameter);
  assert.equal(smoothPose(a,null,50),null);
  const mixed=smoothPose(a,b,40);
  assert.ok(mixed.normal.z>a.normal.z && mixed.normal.z<b.normal.z);
  close(Math.hypot(...Object.values(mixed.normal)),1);
});

test('anchor filter bridges brief losses, rejects a one-frame jump and releases an absent target',()=>{
  const filter=createAnchorFilter(), p=poseAt(.5);
  assert.equal(filter(p,0),null);
  assert.equal(filter(p,90),p);
  assert.equal(filter(null,400),p);
  assert.equal(filter({...p,x:p.x+500},450),p);
  assert.ok(filter({...p,hand:'Left'},500));
  const shoulder={...p,kind:'shoulder',x:p.x+300};
  assert.equal(filter(shoulder,550).kind,'palm');
  assert.equal(filter(shoulder,1120).kind,'shoulder');
  assert.equal(filter(null,1900),null);
});

test('heart anchor sits above the gesture and an ordinary open palm stays a palm',()=>{
  const world=Array.from({length:21},()=>({x:0,y:-.065,z:0}));
  Object.assign(world[0],{y:0});Object.assign(world[5],{x:.032});Object.assign(world[17],{x:-.032});
  world[8]={x:.017,y:-.102,z:0};world[4]={x:.006,y:-.098,z:.006};
  const screen=world.map(p=>({x:300+p.x*900,y:200+p.y*900}));
  const hand={world,screen,palm:{kind:'palm',diameter:60}};
  assert.ok(heartAnchor([hand]).y<screen[8].y);
  for (const tip of [12,16,20]) world[tip].y=-.14;
  assert.equal(heartAnchor([hand]),null);
  const other={...hand,screen:screen.map(p=>({x:600-p.x,y:p.y}))};
  for(const [idx,x,y] of [[0,210,240],[5,240,140],[6,260,115],[8,298,135],[4,298,193]]) {
    screen[idx]={x,y};other.screen[idx]={x:600-x,y};
  }
  const pair=heartAnchor([hand,other]);
  assert.equal(pair.hand,'pair');close(pair.x,300);assert.ok(pair.y<115);
});

test('shoulder placement preserves the selected visible side and follows mirror and crop',()=>{
  const points=[];points[11]={x:.3,y:.55,visibility:.99};points[12]={x:.7,y:.58,visibility:.99};
  const args=[points,null,640,480,640,480];
  const prev={kind:'shoulder',hand:'Right'};
  const p=shoulderAnchor(...args,false,prev), mirror=shoulderAnchor(...args,true,prev);
  assert.equal(p.hand,'Right');close(p.x+mirror.x,640);assert.ok(p.y<.58*480);
  points[12].visibility=.15;
  assert.equal(shoulderAnchor(...args,false,prev).hand,'Left');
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
