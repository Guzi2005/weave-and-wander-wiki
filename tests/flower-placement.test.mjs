import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {flowers,flowerPoint,flowerPosition,placeFlower} from '../public/library/flower-model.js';
import {normalizePreferences,withProfile,validateProfile} from '../cloud/accounts.mjs';
import {parseGLB} from '../tools/glb-parts.mjs';

test('装饰花独立模型可在头部与胸前之间切换，保存位置和旋转',()=>{
  const head=new T.Bone(),spine=new T.Bone(),node=new T.Group();
  for(const {id} of flowers){
    const {json}=parseGLB('public/assets/node-styles/'+id+'.glb');
    assert.ok(json.meshes.length);
    assert.ok(!json.skins?.length);
    for(const hair of [false,true]){
      const wardrobe={flower:id,flowerUse:hair?'hair':'chest',flowerX:74,flowerY:36,flowerTurn:-45,flowerScale:1.2};
      const p=flowerPoint(hair,74,36);
      assert.deepEqual(flowerPosition(hair,p),{flowerX:74,flowerY:36});
      placeFlower(node,wardrobe,head,spine);
      assert.equal(node.parent,hair?head:spine);
      assert.equal(validateProfile({wardrobe}),'');
      assert.deepEqual(withProfile({},null,{wardrobe:normalizePreferences({wardrobe})[2]}).wardrobe,wardrobe);
      assert.ok(validateProfile({wardrobe:{...wardrobe,flowerX:101}}));
    }
  }
});
