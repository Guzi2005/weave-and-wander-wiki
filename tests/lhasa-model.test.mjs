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

test('the sleeveless dress has a continuous centre back immediately below the collar',()=>{
  const {doc,data}=model('skirt');
  for(const [side,sign] of [['Left',1],['Right',-1]]){
    const node=doc.nodes.find(n=>n.name==='LhasaSkirtBodice'+side);
    const p=doc.meshes[node.mesh].primitives[0],pos=doc.accessors[p.attributes.POSITION],idx=doc.accessors[p.indices];
    const positions=doc.bufferViews[pos.bufferView].byteOffset,indices=doc.bufferViews[idx.bufferView].byteOffset;
    const point=i=>[0,1,2].map(k=>data.readFloatLE(positions+12*data.readUInt16LE(indices+2*i)+4*k));
    for(const y of [1.82,1.88,1.91]){
      const x=.002*sign;
      let covered=false;
      for(let i=0;i<idx.count && !covered;i+=3){
        const [a,b,c]=[i,i+1,i+2].map(point);
        if(Math.max(a[2],b[2],c[2])>=0)continue;
        const cross=(v,w)=>(w[0]-v[0])*(y-v[1])-(w[1]-v[1])*(x-v[0]);
        const sides=[cross(a,b),cross(b,c),cross(c,a)];
        covered=sides.every(n=>n>0)||sides.every(n=>n<0);
      }
      assert.ok(covered,side+' missing dress fabric at '+y);
    }
  }
});
