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
  assert.equal(new Set(papers.map(p=>p.id)).size,10);
  const books=[{id:'a',title:'书'},{id:'b',title:'Book'},...papers,{id:'c',title:'中文论文',_tagIds:['book-format-paper']}];
  const rows=bookShelfRows(books);
  assert.deepEqual(rows.map(r=>[r.id,r.items.length]),[['chinese',1],['foreign',1],['papers',11]]);
  const html=renderBookshelf(books.map(record=>({id:record.id,title:record.title,record})));
  assert.equal(html.match(/class="ap-book ap-paper"/g).length,11);
  assert.equal(html.match(/class="ap-paper-scan"/g).length,8);
  const articles=bookShelfRows(atlasRecords(db)).find(r=>r.id==='papers');
  assert.ok(articles.items.some(r=>r.id==='WW-BIB-GREG-2010'));
  const entries=papers.map(p=>bookIndexEntry(p));
  assert.equal(entries.filter(e=>bookIndexMatches(e,{subject:'论文 托加',term:'10.2312/gch.20191351'})).length,1);
  assert.equal(entries.filter(e=>bookIndexMatches(e,{subject:'论文',readable:true})).length,8);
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
    assert.equal(dc.type[1].split('/').pop(),record.source.documentType==='C/OL'?'c_5794':'c_6501');
    if(!record.paper.readable)assert.match(html,/>摘要<\/a>/);
  }
});

test('HistoVeaR 作为复原工作室类站点收录一次，保留研究进展来源',()=>{
  const sites=withResearchPresets().filter(r=>r.id==='histovear');
  assert.equal(sites.length,1);
  assert.equal(sites[0].kind,'websites');
  assert.equal(sites[0].studioCategory,'复原工作室');
  assert.ok(sites[0].sources.some(s=>s.url==='https://histovear.de/en/category/fortschrittsbericht/'));
});
