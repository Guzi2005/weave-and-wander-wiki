import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {createCharacterIdle,idleMotion} from '../public/experience/character-idle.js';
import {startTransfer,sampleTransfer} from '../public/experience/palm/hop.js';

test('a low-frequency blink closes and reopens both eyes while the head and hat turn together',()=>{
  const model=new T.Group();
  function part(name,y){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([0,y-.01,.3,0,y+.01,.3],3));
    const mesh=new T.Mesh(g);mesh.name=name;model.add(mesh);return mesh;
  }
  const chest=part('MannequinTorso',1.5),wrap=part('LhasaSkirtWrap',1.1);
  const eye=part('BeanEye',2.312),other=part('_MeshInstance3D_5',2.312);
  const head=part('Head2',2.3),hat=part('LhasaBlackHat',2.6);
  const animate=createCharacterIdle(model);
  eye.morphTargetDictionary={Seated:0};eye.morphTargetInfluences=[1];
  animate(4.8);
  assert.equal(eye.parent,other.parent);assert.ok(eye.parent.scale.y<.08);
  const eyeY=2.312-.32;
  assert.ok(Math.abs(eye.parent.position.y+eyeY*eye.parent.scale.y-eyeY)<1e-6);
  animate(5);assert.equal(eye.parent.scale.y,1);
  animate(9.8);assert.equal(head.parent,hat.parent);assert.ok(head.parent.rotation.y<-.3);
  assert.ok(chest.parent.scale.y>1);assert.equal(wrap.parent,model);
  animate(9.8,0);assert.equal(Math.abs(head.parent.rotation.y),0);assert.equal(chest.parent.scale.y,1);
  let closures=0,closed=false;
  for(let i=0;i<3900;i++){
    const next=idleMotion(i/100).blink>.9;
    if(next&&!closed)closures++;
    closed=next;
  }
  assert.equal(closures,5);
});

test('a jump from shoulder to palm starts seated and lands on the moving destination',()=>{
  const from={kind:'shoulder',hand:'Left',x:20,y:90,diameter:30,normal:{x:0,y:1,z:0}};
  const to={...from,kind:'palm',x:210,y:130};
  const jump=startTransfer(from,to,0);
  assert.equal(sampleTransfer(jump,to,0).seat,1);
  assert.equal(sampleTransfer(jump,to,60).x,from.x);
  const apex=sampleTransfer(jump,to,jump.prepare+jump.flight*.5);
  assert.ok(apex.tuck>.99 && apex.lift>30 && apex.seat<.01);
  const moved={...to,x:240,y:125};
  const landed=sampleTransfer(jump,moved,jump.end);
  assert.equal(landed.x,240);assert.equal(landed.y,125);assert.equal(landed.seat,0);assert.equal(landed.lift,0);
  const reduced=startTransfer(from,to,0,true);
  assert.equal(sampleTransfer(reduced,to,90).lift,0);
});

test('foot motion starts after settling, returns to rest and releases on standing',()=>{
  const model=new T.Group();
  for (const name of ['MannequinTorso','LhasaSkirtWrap','BeanEye','FlatSole']) {
    const part=new T.Group();part.name=name;model.add(part);
    part.morphTargetDictionary={Seated:0,Perched:1,SeatedSwing:2,PerchedSwing:3};
    part.morphTargetInfluences=[.6,.4,0,0];
  }
  const animate=createCharacterIdle(model),shoe=model.getObjectByName('FlatSole').morphTargetInfluences;
  animate(100);animate(103);assert.deepEqual(shoe.slice(2),[0,0]);
  animate(105.3);assert.ok(Math.abs(shoe[2])>.4);assert.ok(Math.abs(shoe[2]/shoe[3]-1.5)<1e-6);
  animate(105.3,0);assert.equal(Math.abs(shoe[2])+Math.abs(shoe[3]),0);
  animate(107);assert.equal(shoe[2]+shoe[3],0);
  const eye=model.getObjectByName('BeanEye').morphTargetInfluences;
  eye[0]=eye[1]=0;animate(108);eye[0]=1;animate(117);
  assert.equal(shoe[2]+shoe[3],0);
});
