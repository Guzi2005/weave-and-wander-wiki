import test from 'node:test';
import assert from 'node:assert/strict';
import {blueCheck} from '../public/experience/ribbon/by1953.js';
import {weavePaths} from '../public/experience/ribbon/weave.js';
import {ribbonPreset,ribbonSvg,insertRow,changeRow,parseRibbon,colorsAt} from '../public/experience/ribbon/model.js';
import {patternBrowser} from '../public/library/pattern-tree.js';
import {packRecipe,unpackRecipe} from '../public/experience/recipe-node.js';

test('图版 8 · 花心、交点、列缝和跨周期对角相接',()=>{
  const {width,height}=weavePaths(blueCheck);
  assert.deepEqual([width,height],[41.8,38]);
  assert.deepEqual(blueCheck.rows.slice(5,10).map(r=>r.slice(5,10)),['10101','01010','10101','01010','10101']);
  assert.ok(blueCheck.rows.slice(15,19).every(r=>r.slice(15,19)==='1111'));
  const {paths}=weavePaths({...blueCheck,rows:['10','01']});
  assert.match(paths[1],/M0.05 0h1v1h-1Z/);
  assert.match(paths[1],/M1.05 1h0.05l-0.05 -0.1Z/);
  assert.equal(paths[1].match(/l/g).length,8);
  assert.throws(()=>weavePaths({...blueCheck,rows:['13']}));
});

test('图版 8 · 配方三色、插入、恢复双色与导出',()=>{
  const p=ribbonPreset(blueCheck.id);
  assert.deepEqual(colorsAt(p,0),['#205e8c','#e5e6ce','#b0b592']);
  p.colors=[['#112233','#abcdef','#674012']];
  const multi=insertRow(p,1,'01').recipe;
  assert.deepEqual(unpackRecipe(packRecipe({name:'织纹',payload:multi})).payload,multi);
  for(const surface of ['grid','cross']){
    const svg=ribbonSvg({...multi,surface});
    for(const c of p.colors[0])assert.ok(svg.includes(c));
    assert.ok(!/undefined|NaN/.test(svg));
  }
  assert.equal(changeRow(p,0,'replace','01').recipe.colors[0].length,2);
  assert.throws(()=>parseRibbon({...p,colors:[['#ffffff','#000000']]}));
});
test('图版 8 · 目录与扫描页、生成器互联，图版 4 和 8 支持双编辑器',()=>{
  const page=patternBrowser({},n=>n.title);
  const album=page.render('by-ornament-1953',[]);
  assert.match(album,/蓝灰格纹/);
  const red=page.render('by-ornament-1953-04',[]);
  assert.match(red,/arnamient.html#12/);
  assert.match(red,/plaid\?preset=by1953-04/);
  assert.match(red,/ribbon\?preset=by1953-04/);
  const html=page.render('by-ornament-1953-08',[]);
  assert.match(html,/arnamient.html#16/);
  assert.match(html,/ribbon\?preset=by1953-08/);
});

import {blockTemplate} from '../public/experience/plaid/block-editor.js';
import {makeExchange,readExchange,blockSvg} from '../public/experience/plaid/exchange.js';
import {blockPaths} from '../public/experience/plaid/grid.js';
import {wovenCharts} from '../public/experience/ribbon/by1953.js';
import {recipeBand} from '../public/experience/ribbon/model.js';

test('格纹与织带共用图版色格，调列缝不改变外框，保存后可回读',()=>{
  for(const chart of wovenCharts){
    const p=blockTemplate(chart.id),g=p.geometry;
    const original=weavePaths(chart);
    assert.deepEqual(blockPaths(g,chart.palette),original);
    if(chart.id==='by1953-04')assert.ok(Math.abs(original.width/original.height-51/52)<1e-6);
    for(const gap of [0,.25,.5]){
      g.gap=gap;
      const saved=readExchange(makeExchange(p));
      const band=parseRibbon({...ribbonPreset(chart.id),gaps:{[chart.id]:gap}});
      const paths=blockPaths(saved.geometry,chart.palette);
      assert.equal(paths.width,original.width);
      assert.equal(paths.paths[1],recipeBand(band,chart.id).path);
      assert.ok(blockSvg(saved).includes(paths.paths[1]));
      assert.ok(ribbonSvg(band).includes(paths.paths[1]));
    }
    g.gap=-1;
    assert.throws(()=>makeExchange(p));
  }
});
