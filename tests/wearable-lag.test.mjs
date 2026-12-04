import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {createTurnSpring,createWearableLag} from '../public/library/wearable-lag.js';

test('发型随转身滞后并收稳，同时保留原有造型权重',()=>{
  const geometry=new T.BoxGeometry(.3,.4,.2);
  const pose=geometry.attributes.position.clone();
  pose.name='原有造型';
  geometry.morphAttributes.position=[pose];
  const hair=new T.SkinnedMesh(geometry,new T.MeshBasicMaterial());
  hair.name='ReferenceBob';
  hair.morphTargetInfluences[0]=.4;
  const model=new T.Group();model.add(hair);
  const apply=createWearableLag(model),spring=createTurnSpring();
  spring.reset(Math.PI-.01);
  const lag=spring.advance(-Math.PI+.1,1/60);
  assert.ok(lag<0 && lag>-.12);
  apply(lag);
  assert.ok(hair.morphTargetInfluences[1]>0);
  assert.equal(hair.morphTargetInfluences[hair.morphTargetDictionary['原有造型']],.4);
  for(let i=0;i<240;i++)apply(spring.advance(-Math.PI+.1,1/60));
  assert.deepEqual(hair.morphTargetInfluences,[.4,0,0]);
});
