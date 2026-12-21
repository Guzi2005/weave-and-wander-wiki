import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSheet,splitInline,checkNumber} from '../public/library/section-sheet.js';

test('书目整段录入保留原字段顺序、重复书号、多段简介与网址',()=>{
  const data=parseSheet('出版年\t1984\n绘者：叶应燧\nISBN：0491001304\nISBN：9787100070539\n网址：https://example.org\n  续行\n简介：上\n\n下',
    [{label:'绘者',value:'某人'},{label:'出版年',value:'1983'}],true);
  assert.deepEqual(data.values,['叶应燧','1984']);
  assert.deepEqual(data.extra,{rows:[['ISBN','0491001304'],['ISBN','9787100070539'],['网址','https://example.org\n续行']],intro:'上\n\n下'});
  assert.throws(()=>parseSheet('出版年：1984',[{label:'题名',value:'书'}],true));
  assert.throws(()=>parseSheet('档案编号：x',[],true));
});
test('ISBN 支持带连字符、首位零、末位 X，提示校验错误',()=>{
  assert.equal(checkNumber('ISBN','0-8044-2957-X'),'ISBN-10');
  assert.equal(checkNumber('ISBN','9787100070539'),'ISBN-13');
  assert.match(checkNumber('ISBN-10','9787100070539'),/核对/);
  assert.match(checkNumber('ISBN','9787100070538'),/核对/);
});
test('连续正文修改不丢失未改动的行内节点',()=>{
  assert.deepEqual(splitInline(['参见','图一','。'],'另见图一。'),['另见','图一','。']);
  assert.deepEqual(splitInline(['参见','图一','。'],'参见图二。'),['参见','图二','。']);
  assert.throws(()=>splitInline(['参见','图一','。'],'重写整行'));
});
