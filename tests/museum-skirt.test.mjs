import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSkirtRig} from '../public/experience/skirt-rig.js';
import {wovenSurface} from '../public/experience/skirt-weave.js';
import * as T from '../public/vendor/three/build/three.module.js';

test('馆藏半裙的腰头固定，下摆与内贴边同步转动并回稳',()=>{
  const rig=createSkirtRig({length:94,waist:80,hem:283,fabric:'wool'});
  const rest=Float32Array.of(.14,.94,.01,.14,.915,.01,.37,0,.01);
  const lining=Float32Array.of(.3678,0,.01);
  const outer=rig.bindSurface(rest,.915,0,.01),inner=rig.bindSurface(lining,.915,0,.01);
  const a=rest.slice(),b=lining.slice();
  for(let i=0;i<14;i++)rig.step(1/60,5,.74);
  outer(a);inner(b);
  assert.deepEqual(a.slice(0,6),rest.slice(0,6));
  assert.ok(Math.abs(a[8]-.01)>.02);
  assert.ok(a[7]>0);
  assert.equal(a[7],b[1]);
  assert.ok(Math.abs((a[8]-.01)*b[0]-(b[2]-.01)*a[6])<1e-6);
  for(let i=0;i<420;i++)rig.step(1/60,0,.74);
  outer(a);
  assert.ok(a.every((x,i)=>Math.abs(x-rest[i])<.0001));
  rig.dispose();
});

test('共用贴边材质只插入一次织纹，保留原先的着色扩展',()=>{
  const mat=new T.MeshStandardMaterial({map:new T.Texture()});
  mat.onBeforeCompile=s=>{s.uniforms.previous={value:true}};
  for(let i=0;i<3;i++)wovenSurface(mat,160,156);
  const shader={uniforms:{},fragmentShader:'#include <color_fragment>\n#include <opaque_fragment>'};
  mat.onBeforeCompile(shader);
  assert.ok(shader.uniforms.previous.value);
  assert.equal(shader.fragmentShader.match(/uniform vec2 weavePitch/g).length,1);
});
