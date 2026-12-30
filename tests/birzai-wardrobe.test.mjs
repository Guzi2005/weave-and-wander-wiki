import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePreferences, validateProfile } from '../cloud/accounts.mjs';


test('高冠毡帽参数在云端装扮往返保存并拒绝越界值', () => {
  const wardrobe = {
    hat: 'birzai-felt',
    birzaiHeight: 18.5,
    birzaiTaper: .72,
    birzaiBrim: 3.4,
    birzaiSlope: 36,
    birzaiColor: '#191715',
  };
  assert.equal(validateProfile({ wardrobe }), '');
  assert.deepEqual(JSON.parse(normalizePreferences({ wardrobe })[2]), wardrobe);
  for (const [key, value] of Object.entries({
    birzaiHeight: 11.9,
    birzaiTaper: .47,
    birzaiBrim: 5.1,
    birzaiSlope: -1,
    birzaiColor: '#19171',
  })) {
    const input = { wardrobe: { [key]: value } };
    assert.ok(validateProfile(input), key);
    assert.equal(normalizePreferences(input)[2], '{}', key);
  }
  for (const [key, value] of Object.entries({
    birzaiHeight: 12,
    birzaiTaper: .48,
    birzaiBrim: 5,
    birzaiSlope: 0,
  })) assert.equal(validateProfile({ wardrobe: { [key]: value } }), '', key);
});

test('从个人装扮实戴和摘帽，调节时替换网格',async t=>{
  const {Bone,Group}=await import('../public/vendor/three/build/three.module.js');
  const {createProfileModelRig}=await import('../public/library/profile-wardrobe.js');
  const model=new Group(),head=new Bone(),spine=new Bone();
  head.name='Head';spine.name='Spine';model.add(head,spine);
  const rig=createProfileModelRig(model);
  t.after(()=>rig.dispose());
  const find=()=>head.getObjectByName('birzai-felt');
  rig.apply({hat:'birzai-felt',birzaiHeight:12});
  const first=find();
  assert.equal(first.userData.parameters.height,12);
  rig.apply({hat:'birzai-felt',birzaiHeight:21,birzaiBrim:4,birzaiColor:'#2255aa'});
  assert.notEqual(first,find());
  assert.equal(find().userData.parameters.brim,4);
  assert.equal(find().userData.parameters.color,'#2255aa');
  assert.equal(head.children.filter(m=>m.name==='birzai-felt').length,1);
  rig.apply({hat:'none'});
  assert.ok(!find());
});

test('浅色宽檐的可下载 GLB 保留缝线、毡毛和有效材料',async()=>{
  const {buildBirzaiHat}=await import('../public/library/birzai-felt-model.js');
  const {wearableGLB}=await import('../public/library/garment-patterns-model.js');
  const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
  const params={height:21,taper:.82,brim:5,slope:50,color:'#fffddd'};
  const bytes=wearableGLB(buildBirzaiHat(params),'birzai-felt',params);
  const {scene}=await new GLTFLoader().parseAsync(bytes,'');
  assert.equal(scene.children.length,3);
  for(const m of scene.children){
    assert.ok(m.geometry.attributes.color.array.every(n=>n>=0&&n<=1));
    assert.ok(m.material.color.toArray().every(n=>n>=0&&n<=1));
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  }
});
