import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGLB} from '../tools/glb-parts.mjs';
import {normalizeModelCatalogRecords} from '../lib/model-catalog.mjs';
import {readFileSync} from 'node:fs';

const load=id=>parseGLB('public/assets/models/ukrainian_'+id+'.glb');
const ensemble=load('ensemble');
function points({json,bin},name){
  const node=json.nodes.find(n=>n.name===name);
  assert.equal(node.skin,0);
  const mesh=json.meshes[node.mesh].primitives[0];
  const a=json.accessors[mesh.attributes.POSITION];
  const view=json.bufferViews[a.bufferView];
  return new Float32Array(bin.buffer,bin.byteOffset+view.byteOffset,a.count*3);
}

test('乌克兰套装、分件共用四处流苏和收褶袖，保留动作及稀疏表情数据',()=>{
  const sash=load('sash_001'),shirt=load('undershirt_001');
  for(const name of ['UkrTasselL','UkrTasselR','UkrTasselShortL','UkrTasselShortR']){
    const coords=points(ensemble,name);
    assert.deepEqual(coords,points(sash,name));
    const ys=coords.filter((_,i)=>i%3===1);
    assert.equal(Math.min(...ys)>1.22,name.includes('Short'));
  }
  for(const name of ['UkrShirt','UkrCuffs','UkrNeckBow'])assert.deepEqual(points(ensemble,name),points(shirt,name));
  assert.equal(ensemble.json.skins[0].joints.length,22);
  assert.deepEqual(ensemble.json.animations.map(a=>a.name),['idle','sewing','walk']);
  for(const a of ensemble.json.accessors.filter(a=>a.sparse)){
    for(const source of [a.sparse.indices,a.sparse.values])assert.ok(ensemble.json.bufferViews[source.bufferView]);
  }
});

test('条纹罩裙同一经线有两组三道实体折返，分件和整套一致',()=>{
  const pos=points(ensemble,'UkrOverskirtWoven');
  assert.deepEqual(pos,points(load('overskirt_001'),'UkrOverskirtWoven'));
  const front=[];
  for(let i=0;i<pos.length;i+=3){
    if(pos[i]===0&&pos[i+2]>0)front.push([pos[i+1],pos[i+2]]);
  }
  const crests=front.filter(([,z],i)=>z>front[i-1]?.[1]&&z>front[i+1]?.[1]);
  assert.equal(crests.length,6);
  for(let i=1;i<6;i++)assert.equal(crests[i-1][0]-crests[i][0]>.06,i===3);
});

test('套装旧尺寸说明更新后保留人工补录',()=>{
  const db=JSON.parse(readFileSync('seed/records.json','utf8'));
  const record=db.records.find(r=>r.id==='WW-UKR-001');
  record.observations.push('个人笔记');
  normalizeModelCatalogRecords(db);
  assert.ok(record.observations.some(line=>line.includes('两束短穗')));
  assert.ok(record.observations.includes('个人笔记'));
});
