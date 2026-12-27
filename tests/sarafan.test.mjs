import data from './fixtures/library-data.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {russianBlock} from '../public/experience/flat-cut/russian-block.js';
import {costumeRecipe} from '../public/library/sarafan-model.js';
import {sarafanPage} from '../public/library/sarafan.js';
import {sourceStyles} from '../public/library/source-styles.js';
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
  assert.equal(db.records.length,5);
  assert.equal(db.records[0].id,sarafanRecipe().record_id);
  const href=topic+'&dress=sarafan';
  assert.ok(regionalStamps('world-643').some(s=>s.href===href));
  const html=imageLibrary({},new URLSearchParams(href.split('?')[1])).html;
  for(const id of ['WW-LOC-03954','node-sarafan','rem-collections','su-2527','CLO 3D','Кукла','Сарафан'])assert.ok(html.includes(id),id);
});

test('俄罗斯博物馆 · 馆藏原图与站内复原图分开著录',async()=>{
  const db={records:[]};addSarafanRecords(db);
  const preview=createAssetPreview({...data,records:db.records});
  for(const [id,number,file] of [['WW-GRM-V-2990','В-2990','36126'],['WW-GRM-V-2823-TK-557','В-2823、Тк-557','36056']]){
    const record=db.records.find(r=>r.id===id);
    assert.equal(record.museumObject.accession,number);
    const [pic]=record.media;
    assert.ok(pic.originalUrl.endsWith(file+'_mainfoto_04.jpg'));
    assert.match(pic.label,/本站/);
    assert.equal((await readFile('public'+pic.path)).toString('ascii',8,12),'WEBP');
    const html=preview.render('asset:'+id);
    assert.ok(html.includes(pic.originalUrl)&&html.includes(number)&&html.includes(id+':description'));
    if(id.includes('2823'))assert.match(html,/现代复原件/);
  }
  assert.match(sarafanPage('povoynik'),/WW-GRM-V-2990/);
});
test('波沃伊尼克 · 四枚玻璃、可调绣面、亮片和系带',()=>{
  const hat=buildSarafan({capOnly:true});
  assert.equal(hat.getObjectsByProperty('name','Glass').length,4);
  const thread=m=>m.getObjectByName('Goldwork').geometry.attributes.position.array;
  assert.ok(thread(hat).every(Number.isFinite));
  for(const k of ['stitch','relief'])assert.notDeepEqual(thread(hat),thread(buildSarafan({capOnly:true,[k]:75})));
  assert.ok(hat.getObjectByName('Sequins'));
  assert.ok(!buildSarafan({capOnly:true,sequins:0}).getObjectByName('Sequins'));
  assert.equal(hat.getObjectsByProperty('name','Ribbon').length,2);
  const glb=sarafanGLB({capOnly:true});
  const doc=JSON.parse(Buffer.from(glb,20,new DataView(glb).getUint32(12,true)).toString());
  assert.equal(doc.nodes.filter(n=>n.name==='Glass').length,4);
  assert.ok(doc.nodes.find(n=>n.name==='Goldwork'));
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

test('俄式服饰 · 分件图纸、服饰类别、馆藏依据与换装配方互链',async()=>{
  const {entries}=JSON.parse(await readFile('public/assets/node-styles/manifest.json','utf8'));
  const db={records:[]};addSarafanRecords(db);
  for(const id of ['rubakha','povoynik']){
    const item=entries.find(r=>r.id===id),record=db.records.find(r=>r.id===item.record_id);
    assert.ok((await readFile('public'+record.media[0].path)).length>1000);
    assert.equal(record.source.website_id,'virtual-russian-museum');
    delete record.source.coordinates;
    const page=createAssetPreview({...data,records:[record]}).render('asset:'+record.id);
    assert.match(page,/class="entry-location-map"/);
    assert.match(page,/59\.93872/);
    assert.ok(sourceStyles(entries,record.id).some(s=>s.href==='#/asset/node-'+id));
    const recipe=JSON.parse(await readFile('public'+item.recipe,'utf8'));
    assert.deepEqual(costumeRecipe(id,recipe.parameters),recipe);
    assert.equal(new DataView(sarafanGLB(recipe.parameters)).getUint32(0,true),0x46546c67);
    const html=sarafanPage(id);
    assert.ok(html.includes('dress='+id)&&html.includes('data-layers')&&html.includes('data-asset-metadata'));
    assert.doesNotMatch(html,/ style="/);
    assert.ok(regionalStamps('world-643').some(r=>r.id===id));
    assert.ok(!regionalStamps('world-112').some(r=>r.id===id));
  }
  assert.match(sarafanPage(),/mashabear.com/);
});
test('俄式服饰 · 平裁净样带入改动后的尺寸与拼缝',()=>{
  for(const [id,params,panels,seams] of [
    ['rubakha',{sleeveWidth:49,sleeve:46},13,31],
    ['sarafan',{museum:true,shoulder:9,sweep:44},15,17],
    ['sarafan',{length:85,fore:41,band:6},9,11]
  ]){
    const g=russianBlock(id,params);
    assert.equal(g.pieces.length,panels);
    assert.equal(g.seams.length,seams);
    if(id==='rubakha'){
      const v=g.pieces.find(r=>r.name==='左袖').points;
      assert.equal(v[2][0]-v[0][0],49);assert.equal(v[4][1]-v[0][1],46);
    }
  }
});
test('俄式服饰 · 速度回摆、复位、肩点锚定与分层包裹',()=>{
  const outfit=buildSarafan({museum:true}),mesh=n=>outfit.getObjectByName(n).geometry.attributes.position.array;
  const rest=mesh('GoldHem').slice(),tie=mesh('Ribbon').slice(),top=mesh('front').slice();
  assert.ok(outfit.userData.advance(.016,0,.1));
  assert.notDeepEqual(mesh('GoldHem'),rest);assert.notDeepEqual(mesh('Ribbon'),tie);
  assert.deepEqual(mesh('front'),top);
  outfit.userData.advance(.016,0,0,{reset:true});
  assert.deepEqual(mesh('GoldHem'),rest);assert.deepEqual(mesh('Ribbon'),tie);
  const outer=buildSarafan({museum:true,outerShirt:true});
  assert.notDeepEqual(outer.getObjectByName('RubakhaSkirt').geometry.attributes.position.array,mesh('RubakhaSkirt'));
  const off=buildSarafan({museum:true,swing:0});
  assert.equal(off.userData.advance(.016,0,.1),false);
});
