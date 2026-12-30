import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {addLimisTextiles,textileEntries,publications} from '../lib/limis-textiles.mjs';
import {lemOrigin} from '../public/library/lem-origins.js';
import {limisDetails} from '../public/library/limis.js';
import {buildRelations} from '../public/library/relations.js';
import {imageLibrary} from '../public/library/image-library.js';
import {limisImages} from '../public/library/limis-images.js';
import {laceShow,weddingShow,additions} from '../public/library/limis-collections.js';
import {magazineIssue} from '../public/library/book-index.js';

test('十四件实物、一套五部件女装与两种期刊重复加载不增件，逐图核对尺寸和馆号',async()=>{
  const db={records:[]};
  addLimisTextiles(db);
  addLimisTextiles(db);
  assert.equal(db.records.length,22);
  assert.equal(textileEntries.length,14);
  assert.equal(textileEntries.flatMap(r=>r.media).length,19);
  const graph=buildRelations({data:db});
  for(const r of textileEntries){
    const object=r.museumObject,v=object.limis;
    const html=limisDetails(r,String);
    assert.doesNotMatch(html,/undefined|:reconstruction/);
    assert.ok(html.includes(v.inventoryNo));
    assert.equal(object.passageRefs.length,r.observations.length);
    const origin=lemOrigin(r.id);
    if(!origin)assert.ok(['LEM AD 940','LEM AD 3042'].includes(v.inventoryNo));else assert.ok(origin.locations.length);
    for(const target of [...(origin?[origin.href]:[]),'#/research/item/'+r.source.site_id,'#/research/item/limis']){
      assert.ok(graph.get(target)?.edges.some(e=>e.href==='#/asset/'+r.id),target);
    }
    for(const [i,m] of r.media.entries()){
      const {width,height}=await sharp('public'+m.path).metadata();
      assert.deepEqual([width,height],[m.width,m.height]);
      assert.ok(m.originalUrl.includes('/'+v.digitalObjectDataList[i].media.highestQualityImage.id+'/'));
    }
  }
  assert.deepEqual(lemOrigin('WW-LIMIS-LEM-AD-2137').locations.map(p=>p.place),['Laukžemė','Kalpokai']);
  assert.deepEqual(publications.map(r=>magazineIssue(r).key),['baltica','etnografija']);
  assert.equal(magazineIssue(publications[0]).date,'');
});
test('影像分栏目与类目，两件只收指定正面，婚礼合影和第 29 幅互链',async()=>{
  const page=href=>imageLibrary({records:[]},new URLSearchParams(href.split('?')[1])).html;
  const [wheel,painting,photo]=[20000006709394,1176562640,542492690].map(id=>limisImages.find(r=>r.record.id===id));
  for(const r of [wheel,painting]){
    assert.ok(page(r.topic.href).includes(r.shelf));
    assert.ok(page(r.shelf).includes(r.href));
    assert.match(page(r.href),/data-section-cite/);
  }
  assert.deepEqual(painting.views.map(v=>v.obj.id),[1208081697]);
  assert.deepEqual(photo.views.map(v=>v.obj.id),[600970832]);
  assert.match(photo.cover,/^https:.*600970836/);
  assert.ok(page(photo.href).includes(weddingShow.id));
  assert.equal(weddingShow.sections[0].objects[28][0],photo.record.id);
  assert.ok(weddingShow.relatedLinks.some(r=>r.href===photo.href));
  assert.equal(weddingShow.sections[0].objects.length,31);
  assert.deepEqual(laceShow.sections.map(s=>s.objects.length),[13,20,19,9,3]);
  assert.equal(new Set(laceShow.sections.flatMap(s=>s.objects.map(r=>r[0]))).size,64);
  for(const m of additions){
    assert.ok(m.facadeSource&&m.summaryReference&&m.coordinates);
    assert.ok((await sharp('public'+m.cover).metadata()).hasAlpha);
  }
});
