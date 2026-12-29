import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {createForm,readForm} from '../public/experience/flat-cut/mannequin.js';
import {readGraph,start,fitGraph} from '../public/experience/flat-cut/graph.js';
import {assemble} from '../public/experience/flat-cut/assembly.js';
import {CHILD_HEIGHT,childZones} from '../public/experience/flat-cut/child-form.js';

const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url))).buffer;
const perimeter=points=>points.reduce((sum,p,i)=>sum+p.distanceTo(points.at(i-1)),0);

test('平裁 · 幼儿人台约 86 cm，非等比头身、短肢、圆腹与中性衣裤',()=>{
  assert.equal(CHILD_HEIGHT,.86);
  assert.ok(Object.isFrozen(childZones));
  const child=createForm(bytes,'child'),form=child.userData.form;
  assert.equal(form.kind,'child');
  assert.ok(Math.abs(form.H-.86)<1e-3);
  assert.equal(form.dims.height,86);
  assert.ok(Object.isFrozen(form.dims));
  for(const [key,poly] of Object.entries(form.tape)){
    assert.ok(form.dims[key]>0,key);
    assert.equal(Math.round(perimeter(poly)*100),form.dims[key],key);
  }
  assert.ok(form.dims.waist>30&&form.dims.waist<form.dims.hip);
  assert.ok(form.dims.waist/form.dims.hip>.82&&form.dims.waist/form.dims.hip<.99);
  assert.ok(Math.abs(form.waistY-form.H*childZones.waist)<1e-6);
  for(const p of form.tape.waist)assert.ok(Math.abs(p.y-form.waistY)<1e-6);
  assert.ok(form.waistY>form.H*.45&&form.waistY<form.H*.65);
  assert.ok(form.armRadius>.015&&form.armRadius<.045);

  const adultBody=createForm(bytes,'female');
  const adult=adultBody.userData.form;
  assert.ok(form.dims.waist/form.dims.hip>adult.dims.waist/adult.dims.hip);
  assert.ok(form.dims.arm/form.dims.height<adult.dims.arm/adult.dims.height*.95,'幼儿四肢相对更短');
  const top=child.getObjectByName('DressForm').geometry.boundingBox.max.y;
  const headY=child.getObjectByName('Head').getWorldPosition(new Vector3()).y;
  const adultHeadY=adultBody.getObjectByName('Head').getWorldPosition(new Vector3()).y;
  assert.ok((top-headY)/form.H>(adult.H-adultHeadY)/adult.H*1.15,'幼儿头身比更大');

  const body=child.getObjectByName('DressForm');
  assert.ok(body.isSkinnedMesh&&body.material.vertexColors);
  assert.equal(body.skeleton.bones.length,52);
  assert.equal(child.getObjectByName('UpperArmL').parent.name,'ClavicleL');
  const colors=body.geometry.attributes.color;
  assert.ok(colors&&colors.count===body.geometry.attributes.position.count);
  const raw=readForm(bytes,'child');
  assert.deepEqual(body.geometry.attributes.position.array,raw.points);
  assert.deepEqual(raw.points,body.geometry.attributes.position.array);
  assert.equal(raw.links.length,52);
  const eyes=child.getObjectByName('Head').children.filter(c=>c.isMesh);
  assert.equal(eyes.length,2);
  assert.ok(Math.abs(eyes[0].getWorldPosition(new Vector3()).x+eyes[1].getWorldPosition(new Vector3()).x)<1e-9);
  assert.ok(Math.abs(eyes[0].position.x)>.012&&eyes[0].position.y>.02);
  assert.equal(eyes[0].material,eyes[1].material);

  const vertices=body.geometry.attributes.position.array,before=vertices.slice();
  let index=0;
  for(let j=0;j<vertices.length/3;j++)if(vertices[j*3]<vertices[index*3])index=j;
  const hand=body.getVertexPosition(index,new Vector3());
  form.pose([90,0]);
  assert.ok(body.getVertexPosition(index,new Vector3()).distanceTo(hand)>.05);
  form.pose();
  assert.ok(body.getVertexPosition(index,new Vector3()).distanceTo(hand)<1e-5);
  assert.deepEqual(vertices,before);

  const garment=assemble(fitGraph(start('long'),'child'),child);
  for(let i=0;i<10;i++)garment.userData.advance();
  for(const mesh of garment.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  assert.deepEqual(vertices,before);
});

test('平裁 · child 字段可保存读回，适配试穿不改变纸样与成人模型',()=>{
  const g={...readGraph(start('long')),form:'child'};
  const saved=JSON.parse(JSON.stringify(g));
  assert.deepEqual(readGraph(saved),g);
  assert.equal(readGraph(saved).form,'child');
  const paper=structuredClone(g);
  const fitted=fitGraph(g,'doll');
  assert.notDeepEqual(fitted.pieces,g.pieces);
  assert.deepEqual(fitted.seams,g.seams);
  assert.deepEqual(g,paper);
  assert.equal(fitGraph(g,'child'),g);
  const small=fitGraph(start('long'),'child');
  const adult=fitGraph(start('long'),'female');
  assert.ok(small.pieces[0].points[0][0]!==adult.pieces[0].points[0][0]);
  assert.throws(()=>readGraph({...start('long'),form:'unknown'}));

  for(const kind of ['female','male']){
    const form=createForm(bytes,kind),body=form.getObjectByName('DressForm');
    assert.equal(form.userData.form.kind,kind);
    assert.equal(form.userData.form.waistY,form.userData.form.H*.611);
    assert.ok(!body.material.vertexColors);
    assert.deepEqual(body.geometry.attributes.position.array,readForm(bytes,kind).points);
    assert.ok(form.userData.form.dims.height>120);
  }
});

test('平裁 · 人台导航与试穿接入 child',()=>{
  const editor=readFileSync(new URL('../public/experience/flat-cut/editor.js',import.meta.url),'utf8');
  assert.match(editor,/child:'幼儿'/);
  const preview=readFileSync(new URL('../public/experience/flat-cut/preview.js',import.meta.url),'utf8');
  assert.match(preview,/kind==='child'/);
});
