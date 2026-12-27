import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import fixture from './fixtures/library-data.mjs';

const synthetic=[
  {id:'WW-BIB-ENGC',title:'English Costume',category:'其他',collection_id:'costume_books',media:[]},
  {id:'WW-BIB-ZSDFL-ZG',title:'中国纹样',category:'其他',collection_id:'costume_books',media:[]},
  {id:'WW-BIB-NOT-READABLE',title:'仅有书目与试读',category:'其他',collection_id:'costume_books',
    catalogUrl:'https://example.org/catalog',readingLinks:[['试读','https://example.org/preview']],media:[]}
];

function setup(){
  const data={...fixture,records:[...fixture.records]};
  includePrintBook(data);
  for(const record of synthetic){
    if(!data.records.some(row=>row.id===record.id))data.records.push(record);
  }
  return {data,preview:createAssetPreview(data)};
}

const book=(data,id)=>{
  const record=data.records.find(row=>row.id===id);
  assert.ok(record,id);
  return record;
};
const links=html=>[...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
  .map(([full,href,label])=>({href,label:label.replace(/<[^>]*>/g,'')}));

test('英国服装史与中国纹样专著可在线阅读，保留原版链接和著录小节',()=>{
  const {data,preview}=setup();
  const engc=book(data,'WW-BIB-ENGC');
  assert.equal(bookIndexEntry(engc).readable,true);
  const engHtml=preview.render('asset:'+engc.id);
  assert.ok(links(engHtml).some(({href})=>/^https:\/\/archive\.org\/.*englishcostumepa00calt\.pdf(?:[?#]|$)/i.test(href)));
  assert.match(engHtml,/data-ai-section="[^"]*WW-BIB-ENGC[^"]*:catalog"/);

  const zs=book(data,'WW-BIB-ZSDFL-ZG');
  assert.equal(bookIndexEntry(zs).readable,true);
  const zsHtml=preview.render('asset:'+zs.id);
  const original=links(zsHtml).find(({href})=>/^https:\/\/archive\.org\/.*chineseornament00jone\.pdf(?:[?#]|$)/i.test(href));
  assert.ok(original,'中国纹样英文原版 PDF');
  assert.match(original.label,/英文原版/);
  assert.match(zsHtml,/1867/);
});

test('髹饰录链接台湾电子书阅读器并标记为可读',()=>{
  const {data,preview}=setup();
  const xsl=book(data,'WW-BIB-XSL');
  assert.equal(bookIndexEntry(xsl).readable,true);
  const html=preview.render('asset:'+xsl.id);
  assert.ok(links(html).some(({href})=>href.includes('/zh-tw/book/NTUL-9910003688/reader')));
});

test('四期原刊提供 archive.org PDF 与对应页码，缺页期不冒充完整本',()=>{
  const {data,preview}=setup();
  const issues=[
    ['WW-BIB-LHJ-19101215',24],
    ['WW-BIB-LHJ-19110315',6],
    ['WW-BIB-PR-191303',36],
    ['WW-BIB-PR-192807',96]
  ];
  for(const [id,page] of issues){
    const record=book(data,id);
    assert.equal(bookIndexEntry(record).readable,true,id);
    const html=preview.render('asset:'+id);
    assert.ok(links(html).some(({href})=>/^https:\/\/archive\.org\/[^"]*\.pdf#page=/i.test(href)&&href.endsWith('#page='+page)),
      id+' PDF 第 '+page+' 页');
  }
  const last=preview.render('asset:WW-BIB-PR-192807');
  assert.match(last,/缺原刊第 45–46 页/);
  assert.doesNotMatch(last,/(?<![非不未是])(?:全本|足本|完整收录|完整扫描|完整上传|完整版|完整本)/);
});

test('江户衣服纹样集与配色总鉴各册保留国会图书馆并各有独立维基共享 PDF',()=>{
  const {data,preview}=setup();
  const editions=[
    ...[1014339,1014341,1014345,1014347].map((pid,i)=>['WW-BIB-EDO-DRESS-'+(i+1),pid]),
    ...[1191854,1191860,1191862,1191866,1191868,1191874].map((pid,i)=>['WW-BIB-WADA-SOKAN-'+(i+1),pid]),
    ['WW-BIB-WADA-SOKAN-GUIDE',1911912]
  ];
  const pdfs=new Set();
  for(const [id,pid] of editions){
    book(data,id);
    const html=preview.render('asset:'+id);
    assert.ok(html.includes('https://dl.ndl.go.jp/pid/'+pid),id+' 保留国会图书馆');
    const uploads=links(html).map(({href})=>href)
      .filter(href=>/^https:\/\/(?:upload|commons)\.wikimedia\.org\/.*\.pdf(?:[?#]|$)/i.test(href));
    assert.ok(uploads.length,id+' 维基共享 PDF');
    assert.ok(uploads.some(href=>href.includes(String(pid))),id+' 同一 PID');
    for(const href of uploads)pdfs.add(href.split(/[?#]/)[0]);
  }
  assert.equal(pdfs.size,editions.length);
});

test('只有书目地址和试读链接的书不算可在线阅读',()=>{
  const {data}=setup();
  const entry=bookIndexEntry(book(data,'WW-BIB-NOT-READABLE'));
  assert.equal(entry.readable,false);
  assert.equal(bookIndexMatches(entry,{readable:true}),false);
});

test('新增原刊逐期保留翻页器与 PDF，图版按扫描序定位并标记缺页',async()=>{
  const {magazinePlates}=await import('../public/library/paper-issues.js');
  const {bookReadings}=await import('../public/library/book-readings.js');
  const checked=magazinePlates.filter(i=>i.pages);
  assert.ok(checked.length>=50);
  const urls=new Set();
  for(const item of checked){
    const links=bookReadings(item.id);
    const pdf=links[0][1];
    assert.ok(pdf.startsWith('https://archive.org/download/'+item.item+'/'));
    assert.ok(pdf.endsWith('.pdf'));
    assert.ok(links.some(([,u])=>u===item.url+'/page/n0/mode/1up'));
    assert.ok(item.pdfPage>0&&item.pdfPage<=item.pages);
    assert.equal(links[1][1],pdf+'#page='+item.pdfPage);
    urls.add(pdf);
  }
  assert.equal(urls.size,checked.length);
  assert.match(bookReadings('WW-BIB-PR-193008')[0][0],/缺原刊第 17–18 页/);
  assert.match(bookReadings('WW-BIB-PR-193306')[1][1],/#page=51$/);
});
