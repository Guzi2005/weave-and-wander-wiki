import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {blank,addNotes,readBackup} from '../public/experience/receipt/book.js';
import {parseReceipts} from '../public/experience/receipt/parse.js';
import {referenceParts,webURL,illustration,illustrations,artURL} from '../public/experience/receipt/references.js';
import {restorePhotos} from '../public/experience/receipt/photos.js';

test('票内链接保留中文标点、括号与站内路径',()=>{
  const parts=referenceParts('参考[图录](https://example.org/item_(A))，另见 (https://example.org/item_(B))。#/experience/swatches');
  assert.deepEqual(parts.map(p=>p.text),['参考','图录','，另见 (','https://example.org/item_(B)',')。','#/experience/swatches']);
  assert.deepEqual(parts.filter(p=>p.href).map(p=>p.href),['https://example.org/item_(A)','https://example.org/item_(B)','/#/experience/swatches']);
  assert.equal(webURL('www.example.org'),'https://www.example.org/');
  for(const url of ['javascript:alert(1)','file:///tmp/1','https://me:password@example.org','//example.org','data:text/html,hello']){
    assert.equal(webURL(url),'');
    assert.throws(()=>parseReceipts(JSON.stringify([{text:'图录',url}])));
  }
});

test('AI 资源可带来源和插画，不可指定本地图片编号',()=>{
  const row={text:'资料',url:'https://example.org/item',label:'图录',art:'pattern'};
  const entries=parseReceipts(JSON.stringify([{...row,photo:crypto.randomUUID()}]));
  assert.deepEqual(entries,[{...row,tag:'资源',todo:false}]);
  const book=blank();
  addNotes(book,entries);
  assert.deepEqual(readBackup(JSON.stringify(book)),book);
  for(const art of illustrations) assert.ok(existsSync('public'+artURL(art)));
  assert.equal(illustration({text:'制作配色色卡'})[0],'swatches');
  assert.equal(illustration({text:'制作配色色卡',art:'none'}),undefined);
});

test('含图备份拒绝缺失或格式错误的图像，跳过重复导入',async()=>{
  const book=blank(),photo=crypto.randomUUID();
  addNotes(book,[{text:'参考',tag:'资源',todo:false,photo}]);
  const incoming=readBackup(JSON.stringify(book));
  assert.deepEqual(incoming,book);
  for(const images of [{},{[photo]:'data:image/svg+xml,<svg/>'},{[photo]:'https://example.org/media.jpg'}]){
    await assert.rejects(restorePhotos(incoming,images,blank()),/配图无效/);
  }
  assert.deepEqual(await restorePhotos(incoming,{},book),[]);
});
