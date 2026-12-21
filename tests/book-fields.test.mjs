import test from 'node:test';
import assert from 'node:assert/strict';
import {bookFieldChanges,readBookFields} from '../public/library/book-fields.js';

test('图书和论文的新增栏位及多段简介与原文校改分开保存',()=>{
  const extra={rows:[['藏书印','某馆'],['页数','233']],intro:'第一段\n第二段'};
  const prior=[0,'著者','作者'];
  assert.deepEqual(readBookFields([prior,...bookFieldChanges(extra)]),extra);
  assert.deepEqual(bookFieldChanges(readBookFields([prior])),[]);
  const broken=bookFieldChanges(extra);
  broken[0][2]='{"intro":"","rows":[[1,2]]}';
  assert.throws(()=>readBookFields(broken));
});
