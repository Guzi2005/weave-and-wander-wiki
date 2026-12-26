import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasRecords} from '../public/atlas.js';
import {createAssetPreview,renderBookshelf} from '../public/library/asset-preview.js';
import {bookIndexEntry,bookIndexMatches,bookShelfRows} from '../public/library/book-index.js';
import {researchPapers,dcJsonLd} from '../public/library/research-papers.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import fixture from './fixtures/library-data.mjs';

test('论文按标签单独排在中外图书之后，题名、主题、DOI 与可读性均可检索',()=>{
  const db={data:{records:[]},state:{records:{}}};
  const papers=atlasRecords(db).filter(r=>r.dc);
  assert.equal(papers.length,researchPapers.length);
  assert.equal(new Set(papers.map(p=>p.id)).size,16);
  const books=[{id:'a',title:'书'},{id:'b',title:'Book'},...papers,{id:'c',title:'中文论文',_tagIds:['book-format-paper']}];
  const rows=bookShelfRows(books);
  assert.deepEqual(rows.map(r=>[r.id,r.items.length]),[['chinese',1],['foreign',1],['papers',17]]);
  const html=renderBookshelf(books.map(record=>({id:record.id,title:record.title,record})));
  assert.equal(html.match(/class="ap-book ap-paper"/g).length,17);
  assert.equal(html.match(/class="ap-paper-scan"/g).length,14);
  const articles=bookShelfRows(atlasRecords(db)).find(r=>r.id==='papers');
  assert.ok(articles.items.some(r=>r.id==='WW-BIB-GREG-2010'));
  const entries=papers.map(p=>bookIndexEntry(p));
  assert.equal(entries.filter(e=>bookIndexMatches(e,{subject:'论文 托加',term:'10.2312/gch.20191351'})).length,1);
  assert.equal(entries.filter(e=>bookIndexMatches(e,{subject:'论文',readable:true})).length,14);
});

test('论文详情区分摘要与原文，导出保留 Dublin Core 类型、作者、出处和标识',()=>{
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...researchPapers]});
  for(const record of researchPapers){
    const html=preview.render('asset:'+record.id);
    assert.ok(html.includes('data-ai-section="'+record.id+':catalog"'));
    assert.ok(html.includes('data-ai-section="'+record.id+':intro"'));
    assert.ok(html.includes(encodeURIComponent(dcJsonLd(record.dc))));
    const dc=JSON.parse(dcJsonLd(record.dc));
    assert.deepEqual(dc.creator,record.dc.creator);
    assert.ok(dc.isPartOf && dc.bibliographicCitation && dc.identifier);
    assert.equal(dc.type[0],'http://purl.org/dc/dcmitype/Text');
    assert.equal(dc.type[1].split('/').pop(),record.source.documentType==='D/OL'?'c_46ec':record.source.documentType==='R/OL'?'c_8042':record.source.documentType==='C/OL'?'c_5794':'c_6501');
    if(!record.paper.readable)assert.match(html,/>摘要<\/a>/);
  }
});

test('寺田朋代论文复用书架封面，提供引用、原文、捻梅摘译与末页注释',()=>{
  const record=researchPapers.find(r=>r.id==='WW-BIB-TERADA-UME-2013');
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...researchPapers]});
  const html=preview.render('asset:'+record.id);
  for(const value of ['ap-paper-face','ap-paper-scan',record.paper.firstPage,'复制引用',record.dc.bibliographicCitation,
    record.dc.identifier+'#page=5',record.dc.identifier+'#page=8','原文 PDF · 8 页','第 331 页','芯を中心にねじったように',
    'data-ai-section="'+record.id+':excerpt"><h2>原文摘录</h2>'])assert(html.includes(value),value);
  assert(html.includes('href="'+record.dc.identifier+'" target="_blank"'));
});

test('HistoVeaR 作为复原工作室类站点收录一次，保留研究进展来源',()=>{
  const sites=withResearchPresets().filter(r=>r.id==='histovear');
  assert.equal(sites.length,1);
  assert.equal(sites[0].kind,'websites');
  assert.equal(sites[0].studioCategory,'复原工作室');
  assert.ok(sites[0].sources.some(s=>s.url==='https://histovear.de/en/category/fortschrittsbericht/'));
});

test('迪亚吉塔专著和马普切工作论文分架，西语原题与译题均可检索',()=>{
  const records=atlasRecords({data:{records:[]},state:{records:{}}});
  const book=records.find(r=>r.id==='WW-BIB-AYCDC-2013');
  const paper=records.find(r=>r.id==='WW-BIB-ET-2021');
  for(const r of [book,paper]){
    const entry=bookIndexEntry(r);
    for(const term of [r.bookTitles.chinese,r.bookTitles.foreign])
      assert.ok(bookIndexMatches(entry,{term,readable:true}));
    assert.equal(entry.chinese,false);
    assert.equal(entry.paper,r===paper);
  }
  const preview=createAssetPreview({...fixture,records:[...fixture.records,book,paper]});
  const html=preview.render('asset:'+book.id);
  for(const text of ['978-956-9380-00-6','978-956-9380-01-3',book.source.url,book.id+':intro'])assert.ok(html.includes(text),text);
  const article=preview.render('asset:'+paper.id);
  for(const text of ['工作论文','Working Paper Series 49','91-89629-53-1','西班牙语'])assert.ok(article.includes(text),text);
  assert.ok(!article.includes('期刊论文'));
  for(const id of ['wenzang','ornament-name']){
    const [site]=withResearchPresets().filter(r=>r.id===id);
    assert.equal(site.kind,'websites');
    assert.ok(site.logo&&site.cover&&!site.url.includes('utm_'));
  }
});
