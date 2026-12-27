import test from 'node:test';
import assert from 'node:assert/strict';
import {plateUnit,lineUnit,lineTemplates} from '../public/experience/pattern/templates.js';
import {artwork,gridCells,parseUnit,unitLayers,gridAxes} from '../public/experience/pattern/unit.js';
import {tuneTrack} from '../public/experience/pattern/review.js';
import {plate16} from '../public/experience/ribbon/measured.js';
import {ribbonPreset,editableUnit,replaceUnit,editGrid,recipeBand,ribbonSvg,parseRibbon} from '../public/experience/ribbon/model.js';
import {patternFromUnit,parsePattern} from '../public/experience/sansheng/recipe.js';
import {patternSvg} from '../public/experience/sansheng/render.js';

test('从正方形棋盘到九宫变格，最后以实测值校正 253 个开口',()=>{
  const [square,rectangle,thirds,variable,u]=[1,2,3,4,5].map(n=>parseUnit(plateUnit(n)));
  assert.equal(square.w,square.h);assert.equal(square.nx,square.ny);
  assert.deepEqual([rectangle.w,rectangle.h,rectangle.nx,rectangle.ny],[345,380,22,23]);
  assert.deepEqual(thirds.tracks.cx,[7,14]);assert.deepEqual(thirds.tracks.cy,[7,16]);
  assert.deepEqual([...new Set(variable.tracks.x)],[1,2,3]);
  const rects=[];
  gridCells(u,(...coords)=>{rects.push(coords);return ''});
  assert.equal(rects.length,253);
  let i=0;
  for(const [k,box] of plate16.boxes.entries()){
    if(!box)continue;
    const x=k%22,y=Math.floor(k/22);
    const expected=box.map((v,a)=>{
      const e=a%2?plate16.rowEdges:plate16.columnEdges,j=a%2?y:x;
      return (e[j]+(e[j+1]-e[j])*v)*(a%2?380/23:345/22);
    });
    const actual=rects[i++];
    assert.ok(actual.every((v,j)=>Math.abs(v-expected[j])<1e-8));
  }
  assert.deepEqual(plate16.palette,u.colors.slice(0,2));
  assert.deepEqual(parsePattern(patternFromUnit(u)).nodes[0].unit,u);
  assert.ok(patternSvg(patternFromUnit(u)).includes('#efe0d0'));
});
test('从旧图版微调打开，保留列宽与独立孔眼，同区调整自动转置',()=>{
  const id=plate16.id;
  const old=editGrid(ribbonPreset(id),0,{columns:{4:165},rows:{},holes:{0:[.1,.2,.7,.8]}});
  const u=editableUnit(old,0),grid=recipeBand(old,id).chart;
  assert.deepEqual(u.tracks.boxes[0],[.1,.2,.7,.8]);
  assert.ok(Math.abs(gridAxes(u)[0][5]-grid.columnEdges[5]*345/22)<1e-8);
  tuneTrack(u,8,2,55,true);
  const width=u.tracks.boxes[8],height=u.tracks.boxes[8*22];
  assert.ok(Math.abs(width[2]-width[0]-.55)<1e-6&&Math.abs(height[3]-height[1]-.55)<1e-6);
  const next=parseRibbon(replaceUnit(old,0,u));
  assert.deepEqual(editableUnit(next,0),u);assert.ok(!next.layers[0].grid);
  assert.notEqual(ribbonSvg(next),ribbonSvg(old));
  assert.deepEqual(old.layers[0].grid.holes[0],[.1,.2,.7,.8]);
});
test('线条试例全部由可编辑的直线组成',()=>{
  for(const key of ['bys_tree_01','bys_field_12']){
    const u=parseUnit(lineUnit(key));
    assert.ok(!u.grid&&u.marks.every(m=>m.type==='line'));
    assert.equal(unitLayers(u,720,720).length,6);
  }
});

test('直线母稿镜像与等距复制在画布及三生万物中一致',()=>{
  for(const key of Object.keys(lineTemplates)){
    const u=lineUnit(key);
    assert.deepEqual(parseUnit(u),u);
    assert.deepEqual(parsePattern(patternFromUnit(u)).nodes[0].unit,u);
    assert.equal(artwork(u).match(/<path /g).length,unitLayers(u,720,720).length-1);
  }
  const tree=lineUnit('bys_tree_01');
  assert.deepEqual(tree.axis,[360,0,360,720]);
  assert.equal(tree.marks.length,3);
  const lines=lineUnit('bys_field_12');
  assert.equal(lines.marks.length,1);
  const r=lines.marks[0].repeat;
  assert.deepEqual(r,{count:5,dx:125.55,dy:0});
  r.count=7;
  assert.equal(unitLayers(lines,720,720).length,8);
  r.count=33;
  assert.throws(()=>parseUnit(lines));
});
