import test from 'node:test';
import assert from 'node:assert/strict';
import data from './fixtures/library-data.mjs';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {addLiangshanRecords} from '../lib/liangshan-book.mjs';
import {addRegionalDress} from '../lib/lt-regional-dress.mjs';
import {ltOpRecords} from '../public/library/lt-op-sources.js';
import {weavingRecords} from '../public/library/by1953-sources.js';
import {illustrationGroups,illustrationOrigin} from '../public/library/illustration-directory.js';
import {recordImages,imageLibrary} from '../public/library/image-library.js';
import {createAssetPreview} from '../public/library/asset-preview.js';

const db={records:[...ltOpRecords,...weavingRecords]};
addLiangshanRecords(db);
addFourDCultureRecords(db);
addRegionalDress(db);
const groups=illustrationGroups(db.records,recordImages(db.records.filter(illustrationOrigin)));
const page=(origin='',extra={})=>imageLibrary(db,new URLSearchParams({topic:'illustrations',origin,...extra})).html;

test('插图依文献编号归集，分开同一图版库中的论文与图谱，保留原页码和回链',()=>{
  const paper='WW-BIB-LT-TUMENAS-2003',manual='WW-BIB-PL-OPOLE-2022';
  assert.match(page(),/图书与文献/);
  assert.match(page(paper),/<span>第 29 页<\/span><span>表 10（PDF 第 9 页）<\/span>/);
  assert.match(page(paper),/href="#\/asset\/WW-BIB-LT-TUMENAS-2003"/);
  assert.doesNotMatch(page(paper),/op-06|lt-first|op-first/);
  assert.match(page(manual),/PDF 第 19 页/);
  const preview=createAssetPreview({...data,...db});
  for(const id of [paper,'WW-IMG-LT-TUMENAS-10']){
    assert.match(preview.render('asset:'+id),/topic=illustrations&amp;origin=WW-BIB-LT-TUMENAS-2003/);
  }
  assert.equal(illustrationOrigin({collection_id:'paper-sheets',source:{record_id:paper}}),'');
  assert.equal(illustrationOrigin({collection_id:'doll-catalogs',source:{record_id:paper}}),'');
});

test('插图按专题原页细分，同一图在衣物与图版中出现时直达独立条目',()=>{
  const site=groups.filter(g=>g.id.startsWith('4dculture-'));
  assert.equal(new Set(site.map(g=>g.url)).size,5);
  const plates=site.flatMap(g=>g.plates);
  assert.equal(plates.length,83);
  assert.equal(new Set(plates.map(p=>p.cover)).size,83);
  assert.ok(plates.every(p=>p.href.startsWith('#/asset/WW-4DC-')&&!p.href.includes('?media')));
  assert.match(page('4dculture-portugal'),/portfolio-item\/portugal\//);
  assert.match(page('WW-BIB-JURKUVIENE-2006'),/原图版页 ↗/);
});

test('出处卡用按钮展示全部图版，保留书封链接、计数入口和无间隔号正文',()=>{
  const html=page();
  const visible=markup=>markup.replace(/<[^>]*>/g,'');
  const cards=html.split('<div class="il-source" data-origin="').slice(1);
  assert.equal(cards.length,groups.length);
  for(const group of groups){
    const card=cards.find(c=>c.startsWith(group.id+'"'));
    assert.ok(card,group.id);
    const [lead,rest]=card.split('<div class="il-samples"');
    if(group.cover&&group.url){
      assert.ok(lead.includes('<a class="il-cover" href="'+group.url+'"'));
      assert.ok(lead.includes('src="'+group.cover+'"'));
    }else assert.doesNotMatch(lead,/<img/);
    const [strip,caption]=rest.split('<div class="il-caption">');
    assert.doesNotMatch(strip,/<a\b/);
    const paths=[...strip.matchAll(/<button type="button" aria-haspopup="dialog"[^>]*>\s*<img loading="lazy"[^>]*src="([^"]+)"/g)];
    assert.deepEqual(paths.map(m=>m[1]),group.plates.map(p=>p.cover));
    assert.ok(caption.includes('origin='+group.id+'"'));
    assert.ok(caption.includes('>'+group.plates.length+' 幅</a>'));
  }
  assert.doesNotMatch(visible(html),/·/);
  for(const group of groups)assert.doesNotMatch(visible(page(group.id)),/ · /);
});

test('章节与分页只浏览当前出处，切换页不漏图，未识别的出处回到目录',()=>{
  const id='WW-BIB-LSYZWWTP-2026',plates=groups.find(g=>g.id===id).plates;
  assert.match(page(id),/<span>p5<\/span><span>PDF 第 9 页<\/span>/);
  const chapter=page(id,{chapter:'前言'});
  assert.doesNotMatch(chapter,/WW-LSYI-P0[3-8]\d/);
  assert.match(page(id,{page:2}),/origin=WW-BIB-LSYZWWTP-2026&amp;page=3/);
  const covers=Array.from({length:Math.ceil(plates.length/48)},(_,n)=>page(id,{page:n+1}))
    .flatMap(html=>[...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(m=>m[1]));
  assert.deepEqual(covers,plates.map(p=>p.cover));
  assert.equal(page('missing'),page());
});
