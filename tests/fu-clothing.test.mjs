import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {museumImageSources,isMuseumPair} from '../lib/fu-museum-images.mjs';
import {addFuClothing} from '../lib/fu-clothing.mjs';
import {isFu,fuTags} from '../public/library/fu-index.js';
import {fuRooms} from '../public/library/fu-rooms.js';
import {fuResources} from '../public/library/fu-resources.js';
import {fuPlaces} from '../public/library/fu-places.js';
import {fuEvidence,fuDirectoryView} from '../public/library/fu-directory.js';
import {splitAccession} from '../public/library/catalog-type.js';
import {recordImages} from '../public/library/image-library.js';
import {buildRelations} from '../public/library/relations.js';

const data={records:[],collections:[]};
addFuClothing(data);
const objects=data.records.filter(isFu);
const byId=new Map(objects.map(r=>[r.id,r]));
const images=objects.flatMap(r=>r.media);

test('两展按原图序互引，同件多图及跨展引用不增建藏品',()=>{
  const copy=structuredClone(data);
  copy.records[2].title='人工修订';
  addFuClothing(copy);
  assert.equal(copy.records[2].title,'人工修订');
  assert.equal(copy.records.length,170);
  assert.equal(byId.size,168);
  assert.equal(objects.filter(r=>r.museumObject.page).length,100);
  assert.equal(objects.filter(r=>r.museumObject.group==='利沃尼亚'&&r.museumObject.type!=='摄影').length,103);
  const shows=fuResources.filter(x=>x.kind==='exhibitions');
  assert.deepEqual(shows.map(x=>x.sections.length),[8,7]);
  assert.deepEqual(shows.map(x=>x.exhibits.length),[129,35]);
  const groups=shows.map(x=>new Set(x.exhibits.map(e=>e.recordId)));
  assert.deepEqual(groups.map(g=>g.size),[126,33]);
  assert.equal([...groups[0]].filter(id=>groups[1].has(id)).length,5);
  for(const [k,room] of Object.entries(fuRooms)){
    assert.match(room.url,/oldid=/);
    for(const [i,[id,hash]] of room.images.entries()){
      const r=byId.get(id);
      assert.ok(r.media.some(m=>m.path.endsWith('/'+hash+'.webp')),id);
      assert.ok(r.museumObject.links.some(([room,n])=>room===k&&n===i+1),id);
    }
  }
  assert.match(fuDirectoryView(objects,new URLSearchParams({room:'连指手套比较'})).html,/5 条记录/);
});

test('影像、译文与脚注可回查，未核实照片的条目保持无图',()=>{
  assert.equal(images.length,183);
  assert.equal(new Set(images.filter(m=>m.commons).map(m=>m.commons)).size,173);
  assert.deepEqual(objects.filter(r=>!r.media.length).map(r=>r.museumObject.fu),['Q4376']);
  for(const r of objects){
    const o=r.museumObject;
    assert.ok(fuTags(r).every(t=>r.tagIds.includes(t.id)));
    assert.equal(recordImages([r]).length,r.media.length,r.id);
    if(o.accession)assert.equal(splitAccession(r.title,o.accession).accession,o.accession);
    if(o.quote)assert.ok(o.translation,r.id);
    assert.doesNotMatch(fuEvidence(r),/undefined|null/);
    assert.ok(r.citations.every(c=>c.url.startsWith('https://')),r.id);
    for(const m of r.media){
      assert.ok(m.credit&&m.license&&m.originalUrl&&m.licenseUrl,r.id);
      if(isMuseumPair(r.id,m))continue;
      for(const key of ['path','thumb'])assert.ok(existsSync('public'+m[key]),m[key]);
    }
  }
});

test('七馆有馆徽、馆舍实景依据和标名，场馆与收藏单位分列，地点可反查',()=>{
  const graph=buildRelations({data:structuredClone(data),state:{}},[],{provinces:[],ethnicities:[],provinceMap:new Map(),ethnicMap:new Map()});
  const museums=fuResources.filter(s=>s.kind==='institutions');
  assert.equal(museums.length,7);
  for(const m of museums){
    assert.ok(m.facadeSource&&m.facadeCredit&&m.names[0].lang!=='en');
    for(const key of ['logo','cover'])assert.ok(existsSync('public'+m[key]),m.id);
    assert.ok(objects.some(r=>r.source.site_id===m.id));
  }
  assert.equal(new Set(fuPlaces.map(p=>p.href)).size,19);
  for(const r of objects){
    const href='#/asset/'+r.id;
    const asset=graph.get(href);
    if(r.source.site_id){
      const target='#/research/item/'+r.source.site_id;
      assert.ok(asset.edges.some(e=>e.label===(r.museumObject.venue?'拍摄场馆':'收藏机构')&&e.href===target),r.id);
      assert.ok(graph.get(target).edges.some(e=>e.href===href),r.id);
    }
    for(const p of r.source.places){
      assert.ok(asset.edges.some(e=>e.href===p.href),r.id);
      assert.ok(graph.get(p.href).edges.some(e=>e.href===href),r.id);
    }
  }
});

test('NM 97015 逐图限定原馆大图和缩略图，不能串号',()=>{
  const r=byId.get('WW-FU-NM-97015');
  assert.equal(r.museumObject.catalogue,'https://gyujtemeny.neprajz.hu/hu/collection/item/101182797/');
  assert.equal(r.media.length,10);
  assert.equal(new Set(r.media.flatMap(m=>[m.path,m.thumb])).size,20);
  assert.ok(!r.citations.some(c=>c.title.includes('Wikimedia Commons')));
  for(const m of r.media){
    assert.ok(museumImageSources.includes(m.path)&&museumImageSources.includes(m.thumb));
    assert.ok(isMuseumPair(r.id,m));
    assert.ok(!isMuseumPair('WW-FU-Q4376',m));
    assert.ok(!isMuseumPair(r.id,{...m,thumb:m.path}));
  }
  assert.ok(fuTags(r).some(t=>t.label==='原馆外链'));
  assert.doesNotMatch(fuEvidence(r),/尚未核实/);
});
