import test from 'node:test';
import assert from 'node:assert/strict';
import {coverDesign,defaults} from '../public/library/book-cover-design.js';
import {seedUploadTrees} from '../public/library/contribution-trees.js';
import {applyBookCovers,savedCover} from '../public/library/book-cover-edits.js';

test('图书不继承实物兜底标签，仍保留书目主题和实物的分类',()=>{
  const nodes=seedUploadTrees([{id:'kind',label:'其他',dimension:'object-kind'},{id:'book-subject-color',dimension:'book-subject'}],
    {records:[{id:'WW-BIB-GSZM',category:'其他'},{id:'item',category:'其他'}]});
  assert.deepEqual(nodes.find(n=>n.id==='kind').recordIds,['item']);
  assert.deepEqual(nodes.find(n=>n.id==='book-subject-color').recordIds,['WW-BIB-GSZM']);
});

test('线装题签参数限定范围并随封面版本保存，替换时不影响扉页',()=>{
  const design=coverDesign({layout:'线装',color:'#356174',width:90,holes:'6',label:'朱栏',length:64});
  assert.equal(design.width,36);
  assert.deepEqual(coverDesign({color:'red',layout:'x',holes:'5',length:null}),defaults);
  const path='/media/generated.webp';
  const row={id:'book-cover:WW-BIB-TEST',changes:JSON.stringify([[0,'cover',JSON.stringify({original:path,path,design,note:'本站题签'})]])};
  assert.deepEqual(savedCover(row).design,design);
  const page={path:'/title.webp',role:'title-page'};
  const book={id:'WW-BIB-TEST',media:[{path:'/old.webp'},page]};
  applyBookCovers([book],[row]);
  assert.deepEqual(book.media.map(m=>m.path),[path,page.path]);
  assert.equal(book.coverNote,'本站题签');
});
