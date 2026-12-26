import test from 'node:test';
import assert from 'node:assert/strict';
import {freshUnit,parseUnit,unitSvg,willowPath,unitLayers} from '../public/experience/pattern/unit.js';
import {unitRibbon,replaceUnit,parseRibbon,recipeBand,ribbonSvg,moveRow,insertRow,resizeSelection,fillSelection} from '../public/experience/ribbon/model.js';
import {patternFromUnit,parsePattern} from '../public/experience/sansheng/recipe.js';
import {patternSvg} from '../public/experience/sansheng/render.js';

const points=[30,140,80,80,160,100,220,70,310,140];
const unit={...freshUnit(),w:720,h:450,marks:[{type:'willow',mode:'symmetric',points,color:'#132247',group:0}]};
test('单弧保留手绘边，双弧沿首尾弦反射，两个编辑器共用同一轮廓',()=>{
  const one=willowPath(points,'chord'),two=willowPath(points,'symmetric');
  assert.ok(one.includes('Q80 80')&&!one.includes('Q80 200'));
  assert.ok(two.includes('Q80 80')&&two.includes('Q80 200'));
  assert.ok(unitSvg(unit).includes(two));
  assert.ok(unitLayers(unit,720,450).at(-1).path===two);
  assert.throws(()=>parseUnit({...unit,marks:[{...unit.marks[0],points:[1,2,3]}]}));
});
test('织带保存自制单元，应用只替换目标层并保留高度、填充与配色',()=>{
  let r=unitRibbon(unit);
  r=insertRow(r,1,'check').recipe;
  r=moveRow(fillSelection(resizeSelection(r,[0],63),[0],'stretch'),0,1).recipe;
  r.colors=[['#ff5555','#333333'],['#aaaaaa','#cccccc']];
  const copy=parseRibbon(JSON.parse(JSON.stringify(r)));
  const next=replaceUnit(copy,1,{...unit,inset:27});
  assert.deepEqual(next.layers[0],r.layers[0]);assert.deepEqual(next.colors,r.colors);
  assert.equal(next.layers[1].height,63);assert.deepEqual(next.layers[1].stretch,r.layers[1].stretch);
  assert.equal(r.layers[1].unit.inset,0);assert.equal(next.layers[1].unit.inset,27);
  assert.notEqual(ribbonSvg(next),ribbonSvg(r));
  assert.equal(recipeBand(next,'unit',1).width,38.4);
  assert.throws(()=>replaceUnit(r,0,unit));
});
test('三生万物原型携带可编辑单元，修改保留外部变换、连续方式和色域',()=>{
  const p=patternFromUnit(unit);
  p.nodes[1].angle=35;p.nodes[2].period=208;
  const next=parsePattern(JSON.parse(JSON.stringify(p)));
  next.nodes[0].unit.inset=20;
  assert.deepEqual(next.nodes.slice(1),p.nodes.slice(1));
  assert.notEqual(patternSvg(next),patternSvg(p));
  assert.ok(patternSvg(next).includes('#132247'));
  assert.equal(p.nodes[0].unit.inset,0);
});
