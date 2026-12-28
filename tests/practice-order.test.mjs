import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialOrder} from '../public/library/practice-order.js';

test('工艺排序从乱序选项开始，续答保留已选前缀和拖动后的完整顺序',()=>{
  const options=['染','织','纺'];
  assert.deepEqual(initialOrder({options,order:[]}),options);
  assert.deepEqual(initialOrder({options,order:['纺']}),['纺','染','织']);
  assert.deepEqual(initialOrder({options,order:['织','纺','染']}),['织','纺','染']);
});
