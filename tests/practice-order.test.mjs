import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialOrder,resultRanks} from '../public/library/practice-order.js';

test('工艺排序从乱序选项开始，续答保留已选前缀和拖动后的完整顺序',()=>{
  const options=['染','织','纺'];
  assert.deepEqual(initialOrder({options,order:[]}),options);
  assert.deepEqual(initialOrder({options,order:['纺']}),['纺','染','织']);
  assert.deepEqual(initialOrder({options,order:['织','纺','染']}),['织','纺','染']);
});

test('揭晓按正确顺序定位原行，不改写用户作答，复看仍能对照',()=>{
  const order=Object.freeze(['织','染','纺','裁']);
  const answers=['纺','织','染','裁'];
  const ranks=resultRanks(order,answers);
  assert.deepEqual(ranks,[2,0,1,3]);
  assert.deepEqual(ranks.map(i=>order[i]),answers);
  assert.deepEqual(resultRanks(answers,answers),[0,1,2,3]);
});
