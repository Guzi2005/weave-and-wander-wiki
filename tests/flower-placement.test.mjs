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

test('充棉花从三瓣调到十二瓣，反复调节不累积变形，下载仅含一张封闭外壳',async()=>{
  const flower='five-petal-flower';
  const bytes=readFileSync('public/assets/node-styles/'+flower+'.glb');
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  let original;
  for(const petalCount of [3,12,3]){
    const wardrobe={flower,petalCount,petalTwist:23,petalColor:'#b34455',petalPinch:.5};
    assert.equal(validateProfile({wardrobe}),'');
    shapeFlower(scene,wardrobe);
    const p=scene.getObjectByName('PaddedFlower').geometry.attributes.position.array;
    if(!original)original=p.slice();
    else if(petalCount===3)assert.deepEqual(p,original);
    const result=await new GLTFLoader().parseAsync(wearableGLB(scene,flower,wardrobe),'');
    assert.equal(result.scene.children.length,1);
    const g=result.scene.children[0].geometry,edges=new Map();
    const idx=g.index.array;
    for(let i=0;i<idx.length;i++){
      const a=idx[i],b=idx[i%3===2?i-2:i+1];
      const key=Math.min(a,b)*g.attributes.position.count+Math.max(a,b);
      edges.set(key,1+(edges.get(key)||0));
    }
    assert.ok([...edges.values()].every(n=>n===2));
    assert.equal(g.attributes.position.count-edges.size+idx.length/3,2);
  }
  for(const petalCount of [2,3.5,13])assert.ok(validateProfile({wardrobe:{flower,petalCount}}));
});

test('高充棉自动补偿背面深度，离面偏移独立于花的大小',async()=>{
  const node=new T.Group(),bone=new T.Group();
  const d={flower:'five-petal-flower',petalCount:12,petalDepth:3.6,flowerZ:12};
  assert.equal(validateProfile({wardrobe:d}),'');
  assert.ok(validateProfile({wardrobe:{...d,flowerZ:31}}));
  shapeFlower(node,d);
  assert.ok(node.userData.backDepth>.02);
  placeFlower(node,d,bone,bone);
  const initial=node.position.clone();
  placeFlower(node,{...d,flowerZ:0},bone,bone);
  assert.ok(Math.abs(initial.distanceTo(node.position)-.012)<1e-6);
});