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

import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {shapeFlower} from '../public/library/flower-shape.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';

test('充棉花从三瓣调到十二瓣，反复调节不累积变形，下载只含可见花瓣',async()=>{
  const flower='five-petal-flower';
  const bytes=readFileSync('public/assets/node-styles/'+flower+'.glb');
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  let original;
  for(const petalCount of [3,12,3]){
    const wardrobe={flower,petalCount,petalTwist:23,petalColor:'#b34455',petalPinch:.5};
    assert.equal(validateProfile({wardrobe}),'');
    shapeFlower(scene,wardrobe);
    const p=scene.getObjectByName('Petal1').geometry.attributes.position.array;
    if(!original)original=p.slice();
    else if(petalCount===3)assert.deepEqual(p,original);
    const result=await new GLTFLoader().parseAsync(wearableGLB(scene,flower,wardrobe),'');
    assert.equal(result.scene.children.length,petalCount+1);
  }
  for(const petalCount of [2,3.5,13])assert.ok(validateProfile({wardrobe:{flower,petalCount}}));
});
