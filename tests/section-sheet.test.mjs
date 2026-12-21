import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSheet,checkNumber} from '../public/library/section-sheet.js';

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
test('行首一到六个井号加空格生成真实标题，保留普通井号',async()=>{
  const {headingLine}=await import('../public/library/section-blocks.js');
  for(let i=1;i<=6;i++)assert.deepEqual(headingLine('#'.repeat(i)+' 标题'),{level:i,text:'标题'});
  for(const text of ['#书号','文中 # 标题','####### 文本'])assert.deepEqual(headingLine(text),{level:0,text});
});
