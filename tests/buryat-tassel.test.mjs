import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildTasselHat} from '../public/library/buryat-tassel-model.js';

function point(position,index){
  return new T.Vector3().fromBufferAttribute(position,index);
}

test('红缨角帽的帽耳护颈低于前额，密度和尺寸参数改变实际网格',()=>{
  const hat=buildTasselHat({density:.5});
  const larger=buildTasselHat({height:1.25,width:1.15,density:1.5});
  const edge=hat.getObjectByName('BuryatEarAndNapeFur').geometry.attributes.position;
  assert.ok(edge.getY(0)>edge.getY(40)&&edge.getY(0)>edge.getY(80));
  assert.ok(larger.getObjectByName('BuryatFinial').position.y>hat.getObjectByName('BuryatFinial').position.y);
  const silkCount=model=>model.getObjectByName('BuryatRedSilk').geometry.attributes.position.count;
  assert.equal(silkCount(larger),3*silkCount(hat));
  for(const model of [hat,larger])model.traverse(node=>{
    if(!node.isMesh)return;
    assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(node.geometry.attributes.normal.array.every(Number.isFinite));
  });
});

test('红缨随真实头骨转动滞后，急停时回摆并落回帽面，暂停与复位稳定',()=>{
  const head=new T.Group();
  const hat=buildTasselHat({density:.35});
  head.add(hat);
  const advance=hat.userData.advance;
  const pos=hat.getObjectByName('BuryatRedSilk').geometry.attributes.position;
  const anchor=point(pos,0),initial=point(pos,65);
  for(let i=0;i<75;i++)advance(1/60,0,0);
  const resting=point(pos,65);
  for(let i=1;i<=12;i++){
    head.rotation.y=i*.1;
    advance(1/60,head.rotation.y,.1);
  }
  const lag=point(pos,65);
  assert.ok(lag.x<resting.x-.1);
  assert.ok(point(pos,0).distanceTo(anchor)<1e-6);
  assert.equal(advance(1/60,1.2,0,{paused:true}),false);
  assert.deepEqual(point(pos,65),lag);
  let overshoot=false,ticks=0;
  while(ticks<300&&advance(1/60,1.2,0)){
    const tip=point(pos,65);
    const t=(.872-tip.y)/.387;
    assert.ok(Math.hypot(tip.x,tip.z/1.075)>=.324*t-.004);
    overshoot ||= tip.x>resting.x+.005;
    ticks++;
  }
  assert.ok(overshoot&&ticks<300);
  assert.ok(point(pos,65).distanceTo(resting)<.004);
  advance(1/60,0,0,{reset:true});
  assert.ok(point(pos,65).distanceTo(initial)<1e-6);
});

test('红缨角帽的侧母线从毛边上方直达帽尖',()=>{
  const p=buildTasselHat().getObjectByName('BuryatCrown').geometry.attributes.position;
  for(const column of [0,20,40,80]){
    const a=point(p,38*160+column),b=point(p,64*160+column);
    assert.ok(a.lerp(b,.5).distanceTo(point(p,51*160+column))<1e-6);
  }
});
