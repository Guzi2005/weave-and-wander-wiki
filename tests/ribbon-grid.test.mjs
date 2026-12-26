import test from 'node:test';
import assert from 'node:assert/strict';
import {bandFor,editGrid,recipeBand,ribbonPreset,insertRow,moveRow,changeRow,parseRibbon,fillSelection,resizeSelection,ribbonSvg} from '../public/experience/ribbon/model.js';
import {blockTemplate} from '../public/experience/plaid/block-editor.js';
import {blockPaths} from '../public/experience/plaid/grid.js';
import {measuredGrid} from '../public/experience/pattern/measurements.js';

const id='by1953-16',grid={columns:{0:150},rows:{1:88},holes:{0:[.1,.2,.6,.9]}};
test('图版 16 的行列和孔眼随选中层存取，格纹预览与导出共用几何',()=>{
  const original=structuredClone(bandFor(id)),p=insertRow(ribbonPreset(id),1,id).recipe;
  const edited=editGrid(p,1,grid);
  assert.deepEqual(bandFor(id),original);
  assert.equal(p.layers,undefined);
  const saved=parseRibbon(JSON.parse(JSON.stringify(edited)));
  const b=recipeBand(saved,id,1);
  assert.deepEqual(recipeBand(saved,id,0),original);
  assert.notEqual(b.path,original.path);
  assert.equal(b.width,original.width);
  assert.equal(b.height,original.height);
  assert.deepEqual(b.chart.boxes.slice(1),original.chart.boxes.slice(1));
  assert.equal(b.path,blockPaths(measuredGrid(blockTemplate(id).geometry,grid),original.chart.palette).paths[1]);
  const svg=ribbonSvg(saved);
  assert.ok(svg.includes(original.path)&&svg.includes(b.path));
  const moved=moveRow(resizeSelection(fillSelection(saved,[1],'stretch'),[1],50),1,0).recipe;
  assert.deepEqual(moved.layers[0].grid,grid);
  assert.equal(changeRow(moved,0,'replace','check').recipe.layers[0].grid,undefined);
  assert.equal(ribbonSvg(editGrid(edited,1,undefined)),ribbonSvg(p));
});
test('拒绝越界、无效孔眼和不兼容纹样',()=>{
  for(const bad of [{columns:{22:30}},{rows:{1:0}},{holes:{1:[0,0,1,1]}},{holes:{0:[0,.8,1,.7]}}])
    assert.throws(()=>editGrid(ribbonPreset(id),0,{...grid,...bad}));
  assert.throws(()=>editGrid(ribbonPreset('check'),0,grid));
});

test('图版 16 四角、边段和中心独立联动，竖向边段互换长短轴',()=>{
  const base=bandFor(id).chart;
  const regions={corners:{width:50,height:50},edges:{width:70,height:40,left:50,top:50},center:{width:80,height:60}};
  const draft={columns:{},rows:{},holes:{},regions,spacing:{small:130,large:90}};
  const p=parseRibbon(JSON.parse(JSON.stringify(editGrid(ribbonPreset(id),0,draft))));
  assert.deepEqual(p.layers[0].grid,draft);
  const g=recipeBand(p,id,0).chart;
  const counts=[0,0,0,0];
  g.boxes.forEach((box,i)=>{
    if(!box)return;
    const x=i%22,y=Math.floor(i/22),a=Number(x>=7&&x<=13)+2*Number(y>=7&&y<=15);
    counts[a]++;
    assert.deepEqual([box[2]-box[0],box[3]-box[1]].map(n=>Math.round(n*100)),[[50,50],[70,40],[40,70],[80,60]][a]);
  });
  assert.equal(counts.reduce((a,b)=>a+b),253);
  assert.ok(counts.every(n=>n>0));
  assert.ok(g.columnEdges[7]>base.columnEdges[7]&&g.rowEdges[7]>base.rowEdges[7]);
  assert.equal(g.columnEdges.at(-1),22);
  assert.equal(g.rowEdges.at(-1),23);
  const pinned=measuredGrid(base,{...draft,holes:grid.holes});
  assert.deepEqual(pinned.boxes[0],grid.holes[0]);
  assert.deepEqual(pinned.boxes.slice(1),g.boxes.slice(1));
  assert.throws(()=>editGrid(ribbonPreset(id),0,{...draft,regions:{edges:{width:101}}}));
  assert.throws(()=>editGrid(ribbonPreset(id),0,{...draft,spacing:{small:0}}));
});
