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

test('平裁 · 独立儿童基模、齐肩发与中性衣裤',()=>{
  assert.equal(CHILD_HEIGHT,1.40);
  assert.ok(Object.isFrozen(childZones));
  const child=createForm(bytes,'child'),form=child.userData.form;
  assert.equal(form.kind,'child');
  assert.ok(Math.abs(form.H-CHILD_HEIGHT)<1e-3);
  assert.equal(form.dims.height,140);
  assert.ok(Object.isFrozen(form.dims));
  for(const [key,poly] of Object.entries(form.tape)){
    assert.ok(form.dims[key]>0,key);
    assert.equal(Math.round(perimeter(poly)*100),form.dims[key],key);
  }
  assert.ok(form.dims.waist>30&&form.dims.waist<form.dims.hip);
  assert.ok(form.dims.waist/form.dims.hip>.78&&form.dims.waist/form.dims.hip<.99);
  assert.ok(Math.abs(form.waistY-form.H*childZones.waist)<1e-6);
  for(const p of form.tape.waist)assert.ok(Math.abs(p.y-form.waistY)<1e-6);
  assert.ok(form.waistY>form.H*.45&&form.waistY<form.H*.65);
  assert.ok(form.armRadius>.015&&form.armRadius<.045);

  const adultBody=createForm(bytes,'female');
  const adult=adultBody.userData.form;
  assert.ok(form.dims.waist/form.dims.hip>adult.dims.waist/adult.dims.hip);
  assert.ok(form.dims.arm>=37&&form.dims.arm<=43);
  const hair=child.getObjectByName('ShoulderHair');
  assert.equal(hair.parent.name,'Head');
  hair.geometry.computeBoundingBox();
  const hem=hair.localToWorld(hair.geometry.boundingBox.min.clone());
  assert.ok(Math.abs(hem.y-form.shoulderY)<.04);
  // The children's rest mesh does not read either adult block.
  const independent=bytes.slice(0),stride=(52+1+readForm(bytes,'child').points.length/3)*12;
  new Uint8Array(independent).fill(0,bytes.byteLength-3*stride,bytes.byteLength-stride);
  assert.deepEqual(readForm(independent,'child').points,readForm(bytes,'child').points);
  assert.equal(createForm(bytes,'toddler').userData.form.dims.height,86);
  const top=child.getObjectByName('DressForm').geometry.boundingBox.max.y;
  const headY=child.getObjectByName('Head').getWorldPosition(new Vector3()).y;
  const adultHeadY=adultBody.getObjectByName('Head').getWorldPosition(new Vector3()).y;
  assert.ok((top-headY)/form.H>(adult.H-adultHeadY)/adult.H*1.02,'儿童头身比更大');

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
  const eyes=child.getObjectByName('Head').children.filter(c=>c.geometry?.type==='SphereGeometry');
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
  assert.match(editor,/child:'儿童 · 10 岁'/);
  const preview=readFileSync(new URL('../public/experience/flat-cut/preview.js',import.meta.url),'utf8');
  assert.match(preview,/kind==='child'/);
});
test('屈肘时手掌不撑开上臂，袖片不产生跨越前臂的长三角',()=>{
  for(const kind of ['child','female','male']){
    const model=createForm(bytes,kind),form=model.userData.form;
    const g=fitGraph(start('long'),kind);
    form.pose([15,15]);
    const shirt=assemble(g,model);
    const sleeve=shirt.children[g.pieces.findIndex(p=>p.name==='左袖')].geometry;
    const p=sleeve.attributes.position,idx=sleeve.index.array;
    const a=new Vector3(),b=new Vector3();
    const longest=()=>{
      let length=0;
      for(let i=0;i<idx.length;i++){
        const j=i%3===2?i-2:i+1;
        length=Math.max(length,a.fromBufferAttribute(p,idx[i]).distanceTo(b.fromBufferAttribute(p,idx[j])));
      }
      return length;
    };
    const rest=longest();
    for(const angle of [-1.55,-1.9,0]){
      form.pose([34,12],true);
      model.getObjectByName('ForearmL').quaternion.setFromAxisAngle(new Vector3(1,0,0),angle);
      model.updateMatrixWorld(true);
      form.updateContacts();
      shirt.userData.bindCloth(model);
      for(let i=0;i<13;i++)shirt.userData.advance();
      assert.ok(longest()<1.9*rest,kind+' '+angle+' '+longest());
    }
  }
});
