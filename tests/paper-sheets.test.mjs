import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import fixture from './fixtures/library-data.mjs';
import {createAssetPreview,createAssetItems} from '../public/library/asset-preview.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {paperDollBooks,paperDollStudies,isPaperAlbum} from '../public/library/paper-doll-books.js';
import {researchPapers} from '../public/library/research-papers.js';
import bibliography from '../public/library/research/book-bibliography.json' with {type:'json'};
import {esc} from '../public/library/region-entry-cards.js';
import isbnSources from '../public/library/book-isbn-sources.json' with {type:'json'};
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {paperSheets} from '../lib/paper-sheets.mjs';
import {addDollRecords} from '../lib/mek-dolls.mjs';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {dollsHref,paperDollsHref} from '../public/library/image-navigation.js';
import {paperBooksHref} from '../public/library/paper-directory.js';
import {paperCollections} from '../public/library/paper-collections.js';
import {ivesGallery,ivesImage,magazinePlates} from '../public/library/paper-issues.js';
import {dollHref,dollKind} from '../public/library/doll-directory.js';
import {paperIpHref} from '../public/library/image-navigation.js';

const db={...fixture,records:[]};
includePrintBook(db);
addDollRecords(db);
const sheets=db.records.filter(r=>r.collection_id==='paper-sheets');
const items=createAssetItems(db);
const render=href=>imageLibrary(db,new URLSearchParams(href.split('?')[1]),items).html.replaceAll('&amp;','&');

test('图版按纸页合并，保留每个 Pin、不同图像和已校订条目',async()=>{
  assert.equal(sheets.length,122);
  const images=recordImages(sheets);
  assert.equal(images.length,153);
  const pins=new Set(),preview=createAssetPreview(db);
  for(const sheet of sheets){
    const html=preview.render('asset:'+sheet.id);
    assert.ok(html.includes('data-ai-section="'+sheet.id+':references"'));
    assert.ok(!html.includes('零散纸偶'));
    assert.ok(html.replaceAll('&amp;','&').includes(dollHref(dollKind(sheet))));
    for(const {url} of [sheet.source,...sheet.citations]){
      if(url.startsWith('https://jp.pinterest.com/pin/'))pins.add(url);
      assert.ok(html.includes(url),url);
    }
    for(const image of sheet.media){
      const {width,height}=await sharp('public'+image.path).metadata();
      assert.deepEqual([width,height],[image.width,image.height]);
      assert.ok(html.includes(image.path));
    }
  }
  assert.equal(pins.size,75);
  const revised={...sheets[0],title:'管理员校订'},copy={records:[revised]};
  addDollRecords(copy);addDollRecords(copy);
  assert.equal(copy.records[0],revised);
  assert.equal(copy.records.filter(r=>r.collection_id==='paper-sheets').length,paperSheets().length);
});

test('无 IP 图版直属纸偶，原刊随 IP 展示，入口仅导航到统一书架',()=>{
  const index=render(paperDollsHref);
  assert.ok(index.includes(paperBooksHref));
  assert.doesNotMatch(index,/零散纸偶|图书与研究|分组|&shelf=|&set=|WW-BIB-/);
  assert.equal(render(paperDollsHref+'&shelf=sheets'),index);
  assert.equal((index.match(/href="#\/asset\/WW-PD-/g)||[]).length,23);
  assert.doesNotMatch(render(dollsHref),/WW-PD-|零散纸偶/);
  for(const [ip,count] of [['lettie',27],['dolly',1],['betty',28],['perkins',1],['world-traveler',6],['little-americans',12],['norske-bunader',3],['bunad',1],['popon',1],['peasant-costumes',8],['vanderpool',2],['desdemona',2],['mariette',3],['kisekae',2]]){
    const page=render(paperIpHref(ip));
    assert.equal((page.match(/href="#\/asset\/WW-PD-/g)||[]).length,count);
    for(const r of sheets.filter(r=>r.museumObject.paperIp===ip)){
      assert.ok(page.includes(r.id));
      assert.ok(!index.includes(r.id));
    }
  }
  for(const r of sheets.filter(r=>!r.museumObject.paperIp&&r.museumObject.type==='纸偶图版')){
    assert.ok(index.includes(r.id));
    assert.equal(dollHref(dollKind(r)),paperDollsHref);
  }
  const preview=createAssetPreview(db);
  for(const [id,count] of [['WW-BIB-PCE-1934',8],['WW-BIB-RFCPD-2003',4]]){
    const linked=sheets.filter(r=>r.source.record_id===id);
    assert.equal(linked.length,count);
    const book=preview.render('asset:'+id);
    for(const r of linked){
      assert.ok(book.includes(r.id),r.id);
      assert.ok(preview.render('asset:'+r.id).includes(id));
    }
  }
});

test('Dover Paper Dolls 仅保留英伦乡间与镀金时代，其他丛书按服饰主题收录',()=>{
  const series=db.records.filter(b=>bookIndexMatches(bookIndexEntry(b),{term:'Dover Paper Dolls'}));
  assert.deepEqual(series.map(b=>b.id).sort(),['WW-BIB-ECPD-2015','WW-BIB-GFGAPD-2020']);
  for(const id of ['WW-BIB-TCFPD-2000','WW-BIB-TJFPD-2003','WW-BIB-FFCPD-1991','WW-BIB-GGPD-1985']){
    assert.ok(isPaperAlbum(id),id);
  }
  for(const key of ['FFFPD-2014','GFDS-PD-1991','CFCD-1995','AMF-2011','FFPD-2012','AGFPD-2015','DDFPD-2016','TFB-KR-2016']){
    const id='WW-BIB-'+key;
    assert.ok(!db.records.some(r=>r.id===id)&&!items.some(item=>item.id===id),id);
    assert.equal(isbnSources[id],undefined,id);
  }
});

test('纸偶资料按专著、图册、馆藏和论文分列，馆藏目录不作全书',()=>{
  const preview=createAssetPreview(db);
  const match=r=>bookIndexMatches(bookIndexEntry(r),{subject:'纸偶'});
  assert.equal(db.records.filter(match).length,88);
  assert.equal(match({id:'WW-BIB-JENNY-03-1997',title:'ジェニー',tagIds:['book-subject-dolls']}),false);
  for(const p of magazinePlates){
    const plate=sheets.find(s=>s.source.record_id===p.id);
    const issue=db.records.find(r=>r.id===p.id);
    assert.ok(match(issue)&&bookIndexEntry(issue).readable);
    assert.equal(plate.source.url,p.scan);
    assert.equal(plate.source.figure,'原刊第 '+p.page+' 页');
    const detail=preview.render('asset:'+p.id);
    assert.ok(detail.includes(plate.id)&&detail.includes(p.scan),p.id);
    for(const section of ['catalog','contents'])assert.ok(detail.includes('data-ai-section="'+p.id+':'+section+'"'),p.id+' '+section);
    assert.ok(preview.render('asset:'+plate.id).includes(p.id));
  }
  const papers=researchPapers.filter(r=>paperDollStudies.some(s=>r.id==='WW-BIB-'+s.key));
  assert.equal(papers.length,8);
  assert.equal(papers.filter(p=>p.paper.readable).length,5);
  assert.equal(paperDollBooks.filter(b=>isPaperAlbum(b.id)).length,13);
  assert.equal(paperDollBooks.length,17);
  for(const b of [...paperDollBooks,...papers]){
    assert.ok(match(b),b.id);
    const detail=preview.render('asset:'+b.id);
    assert.ok(detail.includes('data-ai-section="'+b.id+':catalog"'),b.id);
    assert.equal(bookIndexEntry(b).readable,!!b.paper?.readable);
    assert.equal(bookIndexEntry(b).sticker,isPaperAlbum(b.id));
  }
  for(const host of ['digital.library.unt.edu','findingaids.thehenryford.org','sirismm.si.edu','findingaids.library.nyu.edu','www.lib.uchicago.edu'])assert.ok(paperCollections.some(row=>row[3].includes(host)));
});

test('纸偶书架只显示有明确出处的原文，未取得文字的期刊与图书仅保留著录和目录',()=>{
  const preview=createAssetPreview(db);
  const shelf=db.records.filter(r=>bookIndexMatches(bookIndexEntry(r),{subject:'纸偶'}));
  const counts={books:0,issues:0,studies:0};
  for(const book of shelf){
    const {id,notes,dc}=book, intro=bibliography[id]?.introduction;
    const html=preview.render('asset:'+id);
    const section='data-ai-section="'+id+':intro"';
    assert.equal(html.includes('<h2>内容简介</h2>'),!!intro,id);
    assert.equal(html.includes(section),!!intro,id);
    const note=notes.match(/^简介[：:](.*)$/mu)?.[1];
    if(dc){
      assert.equal(dc.description,intro?.text,id);
      assert.equal(note,intro?.text,id);
    }else assert.equal(note,undefined,id);
    if(!intro)continue;
    counts[dc?'studies':/^WW-BIB-(LHJ|PR)-/.test(id)?'issues':'books']++;
    assert.match(intro.source,/原文节选/);
    assert.match(intro.url,/^https:\/\//);
    assert.ok(html.includes('<p lang="'+intro.language+'">'+esc(intro.text)+'</p>'),id);
    assert.ok(html.includes('href="'+esc(intro.url)+'"')&&html.includes(esc(intro.source)),id);
  }
  assert.deepEqual(counts,{books:24,issues:3,studies:8});
  for(const key of ['PCE-1934','LAFML-1933','PR-192807','LHJ-19101215']){
    const detail=preview.render('asset:WW-BIB-'+key);
    assert.ok(!detail.includes('内容简介')&&detail.includes('基本信息'),key);
  }
});

test('Ives 选辑 43 页服饰图按原刊合并，保留收藏编号、瑞士篇换装与不同扫描本',()=>{
  const preview=createAssetPreview(db);
  assert.ok(paperCollections.some(row=>row[3]===ivesGallery));
  const gallery=sheets.filter(s=>s.citations.some(c=>c.url===ivesGallery));
  assert.equal(gallery.length,42);
  const byDate=date=>sheets.find(s=>s.source.record_id==='WW-BIB-LHJ-'+date);
  assert.equal(byDate('191008').id,'WW-PD-75104D285A8F');
  assert.equal(byDate('191007').id,'WW-PD-3AAE81AF88F7');
  assert.ok(!gallery.includes(byDate('191007')));
  assert.equal(byDate('191511').source.figure,'原刊第 26 页');
  assert.match(byDate('191511').source.url,/1915-11_32_11\/page\/n27\//);
  assert.equal(byDate('190811').date_text,'1908-11');
  const swiss=preview.render('asset:WW-BIB-LHJ-19101215');
  assert.ok(swiss.includes(ivesGallery)&&swiss.includes(ivesImage(39))&&swiss.includes('/ives-39.webp'));
  assert.ok(!byDate('19101215'));
  const reprints=sheets.filter(s=>s.id.startsWith('WW-PD-LL-'));
  assert.equal(reprints.length,7);
  for(const reprint of reprints){
    assert.ok(reprint.citations.some(ref=>gallery.some(plate=>plate.source.url===ref.url)),reprint.id);
  }
  const images=gallery.flatMap(s=>s.media.map(m=>m.originalUrl));
  for(let n=1;n<=45;n++){
    const copies=images.filter(url=>url===ivesImage(n)).length;
    assert.equal(copies,[7,9,39].includes(n)?0:1,'PD'+n);
  }
  assert.deepEqual(gallery.filter(s=>s.media.length===2).map(s=>s.date_text),
    ['1910-08','1915-05','1917-03','1917-04','1917-06','1917-07','1917-09','1917-10','1917-11','1917-12','1918-04']);
  assert.equal(new Set(sheets.map(s=>s.id)).size,sheets.length);
  assert.deepEqual(sheets.filter(s=>!s.media.length).map(s=>s.id),['WW-PD-AE32DBF0A483']);
});

test('乌妮与埃琳第 12 号以外部图版归入同署标系列，保留双语原题、出处和双向关联',()=>{
  const id='WW-PD-AE32DBF0A483';
  const r=sheets.find(s=>s.id===id);
  assert.equal(r.museumObject.paperIp,'mariette');
  assert.equal(r.museumObject.mark,'Mariette Produkter');
  assert.equal(r.museumObject.figure,'NR 12.');
  assert.ok(r.tagIds.includes('world-578'));
  assert.ok(!r.media.length&&!r.date_text);
  const preview=createAssetPreview(db),html=preview.render('asset:'+id);
  assert.match(html,/🇳🇴.*Papirdukkene UNNI og ELIN med norske bunader/);
  assert.ok(html.includes('Paperdolls UNNI and ELIN with Norwegian bunads'));
  assert.ok(html.includes('data-ai-section="'+id+':plate"'));
  assert.equal((html.match(/data-section-cite=/g)||[]).length,2);
  assert.ok(html.includes('查看整版图'));
  for(const link of ['pin/670825307022106903/','visiting-norway-mystery-author-style/','carmenamato.net/policies/',
    'https://i.pinimg.com/originals/ae/32/db/ae32dbf0a483236418ff613360095cd1.jpg'])assert.ok(html.includes(link));
  assert.doesNotMatch(html,/<img[^>]*pinimg/);
  assert.match(render(paperIpHref('mariette')),/WW-PD-AE32DBF0A483[^<]*><span class="paper-reference">/);
  for(const related of ['WW-PD-141EC8469545','WW-PD-96D820F8B059']){
    assert.ok(html.includes('#/asset/'+related));
    assert.ok(preview.render('asset:'+related).includes('#/asset/'+id));
  }
});
