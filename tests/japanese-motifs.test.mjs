import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {plates} from '../public/library/nomura-plates.js';
import {indexId,indexSources} from '../public/library/japanese-motif-index.js';
import {subjectLinks,motifSubject} from '../public/library/motif-subjects.js';
import {termById,ancestors} from '../public/library/motif-vocabulary.js';
import {costumeMotifBooks} from '../public/library/japanese-design-books.js';
import {studyRecipe,parsePattern,patternPreset} from '../public/experience/sansheng/recipe.js';
import {patternSvg,layout} from '../public/experience/sansheng/render.js';
import {parameters} from '../public/experience/sansheng/japanese.js';
import {warpBands} from '../public/experience/sansheng/warp.js';

test('馆号、图号与出处分列，保留异题和不确定归属',()=>{
  assert.deepEqual(ancestors('asanoha'),['asanoha','waritsuke','geometric','plants']);
  assert(ancestors('seigaiha').includes('nature'));
  assert.equal(plates.length,28);
  assert.equal(new Set(plates.map(p=>p.id)).size,28);
  assert.equal(new Set(plates.map(p=>p.figure)).size,28);
  assert.equal(plates.reduce((sum,p)=>sum+p.count,0),73);
  assert.equal(plates.filter(p=>!p.terms.length).length,7);
  assert.deepEqual(plates.filter(p=>p.terms.includes('sayagata')).map(p=>p.id),['H-35-261']);
  for(const p of plates)for(const k of p.terms)assert(termById.has(k));
  const html=motifSubject(indexId,({record_id})=>record_id);
  for(const id of indexSources){assert(html.includes(id));assert(subjectLinks(id).includes(indexId))}
  for(const b of costumeMotifBooks){
    assert(existsSync('public'+b.media[0].path));assert(b.coverSource);assert.match(b.notes,/ISBN：978\d{10}/);
    assert(!b.source.readerPath);assert(!b.notes.includes('简介：'));
  }
});
test('六种割付与两件矢絣试样都能往返和拆调，经向参数独立于原型',()=>{
  for(const id of ['1076','927','1465','1401','1095','1699','2087','M.2021.232.185']){
    const r=studyRecipe(id),svg=patternSvg(r);
    assert.deepEqual(parsePattern(JSON.parse(JSON.stringify(r))),r);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined|<image/);
    assert.equal(layout(r).width,128);
    const n=r.nodes[0];
    for(const [key,,min,max] of parameters(n.kind)){
      const copy=structuredClone(r);copy.nodes[0][key]=n[key]===min?max:min;
      assert.notEqual(patternSvg(copy),svg);
      copy.nodes[0][key]=max+1;assert.throws(()=>parsePattern(copy));
    }
  }
  const r=patternPreset(0),base=patternSvg(r);
  const fabric=r.nodes.find(n=>n.op==='out').scope.fabric;
  Object.assign(fabric,{ends:64,kasuri:8,ribs:14});
  const bands=warpBands(fabric,128,256);
  assert.equal(bands.length,64);assert.equal(bands.at(-1).right,128);
  assert.deepEqual(bands,warpBands(fabric,128,256));
  assert.notEqual(patternSvg(r),base);
  fabric.kasuri=fabric.ribs=0;assert.equal(patternSvg(r),base);
  fabric.ends=300;assert.throws(()=>parsePattern(r));
});
