import test from 'node:test';
import assert from 'node:assert/strict';
import {labels,specimen} from '../public/experience/atles/labels.js';
import {recipe,parseAtles,names} from '../public/experience/atles/fabric.js';
import {warpBands} from '../public/experience/sansheng/warp.js';
import {readRecipe} from '../public/experience/recipe-node.js';
import {start,readGraph,atayalBlock} from '../public/experience/flat-cut/graph.js';
import {chapanRecipe} from '../public/experience/flat-cut/chapan.js';
import {baseCut,baseAlign} from '../public/experience/atles/layout.js';

test('艾德莱斯展签独立于北服藏品，13 种、13 张挂幅、热瓦普只有签',()=>{
  assert.equal(new Set(labels.map(r=>r[1])).size,13);
  assert.deepEqual(labels.flatMap(r=>r[3]),Array.from({length:13},(_,i)=>i+2));
  assert.equal(names.rawap,undefined);
  assert.equal(labels.find(r=>r[0]==='double')[3].length,2);
  for(const key of Object.keys(names))assert.deepEqual(readRecipe(recipe(key)).payload,recipe(key));
  assert.throws(()=>parseAtles({...recipe(),ends:1e6}));
  assert.throws(()=>parseAtles({...recipe(),colors:['x','url()']}));
});
test('错位能复现，成束共用相位，关闭后无错位',()=>{
  const p=recipe(),bands=x=>warpBands(x,504,720);
  assert.deepEqual(bands(p),bands(structuredClone(p)));
  assert.notDeepEqual(bands(p),bands({...p,seed:371}));
  assert.ok(bands({...p,kasuri:0}).every(b=>b.dy===0));
  const a=bands({...p,drift:100,bundle:6});
  assert.equal(a[0].dy,a[5].dy);assert.notEqual(a[0].dy,a[6].dy);
  assert.equal(a.at(-1).right,504);
});
test('平裁纸样保留花位。各缝边等长且只用一次',()=>{
  const g=start('chapan');assert.equal(g.name,specimen);
  for(const cut of [baseCut,{length:88,sleeve:93,cuff:78,flare:118,opening:119,binding:88}]){
    const saved=atayalBlock(chapanRecipe({cut,p:recipe('green'),shift:{...baseAlign,side:17}}));
    const a=readGraph(JSON.parse(JSON.stringify(saved)));
    assert.deepEqual(a.atles,saved.atles);
    assert.equal(a.pieces.length,24);assert.equal(a.seams.length,48);
    const seen=new Set();
    const length=([i,j])=>{
      const k=i+':'+j;assert.ok(!seen.has(k));seen.add(k);
      const v=a.pieces[i].points,[x,y]=v[j],[u,w]=v[(j+1)%v.length];
      return Math.hypot(x-u,y-w);
    };
    for(const seam of a.seams)assert.ok(Math.abs(length(seam.a)-length(seam.b))<1e-5);
  }
});
