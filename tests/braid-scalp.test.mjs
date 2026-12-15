import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildBraidAssembly} from '../public/library/braid-assembly.js';
import {frontTwinBraid,braidFamilies} from '../public/library/braid-catalog.js';
import {braidMaterial,matchBraidHair} from '../public/library/avatar-flat.js';
import {createBraidMotion} from '../public/library/braid-motion.js';
import {projectOntoScalp,SCALP_CENTER} from '../public/library/scalp-surface.js';

const entries=JSON.parse(readFileSync('public/assets/node-styles/manifest.json')).entries;
const families=braidFamilies(entries.filter(e=>e.parameters?.['辫半宽 / m']!=null));

test('单辫与双辫从发际下方起编，颈后收发不随左右辫尾甩动',()=>{
  for(const id of ['single-back','double-front','double-classic']){
    const p=families.flatMap(f=>f.variants).find(v=>v.id===id).parameters;
    const geo=buildBraidAssembly(p),ranges=geo.userData.hairMotionRanges;
    const positions=geo.attributes.position.array,rest=positions.slice();
    assert.ok(ranges[0].start>0);
    for(const {root} of ranges)assert.ok(root[1]<.091&&root[2]<-.14);
    const motion=createBraidMotion(geo,p);
    for(let i=0;i<12;i++)motion.advance(1/60,.08,{});
    const first=ranges[0].start*3;
    assert.deepEqual(positions.slice(0,first),rest.slice(0,first));
    assert.ok(positions.some((v,i)=>Math.abs(v-rest[i])>.0001));
    geo.dispose();
  }
});

test('六款盘辫和移动后的三圈盘辫都贴合头皮，首尾埋入发面',()=>{
  const presets=families.find(f=>f.style==='crown').variants.filter(v=>v.id!=='double-mosuo').map(v=>v.parameters);
  assert.equal(presets.length,6);
  for(const p of [...presets,{...presets[1],'圈数':3,attachment_azimuth:143,attachment_elevation:69}]){
    const paths=[];
    const g=buildBraidAssembly(p,null,{onStrand:row=>paths.push(row.samples)});
    assert.equal(g.userData.attachment,'Head');
    assert.equal(paths.length,3);
    paths[0].forEach((_,i)=>{
      const center=paths.reduce((v,path)=>v.add(path[i].position),new T.Vector3()).divideScalar(3);
      const surface=projectOntoScalp(center);
      const gap=center.distanceTo(SCALP_CENTER)-surface.distanceTo(SCALP_CENTER);
      assert.ok(gap<.029);
      if(i===0||i===paths[0].length-1)assert.ok(gap<0);
    });
    g.dispose();
  }
});

test('贴头发面与三股辫使用相同扁平材质程序，发束横截面有细分起伏',()=>{
  const cap=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());
  cap.name='HairCap';matchBraidHair(cap,frontTwinBraid.发色);
  const mat=braidMaterial();
  assert.equal(cap.material.customProgramCacheKey(),mat.customProgramCacheKey());
  assert.equal('#'+cap.material.color.getHexString(),frontTwinBraid.发色);
  const p={...frontTwinBraid,guide_curve:[[0,0,0],[0,-1,0]],tie_style:'off'};
  const rows=[];
  const geo=buildBraidAssembly(p,null,{onStrand:row=>rows.push(row.samples)});
  const sides=geo.attributes.position.count/rows[0].length/3;
  assert.ok(sides>=20);
  const ring=rows[0][30];
  const inverse=ring.matrix.clone().invert();
  const r=Array.from({length:sides},(_,i)=>{
    const pt=new T.Vector3().fromBufferAttribute(geo.attributes.position,30*sides+i).applyMatrix4(inverse);
    return Math.hypot(pt.x/ring.radiusX,pt.y/ring.radiusY);
  });
  assert.ok(Math.max(...r)-Math.min(...r)>.16);
  geo.dispose();
});

test('双盘辫的轮廓参数可由贴头过渡至摩梭套装原有的两圈高度与倾角',()=>{
  const variants=families.find(f=>f.style==='crown').variants;
  const preset=id=>variants.find(v=>v.id===id).parameters;
  const bytes=readFileSync('public/assets/models/mosuo_ensemble.glb');
  const glb=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const braid=glb.nodes.find(n=>n.name==='MosuoPathBraid');
  const reference=glb.accessors[glb.meshes[braid.mesh].primitives[0].attributes.POSITION];
  function bounds(params){
    const g=buildBraidAssembly(params);
    g.computeBoundingBox();
    const box=g.boundingBox.translate(new T.Vector3(...glb.nodes.find(n=>n.name==='HeadRig').translation));
    g.dispose();
    return box;
  }
  const snug=bounds(preset('double-yak')),original=bounds(preset('double-mosuo'));
  for(const end of ['min','max']){
    const expected=new T.Vector3(...reference[end]);
    assert.ok(original[end].distanceTo(expected)<.006);
  }
  const shape=crown_profile=>bounds({...preset('double-yak'),crown_profile});
  assert.deepEqual(shape(0),snug);
  assert.deepEqual(shape(1),original);
  const halfway=shape(.5).max.y;
  assert.ok(snug.max.y<halfway&&halfway<original.max.y);
});
