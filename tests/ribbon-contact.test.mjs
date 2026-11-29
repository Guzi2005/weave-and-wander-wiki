import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildRibbonColliders,contactRibbon} from '../public/library/ribbon-contact.js';
import {headRatio,HEAD_HEIGHT} from '../public/library/head-scale.js';
import {readFileSync} from 'node:fs';

test('头高刻度与实际头部网格吻合',()=>{
  const glb=readFileSync(new URL('../public/assets/models/mosuo_ensemble.glb',import.meta.url));
  const json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  const head=json.nodes.find(node=>node.name==='Head2');
  const bounds=json.accessors[json.meshes[head.mesh].primitives[0].attributes.POSITION];
  assert.ok(Math.abs(bounds.max[1]-bounds.min[1]-HEAD_HEIGHT)<1e-6);
  assert.equal(headRatio(HEAD_HEIGHT),1);
});

test('长带沿锥形裙摆落地，转身后保留拖尾与弧长',()=>{
  const model=new T.Group(),skirt=new T.Mesh(new T.CylinderGeometry(.23,.65,1.2,32));
  skirt.name='MosuoPleatedSkirt';skirt.position.y=.68;model.add(skirt);
  const env=buildRibbonColliders(model),matrix=new T.Matrix4();
  const centers=Array.from({length:33},(_,i)=>new T.Vector3(.25,1.35-i*.075,.1));
  const strip={centers},pad=.012;
  let floorFrames=0;
  for(let frame=0;frame<120;frame++){
    const points=contactRibbon(strip,centers,matrix,env,1/60,frame>30&&frame<75?.10:0,0,pad);
    let arc=0;
    for(let i=1;i<points.length;i++){
      assert.ok(points[i].y>=env.floor+pad-1e-6);
      const projected=points[i].clone();env.project(projected,0);
      assert.ok(projected.distanceTo(points[i])<1e-5);
      arc+=points[i].distanceTo(points[i-1]);
    }
    assert.ok(Math.abs(arc-2.4)<.05,arc);
    if(points.filter(p=>p.y<.02).length>=4)floorFrames++;
  }
  assert.ok(floorFrames>90,String(floorFrames));
});
