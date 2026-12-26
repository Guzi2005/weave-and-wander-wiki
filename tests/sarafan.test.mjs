import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sarafanSpecs,sarafanGLB,sarafanDrawing,sarafanRecipe,buildSarafan} from '../public/library/sarafan-model.js';
import {imageLibrary} from '../public/library/image-library.js';
import {addSarafanRecords} from '../lib/sarafan.mjs';
import {regionalStamps,topic} from '../public/library/stamps/catalog.js';
import {whole} from '../public/library/wear-order.js';

test('萨拉凡 · 直幅、肩带及两组镜裁楔片共用净样',async()=>{
  const recipe=sarafanRecipe();
  assert.deepEqual(recipe,JSON.parse(await readFile('public/assets/node-styles/sarafan.json','utf8')));
  assert.deepEqual(recipe.pattern.panels.map(row=>row.count),[2,1,2,2,2]);
  assert.deepEqual([recipe.pattern.top,recipe.pattern.hem],[107,239]);
  assert.equal(sarafanRecipe({fore:30}).pattern.hem,253);
  assert.equal(sarafanRecipe({length:86}).pattern.panels[3].radius,86);
  assert.ok(!sarafanDrawing({trimColor:'<script>'}).includes('<script>'));
  assert.ok(whole.includes('sarafan'));
  assert.equal(new DataView(sarafanGLB()).getUint32(0,true),0x46546c67);
});
test('萨拉凡 · 调整尺寸同步改变纸样和穿衣网格',()=>{
  const signature=p=>buildSarafan(p).children.map(m=>{
    const a=m.geometry.attributes.position.array;
    assert.ok(a.every(Number.isFinite));return a.reduce((n,x)=>n+x*x,0);
  });
  for(const [key,,min,max] of sarafanSpecs){
    assert.notEqual(sarafanDrawing({[key]:min}),sarafanDrawing({[key]:max}),key);
    assert.notDeepEqual(signature({[key]:min}),signature({[key]:max}),key);
  }
});
test('萨拉凡 · 图像、邮票与服饰类别',()=>{
  const db={records:[]};addSarafanRecords(db);addSarafanRecords(db);
  assert.equal(db.records.length,1);
  assert.equal(db.records[0].id,sarafanRecipe().record_id);
  const href=topic+'&dress=sarafan';
  assert.ok(regionalStamps('world-643').some(s=>s.href===href));
  const html=imageLibrary({},new URLSearchParams(href.split('?')[1])).html;
  for(const id of ['WW-LOC-03954','node-sarafan','rem-collections','su-2527','CLO 3D','Кукла','Сарафан'])assert.ok(html.includes(id),id);
});
