import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildLhasaHat,lhasaHatDefaults} from '../public/library/lhasa-hat.js';
import {beretGLB} from '../public/library/beret-model.js';
import {braidFamilies} from '../public/library/braid-catalog.js';
import {buildBraidAssembly} from '../public/library/braid-assembly.js';
import {createBraidMotion} from '../public/library/braid-motion.js';
import {braidPortraitFrame} from '../public/library/braid-renderer.js';

test('掌心宽檐帽的静态下载、节点参数、试戴网格使用相同截面',()=>{
  const recipe=JSON.parse(readFileSync('public/assets/node-styles/lhasa-black-hat.json'));
  assert.deepEqual(recipe.parameters,lhasaHatDefaults);
  assert.deepEqual(Buffer.from(beretGLB(recipe.parameters)),readFileSync('public/assets/models/lhasa-black-hat.glb'));
  const size=p=>new T.Box3().setFromObject(buildLhasaHat(p)).getSize(new T.Vector3());
  assert.ok(size({spread:1.4}).x>size({}).x);
  assert.ok(size({height:.15}).y<size({}).y);
  for(const part of buildLhasaHat().children)assert.ok(part.geometry.attributes.normal.array.every(Number.isFinite));
});

const variants=braidFamilies([]).flatMap(f=>f.variants);
test('低扎发根封口，散尾收尖且全辫保持在取景框内',()=>{
  for(const id of ['single-classic','single-back','double-front','double-classic']){
    const p=variants.find(v=>v.id===id).parameters,paths=[];
    const g=buildBraidAssembly(p,null,{onStrand:s=>paths.push(s.samples)});
    const edges=new Map(),limit=g.userData.hairMotionRanges[0].start;
    const indices=g.index.array;
    for(let i=0;i<indices.length&&indices[i]<limit;i+=3){
      for(let k=0;k<3;k++){
        const a=indices[i+k],b=indices[i+(k+1)%3];
        const key=Math.min(a,b)*limit+Math.max(a,b);
        edges.set(key,(edges.get(key)||0)+1);
      }
    }
    assert.ok(edges.size>0&&[...edges.values()].every(n=>n===2));
    for(const path of paths){
      const tie=Math.round((path.length-1)*p.tie_position);
      assert.ok(path.at(-1).radiusX<path[tie].radiusX*.10);
      for(let i=tie+1;i<path.length;i++)assert.ok(path[i].position.y<=path[i-1].position.y+.0001);
    }
    g.computeBoundingBox();
    const box=g.boundingBox.clone().translate(new T.Vector3(0,2.02,.035));
    const frame=braidPortraitFrame(p,box);
    assert.ok(frame.target.y-frame.height/2<box.min.y);
    g.dispose();
  }
});

test('转身急停时低帧间隔保留惯性，后颈固定且摆动收敛',()=>{
  const p=variants.find(v=>v.id==='double-front').parameters;
  const g=buildBraidAssembly(p),pos=g.attributes.position.array,rest=pos.slice();
  const motion=createBraidMotion(g,p);
  for(let i=0;i<12;i++)motion.advance(1/60,.09);
  motion.advance(.17,0);
  const nape=g.userData.hairMotionRanges[0].start*3;
  assert.deepEqual(pos.slice(0,nape),rest.slice(0,nape));
  assert.ok(pos.some((v,i)=>Math.abs(v-rest[i])>.001));
  for(let i=0;i<300;i++)motion.advance(1/30,0);
  assert.deepEqual(pos,rest);
  g.dispose();
});
