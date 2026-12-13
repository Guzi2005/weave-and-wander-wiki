import {imageLibrary} from '../public/library/image-library.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addEstoniaRecords} from '../lib/estonia.mjs';
import {buildPastlad,buildEstonianSkirt,fabrics,estonianOutfit} from '../public/library/estonian-model.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {withResearchPresets} from '../public/library/research-presets.js';

test('爱沙尼亚影像只注入一次，区分上传出处与协会资料',()=>{
 const db={records:[]};addEstoniaRecords(db);addEstoniaRecords(db);
 assert.equal(db.records.length,1);
 const [r]=db.records;
 assert.match(r.source.url,/556476097685607895/);
 assert.equal(r.source.regionHref,'#/region/world-233');
 assert.ok(readFileSync('public'+r.media[0].path).length>10000);
 const gallery=imageLibrary(db,new URLSearchParams('source=pinterest'));
 assert.match(gallery.html,/href="#\/asset\/WW-EST-001"/);
 const nodes=JSON.parse(readFileSync('public/assets/node-styles/manifest.json')).entries;
 assert.deepEqual(nodes.filter(n=>n.record_id===r.id).map(n=>n.id),['pastlad','estonian-skirt']);
 for(const id of [r.source.site_id,r.source.website_id]){
   const site=withResearchPresets().find(s=>s.id===id);
   assert.equal(site.regionId,'world-233');
   assert.equal(site.coordinates.lat,59.438691);
 }
 assert.match(readFileSync('cloud/accounts.mjs','utf8'),/'estonianFabric'/);
});
test('五款织纹切换不改变裙形，摆动保留腰头位置，重置恢复',()=>{
 assert.equal(fabrics.length,5);
 const skirt=buildEstonianSkirt(),points=skirt.getObjectByName('EstonianSkirt').geometry.attributes.position;
 const rest=points.array.slice();
 for(const fabric of fabrics){
   const g=buildEstonianSkirt({fabric});
   assert.deepEqual(g.getObjectByName('EstonianSkirt').geometry.attributes.position.array,rest);
 }
 assert.ok(skirt.userData.advance(.025,.1));
 assert.deepEqual(points.array.slice(0,3),rest.slice(0,3));
 assert.notDeepEqual(points.array.slice(-3),rest.slice(-3));
 skirt.userData.advance(.02,0,true);assert.deepEqual(points.array,rest);
 assert.equal(fabrics.filter(f=>f.border.length).length,2);
 assert.equal(fabrics[4].bands.length,6);
});
test('每只鞋一根连续鞋带，整套与独立导出均有有效几何',()=>{
 for(const turns of [1,2,4]){
   const shoes=buildPastlad({turns});
   assert.equal(shoes.children.length,2);
   for(const foot of shoes.children)assert.equal(foot.children.filter(m=>m.name==='CrossedThong').length,1);
   assert.equal(new DataView(wearableGLB(shoes,'pastlad')).getUint32(0,true),0x46546c67);
 }
 const outfit=estonianOutfit({top:'estonian',bottom:'estonian',shoes:'pastlad'});
 assert.ok(outfit.getObjectByName('EstonianSleeveR'));
 outfit.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)});
});
