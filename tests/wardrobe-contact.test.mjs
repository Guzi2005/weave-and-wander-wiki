import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,CylinderGeometry} from '../public/vendor/three/build/three.module.js';
import {parseWear,wearPlan,addWear,reverseWear} from '../public/library/wear-order.js';
import {createLayerFit} from '../public/library/wear-fit.js';
import {meridianLift} from '../public/experience/flat-cut/joint-controls.js';

test('个人换装的存档由内到外，外侧拖放、隐藏与组合可以往返',()=>{
  const s={bottom:'pleated'};
  addWear(s,'plainApron','plain-apron');
  addWear(s,'bottom','bark-skirt','bottom');
  const plan=wearPlan(s);
  assert.deepEqual(plan.order,['top','bottom','bottom:bark-skirt','plainApron','shoes']);
  plan.groups=[['top','bottom']];
  plan.hidden=['bottom:bark-skirt'];
  assert.deepEqual(reverseWear(reverseWear(plan)),plan);
  assert.deepEqual(parseWear(JSON.stringify(plan)),plan);
  assert.equal(parseWear(JSON.stringify({...plan,hidden:['missing']})),null);
});
test('旋转身体后外裙仍跟随内裙，重复投影不累积且可恢复网格',()=>{
  const model=new Group(),fit=createLayerFit(model);
  const inner=new Mesh(new CylinderGeometry(.32,.32,.4,64,15));
  const outer=new Mesh(new CylinderGeometry(.29,.29,.4,64,15));
  inner.position.y=outer.position.y=.77;
  model.add(inner,outer);
  const pos=outer.geometry.attributes.position,src=pos.array.slice();
  fit.fit({bottom:inner,'bottom:pleated':outer},['bottom','bottom:pleated'],{});
  model.rotation.y=1.5;
  inner.scale.setScalar(1.45);
  fit.resolve();
  assert.ok(pos.getZ(0)>.39);
  const z=pos.getZ(0);
  fit.release();fit.resolve();
  assert.ok(Math.abs(pos.getZ(0)-z)<1e-5);
  fit.reset();assert.deepEqual(pos.array,src);
});
test('髋膝前屈消耗裙长，前摆提起，背侧与腰头保持原位',()=>{
  const n=96,depth=new Float32Array(n*n).fill(.17);
  const still=meridianLift(depth,n,n,.01);
  assert.ok(Math.max(...still)<.00001);
  for(let j=0;j<n;j++)for(let k=-12;k<=12;k++)depth[j*n+(k+n)%n]+=.38*Math.max(0,1-Math.abs(j-51)/18);
  const lift=meridianLift(depth,n,n,.01);
  assert.ok(lift[0]>.1&&lift[0]<.38);
  assert.ok(Math.abs(lift[48])<1e-6);
  assert.equal(lift[n*(n-1)],0);
  assert.ok(Math.abs(lift[n-1]-lift[1])<.00001);
  assert.ok(Math.abs(lift[n-1]-lift[0])<lift[0]/100);
});
