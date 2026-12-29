import test from 'node:test';
import assert from 'node:assert/strict';
import {placeWear,wearPlan} from '../public/library/wear-order.js';

test('衣橱按落点插入、移到末尾，点击仍用默认顺序',()=>{
  const plan={order:['current','cut1','cut2'],groups:[]};
  placeWear(plan,'cut2','cut1');
  assert.deepEqual(plan.order,['current','cut2','cut1']);
  placeWear(plan,'cut1','current');
  placeWear(plan,'cut2',undefined);
  assert.deepEqual(plan.order,['cut1','current','cut2']);
  placeWear(plan,'cut1',null);
  assert.deepEqual(plan.order,['current','cut2','cut1']);
});

test('衣橱移动已穿衣物保持组合完整且可回读',()=>{
  const plan={order:['top','bottom','shoes','plainApron'],groups:[['top','bottom']],colors:{}};
  placeWear(plan,'bottom','plainApron');
  placeWear(plan,'top','bottom');
  assert.deepEqual(plan.order,['shoes','top','bottom','plainApron']);
  assert.deepEqual(wearPlan({plainApron:'plain-apron',wearLayers:JSON.stringify(plan)}),plan);
});
