import {plateUnit} from '../public/experience/pattern/templates.js';
import {shiftLayers} from '../public/experience/pattern/layers.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshUnit,parseUnit,openLayers,saveLayers,unitSvg,willowPath,unitLayers} from '../public/experience/pattern/unit.js';
import {unitRibbon,replaceUnit,parseRibbon,recipeBand,ribbonSvg,moveRow,insertRow,resizeSelection,fillSelection} from '../public/experience/ribbon/model.js';
import {patternFromUnit,parsePattern} from '../public/experience/sansheng/recipe.js';
import {patternSvg} from '../public/experience/sansheng/render.js';

const points=[30,140,80,80,160,100,220,70,310,140];
const unit={...freshUnit(false),w:720,h:450,marks:[{type:'willow',mode:'symmetric',points,color:'#132247',group:0}]};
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

test('图版 16 的棋盘可转成图层，复制后各层行列和孔眼独立',()=>{
  const plate=plateUnit(),u=openLayers(plate);
  assert.deepEqual(saveLayers(u),plate);
  const copy=structuredClone(u.marks[0]);
  copy.tracks.x[0]=1.5;
  assert.notEqual(u.marks[0].tracks.x[0],copy.tracks.x[0]);
  u.marks.push(copy);
  assert.deepEqual(openLayers(saveLayers(u)).marks,u.marks);
});
test('图层顺序和显隐在 SVG、三生万物、织带及回编中保持一致',()=>{
  const u=openLayers(unit);
  const grid=structuredClone(u.marks[0]);
  grid.color='#357844';grid.nx=6;
  u.marks.push(grid);
  assert.deepEqual(shiftLayers(u.marks,[0,1],1),[1,2]);
  assert.equal(u.marks[0],grid);
  u.marks[0].hidden=true;
  shiftLayers(u.marks,[2],-1);
  const data=saveLayers(u);
  assert.deepEqual(unitLayers(data,720,450).map(l=>l.slot),[unit.colors[0],'#132247',unit.colors[1]]);
  assert.ok(!unitSvg(data).includes(grid.color));
  for(const received of [parseRibbon(unitRibbon(data)).layers[0].unit,parsePattern(patternFromUnit(data)).nodes[0].unit]){
    assert.deepEqual(openLayers(received).marks,u.marks);
    assert.equal(unitSvg(received),unitSvg(data));
  }
  grid.nx=999;
  assert.throws(()=>parseUnit(u));
});

test('非矩形单元在图层、抽屉、三生万物与织带中保留裁切边界',()=>{
  for(const frame of ['triangle','trapezoid','diamond','oval','slant','pentagon','hexagon','octagon']){
    const u={...unit,frame};
    assert.deepEqual(saveLayers(openLayers(u)),u);
    const layers=unitLayers(u,720,450);
    assert.ok(layers.slice(1).every(layer=>layer.clip===layers[0].path));
    assert.ok(unitSvg(u).includes(layers[0].path));
    const ribbon=parseRibbon(JSON.parse(JSON.stringify(unitRibbon(u))));
    assert.equal(ribbon.layers[0].unit.frame,frame);
    assert.ok(ribbonSvg(ribbon).includes(recipeBand(ribbon,'unit',0).frameClip));
    const pattern=parsePattern(JSON.parse(JSON.stringify(patternFromUnit(u))));
    assert.equal(pattern.nodes[0].unit.frame,frame);
    assert.notEqual(patternSvg(pattern),patternSvg(patternFromUnit(unit)));
  }
  assert.throws(()=>parseUnit({...unit,frame:'constructor'}));
});

import {catalog,placed,stampScale} from '../public/experience/pattern/catalog.js';

test('新单元不绘制底色，旧配方和显式底色保持原样',()=>{
  const u={...freshUnit(),grid:false,frame:'oval'};
  assert.equal(saveLayers(openLayers(u)).transparent,true);
  assert.doesNotMatch(unitSvg(u),/<rect|mu-alpha/);
  assert.deepEqual(unitLayers(u,100,100),[]);
  assert.doesNotThrow(()=>ribbonSvg(unitRibbon(u)));
  assert.doesNotThrow(()=>patternSvg(patternFromUnit(u)));
  delete u.transparent;
  assert.match(unitSvg(u),/<rect/);
  assert.deepEqual(parseUnit(u),u);
  assert.throws(()=>parseUnit({...u,transparent:'true'}));
});

test('库纹样按键引用，能改大小、旋转、镜像和保留图版底色，接收编辑器不丢失图层',()=>{
  const u={...freshUnit(),grid:false,frame:'diamond'};
  for(const {key} of catalog){
    const mark=placed(u,key);
    stampScale(u,mark,48);
    assert.equal(stampScale(u,mark),48);
    u.marks=[mark];
    const layers=unitLayers(u,540,540);
    assert.ok(layers.length>0&&layers.every(l=>l.clip&&l.path&&!/NaN|undefined|Infinity/.test(l.path)),key);
    assert.deepEqual(parseUnit(u),u);
  }
  const m=placed(u,'by1953_16');
  m.points=[270,100,270,440];u.marks=[m];
  const n=unitLayers(u,540,540).length;
  m.paper=true;u.axis=[270,0,270,540];
  assert.equal(unitLayers(u,540,540).length,2*(n+1));
  for(const v of [parseRibbon(unitRibbon(u)).layers[0].unit,parsePattern(patternFromUnit(u)).nodes[0].unit]){
    assert.deepEqual(v,u);
    assert.equal(unitSvg(v),unitSvg(u));
  }
  m.key='__proto__';assert.throws(()=>parseUnit(u));
});
