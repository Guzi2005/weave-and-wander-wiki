import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {yiSkirtEditor} from '../public/library/yi-skirt.js';
import {sourceStyles} from '../public/library/source-styles.js';
import {applySkirtBands,referenceSkirt,parseSkirt,layerRanges,pleatOffset,exportSkirtSvg} from '../public/experience/skirt-model.js';
import {skirtDrawer} from '../public/experience/skirt-controls.js';
import {buildProjection} from '../public/experience/skirt-projections.js';

test('彩裙（美姑）原图和图纸互链，保存与再编辑保留裙缘和褶尾',()=>{
  const id='WW-LSYI-P025-01';
  const [style]=sourceStyles([],id);
  assert.equal(style.href,'#/experience/skirt?preset=meigu');
  const s=referenceSkirt('meigu');
  assert.deepEqual(parseSkirt(s),s);
  const html=skirtDrawer({skirt:s,selected:2,open:true,paletteOptions:()=>''});
  assert.ok(html.includes('#/asset/'+id));
  assert.match(html,/data-preset="meigu"/);
  assert.deepEqual(s.layers.map(l=>l.pleats),[0,112,56,144]);
  assert.ok(Math.abs(layerRanges(s)[2][1]-.724)<1e-6);
  assert.equal(s.layers[3].palette.stripes.length,4);
  assert.equal(exportSkirtSvg(s).split('#383534').length,3);
  s.layers[1].release=101;
  assert.throws(()=>parseSkirt(s),/褶尾/);
});

test('褶尾渐松不改变接缝的共享位置，平面保留平直裙腰',()=>{
  const s=referenceSkirt('meigu');
  const edge=(i,t)=>pleatOffset(s,i,.125,t,.724,.23);
  assert.equal(edge(2,1),edge(3,0));
  assert.ok(Math.abs(edge(2,.76))<Math.abs(edge(2,.24)));
  const flat=buildProjection(s,0,'flat');
  const width=flat.filter((_,i)=>i%3===0);
  assert.ok(Math.max(...width)<s.waist/400*1.045);
});

test('美姑图版关联唯一半身裙节点，编辑器接收分段配方且不改原预设',()=>{
  const id='WW-LSYI-P025-01';
  const nodes=JSON.parse(readFileSync('public/assets/node-styles/manifest.json','utf8')).entries;
  const ref=sourceStyles(nodes,id);
  assert.equal(ref.length,1);
  assert.equal(ref[0].href,'#/asset/node-pleated-skirt');
  assert.equal(nodes.find(n=>n.id==='pleated-skirt').group,'skirts');
  const page=yiSkirtEditor.page();
  assert.ok(page.includes('#/asset/'+id)&&page.includes('#/experience/skirt?preset=meigu'));
  const base=referenceSkirt('meigu'),rows=base.layers.map(l=>[l.height,l.pleats,l.release??0]);
  rows[2]=[37,60,73];
  const changed=applySkirtBands(base,JSON.stringify(rows));
  assert.equal(changed.layers[2].pleats,60);
  assert.equal(changed.layers[2].release,73);
  assert.deepEqual(base,referenceSkirt('meigu'));
  assert.throws(()=>applySkirtBands(base,'[]'));
  rows[0][1]=-10;
  assert.throws(()=>applySkirtBands(base,JSON.stringify(rows)));
});
