import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {blackSilkRecords} from '../lib/black-silk.mjs';
import {patternTree} from '../public/library/pattern-tree.js';
import {pickerTree} from '../public/experience/pattern/library-tree.js';
import {freshUnit,parseUnit,unitLayers,saveLayers,openLayers} from '../public/experience/pattern/unit.js';
import {placed,entry} from '../public/experience/pattern/catalog.js';
import {unitRibbon,parseRibbon} from '../public/experience/ribbon/model.js';
import {parsePattern,patternFromUnit} from '../public/experience/sansheng/recipe.js';

const flat=node=>node.children?node.children.flatMap(flat):[node];
test('贴入目录沿用站内层级、管理员归档和所有可用织样配方',()=>{
  const source=patternTree([]),tree=pickerTree([]),all=flat(tree);
  assert.deepEqual(tree.children.map(n=>n.title),source.roots.map(n=>n.title));
  for(const n of source.nodes.values()){
    if(n.folder)continue;
    const match=all.find(r=>r.id===n.id);
    assert.ok(match?.key,n.id);
    const u=freshUnit();u.grid=false;
    u.marks.push(placed(u,match.key));
    assert.deepEqual(saveLayers(openLayers(u)),u);
    assert.ok(unitLayers(u,120,90).length);
    if(n.tartan?.sampleId)assert.ok(all.some(row=>row.key===n.tartan.sampleId));
  }
  const cloth=all.filter(r=>entry(r.key).project);
  assert.ok(cloth.length>150);
  const u=freshUnit();
  u.marks=cloth.slice(0,2).map(row=>placed(u,row.key));
  assert.deepEqual(parsePattern(patternFromUnit(u)).nodes[0].unit,u);
  assert.deepEqual(parseRibbon(unitRibbon(u)).layers[0].unit,u);
  const moved=pickerTree([],[{id:'test',parent:'',title:'自定义',members:[cloth[0].id]}]);
  assert.equal(moved.children.at(-1).children[0].key,cloth[0].key);
});
test('日本家纹逐枚定位，图鉴图例可取，图像数据不接受外链或无效长度',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../public/library/'+name+'.json',import.meta.url)));
  const groups=read('black-silk-catalog');
  const records=blackSilkRecords(groups,read('black-silk-plates'),read('patterns'));
  const all=flat(pickerTree(records)),crests=all.filter(r=>r.cell);
  assert.equal(crests.length,groups.reduce((sum,g)=>sum+g.variants.length,0));
  for(const c of crests)assert.ok(c.cell.index<c.cell.rows*c.cell.cols);
  for(const url of new Set(crests.map(r=>r.cover)))assert.ok(existsSync(new URL('../public'+url,import.meta.url)));
  assert.ok(all.find(r=>r.title==='八达晕纹').media.length>=2);
  const u=freshUnit(),pixels={name:'葵',w:2,h:1,mode:'mask',data:'AP8='};
  u.marks=[placed(u,'image:crest.0',72,pixels)];
  assert.deepEqual(parseUnit(u),u);
  pixels.data='https://example.org/image.png';
  assert.throws(()=>parseUnit(u));
});
