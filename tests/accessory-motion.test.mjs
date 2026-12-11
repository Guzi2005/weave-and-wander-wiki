import test from 'node:test';
import assert from 'node:assert/strict';
import {accessoryMotion} from '../public/library/accessory-motion.js';
import {wornStrand,heldWork} from '../public/library/workshop-look.js';
import {makePreset} from '../public/experience/beads/model.js';
import {makeAigalaPreset} from '../public/experience/aigala/model.js';

test('转身滞后、离心抬起、急停回摆在不同帧率下保持一致',()=>{
  function simulate(fps){
    const advance=accessoryMotion(),dt=1/fps;
    let state;
    for(let i=0;i<fps/2;i++)state=advance(dt,3*dt);
    const {angle,lift}=state;
    assert.ok(angle<0&&lift>0);
    let rebound=false;
    for(let i=0;i<5*fps;i++){
      state=advance(dt,0);
      if(state?.angle>0)rebound=true;
    }
    assert.ok(rebound);
    assert.equal(state,null);
    return [angle,lift];
  }
  const low=simulate(30),high=simulate(120);
  low.forEach((v,i)=>assert.ok(Math.abs(v-high[i])<1e-6));
});

test('珠链固定后颈，绳珠同步，反转与重置不会累积偏移',()=>{
  const necklace=wornStrand(makePreset(3),true,()=>.16);
  const [cord,...beads]=necklace.children;
  const pos=cord.geometry.attributes.position;
  const rest=pos.array.slice(),bottom=beads.reduce((a,b)=>a.position.y<b.position.y?a:b);
  const p=bottom.position.clone();
  const step=necklace.userData.advance;
  for(let i=0;i<12;i++)step(1/60,.055);
  assert.ok(bottom.position.x<p.x-.005);
  assert.ok(Math.abs(pos.getX(0)-rest[0])<1e-6);
  assert.ok(pos.getX(40*7)<rest[40*7*3]-.005);
  for(let i=0;i<12;i++)step(1/60,-.055);
  assert.ok(bottom.position.x>p.x);
  step(1/60,2,true);
  assert.ok(bottom.position.distanceTo(p)<1e-6);
  assert.ok(pos.array.every((x,i)=>Math.abs(x-rest[i])<1e-6));
  assert.ok(necklace.children.every(o=>o.material.isMeshBasicMaterial));
});

test('手持艾格拉沿用角色平涂材质，流苏独立绕结点回摆',()=>{
  const work=heldWork(makeAigalaPreset(0));
  work.traverse(o=>{if(o.isMesh)assert.ok(o.material.isMeshBasicMaterial);});
  const branch=work.getObjectByName('HangingTails').children[0];
  work.userData.tails(1/30,.1);
  assert.ok(branch.rotation.z<0);
  work.userData.tails(1/30,0,true);
  assert.equal(branch.rotation.z,0);
  assert.ok(branch.position.length()<1e-7);
});
