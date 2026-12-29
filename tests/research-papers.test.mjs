import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasRecords} from '../public/atlas.js';
import {createAssetPreview,renderBookshelf} from '../public/library/asset-preview.js';
import {bookIndexEntry,bookIndexMatches,bookShelfRows} from '../public/library/book-index.js';
import {researchPapers,dcJsonLd} from '../public/library/research-papers.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {ltOpRecords} from '../public/library/lt-op-sources.js';
import {citedWorks} from '../public/library/cited-works.js';
import fixture from './fixtures/library-data.mjs';
import {existsSync} from 'node:fs';
import {japanesePatternBooks} from '../public/library/japanese-pattern-books.js';
import {japanesePatternStudies} from '../public/library/japanese-pattern-studies.js';
import {japaneseDesignBooks} from '../public/library/japanese-design-books.js';

test('日文图案书按辑、卷及同馆图录著录，样页与馆藏目录不算全文',()=>{
  const books=atlasRecords({data:{records:[]},state:{records:{}}}).filter(b=>japaneseDesignBooks.some(row=>row.id===b.id));
  assert.equal(books.length,42);
  const museum=books.filter(b=>b.id.startsWith('WW-BIB-REKIHAKU-CATALOG-'));
  assert.deepEqual(museum.map(b=>Number(b.id.split('-').pop())).sort((a,b)=>a-b),Array.from({length:14},(_,i)=>i+1));
  for(const b of museum){
    assert.equal(b.media[0].path,'/library/book-covers/rekihaku-'+b.id.split('-').pop()+'.webp');
    assert.match(b.coverSource,/^https:\/\/(rekihakushop\.shop-pro\.jp|hamonika-koshoten\.com)\/\?pid=\d+$/);
    assert.ok(b.readingLinks.some(([label,url])=>url===b.coverSource&&label===b.coverNote));
  }
  assert.doesNotMatch(books.find(b=>b.id==='WW-BIB-SHINIE-2016').notes,/册次：/);
  const swatches=books.filter(b=>b.id.startsWith('WW-BIB-SHIKISAI-TAIKAN-'));
  assert.equal(swatches.length,6);
  assert.equal(new Set(swatches.map(b=>b.catalogUrl)).size,6);
  for(const b of swatches){
    assert.match(b.notes,/全套书号：ISBN 978-4-309-90217-3/);
    assert.doesNotMatch(b.notes,/^ISBN：/m);
    assert.ok(b.tagIds.includes('book-subject-ethnic-color'));
  }
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...books]});
  const designs=books.filter(b=>b.id.startsWith('WW-BIB-NIHON-DESIGN-'));
  assert.equal(designs.length,16);
  assert.equal(new Set(designs.map(book=>book.notes.match(/ISBN：(\d{13})/)[1])).size,16);
  assert.equal(books.filter(b=>bookIndexEntry(b).readable).length,4);
  for(const b of books){
    const html=preview.render('asset:'+b.id);
    assert.ok(html.includes('data-ai-section="'+b.id+':intro"'));
    for(const [,url] of b.readingLinks)assert.ok(html.includes(url),url);
    if(b.media.length)assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)));
    if(designs.includes(b))assert.ok(html.includes('已收录 16 册'));
  }
  const sites=withResearchPresets().filter(s=>s.id==='khirin');
  assert.equal(sites.length,1);
  assert.equal(sites[0].kind,'websites');
  assert.ok(sites[0].sources.some(s=>s.url.endsWith('H-936.html')));
  assert.ok(existsSync(new URL('../public'+sites[0].logo,import.meta.url)));
});

test('日本纹样及配色书逐卷分架，保留原题异体、图例和版权页',()=>{
  const records=atlasRecords({data:{records:[]},state:{records:{}}});
  const books=records.filter(b=>japanesePatternBooks.some(row=>row.id===b.id));
  assert.equal(books.length,10);
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...books]});
  for(const [term,count] of [['波紋集',3],['配色總鑑',7],['配色総鑑',7]]){
    assert.equal(books.filter(b=>bookIndexMatches(bookIndexEntry(b),{term,readable:true})).length,count);
  }
  for(const book of books){
    assert.ok(existsSync(new URL('../public'+book.media[0].path,import.meta.url)));
    const html=preview.render('asset:'+book.id);
    for(const [,url] of book.readingLinks)assert.ok(html.includes(url),url);
    for(const key of ['catalog','intro'])assert.ok(html.includes('data-ai-section="'+book.id+':'+key+'"'),book.id+key);
  }
  assert.match(books.find(b=>b.id.endsWith('SOKAN-3')).notes,/1933-11-01/);
});

test('日文献原文、首页与图版定位一致，引文落到 PDF 页而非 DOI 或重复的锚点',()=>{
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...researchPapers]});
  for(const study of japanesePatternStudies){
    const item=researchPapers.find(p=>p.id==='WW-BIB-'+study.key);
    assert.ok(existsSync(new URL('../public'+item.paper.firstPage,import.meta.url)));
    const html=preview.render('asset:'+item.id);
    assert.ok(html.includes(study.fullText));
    if(study.excerpt)assert.ok(html.includes('cite="'+study.fullText.split('#')[0]+'#page='+study.excerpt.pdfPage+'"'));
  }
});

test('论文按标签单独排在中外图书之后，题名、主题、DOI 与可读性均可检索',()=>{
  const db={data:{records:[]},state:{records:{}}};
  const papers=atlasRecords(db).filter(r=>r.dc);
  assert.equal(papers.length,researchPapers.length+[...citedWorks,...ltOpRecords].filter(r=>r.dc).length);
  assert.equal(new Set(papers.map(p=>p.id)).size,papers.length);
  const books=[{id:'a',title:'书'},{id:'b',title:'Book'},...papers,{id:'c',title:'中文论文',_tagIds:['book-format-paper']}];
  const rows=bookShelfRows(books);
  assert.deepEqual(rows.map(r=>[r.id,r.items.length]),[['chinese',1],['foreign',1],['papers',58]]);
  const html=renderBookshelf(books.map(record=>({id:record.id,title:record.title,record})));
  assert.equal(html.match(/class="ap-book ap-paper"/g).length,58);
  assert.equal(html.match(/class="ap-paper-scan"/g).length,36);
  const articles=bookShelfRows(atlasRecords(db)).find(r=>r.id==='papers');
  assert.ok(articles.items.some(r=>r.id==='WW-BIB-GREG-2010'));
  const entries=papers.map(p=>bookIndexEntry(p));
  assert.equal(entries.filter(e=>bookIndexMatches(e,{subject:'论文 托加',term:'10.2312/gch.20191351'})).length,1);
  assert.equal(entries.filter(e=>bookIndexMatches(e,{subject:'论文',readable:true})).length,42);
});

test('论文详情区分摘要与原文，导出保留 Dublin Core 类型、作者、出处和标识',()=>{
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...researchPapers]});
  for(const record of researchPapers){
    const html=preview.render('asset:'+record.id);
    assert.ok(html.includes('data-ai-section="'+record.id+':catalog"'));
    assert.equal(html.includes('data-ai-section="'+record.id+':intro"'),Boolean(record.dc.description));
    assert.ok(html.includes(encodeURIComponent(dcJsonLd(record.dc))));
    const dc=JSON.parse(dcJsonLd(record.dc));
    assert.deepEqual(dc.creator,record.dc.creator);
    assert.ok(dc.isPartOf && dc.bibliographicCitation && dc.identifier);
    assert.equal(dc.type[0],'http://purl.org/dc/dcmitype/Text');
    assert.equal(dc.type[1].split('/').pop(),record.source.documentType==='D/OL'?'c_46ec':record.source.documentType==='R/OL'?'c_8042':record.source.documentType==='C/OL'?'c_5794':'c_6501');
    if(!record.paper.readable)assert.match(html,/>(摘要|题录|转引自邓璐瑶等，第 44 页参考文献 \[\d+\])<\/a>/);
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

test('余姚和崇明分别引用本地研究，题录与摘要不标全文',()=>{
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...researchPapers]});
  for(const [area,keys] of [['YUYAO',['ZHANG-YUYAO-2024','LIN-YUYAO-2025']],['CHONGMING',['XU-CHONGMING-2024']]]){
    const html=preview.render('asset:WW-PAT-CN-JIANGNAN-'+area);
    for(const key of keys){
      const paper=researchPapers.find(p=>p.id==='WW-BIB-'+key);
      assert.ok(html.includes('#/asset/'+paper.id));
      assert.equal(paper.paper.readable,false);
      assert.ok(!paper.notes.includes('undefined'));
    }
  }
});

test('两款皮球花引用同一篇站内论文，图号分列，查看原文定位图版页',()=>{
  const preview=createAssetPreview({...fixture,records:[...fixture.records,...researchPapers]});
  for(const [key,figure] of [['POINTED',4],['BROKEN',5]]){
    const html=preview.render('asset:WW-PAT-CN-JIANGNAN-BALL-'+key);
    assert.match(html,/href="#\/asset\/WW-BIB-DENG-JIANGNAN-2024\?pdfPage=4"/);
    assert.ok(html.includes('第 41 页图 '+figure+'、第 42 页表 2'));
    assert.match(html,/\.pdf#page=4"/);
    assert.match(html,/class="cloth-table"/);
    assert.doesNotMatch(html,/未标明|未注明/);
  }
});
