import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {includePolissia} from '../lib/ellis-vintage.mjs';
import {skirtCloth,formChoices} from '../public/library/museum-fit.js';
import {lemProof} from '../public/library/lem-proof.js';
import {recordImages} from '../public/library/image-library.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

test('西波利西亚两件套共享一份店方图录，保留原平量与腰围',()=>{
  const db={records:[]};
  includePolissia(db);
  includePolissia(db);
  assert.equal(db.records.length,4);
  const [plate,set,vest,skirt]=db.records;
  assert.equal(new Set(plate.externalPhotos.map(m=>m.url)).size,13);
  assert.deepEqual(plate.measurements.map(m=>m.cm),[31.75,40.64,38.735,68.58,73.66,65.405]);
  for(const r of [set,vest,skirt]){
    assert.equal(r.photoId,plate.id);
    assert.ok(plate.related_ids.includes(r.id));
    assert.match(lemProof(r),/data-local-proof/);
    const {model}=catalog.assets[r.id];
    assert.match(formChoices(model),/10 岁儿童/);
    const b=readFileSync('public/assets/models/'+model+'.glb');
    const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    assert.equal(doc.meshes.filter(m=>m.name.startsWith('Skirt_ribbon')).length,r===vest?0:9);
    assert.equal(doc.meshes.filter(m=>m.name.endsWith('_button')&&m.name.startsWith('Vest')).length,r===skirt?0:6);
    assert.ok(doc.accessors.filter(a=>a.min).every(a=>[...a.min,...a.max].every(Number.isFinite)));
  }
});

test('馆图命中独立影像地址',()=>{
  const r={id:'WW-LIMIS-LEM-AD-7241-2',collection_id:'limis',title:'马甲',museumObject:{limis:{}},
    media:[{role:'source',path:'/assets/research/limis/lem-ad-7241-2-1.jpg'}]};
  const [image]=recordImages([r],{},catalog.assets);
  assert.match(image.href,/^#\/asset\/images-WW-LIMIS-LEM-AD-7241-2/);
});

test('裙腰固定，裙片与贴带在侧缝持续同步，静止时返回初始坐标',()=>{
  for(const H of [1.4,1.59,2.66]){
    const W=.58*H;
    const cage=skirtCloth({W,B:.08*H,D:.062*H,H},.5*H);
    const base=new Float32Array([0,W,.16,0,W-.44*H,.21,0,W-.44*H,.21]);
    const p=base.slice(),copy=cage.bind(base);
    for(let i=0;i<32;i++)cage.advance(.016,7,16,1);
    copy(p);
    assert.ok(p.every(Number.isFinite));
    assert.deepEqual(p.slice(0,3),base.slice(0,3));
    assert.notEqual(p[3],0);
    assert.deepEqual(p.slice(3,6),p.slice(6,9));
    cage.advance(.016,0,0,0);copy(p);
    assert.deepEqual(p,base);
  }
});
