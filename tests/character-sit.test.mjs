import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {appendSeatedMorph,seatContact,seatedClip} from '../public/experience/character-sit.js';

test('deep and shallow seats share the hip while changing thigh slope and heel tuck',()=>{
  const geometry=new T.BufferGeometry();
  const body=new T.Matrix4().makeScale(.5,.5,.5);
  geometry.setAttribute('position',new T.Float32BufferAttribute([0,2.2,0, 0,1.2,0, 0,.3,0],3));
  geometry.morphTargetsRelative=true;
  const paper=new T.Float32BufferAttribute(9,3);
  paper.name='paper';geometry.morphAttributes.position=[paper];
  const leg=new T.Mesh(geometry);leg.morphTargetInfluences[0]=.3;
  const seat=appendSeatedMorph(leg,body,'leg');
  assert.equal(seat,1);assert.deepEqual(leg.morphTargetInfluences,[.3,0]);
  assert.equal(leg.morphTargetDictionary.paper,0);
  const perch=appendSeatedMorph(leg,body,'leg','Perched');
  const joints=()=>[0,1,2].map(i=>leg.getVertexPosition(i,new T.Vector3()).applyMatrix4(body));
  leg.morphTargetInfluences[seat]=1;
  const [hip,knee,ankle]=joints();
  assert.ok(hip.y>seatContact.y && hip.y-seatContact.y<.12);
  assert.ok(knee.z-hip.z>.45 && knee.y-hip.y>.12);
  assert.ok(knee.y-ankle.y>.35 && knee.z-ankle.z>.18);
  leg.morphTargetInfluences[seat]=0;leg.morphTargetInfluences[perch]=1;
  const [perchedHip,lowerKnee,lowerAnkle]=joints();
  assert.ok(hip.distanceTo(perchedHip)<1e-5);
  assert.ok(hip.y-lowerKnee.y>.23 && lowerKnee.z-hip.z>.39);
  assert.ok(lowerKnee.y-lowerAnkle.y>.43 && Math.abs(lowerKnee.z-lowerAnkle.z)<.08);
});

test('native sit clips take precedence and standalone objects retain their controls',()=>{
  const object=new T.Group(),clip=new T.AnimationClip('sit',1,[]);
  assert.equal(seatedClip(object,[clip]),clip);
  assert.equal(seatedClip(object),null);
});
