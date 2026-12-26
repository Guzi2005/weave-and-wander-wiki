import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sarafanSpecs,museumSpecs,sarafanPresets,sarafanGLB,sarafanDrawing,sarafanRecipe,buildSarafan} from '../public/library/sarafan-model.js';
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

test('俄罗斯博物馆红裙 · 正背肩缝与十二楔在极值下仍相接',()=>{
  const p=sarafanPresets.find(q=>q.id==='brocade').params;
  const {pattern}=sarafanRecipe(p);
  assert.deepEqual(pattern.source['Гр.Б-1611'],[110,270]);
  assert.deepEqual(pattern.source['В-740'],[87,110]);
  assert.equal(pattern.hem,pattern.top+12*p.sweep);
  for(const [,params] of [['default',p],...([2,3].map(i=>[i,{...p,...Object.fromEntries(museumSpecs.map(s=>[s[0],s[i]]))}]))]){
    const meshes=buildSarafan(params).children,all=name=>meshes.filter(m=>m.name===name);
    const row=(m,n,start=0)=>m.geometry.attributes.position.array.slice(start*3,(start+n)*3);
    const yoke=name=>all(name).filter(m=>m.geometry.attributes.position.count===41*51);
    for(const i of [0,1]){
      assert.deepEqual(row(yoke('front')[i],41,41*50),row(yoke('back')[i],41,41*50));
      const wedges=all('wedge').slice(i*6,i*6+6);
      assert.equal(wedges.length,6);
      for(let j=0;j<5;j++)for(let r=0;r<=56;r++)
        assert.deepEqual(row(wedges[j],1,r*15+14),row(wedges[j+1],1,r*15));
    }
    assert.equal(meshes.filter(m=>/^Button/.test(m.name)).length,params.buttons);
    assert.equal(sarafanDrawing(params).match(/<circle /g).length,params.buttons);
    assert.equal(all('Povoynik').length,1);
    assert.equal(new DataView(sarafanGLB(params)).getUint32(0,true),0x46546c67);
  }
});
test('鲁巴哈 · 可单看、改袖长与导出，头饰可取下',()=>{
  const p={museum:true,shirtOnly:true,sleeve:46};
  assert.match(sarafanDrawing(p),/44 × 46/);
  assert.doesNotMatch(sarafanDrawing(p),/楔片/);
  const garment=buildSarafan(p);
  assert.ok(garment.getObjectByName('SarafanSleeveGusset'));
  assert.ok(!garment.getObjectByName('Povoynik')&&!garment.getObjectByName('wedge'));
  assert.ok(!buildSarafan({museum:true,cap:false}).getObjectByName('Povoynik'));
  assert.deepEqual(sarafanRecipe(sarafanRecipe(p).parameters),sarafanRecipe(p));
  assert.equal(new DataView(sarafanGLB(p)).getUint32(0,true),0x46546c67);
});
