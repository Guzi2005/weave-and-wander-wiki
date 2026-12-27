import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {makeWeave,museumIndex,syliankaIndex} from '../public/experience/beads/weave-model.js';
import {wearable} from '../public/experience/beads/weave-wear.js';
import {createAvatarJewelry} from '../public/library/avatar-jewelry.js';

const profile=(_,y)=>.09+Math.min(.11,Math.max(0,.45-y)*.62);
const knot=root=>root.getObjectByName('SyliankaKnot').position;
test('西良卡首行和系绳闭合，绳长分配到前襟、后背与自由端',()=>{
  for(const preset of [museumIndex,syliankaIndex]){
    const d=makeWeave(preset);
    const short=wearable({...d,cordLength:5},{profile});
    const long=wearable({...d,cordLength:40},{profile});
    assert.ok(knot(short).y-knot(long).y>.25);
    const [beads]=long.children;
    assert.equal(beads.geometry.type,'LatheGeometry');
    const {position}=beads.geometry.attributes;
    for(let i=0;i<position.count;i++)assert.ok(Math.hypot(position.getY(i),position.getZ(i))>.1);
    const front=root=>root.getObjectByName('SyliankaFirstRow').geometry.parameters.path;
    assert.ok(front(short).getPoint(.5).y-front(long).getPoint(.5).y>.15);
    assert.ok(Math.abs(front(short).getLength()-front(long).getLength())<.01);
    for(const [i,rope] of long.children.slice(-2).entries()){
      const path=rope.geometry.parameters.path;
      assert.ok(Math.abs(path.getLength()-.7)<.005);
      assert.ok(path.points[0].distanceTo(front(long).getPoint(i))<1e-6);
      assert.ok(path.points.some(p=>p.distanceTo(knot(long))<1e-6));
      assert.ok(path.points.some(p=>p.y>.43));
      for(const p of path.points)assert.ok(Math.hypot(p.x,p.z)>profile(0,p.y));
      assert.ok(path.points.at(-1).y<knot(long).y);
    }
  }
});

test('转身带动珠粒、绳结和自由端，减速后回落且可复位',()=>{
  const root=wearable({...makeWeave(museumIndex),cordLength:40},{profile});
  const beads=root.children[0].instanceMatrix.array,rope=root.children.at(-1).geometry.attributes.position.array;
  const initial=beads.slice(),rest=rope.slice(),origin=knot(root).clone();
  for(let i=0;i<10;i++)root.userData.advance(1/60,.08);
  assert.notDeepEqual(beads,initial);
  assert.notDeepEqual(rope,rest);
  assert.ok(Math.abs(knot(root).x)>.01);
  for(let i=0;i<130;i++){
    root.userData.advance(1/60,0);
    const p=knot(root);
    assert.ok(Math.hypot(p.x,p.z)>=profile(0,p.y));
  }
  assert.ok(knot(root).distanceTo(origin)<.01);
  assert.equal(root.userData.advance(1/60,0),false);
  root.userData.advance(0,0,true);
  assert.deepEqual(beads,initial);
  assert.deepEqual(rope,rest);
});

test('个人形象中的窄领也放长到后背，切换饰品时移除绳结',()=>{
  const model=new T.Group();
  for(const name of ['Head','Spine'])model.add(Object.assign(new T.Group(),{name}));
  const jewelry=createAvatarJewelry(model,()=>{});
  const set=necklaceCordLength=>jewelry.update({jewelry:'necklace',necklacePreset:'sylianka',necklaceWidth:'narrow',necklaceCordLength});
  set(5);
  const high=knot(model).y;
  set(40);
  assert.ok(high-knot(model).y>.25);
  jewelry.advance(.03,0,.15);
  assert.ok(Math.abs(knot(model).x)>.0001);
  jewelry.update({jewelry:'necklace',necklacePreset:'gold'});
  assert.equal(model.getObjectByName('SyliankaKnot'),undefined);
  jewelry.dispose();
});
