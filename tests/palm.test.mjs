import {test} from 'node:test';
import assert from 'node:assert/strict';
import {palmPose, smoothPose, supportGesture} from '../public/experience/palm/tracking.js';

const points = Array.from({length:21}, () => ({x:0.55,y:0.6}));
points[0] = {x:0.55,y:0.8};
points[5] = {x:0.50,y:0.55};
points[17] = {x:0.60,y:0.55};
const close = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-8);

test('feet follow the palm through portrait cropping and front-camera mirroring', () => {
  const back = palmPose(points,640,480,300,600,false);
  const front = palmPose(points,640,480,300,600,true);
  close(back.x,190);
  close(front.x,110);
  close(back.y,405.75);
  close(front.y,back.y);
  close(front.size,back.size);
  close(back.size,108);
});

test('only an open palm facing up can support a character in the selected camera view', () => {
  for (const side of [1,-1]) {
    const hand = {categoryName:side===1?'Right':'Left',score:.95};
    const world = Array.from({length:21},()=>({x:0,y:0,z:0}));
    world[5] = {x:side*.04,y:-.04,z:.06};
    world[17] = {x:-side*.04,y:-.04,z:.06};
    for (const tip of [8,12,16,20]) {
      world[tip-2].y = -.08;
      world[tip].y = -.11;
    }
    assert.equal(supportGesture(world,world,hand),'ready');
    assert.equal(supportGesture(world,world,{...hand,score:.55}),'uncertain');
    const back = world.map(p=>({...p,x:-p.x}));
    assert.equal(supportGesture(back,back,hand),'turn');
    assert.equal(supportGesture(back,back,hand,true),'turn');
    const flatToLens = world.map(p=>({...p,z:0}));
    assert.equal(supportGesture(flatToLens,flatToLens,hand),'lift');
    assert.equal(supportGesture(flatToLens,flatToLens,hand,true),'ready');
    for (const tip of [8,12,16,20]) world[tip].y = -.05;
    assert.equal(supportGesture(world,world,hand),'open');
    assert.equal(supportGesture([],[],hand),'uncertain');
  }
});

test('tracking hides on loss, smooths small movements and reacquires without a stale anchor', () => {
  const a = {x:20,y:30,size:10}, b = {x:200,y:130,size:20};
  assert.equal(palmPose([],640,480,400,300,true),null);
  assert.equal(smoothPose(a,null,80),null);
  assert.equal(smoothPose(null,b,20),b);
  assert.equal(smoothPose(a,b,600),b);
  const smoothed = smoothPose(a,b,40);
  assert.ok(smoothed.x>a.x && smoothed.x<b.x);
  assert.ok(smoothed.size>a.size && smoothed.size<b.size);
});
