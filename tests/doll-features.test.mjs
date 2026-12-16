import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {createAvatarAppearance} from '../public/library/avatar-appearance.js';
import {scalpChoices} from '../public/library/doll-features.js';
import {normalizePreferences} from '../cloud/accounts.mjs';
import {eyeFields,defaultsFor} from '../public/library/eyewear.js';

test('贴头发型、双低髻和五官可以独立切换并恢复',async()=>{
  const bytes=readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const appearance=createAvatarAppearance(scene,()=>{});
  const get=name=>scene.getObjectByName(name);
  const eye=get('BeanEye').geometry;
  const state={blush:'peach',expression:'short',eyeShape:'dot',braidStyle:'none'};
  assert.equal(scalpChoices.length,8);
  for(const [scalpStyle] of scalpChoices.slice(1)){
    const wardrobe={...state,scalpStyle};
    assert.deepEqual(JSON.parse(normalizePreferences({wardrobe},{},{role:'reader'})[2]),wardrobe);
    appearance.update(wardrobe);
    assert.equal(get('ScalpHair').userData.style,scalpStyle);
    assert.equal(get('HairCap').visible,false);
    assert.equal(get('LowBun').visible,true);
    assert.equal(get('Smile').visible,false);
    assert.notEqual(get('BeanEye').geometry,eye);
    for(const key of ['ScalpHair','DollSmile','DollBlush']){
      const node=get(key);
      assert.equal(node.parent,get('Head'));
      assert.ok(node.visible&&node.geometry.attributes.position.array.every(Number.isFinite));
    }
  }
  appearance.update({});
  assert.equal(get('ScalpHair'),undefined);
  assert.equal(get('HairCap').visible,true);
  assert.equal(get('Smile').visible,true);
  assert.equal(get('BeanEye').geometry,eye);
  assert.equal(get('DollBlush').visible,false);
  appearance.dispose();
  assert.equal(get('DollSmile'),undefined);
});

test('眼镜分组保留无障碍名称，默认关闭的鼻托不展开',()=>{
  const row=([key])=>key;
  const html=eyeFields(defaultsFor('round'),{choices:row,colors:row,specs:row});
  assert.doesNotMatch(html,/<h3/);
  assert.match(html,/role="group" aria-label="鼻托"/);
  assert.match(html,/data-eye-field="nosePad" disabled/);
});
