import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import fixture from './fixtures/library-data.mjs';
import {createAssetPreview,createAssetItems} from '../public/library/asset-preview.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {paperDollBooks,paperDollStudies,isPaperAlbum} from '../public/library/paper-doll-books.js';
import {researchPapers} from '../public/library/research-papers.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {paperSheets} from '../lib/paper-sheets.mjs';
import {addDollRecords} from '../lib/mek-dolls.mjs';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {dollsHref,paperDollsHref} from '../public/library/image-navigation.js';
import {paperBooksHref} from '../public/library/paper-directory.js';
import {paperCollections} from '../public/library/paper-collections.js';
import {magazinePlates} from '../public/library/paper-issues.js';
import {dollHref,dollKind} from '../public/library/doll-directory.js';
import {paperIpHref} from '../public/library/image-navigation.js';

const db={...fixture,records:[]};
includePrintBook(db);
addDollRecords(db);
const sheets=db.records.filter(r=>r.collection_id==='paper-sheets');
const items=createAssetItems(db);
const render=href=>imageLibrary(db,new URLSearchParams(href.split('?')[1]),items).html.replaceAll('&amp;','&');

test('图版按纸页合并，保留每个 Pin、不同图像和已校订条目',async()=>{
  assert.equal(sheets.length,80);
  const images=recordImages(sheets);
  assert.equal(images.length,96);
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
  assert.equal(pins.size,72);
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
  assert.equal((index.match(/href="#\/asset\/WW-PD-/g)||[]).length,57);
  assert.doesNotMatch(render(dollsHref),/WW-PD-|零散纸偶/);
  for(const [ip,count] of [['lettie',9],['dolly',1],['betty',10],['perkins',1]]){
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

test('纸偶资料按专著、图册、馆藏和论文分列，馆藏目录不作全书',()=>{
  const preview=createAssetPreview(db);
  const match=r=>bookIndexMatches(bookIndexEntry(r),{subject:'纸偶'});
  assert.equal(db.records.filter(match).length,58);
  assert.equal(match({id:'WW-BIB-JENNY-03-1997',title:'ジェニー',tagIds:['book-subject-dolls']}),false);
  for(const p of magazinePlates){
    const plate=sheets.find(s=>s.source.record_id===p.id);
    const issue=db.records.find(r=>r.id===p.id);
    assert.ok(match(issue)&&bookIndexEntry(issue).readable);
    assert.equal(plate.source.url,p.scan);
    assert.equal(plate.source.figure,'原刊第 '+p.page+' 页');
    const detail=preview.render('asset:'+p.id);
    assert.ok(detail.includes(plate.id)&&detail.includes(p.scan),p.id);
    for(const section of ['catalog','intro','contents'])assert.ok(detail.includes('data-ai-section="'+p.id+':'+section+'"'),p.id+' '+section);
    assert.ok(preview.render('asset:'+plate.id).includes(p.id));
  }
  const papers=researchPapers.filter(r=>paperDollStudies.some(s=>r.id==='WW-BIB-'+s.key));
  assert.equal(papers.length,8);
  assert.equal(papers.filter(p=>p.paper.readable).length,5);
  assert.equal(paperDollBooks.filter(b=>isPaperAlbum(b.id)).length,21);
  assert.equal(paperDollBooks.length,25);
  for(const b of [...paperDollBooks,...papers]){
    assert.ok(match(b),b.id);
    const detail=preview.render('asset:'+b.id);
    for(const key of ['intro','catalog'])assert.ok(detail.includes('data-ai-section="'+b.id+':'+key+'"'),b.id+key);
    assert.equal(bookIndexEntry(b).readable,!!b.paper?.readable);
    assert.equal(bookIndexEntry(b).sticker,isPaperAlbum(b.id));
  }
  for(const host of ['digital.library.unt.edu','findingaids.thehenryford.org','sirismm.si.edu','findingaids.library.nyu.edu','www.lib.uchicago.edu'])assert.ok(paperCollections.some(row=>row[3].includes(host)));
});
