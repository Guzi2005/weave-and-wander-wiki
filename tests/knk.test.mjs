import test from 'node:test';
import assert from 'node:assert/strict';
import {bookReadings} from '../public/library/book-readings.js';
import sharp from 'sharp';
import data from './fixtures/library-data.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import {russianCostumeBooks} from '../public/library/russian-costume-books.js';
import {catalogDolls} from '../lib/doll-catalogs.mjs';
import {plateIndex} from '../public/library/mudragel-index.js';
import {plates} from '../public/library/mudragel-plates.js';
import {groupIssues,magazineMetadata} from "../public/library/book-index.js";
import {issues,dollBookId,knkBooks} from '../public/library/knk.js';

const records=[...catalogDolls(),...russianCostumeBooks,...knkBooks];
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

test('俄文期刊按实售期号逐期互引，馆藏异号另列',()=>{
  const [journal]=groupIssues(knkBooks.map(record=>({id:record.id,title:record.title,record})).reverse());
  assert.equal(journal.issues.length,106);
  assert.equal(Object.fromEntries(magazineMetadata(journal)).ISSN,'2225-1871');
  const graph=buildRelations({data:{records:structuredClone(records)}});
  for(const [index,{id,bookId}] of [...issues.values()].entries()){
    const {record}=journal.issues[index].item;
    assert.equal(record.id,bookId);
    assert.equal(record.journal.dollId,id);
    const detail=preview.render('asset:'+id);
    assert.ok(detail.includes(record.media[0].path),id);
    assert.ok(detail.includes('class="rm-toc-book" href="#/asset/'+bookId+'"'),id);
    assert.ok(preview.render('asset:'+bookId).includes('href="#/asset/'+id+'"'));
    assert.ok(graph.get('#/asset/'+id).edges.some(e=>e.href==='#/asset/'+bookId));
    assert.ok(graph.get('#/asset/'+bookId).edges.some(e=>e.href==='#/asset/'+id));
  }
  assert.equal(knkBooks[87].journal.libraryNumber,'90');
  assert.equal(knkBooks[83].bookTitles.subtitle,'Женский костюм саамов');
});

test('逐期封面、图书馆全文与实拍尺寸一致',async()=>{
  const readable=[];
  for(const row of issues.values()){
    const book=knkBooks.find(b=>b.id===row.bookId);
    const cover=book.media[0].path;
    assert.equal(cover,'/library/book-covers/knk-cover-'+row.bookId.split('-').at(-1)+'.jpg');
    const {width,height}=await sharp('public'+cover).metadata();
    assert.ok(width>=300&&height>width,cover);
    assert.equal(book.coverSource,row.pdf||row.print);
    if(bookReadings(book.id)){
      readable.push(row.issue);
      assert.equal(bookReadings(book.id)[0][1],row.pdf);
    }
    const photo=await sharp('public'+row.path).metadata();
    assert.deepEqual([photo.width,photo.height],[row.width,row.height]);
    assert.ok(Math.max(photo.width,photo.height)>=390);
  }
  assert.deepEqual(readable,['5','7','14','15','51','63','68','72','88','90']);
});

test('俄罗斯服饰人偶专题按已核款式归并图注，只导航至站内条目',()=>{
  const {html}=plateIndex('');
  assert.doesNotMatch(html,/https?:|target="_blank"|↗/);
  const ids=new Set(plates.flatMap(p=>p.matches.map(m=>m.issue)));
  const cards=[...html.matchAll(/data-figure="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(cards,[...ids]);
  assert.ok(html.includes('#/asset/'+dollBookId));
  for(const issue of ids){
    const item=issues.get(issue);
    assert.ok(html.includes('#/asset/'+item.id));
    assert.ok(html.includes('#/asset/'+item.bookId));
  }
  for(const p of plates){
    assert.ok(html.includes('第 '+p.page+' 页 · '+p.position));
    if(p.pending)assert.ok(html.includes(p.pending));
    for(const m of p.matches)assert.ok(html.includes(m.reason));
  }
});
