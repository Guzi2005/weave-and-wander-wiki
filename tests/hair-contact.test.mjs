import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';
import {createWearableLag} from '../public/library/wearable-lag.js';
import {buildRibbonColliders} from '../public/library/ribbon-contact.js';

async function mannequin(t,file){
  const bytes=readFileSync('public/experience/'+file+'.glb');
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const rig=createProfileModelRig(scene);
  t.after(()=>rig.dispose());
  const head=scene.getObjectByName('Head');
  function pose(yaw){
    head.rotation.set(.02,yaw,yaw*.12);
    rig.tickIdle(1/60);
    scene.updateMatrixWorld(true);
  }
  return {scene,rig,pose};
}

test('抽屉双辫、背辫与 Simuna 换装后，左右回头时发束表面避开肩颈',async t=>{
  const {scene,rig,pose}=await mannequin(t,'shelf-avatar');
  const p=new T.Vector3(),q=p.clone();
  for(const style of ['double-front','single-back','simuna']){
    rig.apply(style==='simuna'?{simunaBraid:'on'}:{braidStyle:style});
    const hair=scene.getObjectByName(style==='simuna'?'SimunaBraid':'WardrobeFamilyBraid');
    const g=hair.geometry;
    createWearableLag(scene);
    assert.ok(hair.geometry===g,'预览器必须保留实时解算网格');
    for(const yaw of [0,-.22,-.437,-.22,0,.31,0]){
      pose(yaw);
      const env=buildRibbonColliders(scene);
      let worst=0,count=0;
      for(let i=g.userData.hairMotionRanges[0].start;i<g.attributes.position.count;i++){
        p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(hair.matrixWorld);
        if(p.y>2.01)continue;
        if(style==='double-front'&&p.y<1.55)assert.ok(p.z>.07,'辫梢滑到身侧');
        count++;
        env.project(q.copy(p),0);
        worst=Math.max(worst,q.distanceTo(p));
      }
      assert.ok(count>100&&worst<.001,[style,yaw,count,worst]);
    }
  }
});

test('双发髻遇高领避让，脱下后恢复原始顶点',async t=>{
  const {scene,rig,pose}=await mannequin(t,'profile-granddaughter');
  const bun=scene.getObjectByName('LowBun');
  const pos=bun.geometry.attributes.position;
  const initial=pos.array.slice();
  const collar=new T.Mesh(new T.CylinderGeometry(.244,.244,.14,32));
  collar.name='StandingCollar';
  collar.position.y=1.955;
  scene.add(collar);
  rig.apply({});
  createWearableLag(scene);
  assert.ok(pos===bun.geometry.attributes.position);
  pose(.31);
  assert.notDeepEqual(pos.array,initial);
  scene.remove(collar);
  rig.apply({});
  pose(0);
  assert.deepEqual(pos.array,initial);
});
