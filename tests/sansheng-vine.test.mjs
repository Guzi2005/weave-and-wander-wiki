import test from 'node:test';
import assert from 'node:assert/strict';
import {patternPreset,packedPreset,chain,compile,syntax,parsePattern} from '../public/experience/sansheng/recipe.js';
import {instances,layout,patternSvg,shapes} from '../public/experience/sansheng/render.js';
import {timeline} from '../public/experience/sansheng/playback.js';

test('联珠菱格卷草 · 单枚由可独立求值的图元构成，四角仅在连续排布时加入',()=>{
  const r=patternPreset(),{tile,byId}=chain(r);
  const find=label=>r.nodes.find(n=>n.label===label);
  assert.equal(tile.single,true);
  const main=find('单枚菱花'),flower=find('卷草团花'),corners=find('四角填花');
  assert.deepEqual(corners.inputs,[flower.id]);
  const parts=instances(r,null,main.id);
  const normalize=art=>art.map(({n,m})=>[n.id,...m.map(x=>x===0?0:x)]);
  assert.deepEqual(normalize(parts),normalize(instances(r)));
  assert.equal(parts.length,65);
  assert.equal(parts.filter(({n})=>n.part===11).length,4);
  assert.ok(parts.every(({n})=>n.part===2||n.part>=5));
  assert.equal(layout(r).tileArt.length,parts.length);
  assert.doesNotMatch(patternSvg(r),/<pattern id="tile"|url\(#tile\)/);
  assert.ok(!timeline(r).steps.some(s=>s.id===corners.id||s.label.includes('横向平移')));
  assert.equal(shapes(byId.get(find('大小联珠').inputs[0])).length,1);
  delete tile.single;
  assert.equal(instances(r).length,parts.length+4*instances(r,null,flower.id).length);
  assert.match(patternSvg(r),/<pattern id="tile"/);
  assert.deepEqual(compile(syntax(r)),r);
  assert.ok(shapes(packedPreset().nodes[0]).length>40);
});

test('联珠菱格卷草 · 一条路径驱动四边，大小珠交替，花枝镜映共享同一图元',()=>{
  const r=patternPreset(),strand=r.nodes.find(n=>n.op==='path');
  const pearls=()=>instances(r).filter(a=>a.n.id===strand.inputs[0]);
  assert.equal(pearls().length,40);
  strand.copies=8;strand.oddSize=70;strand.points[0]=[.09,.91];
  const beads=pearls();
  assert.equal(beads.length,32);
  assert.equal(beads[1].m[0],.7);
  assert.deepEqual(beads.filter((_,i)=>i%8===0).map(a=>a.m.slice(4).map(Math.round)),[[9,91],[-9,91],[-9,-91],[9,-91]]);
  const hooks=instances(r).filter(a=>a.n.part===5);
  assert.equal(hooks.length,4);
  assert.equal(new Set(hooks.map(a=>a.n.id)).size,1);
  assert.deepEqual(compile(syntax(r)),r);
  strand.oddSize=500;
  assert.throws(()=>parsePattern(r));
});
