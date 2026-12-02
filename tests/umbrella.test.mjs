import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openingWeights,fitUmbrellaBounds} from '../public/library/umbrella-controls.js';
import {BufferGeometry,Float32BufferAttribute,Mesh,Group} from '../public/vendor/three/build/three.module.js';

test('alternative morph poses do not inflate umbrella camera bounds',()=>{
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute([1,2,0],3));
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=Array.from({length:21},(_,i)=>new Float32BufferAttribute([-i/20,-i/20,0],3));
  const model=new Group();model.add(new Mesh(geometry));fitUmbrellaBounds(model);
  assert.deepEqual(geometry.boundingBox.min.toArray(),[0,1,0]);
  assert.deepEqual(geometry.boundingBox.max.toArray(),[1,2,0]);
});

test('umbrella weights interpolate adjacent poses and clamp invalid input',()=>{
  for(const value of [0,.001,.025,.5,.777,1,-5,5,NaN]){
    const weights=openingWeights(value);
    assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-10);
    assert.ok(weights.every(w=>w>=0&&w<=1));
    assert.ok(weights.filter(w=>w>0).length<=2);
  }
  assert.equal(openingWeights(0)[0],1);
  assert.equal(openingWeights(1)[20],1);
});

test('downloaded umbrella contains its opening animation and all sampled poses',()=>{
  const bytes=readFileSync(new URL('../public/assets/models/yi-yellow-umbrella.glb',import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  const document=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.ok(document.animations.some(a=>a.name==='Umbrella_Open_Close'));
  for(const mesh of document.meshes){
    assert.ok(mesh.extras.targetNames.includes('opening_00'));
    assert.ok(mesh.extras.targetNames.includes('opening_20'));
    for(const primitive of mesh.primitives)assert.equal(primitive.targets.length,21);
  }
});
