import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {createFlatPreview} from '../public/library/figure-views.js';
import {hatFitControls} from '../public/library/hat-fit.js';
import {downloadIcons} from '../public/library/asset-detail-ui.js';

test('佩戴快照保留染色和透明蒙版，忽略光照与烘焙阴影，渲染后还原材质',()=>{
  const scene=new T.Scene(), preview=createFlatPreview();
  const satin=new T.MeshPhysicalMaterial({
    color:0x234789,vertexColors:true,map:new T.Texture(),alphaMap:new T.Texture(),
    envMap:new T.Texture(),roughnessMap:new T.Texture(),alphaTest:.4,side:T.DoubleSide
  });
  satin.userData.vertexShade=true;
  const hair=new T.MeshBasicMaterial({vertexColors:true});
  hair.onBeforeCompile=()=>{throw new Error('不应调用明暗着色器');};
  const cloth=new T.MeshBasicMaterial();
  cloth.userData.unlitDye=true;
  cloth.onBeforeCompile=()=>{};
  const original=[satin,hair,cloth];
  const mesh=new T.Mesh(new T.BoxGeometry(),original);
  scene.add(mesh);
  let cached, released=0;
  preview.render(scene,()=>{
    const [hat,braid,dye]=mesh.material;
    cached=hat;
    hat.addEventListener('dispose',()=>released++);
    assert.ok(hat.isMeshBasicMaterial && !hat.fog && !hat.toneMapped && !hat.vertexColors);
    assert.ok(hat.color.equals(satin.color));
    for (const key of ['map','alphaMap','alphaTest','side']) assert.equal(hat[key],satin[key]);
    assert.ok(!hat.envMap && !hat.roughnessMap && !hat.aoMap && !hat.lightMap);
    assert.ok(braid.vertexColors);
    assert.notEqual(braid.onBeforeCompile,hair.onBeforeCompile);
    assert.equal(dye.onBeforeCompile,cloth.onBeforeCompile);
  });
  assert.equal(mesh.material,original);
  satin.color.set(0xffee00);
  assert.throws(()=>preview.render(scene,()=>{
    assert.equal(mesh.material[0],cached);
    assert.ok(cached.color.equals(satin.color));
    throw new Error('拍摄失败');
  }),/拍摄失败/);
  assert.equal(mesh.material,original);
  mesh.visible=false;
  preview.render(scene,()=>assert.equal(mesh.material,original));
  preview.dispose();
  assert.equal(released,1);
});

test('帽饰角度面板保留单张预览，模型只提供资源文件下载',()=>{
  const panel=hatFitControls();
  assert.equal(panel.match(/<canvas data-fit-portrait/g)?.length,1);
  assert.doesNotMatch(panel,/data-fit-hat/);
  const item={kind:'models',asset:{model:'mosuo_ensemble',modelAvailable:true}};
  assert.match(downloadIcons(item),/mosuo_ensemble\.glb/);
  assert.doesNotMatch(downloadIcons(item),/figure-sheet/);
});
