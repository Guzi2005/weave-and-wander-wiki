import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {addOceania} from '../lib/nmp-oceania.mjs';
import {cloths,vocabulary,clothRecipe,readCloth,clothSvg} from '../public/experience/sansheng/masi.js';
import {makeButton} from '../public/experience/beads/button.js';
import {buildNmp} from '../public/library/nmp-model.js';
test('史前馆登录号唯一，馆图与邮票剪影齐全',()=>{
 const db={records:[]};addOceania(db);addOceania(db);
 assert.equal(db.records.length,42);
 const media=db.records.flatMap(r=>r.media);
 assert.equal(media.length,222);
 const rule=readFileSync('build-public.mjs','utf8').match(/const publicMediaPath=\/(.+)\/;/);
 const allowed=new RegExp(rule[1]);
 for(const m of media)assert.ok(allowed.test(m.path)&&m.originalUrl.includes('FileName=')&&existsSync('public'+m.path));
 assert.equal(db.records.filter(r=>existsSync('public/assets/research/nmp-oceania/'+r.museumObject.accession+'.svg')).length,16);
});
test('二十件布幅保存尺寸，拼接不引入非法纹样',()=>{
 assert.equal(cloths.length,20);
 assert.ok(Object.keys(vocabulary).length>=18);
 for(const c of cloths){
  const r=clothRecipe(c.id);assert.deepEqual([r.w,r.h],[c.w,c.h]);
  const other=readCloth({...r,axis:'d',panels:[r.id,'invalid',cloths[0].id],motif:'invalid'});
  assert.equal(other.panels.length,2);assert.doesNotMatch(clothSvg(other),/invalid|NaN|undefined/);
 }
});
test('实体穿孔和试穿网格',()=>{
 for(const holes of [2,4])assert.equal(makeButton({holes}).geometry.parameters.shapes.holes.length,holes);
 for(const name of ['atayal-coat','atayal-fringe','bark-skirt','bark-belt','nmp-seeds']){
  const root=buildNmp(name);assert.ok(root.children.length);
  root.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))});
 }
});

test('平展与试穿均保留四片里布和独立接袖',()=>{
 for(const flat of [true,false])for(const inside of [true,false]){
  const model=buildNmp('atayal-coat',{flat,inside});
  assert.equal(model.children.filter(o=>o.name.endsWith('里布')).length,4);
  assert.equal(model.children.filter(o=>o.name.startsWith('AtayalSleeve')&&o.geometry.type==='BufferGeometry').length,4);
  assert.equal(buildNmp('seediq-shirt',{flat}).userData.source.collection,'20060300008');
 }
});

test('树皮裙按图版分十圈，铺放、平展和围合均保留腰头和两根系带',()=>{
 for(const view of [{laid:true},{flat:true},{inside:true},{}]){
  const model=buildNmp('bark-skirt',view);
  assert.equal(model.userData.registers,10);
  assert.equal(model.children.filter(m=>m.name==='Back waist tie').length,2);
  assert.ok(model.getObjectByName('Fold binding'));
  const pos=model.getObjectByName('Bark pleats').geometry.attributes.position;
  assert.ok(pos.array.every(Number.isFinite));
  assert.notEqual(pos.getX(0),pos.getX(pos.count/65-1));
  if(!view.flat)assert.ok(model.getObjectByName('Unprinted inner bark'));
 }
});
