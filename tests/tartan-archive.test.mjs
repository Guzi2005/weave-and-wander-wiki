import {recordCard} from '../public/library/region-entry-cards.js';
import {bookLinkTitle} from '../public/library/book-link-title.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {blackId,bookSetts,tartanSites,douglasId,douglasPatterns,settSources} from '../public/library/tartan-sources.js';
import {includeTextileBooks} from '../public/library/textile-books.js';
import {CLANS,fromClan,originInfo} from '../public/experience/plaid/catalogue.js';
import sharp from 'sharp';
import {threadCount,threadSequence} from '../public/experience/plaid/weave.js';

test('Douglas 书影、页码、数字档案及配方互链',()=>{
  const db={records:[]};
  includeTextileBooks(db);includeTextileBooks(db);
  const [book,...more]=db.records.filter(b=>b.id===douglasId);
  assert.equal(more.length,0);
  assert.ok(existsSync('public'+book.media[0].path));
  assert.ok(douglasPatterns.length>=51);
  for(const t of douglasPatterns){
    const [ref]=settSources(t);
    assert.equal(ref.record_id,book.id);
    assert.equal(ref.site_id,book.source.site_id);
    assert.equal(ref.url,book.catalogUrl+'#page='+ref.pages.match(/\d+/)[0]);
  }
  for(const site of tartanSites){
    assert.equal(site.siteImages.length,2);
    assert.ok(site.siteImages.every(i=>existsSync('public'+i.src)));
  }
});

test('MacInnes 氏族原页与登记册分列，受限版本不导出',()=>{
  for(const t of CLANS.filter(t=>t.countUrl?.startsWith('https://macinnes.org/'))){
    if(t.restricted){assert.throws(()=>fromClan(t.id));continue;}
    assert.deepEqual(settSources(t).map(s=>s.url),[t.countUrl,t.url]);
    const p=fromClan(t.id);
    assert.equal(threadCount(p.warp,p.mirror),2*p.warp.reduce((n,b)=>n+b.width,0)-p.warp[0].width-p.warp.at(-1).width);
  }
  assert.equal(fromClan('macinnes-red-2472').warp[6].width,24);
  assert.equal(fromClan('macinnes-ancient-hunting-2473').warp[10].color,'#be7832');
});

test('亚利桑那织造档案英文题名、书影与 Black 织样回链',()=>{
  const db={records:[]};
  includeTextileBooks(db);
  includeTextileBooks(db);
  const books=db.records.filter(b=>b.source.site_id==='arizona-weaving');
  assert.equal(books.length,5);
  assert.equal(new Set(books.map(b=>b.catalogUrl)).size,5);
  for(const book of books){
    assert.equal(recordCard(book).title,book.title);
    assert.ok(existsSync('public'+book.media[0].path));
  }
  assert.equal(bookLinkTitle('中国纹样图典'),'《中国纹样图典》');
  const book=books.find(b=>b.id===blackId);
  const patterns=bookSetts.get(blackId);
  assert.deepEqual(patterns.map(t=>t.ends),[8,176,82,256,52,102,254,144,260,150,226]);
  for(const t of patterns){
    const [ref]=settSources(t);
    assert.equal(ref.record_id,blackId);
    assert.equal(ref.url,book.catalogUrl+'#page='+t.page);
    const draft=fromClan(t.id);
    assert.deepEqual(draft.warp,draft.weft);
    assert.equal(threadCount(draft.warp,draft.mirror),t.ends);
  }
});

test('Shepherds Check 整幅织样分三段，旧配方保留中心循环',async()=>{
  const id='shepherds-check-black-1959';
  const center=fromClan(id),sample=fromClan(id+'-sample');
  assert.equal(threadCount(center.warp,center.mirror),8);
  assert.equal(sample.linked,false);
  assert.equal(sample.weave,'twill');
  assert.equal(originInfo(sample).unchanged,true);
  const ends=threadSequence(sample.warp,false,4);
  const picks=threadSequence(sample.weft,false,4);
  assert.equal(ends.length,120);
  assert.deepEqual(picks,[...Array(30).fill(ends[0]),...ends.slice(0,60),...Array(30).fill(ends[4])]);
  const {data,info}=await sharp('public/assets/patterns/tartan/'+id+'.webp').raw().toBuffer({resolveWithObject:true});
  const row=y=>Array.from({length:info.width},(_,x)=>data[(info.width*y+x)*info.channels]);
  const mean=a=>a.reduce((sum,v)=>sum+v,0)/a.length;
  assert.ok(mean(row(70))>mean(row(530))+60);
  assert.ok(row(300).filter((v,x,a)=>v>150&&a[(x+a.length-1)%a.length]<=150).length===15);
});
