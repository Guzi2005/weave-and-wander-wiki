import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function model(part){
  const glb=readFileSync(new URL('../public/assets/models/lhasa_'+part+'.glb',import.meta.url));
  const length=glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,20+length));
  return {doc,data:glb.subarray(28+length)};
}
test('博拉外翻领属于衬衣，长襟按正面由右肩向左下交叠',()=>{
  const {doc,data}=model('shirt');
  const outer=doc.nodes.find(n=>n.name==='LhasaShirtFoldOuter');
  assert.ok(doc.nodes.some(n=>n.name==='LhasaShirtFoldInner'));
  const a=doc.accessors[doc.meshes[outer.mesh].primitives[0].attributes.POSITION];
  const start=doc.bufferViews[a.bufferView].byteOffset;
  assert.ok(data.readFloatLE(start)>0);
  assert.ok(data.readFloatLE(start+(a.count-1)*12)<0);
  assert.ok(data.readFloatLE(start+4)>data.readFloatLE(start+(a.count-1)*12+4));
  for(const part of ['skirt','sash'])assert.ok(model(part).doc.nodes.every(n=>!n.name.includes('Shirt')));
});
