import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rainLook} from '../public/library/buryat-presets.js';
import {buryatEditors} from '../public/library/buryat-page.js';
import {braidFamilies} from '../public/library/braid-catalog.js';
import {waistTieGeometry} from '../public/library/tied-strip.js';
import {createBraidMotion} from '../public/library/braid-motion.js';
import {brocadeMaterial} from '../public/library/simuna-damask.js';
import {ShaderLib} from '../public/vendor/three/build/three.module.js';

test('朝布后系尤登帽与黑色双辫，帽子单独查看仍可选六种戴法',()=>{
  const editors=new Map(buryatEditors);
  const page=editors.get('chaobu').page();
  assert.match(page,/data-mode="back" aria-pressed="true"/);
  assert.match(page,/data-braid-drop><option value="front"/);
  assert.equal(editors.get('yuden').page().match(/data-mode=/g).length,6);
  assert.equal(rainLook.yudenMode,'back');
  const twin=braidFamilies([]).flatMap(f=>f.variants).find(b=>b.id===rainLook.braidStyle).parameters;
  assert.equal(twin.drape,'front');
  assert.equal(twin.braid_count,2);
  assert.equal(twin['发色'],rainLook.hairColor);
});

test('腰带结芯固定，两条带尾随转动滞后并可复位',()=>{
  for(const style of ['single-loop','bow']){
    const geo=waistTieGeometry(style);
    const motion=createBraidMotion(geo);
    const positions=geo.attributes.position.array;
    const base=positions.slice();
    const [left,right]=geo.userData.ribbonMotion;
    motion.advance(1/60,.15);
    assert.ok(positions.every(Number.isFinite));
    assert.deepEqual(positions.slice(left.start*3,right.start*3),base.slice(left.start*3,right.start*3));
    assert.notDeepEqual(positions.slice(0,24),base.slice(0,24));
    assert.notDeepEqual(positions.slice(-24),base.slice(-24));
    motion.reset();
    assert.deepEqual(positions,base);
  }
});

test('西穆纳暗纹单独输出，着色器按光线、视角和织纹遮罩计算反光',()=>{
  const png=readFileSync(new URL('../public/assets/node-styles/simuna-damask.png',import.meta.url));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  const cloth=brocadeMaterial('#16335d');
  assert.equal(cloth.map,null);
  const shader={fragmentShader:ShaderLib.physical.fragmentShader};
  cloth.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/texture2D\(roughnessMap/);
  assert.match(shader.fragmentShader,/dot\(normal,normalize\(L\+eye\)\)/);
  assert.match(shader.fragmentShader,/material.specularColor=mix/);
});
