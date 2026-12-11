import test from 'node:test';
import assert from 'node:assert/strict';
import {FROST_PRESETS} from '../public/experience/beads/frosted.js';
import {frostInput,frostMode} from '../public/experience/beads/frost-panel.js';
import {parseBead,parseLibraryItem} from '../public/experience/beads/recipe.js';
import {makePreset,parseStrand,strandDrawing} from '../public/experience/beads/model.js';
import {makeNode,parseGraph,toGraph} from '../public/experience/beads/graph.js';
import {renderPixels} from '../public/experience/beads/render.js';

const blue=FROST_PRESETS[0].bead;
const sample=patch=>({...blue,frosted:{...blue.frosted,...patch}});
const draw=(bead,angle=0)=>renderPixels(bead,angle,0,'studio',101,24);
const red=(image,x=0)=>image[4*(50*101+50+x)];

test('扁平图纸保留磨砂色芯的连续扩散和偏心方向',()=>{
  const svg=strandDrawing(makePreset('frosted'),{environment:'flat'});
  assert.equal(svg.match(/<radialGradient /g)?.length,12);
  assert.doesNotMatch(svg,/NaN|undefined/);
  const flat=(f,angle=0)=>renderPixels(sample(f),angle,0,'flat',101,24);
  const image=flat({});
  assert.ok(new Set(Array.from({length:28},(_,x)=>red(image,x))).size>12);
  assert.deepEqual(flat({radius:0}),flat({opacity:0}));
  const off={offset:.75,radius:.25};
  assert.ok(red(flat(off),21)+80<red(flat(off,Math.PI),21));
});

test('磨砂预设在珠库和图纸中完整往返，同色珠可单独编辑',()=>{
  for(const {id,...item} of FROST_PRESETS)assert.deepEqual(parseLibraryItem(item),item,id);
  const drawing=makePreset('frosted');
  assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(drawing))),drawing);
  assert.equal(drawing.beads.length,24);
  drawing.beads[2].frosted.radius=0;
  assert.equal(drawing.beads[16].frosted.radius,.44);
  assert.equal(makePreset('frosted').beads[2].frosted.radius,.44);
  for(const patch of [{core:'red'},{radius:.91},{offset:-1.01},{haze:-.1},{blur:NaN},{opacity:2},{grain:'1'}])
    assert.throws(()=>parseBead(sample(patch)),/磨砂/);
});

test('内珠遮挡中心，变大时向外扩展，偏心随实物转动，扩散使轮廓柔化',()=>{
  const noCore=draw(sample({radius:0})),base=draw(blue);
  assert.deepEqual(draw(sample({opacity:0})),noCore);
  assert.ok(red(base)+90<red(noCore));
  assert.ok(red(base,31)>red(base)+90);
  assert.ok(red(draw(sample({radius:.7})),24)+50<red(base,24));
  const off=sample({offset:.85,radius:.28,blur:.16});
  assert.ok(red(draw(off),24)+90<red(draw(off,Math.PI),24));
  const crisp=draw(sample({blur:0}));
  assert.ok(red(crisp,14)+15<red(base,14));
  assert.ok(red(crisp,26)>red(base,26)+10);
  assert.notDeepEqual(base,draw(sample({grain:0})));
  assert.deepEqual(draw(blue),base);
});

test('关闭磨砂还原原材质，外壳透光与节点共用数值并尊重连线',()=>{
  const plain={shape:'round',color:'#79badd',size:10,material:'glass'};
  assert.deepEqual(frostMode(frostMode(plain,'core'),'off'),plain);
  const field={dataset:{frostField:'transmit'},valueAsNumber:0};
  for(const bead of [blue,{...blue,finish:toGraph(blue.finish)}]){
    const dark=frostInput(bead,field);
    assert.deepEqual(draw(dark),draw(frostMode(dark,'shell')));
    assert.notDeepEqual(draw(bead),draw(dark));
  }
  for(const key of ['transmit','roughness','bump','color']){
    const graph=parseGraph({version:2,nodes:[
      makeNode('coreMask','n0',0,0),
      makeNode('surface','n1',200,0,{transmit:.7},{[key]:'n0'}),
    ]});
    const bead={...sample({haze:.2,opacity:0}),finish:graph};
    assert.deepEqual(parseBead(bead).finish,graph);
    assert.notDeepEqual(draw(bead),draw(frostMode(bead,'shell')),key);
    if(key==='transmit')assert.equal(frostInput(bead,field),bead);
  }
});
