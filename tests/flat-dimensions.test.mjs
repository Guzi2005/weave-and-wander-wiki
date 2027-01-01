import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {limits} from '../public/experience/flat-cut/dimensions.js';
import {lookFor} from '../public/experience/flat-cut/portrait.js';
import {assembleToga} from '../public/experience/flat-cut/toga.js';

const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url))).buffer;
for(const kind of ['female','male','child'])test('平裁 · 可调净尺寸与全身颜色 '+kind,()=>{
  const before=bytes.slice(0);
  const model=createForm(bytes,kind),form=model.userData.form;
  const body=model.getObjectByName('DressForm'),knit=model.getObjectByName('FittingKnit');
  if(kind==='female')assert.equal(form.dims.bust,79);
  assert.deepEqual(form.dims,form.defaults);
  for(const mode of ['skin','white','skin']){
    form.appearance({...lookFor(kind),mode,skin:'#966346'});
    assert.equal(knit.material.color.getHexString(),mode==='white'?'eeeae2':'966346');
    if(mode==='skin')for(const i of [1782,8454,175]){
      const color=body.material.color.clone().fromBufferAttribute(body.geometry.attributes.color,i);
      assert.equal(color.getHexString(),'966346');
    }
  }
  for(const index of [0,1]){
    const request=Object.fromEntries(Object.entries(form.dims).map(([k,x])=>[k,limits(k,x)[index]]));
    const fit=createForm(bytes,kind,undefined,undefined,request).userData.form;
    assert.deepEqual(fit.dims,request);
    assert.deepEqual(fit.defaults,form.dims);
    assert.ok(fit.profile.every(r=>Number.isFinite(r.rx+r.rz+r.z)));
  }
  assert.deepEqual(bytes,before);
});

test('平裁 · 托加两肩随姿势重挂，停止后休眠并由转身唤醒',()=>{
  const model=createForm(bytes,'female');
  model.userData.form.pose([0,0]);
  const cloth=assembleToga({},model);
  const mesh=cloth.children[0];
  for(let i=0;i<40;i++)cloth.userData.advance(1/30,0);
  assert.equal(cloth.userData.advance(1/30,0),false);
  assert.equal(cloth.userData.advance(1/30,.11),true);
  const pos=mesh.geometry.attributes.position;
  assert.ok(pos.array.every(Number.isFinite));
  assert.ok(mesh.geometry.boundingSphere.radius<2);
  model.userData.form.pose([90,90]);
  cloth.userData.bindCloth(model);
  assert.notEqual(cloth.children[0],mesh);
  assert.ok(cloth.children[0].geometry.attributes.position.array.every(Number.isFinite));
});
