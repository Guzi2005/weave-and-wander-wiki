import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildToga,togaDefaults,togaPattern,togaRecipe,togaGLB,togaDrawing,normalizeToga,togaSpecs} from '../public/library/toga-model.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import fixture from './fixtures/library-data.mjs';
import {researchPapers} from '../public/library/research-papers.js';
import {PROFILE_NODE_CATALOG} from '../public/library/profile-wardrobe-nodes.js';
import {wearPlan} from '../public/library/wear-order.js';

const mesh=group=>group.getObjectByName('Toga').geometry;
const json=name=>JSON.parse(readFileSync(new URL('../public/assets/node-styles/'+name+'.json',import.meta.url),'utf8'));

test('托加沿半椭圆直边依次收褶、绕背、回披，参数限制保持挂点顺序',()=>{
  for(const limit of [2,3]){
    const p=togaPattern(Object.fromEntries(togaSpecs.map(row=>[row[0],row[limit]])));
    assert.ok(0<p.C && p.C<p.Ps && p.Ps<p.Ph && p.Ph<p.returnAt && p.returnAt<p.length);
    const flat=mesh(buildToga(p,0)),wrapped=mesh(buildToga(p));
    assert.deepEqual(flat.index.array,wrapped.index.array);
    assert.deepEqual(flat.attributes.uv.array,wrapped.attributes.uv.array);
    assert.ok(wrapped.attributes.position.array.every(Number.isFinite));
    const {uv,position}=flat.attributes;
    for(let i=0;i<uv.count;i++){
      assert.ok((2*uv.getX(i)-1)**2+(1-uv.getY(i))**2<=1.000001);
      assert.equal(position.getZ(i),position.getZ(0));
    }
  }
  assert.equal(normalizeToga({color:'<script>'}).color,togaDefaults.color);
  assert.match(togaDrawing({length:555}),/width="555cm"/);
});

test('托加披挂移动挂点，转身时下摆有惯性且左肩不漂移，静止后休眠',()=>{
  const p=togaPattern(),start=mesh(buildToga(p,2)).attributes.position.array;
  const group=buildToga(p,3,start),{position,uv}=mesh(group).attributes;
  const x=position.array,advance=group.userData.advance;
  assert.deepEqual(x,start);
  for(let i=0;i<105;i++)advance(1/60,0,0);
  assert.ok(x.every(Number.isFinite));
  assert.notDeepEqual(x,start);
  assert.equal(advance(1/60,0,0),false);
  const before=x.slice();
  const pin=Array.from({length:uv.count},(_,i)=>i).find(i=>uv.getY(i)===1&&Math.abs(uv.getX(i)-p.C/p.length)<1e-6);
  assert.ok(Number.isInteger(pin));
  assert.equal(advance(1/60,0,.17),true);
  assert.deepEqual(x.slice(pin*3,pin*3+3),before.slice(pin*3,pin*3+3));
  assert.ok(x.some((v,i)=>Math.abs(v-before[i])>.001));
});

test('托加节点和论文双向关联，整套试穿占一个槽位',()=>{
  const entry=json('manifest').entries.find(row=>row.id==='toga');
  assert.equal(entry.group,'garment-patterns');
  assert.deepEqual(json('toga'),togaRecipe());
  const preview=createAssetPreview({...fixture,nodes:[entry],records:[...fixture.records,...researchPapers]});
  const page=preview.render('asset:node-toga');
  assert.match(page,/data-ai-section="node-toga:notes"/);
  assert.match(page,/参考论文/);
  assert.match(page,/href="#\/asset\/WW-BIB-TOGA-2019"/);
  assert.match(preview.render('asset:'+entry.record_id),/href="#\/asset\/node-toga"/);
  assert.ok(PROFILE_NODE_CATALOG.some(row=>row.id==='toga'&&row.tab==='ensemble'));
  assert.deepEqual(wearPlan({top:'toga',bottom:'toga'}).order,['top','shoes']);
});

test('托加 GLB 仅含带色彩的独立裁片',()=>{
  const b=Buffer.from(togaGLB({trim:7}));
  assert.equal(b.toString('ascii',0,4),'glTF');
  const glb=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  assert.equal(glb.meshes.length,1);
  assert.ok('COLOR_0' in glb.meshes[0].primitives[0].attributes);
  assert.ok(!JSON.stringify(glb).includes('TogaTunic'));
});
