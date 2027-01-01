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

test('出处卡左列使用书封或首页，右列取同一组插图，专题首图不重复',()=>{
  const html=page();
  for(const group of groups){
    const card=html.split('origin='+group.id+'"')[1].split('</a>')[0];
    const [lead,strip]=card.split('class="il-samples"');
    assert.match(lead,/class="il-cover"/);
    const hero=lead.match(/<img [^>]*src="([^"]+)"/)[1];
    if(group.cover)assert.equal(hero,group.cover);
    else assert.ok(group.plates.some(p=>p.cover===hero));
    const paths=Array.from(strip.matchAll(/<img [^>]*src="([^"]+)"/g),m=>m[1]);
    assert.ok(paths.length>0&&paths.length<=4);
    assert.equal(new Set([hero,...paths]).size,paths.length+1);
    assert.ok(paths.every(path=>group.plates.some(p=>p.cover===path)));
  }
  assert.match(html,/class="il-cover"><img [^>]*src="\/assets\/patterns\/lt-op\/lt-first.png"/);
  assert.match(html,/class="il-samples"[^>]*><span [^>]*><img loading="lazy"[^>]+src="https:\/\/www\.lnkc\.lt/);
  assert.match(html,/class="il-samples"[^>]*>[\s\S]*?class="il-caption"/);
  assert.match(html,/ww-lsyi-p038-02-2.webp/);
  assert.doesNotMatch(html,/·/);
  for(const group of groups)assert.doesNotMatch(page(group.id).replace(/<[^>]*>/g,''),/ · /);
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
