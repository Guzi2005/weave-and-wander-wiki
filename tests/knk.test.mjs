import test from 'node:test';
import assert from 'node:assert/strict';
import data from './fixtures/library-data.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import {russianCostumeBooks} from '../public/library/russian-costume-books.js';
import {catalogDolls} from '../lib/doll-catalogs.mjs';
import {plates} from '../public/library/mudragel-plates.js';
import {issues,dollBookId} from '../public/library/knk.js';

const records=[...catalogDolls(),...russianCostumeBooks];
const preview=createAssetPreview({...data,records});
test('未建站点的原图只在侧栏出现，站名和域名共用自动条幅',()=>{
  const html=preview.render('asset:WW-CAT-FI-1602');
  assert.match(html,/rm-auto-brand[^>]*><strong>Arctic Doll<\/strong><span>arcticdoll.com/);
  assert.equal(html.match(/data-image-original/g)?.length,1);
  assert.match(html,/data-image-original[^>]*1602-2.jpg/);
  assert.doesNotMatch(html,/在来源站查看原图|ap-image-original/);
});
test('正刊与特刊按实刊顺序编目，预告不算实物，再版不重复建档',()=>{
  assert.deepEqual([...issues.keys()],Array.from({length:106},(_,i)=>i<100?String(i+1):'特'+(i-99)));
  assert.match(issues.get('特2').name,/基辅/);
  assert.match(issues.get('特3').name,/切尔克斯/);
  assert.match(issues.get('88').name,/尼夫赫/);
  assert.match(issues.get('91').name,/彼尔米亚克/);
  assert.equal(new Set([...issues.values()].map(x=>x.photo)).size,106);
  assert.equal(new Set([...issues.values()].map(x=>x.print)).size,106);
  assert.equal(issues.get('71').reprint,30);
});
test('逐图引用与图谱双向关联，仅对已核款式生效',()=>{
  const original=plates.filter(p=>p.issue);
  assert.equal(original.length,37);
  assert.equal(original.filter(p=>p.matches.length).length,34);
  assert.deepEqual(original.filter(p=>p.pending).map(p=>p.page),[181,259,260]);
  assert.equal(plates.filter(p=>p.matches.length).length,41);
  const graph=buildRelations({data:{records:structuredClone(records)}});
  const book='#/asset/'+dollBookId;
  for(const p of original)assert.ok(issues.get(p.issue).print);
  for(const [key,item] of issues){
    const refs=plates.filter(p=>p.matches.some(m=>m.issue===key));
    const asset='#/asset/'+item.id;
    assert.equal(graph.get(asset).edges.some(e=>e.href===book),!!refs.length,key);
    assert.equal(graph.get(book).edges.some(e=>e.href===asset),!!refs.length,key);
    if(!refs.length)continue;
    const detail=preview.render('asset:'+item.id);
    for(const plate of refs)assert.ok(detail.includes(plate.url),key);
  }
});
