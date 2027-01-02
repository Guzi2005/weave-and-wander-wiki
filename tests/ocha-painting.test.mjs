import test from 'node:test';
import assert from 'node:assert/strict';
import {painting as p,ochaResources} from '../public/library/ocha.js';
import {imageLibrary} from '../public/library/image-library.js';
import {buildRelations} from '../public/library/relations.js';
import {japaneseIndex} from '../public/library/japanese-motif-index.js';

test('日本画与油画并列且校方图录分记描绘年代与绘制年代',()=>{
  const page=href=>imageLibrary({records:[]},new URLSearchParams(href.split('?')[1])).html;
  const root=page(p.category.split('&category')[0]);
  assert.match(root,/油画/);assert.match(root,/日本画/);
  assert.ok(page(p.category).includes(p.href));
  const html=page(p.href);
  for(const value of [p.creator,p.ja,p.date,p.depicted,p.index,p.plate.url,p.rights.url,p.size,'entry-language-flag'])assert.ok(html.includes(value),value);
  assert.ok(html.includes('href="'+p.image+'"'));
  const archive=ochaResources.find(r=>r.id==='ocha-archive');
  assert.ok(archive.siteImages.some(a=>a.homepage&&a.src===archive.cover));
  const index=japaneseIndex(()=>'',()=>'');
  assert.equal(index.split('href="https://www.rekihaku.ac.jp/GAZO/data7/').length-1,73);
  assert.doesNotMatch(index,/src="https:\/\/www.rekihaku.ac.jp\/GAZO/);
  assert.ok(!html.includes('src="'+p.image+'"'));
  assert.match(japaneseIndex(()=>'',()=>''),/item=da0024-4/);
});
test('学校、图书馆、数字档案和矢絣双向返回画作',()=>{
  const graph=buildRelations({data:{records:[]},state:{}});
  for(const href of [...ochaResources.map(r=>'#/research/item/'+r.id),p.index]){
    assert.ok(graph.get(href).edges.some(e=>e.href===p.href));
    assert.ok(graph.get(p.href).edges.some(e=>e.href===href));
  }
});
