import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import fixture from './fixtures/library-data.mjs';
import {createAssetPreview,createAssetItems} from '../public/library/asset-preview.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {paperDollBooks,paperDollStudies,isPaperAlbum} from '../public/library/paper-doll-books.js';
import {researchPapers} from '../public/library/research-papers.js';
import {bookIndexEntry} from '../public/library/book-index.js';
import {paperSheets} from '../lib/paper-sheets.mjs';
import {addDollRecords} from '../lib/mek-dolls.mjs';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {dollsHref,paperDollsHref} from '../public/library/image-navigation.js';
import {looseSheets,dollReading} from '../public/library/paper-directory.js';

const db={...fixture,records:[]};
includePrintBook(db);
addDollRecords(db);
const sheets=db.records.filter(r=>r.collection_id==='paper-sheets');
const items=createAssetItems(db);
const render=href=>imageLibrary(db,new URLSearchParams(href.split('?')[1]),items).html.replaceAll('&amp;','&');

test('图版按纸页合并，保留每个 Pin、不同图像和已校订条目',async()=>{
  assert.equal(sheets.length,61);
  const images=recordImages(sheets);
  assert.equal(images.length,69);
  const pins=new Set(),preview=createAssetPreview(db);
  for(const sheet of sheets){
    const html=preview.render('asset:'+sheet.id);
    assert.ok(html.includes('data-ai-section="'+sheet.id+':references"'));
    assert.ok(html.includes('零散纸偶'));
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

test('零散图版可分组查找，纸偶专题与实物人偶分开',()=>{
  const index=render(paperDollsHref),all=render(looseSheets.href);
  for(const shelf of [looseSheets,dollReading])assert.ok(index.includes(shelf.href));
  assert.equal((all.match(/href="#\/asset\/WW-PD-/g)||[]).length,61);
  assert.equal((render(looseSheets.href+'&set=纸模型与布景').match(/href="#\/asset\/WW-PD-/g)||[]).length,2);
  assert.doesNotMatch(render(dollsHref),/WW-PD-|零散纸偶/);
  assert.equal(render(looseSheets.href+'&set=<script>'),all);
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
  const html=render(dollReading.href),preview=createAssetPreview(db);
  const papers=researchPapers.filter(r=>paperDollStudies.some(s=>r.id==='WW-BIB-'+s.key));
  assert.equal(papers.length,5);
  assert.equal(papers.filter(p=>p.paper.readable).length,2);
  assert.equal(paperDollBooks.filter(b=>isPaperAlbum(b.id)).length,14);
  assert.equal(paperDollBooks.length,18);
  for(const b of [...paperDollBooks,...papers]){
    assert.ok(html.includes('#/asset/'+b.id),b.id);
    const detail=preview.render('asset:'+b.id);
    for(const key of ['intro','catalog'])assert.ok(detail.includes('data-ai-section="'+b.id+':'+key+'"'),b.id+key);
    assert.equal(bookIndexEntry(b).readable,!!b.paper?.readable);
    assert.equal(bookIndexEntry(b).sticker,isPaperAlbum(b.id));
  }
  for(const host of ['digital.library.unt.edu','findingaids.thehenryford.org','sirismm.si.edu','findingaids.library.nyu.edu','www.lib.uchicago.edu'])assert.ok(html.includes(host));
});
