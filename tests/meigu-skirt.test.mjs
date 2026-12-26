import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceStyles} from '../public/library/source-styles.js';
import {referenceSkirt,parseSkirt,layerRanges,pleatOffset,exportSkirtSvg} from '../public/experience/skirt-model.js';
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
