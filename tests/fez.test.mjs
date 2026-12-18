import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Bone,Group} from '../public/vendor/three/build/three.module.js';
import {fezDefaults,fezGLB,fezLooks,buildFez,fezRecipe} from '../public/library/fez-model.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';
import {normalizePreferences,validateProfile} from '../cloud/accounts.mjs';
import {addSearchCultureRecords} from '../lib/searchculture.mjs';
import {addFitRecords} from '../lib/fit.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import {renderWorldArticle} from '../public/library/world-map.js';
import data from './fixtures/library-data.mjs';

test('土耳其、菲兹帽、FIT 图 1 与 V&A 藏品保持可追溯关联',()=>{
  const db={...data,records:[]};
  addFitRecords(db);
  addFitRecords(db);
  assert.equal(db.records.length,1);
  const [object]=db.records;
  assert.equal(object.museumObject.accession,'T.111-1971');
  assert.equal(object.source.site_id,'fitnyc');
  assert.equal(object.source.website_id,'fashion-history-timeline');
  const preview=createAssetPreview(db);
  const node=preview.render('asset:node-fez');
  for(const href of [object.source.url,object.source.regionHref,'#/asset/'+object.id,...object.citations.map(ref=>ref.url)]){
    assert.ok(node.includes(href),href);
  }
  const image=preview.render('asset:'+object.id);
  assert.ok(image.includes('#/asset/node-fez'));
  assert.ok(image.includes(object.museumObject.repository));
  const turkey=renderWorldArticle('world-792',{countries:[{m49Codes:['792'],m49Code:'792',name:'土耳其'}]},db.records,null,db.nodes);
  assert.ok(turkey.includes('#/asset/node-fez')&&turkey.includes('#/asset/'+object.id));
});

test('默认配方生成同一 GLB，保持馆藏尺寸，素毡保留短柄并移除丝穗',()=>{
  const file=path=>readFileSync(new URL('../public/assets/'+path,import.meta.url));
  assert.deepEqual(JSON.parse(file('node-styles/fez.json')),fezRecipe(fezDefaults));
  const bytes=file('models/fez.glb');
  assert.ok(bytes.equals(Buffer.from(fezGLB(fezDefaults))));
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.deepEqual(doc.nodes.map(item=>item.name),['FezFelt','FezIbik','FezTie','FezSilk']);
  const box=doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION];
  assert.ok(Math.abs(box.max[0]-box.min[0]-.2)<1e-6);
  assert.ok(Math.abs(box.max[1]-box.min[1]-.15)<1e-6);
  const plain=Buffer.from(fezGLB(fezLooks.plain));
  assert.deepEqual(JSON.parse(plain.subarray(20,20+plain.readUInt32LE(12))).nodes.map(n=>n.name),['FezFelt','FezIbik']);
});

test('转身时菲兹帽穗根固定，穗尾随转动并可复位',()=>{
  for(const length of [55,160,215]){
    const hat=buildFez({length,width:52,tilt:-20,taper:60,height:90});
    const points=hat.getObjectByName('FezSilk').geometry.attributes.position.array;
    const initial=points.slice();
    hat.userData.advance(.016,0,.3);
    assert.deepEqual(points.slice(0,18),initial.slice(0,18));
    assert.notDeepEqual(points.slice(-18),initial.slice(-18));
    assert.ok(points.every(Number.isFinite));
    hat.userData.advance(.016,0,0,{reset:true});
    assert.deepEqual(points,initial);
  }
});

test('衣橱切换流苏独立保留帽色与穗色，拒绝非法穗色和开关',t=>{
  const model=new Group(),head=new Bone();
  const spine=new Bone();spine.name='Spine';head.name='Head';model.add(head,spine);
  const rig=createProfileModelRig(model);
  t.after(()=>rig.dispose());
  const wardrobe={hat:'fez',hatColor:'#840d32',fezSilk:'#172b57',fezTassel:'on'};
  assert.equal(validateProfile({wardrobe}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe})[2]),wardrobe);
  rig.apply(wardrobe);
  assert.equal(head.getObjectByName('FezSilk').material.color.getHexString(),'172b57');
  rig.apply({...wardrobe,fezTassel:'off'});
  assert.equal(head.getObjectByName('FezSilk'),undefined);
  assert.equal(head.getObjectByName('FezFelt').material.color.getHexString(),'840d32');
  const naoussa={hat:'fez',fezStyle:'naoussa'};
  rig.apply(JSON.parse(normalizePreferences({wardrobe:naoussa})[2]));
  assert.equal(head.getObjectByName('FezIbik'),undefined);
  assert.ok(head.getObjectByName('FezKnot'));
  rig.apply({hat:'none'});
  assert.equal(head.getObjectByName('FezFelt'),undefined);
  assert.equal(normalizePreferences({wardrobe:{fezTassel:'1',fezSilk:'red'}})[2],'{}');
});

test('希腊地区直达纳乌萨民服，独立标注来源、缝穗和软顶，不带制服装饰',()=>{
  const preset=fezLooks.naoussa;
  const recipe=fezRecipe(preset);
  assert.equal(recipe.record_id,'WW-LEN-FEZ');
  assert.ok(recipe.source.includes('000174-1602'));
  const region=renderWorldArticle('world-300',{countries:[{m49Codes:['300'],m49Code:'300',name:'希腊'}]},[],null,data.nodes);
  assert.ok(region.includes('#/asset/node-fez?preset=naoussa'));
  const node=createAssetPreview(data).render('asset:node-fez','nodes',new URLSearchParams('preset=naoussa'));
  assert.ok(node.includes('data-look="naoussa"')&&node.includes(recipe.source));
  const bytes=Buffer.from(fezGLB(preset));
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.deepEqual(doc.nodes.map(item=>item.name),['FezFelt','FezKnot','FezSilk']);
  const bare=buildFez({...preset,tassel:false}).getObjectByName('Fez');
  assert.deepEqual(bare.children.map(o=>o.name),['FezFelt']);
});

test('纳乌萨预设、馆藏图和提供机构双向关联，切换时不沿用 FIT',()=>{
  const db={...data,records:[]};
  addFitRecords(db);
  addSearchCultureRecords(db);
  addSearchCultureRecords(db);
  assert.equal(db.records.length,2);
  const recipe=fezRecipe(fezLooks.naoussa);
  const record=db.records.find(r=>r.id===recipe.record_id);
  assert.equal(record.source.url,recipe.source);
  assert.equal(record.source.site_id,'len-naoussa');
  assert.equal(record.source.website_id,'searchculture');
  const graph=buildRelations({data:db,state:{}},[],{provinces:[],ethnicities:[],provinceMap:new Map(),ethnicMap:new Map()});
  const links=href=>graph.get(href).edges.map(edge=>edge.href);
  const item='#/asset/'+record.id,site='#/research/item/searchculture',org='#/research/item/len-naoussa',operator='#/research/item/ekt-gr';
  for(const [a,b] of [[item,site],[item,org],[site,org],[site,operator]]){
    assert.ok(links(a).includes(b)&&links(b).includes(a));
  }
  assert.ok(!links(item).includes(operator));
  const preview=createAssetPreview(db);
  const node=preview.render('asset:node-fez','nodes',new URLSearchParams('preset=naoussa'));
  const active=node.split('<div data-fez-sources>')[1];
  for(const fragment of [record.id,record.media[0].path,recipe.source,'len-naoussa','searchculture','CC BY-NC-ND'])assert.ok(active.includes(fragment),fragment);
  assert.ok(!active.includes('WW-FIT-FEZ'));
  const image=preview.render('asset:'+record.id);
  const target='#/asset/node-fez?preset=naoussa';
  assert.ok(image.includes('<small>关联节点样式</small><a href="'+target+'"><img'));
  assert.ok(image.includes('fez-naoussa.webp'));
  assert.ok(links(item).includes(target)&&links(target).includes(item));
  assert.ok(!image.includes('href="#/asset/node-fez"'));
});
