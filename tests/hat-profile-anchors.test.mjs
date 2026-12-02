import test from 'node:test';
import assert from 'node:assert/strict';
import {hatProfile,hatPresets,hatDimensions} from '../public/library/hat-parameters.js';
import {buildBeret,beretGLB} from '../public/library/beret-model.js';

const keys=['lowerWidth','lowerRise','shoulderWidth','shoulderRise','topWidth','topRise'];
test('old recipes retain their shape when new profile anchors are omitted',()=>{
 for(const preset of Object.values(hatPresets)){
  const old={...preset.parameters};for(const key of keys)delete old[key];
  assert.deepEqual(hatProfile(old),hatProfile({...old,...Object.fromEntries(keys.map(key=>[key,1]))}));
 }
});
test('each crown level can change independently and height limits keep layers ordered',()=>{
 for(const preset of Object.values(hatPresets)){
  const p={...hatDimensions,...preset.parameters},before=hatProfile(p);
  for(const [i,key] of ['lowerWidth','shoulderWidth','topWidth'].entries()){
   const after=hatProfile({...p,[key]:1.25});
   assert.ok(after[i+2][1]>before[i+2][1]);
   for(let j=0;j<6;j++)if(j!==i+2)assert.deepEqual(after[j],before[j]);
  }
  for(const rise of [.7,1.2]){
   const edited={...p,lowerRise:rise,shoulderRise:rise,topRise:rise,lowerWidth:1.5,shoulderWidth:.6,topWidth:1.5};
   const profile=hatProfile(edited);
   for(let i=2;i<5;i++)assert.ok(profile[i][0]>profile[i-1][0]);
   const model=buildBeret(edited);
   model.traverse(part=>{if(part.geometry){assert.ok([...part.geometry.attributes.position.array].every(Number.isFinite));part.geometry.dispose();part.material.dispose();}});
   assert.equal(new DataView(beretGLB(edited)).getUint32(0,true),0x46546c67);
  }
 }
});
