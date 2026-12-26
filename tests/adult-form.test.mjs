import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {assemble} from '../public/experience/flat-cut/assembly.js';
import {sizedBlock} from '../public/experience/flat-cut/draft.js';
import {readGraph,start,fitGraph} from '../public/experience/flat-cut/graph.js';

const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url))).buffer;
for(const kind of ['female','male'])test('平裁 · 固定人台只读量体，试穿只改衣服 · '+kind,()=>{
  const form=createForm(bytes,kind);
  const {dims,tape,pose}=form.userData.form;
  assert.ok(Object.isFrozen(dims));
  for(const [key,poly] of Object.entries(tape)){
    const perimeter=poly.reduce((sum,p,i)=>sum+p.distanceTo(poly.at(i-1)),0);
    assert.equal(Math.round(perimeter*100),dims[key]);
  }
  const vertices=form.getObjectByName('DressForm').geometry.attributes.position.array;
  const before=vertices.slice();
  for(const key of ['long','short','coat']){
    const pattern=readGraph(sizedBlock(key,dims));
    pattern.form=kind;
    const saved=structuredClone(pattern);
    const doll=fitGraph(pattern,'doll');
    assert.notDeepEqual(doll.pieces,saved.pieces);
    assert.deepEqual(doll.seams,saved.seams);
    assert.deepEqual(pattern,saved);
    assert.deepEqual(readGraph(JSON.parse(JSON.stringify(pattern))),saved);
    assert.equal(fitGraph(pattern,kind),pattern);
  }
  const g=start('long'),garment=assemble(fitGraph(g,kind),form);
  assert.deepEqual(g,start('long'));
  assert.deepEqual(vertices,before);
  pose([58,0]);
  assert.notDeepEqual(vertices,before);
  garment.userData.bindCloth(form);
  for(let i=0;i<10;i++)garment.userData.advance();
  for(const mesh of garment.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  pose([0,0]);
  assert.deepEqual(vertices,before);
});
test('平裁拒绝未知来源人台',()=>assert.throws(()=>readGraph({...start('long'),form:'unknown'})));
