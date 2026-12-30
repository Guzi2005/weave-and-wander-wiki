import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,addNotes,mergeBackup,readBackup,chatURL} from '../public/experience/receipt/book.js';

const samples=[
  {text:'资源\nhttps://example.org',tag:'资源',todo:false},
  {text:'找图',tag:'待办',todo:true},
  {text:'自定义标签',tag:'__proto__',todo:false}
];
test('小票使用打印时的默认色或单次指定的纸色，标签可含特殊名称',()=>{
  const book=blank();
  const [first,second]=addNotes(book,samples);
  assert.equal(first.color,book.tags[2].color);
  book.tags[2].color='#123456';
  assert.notEqual(first.color,book.tags[2].color);
  const [third,fourth]=addNotes(book,[samples[0],{...samples[0],color:'#eeeeee'}]);
  assert.equal(third.color,'#123456');
  assert.equal(fourth.color,'#eeeeee');
  assert.equal(second.done,false);
  assert.equal(book.examples,false);
  assert.deepEqual(book.notes.map(n=>n.number),[4,5,1,2,3]);
  assert.deepEqual(readBackup(JSON.stringify(book)),book);
});
test('备份合并按独立标识去重，保留本机的同名标签、勾选和编号',()=>{
  const a=blank(),b=blank();
  addNotes(a,samples);
  addNotes(b,samples);
  a.tags[2].color='#443322';
  const incoming=()=>readBackup(JSON.stringify(b));
  assert.equal(mergeBackup(a,incoming()),3);
  a.notes[4].done=true;
  assert.equal(mergeBackup(a,incoming()),0);
  assert.equal(a.notes.length,6);
  assert.equal(a.notes[4].done,true);
  assert.equal(a.tags[2].color,'#443322');
  assert.equal(new Set(a.notes.map(n=>n.number)).size,6);
});
test('备份拒绝非法字段，忽略非小票数据',()=>{
  const book=blank();
  addNotes(book,samples);
  for(const change of [{color:'url(bad)'},{id:'bad'},{done:'yes'},{tag:'无记录'},{text:''},{number:99}]){
    const copy=structuredClone(book);
    Object.assign(copy.notes[0],change);
    assert.throws(()=>readBackup(JSON.stringify(copy)));
  }
  book.token='unused';
  book.notes[1].extra='unused';
  assert.ok(!JSON.stringify(readBackup(JSON.stringify(book))).includes('unused'));
});
test('接口仅接受 HTTPS，兼容根地址、版本路径与完整地址',()=>{
  for(const path of ['', '/', '/v1','/v1/','/v1/chat/completions/'])
    assert.equal(chatURL('https://example.org'+path),'https://example.org/v1/chat/completions');
  assert.equal(chatURL('https://example.org/api'),'https://example.org/api/chat/completions');
  for(const url of ['','http://example.org','/service','https://user@example.org','https://example.org?token=a','https://example.org/#frag'])
    assert.throws(()=>chatURL(url));
});
