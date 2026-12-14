import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildChaobu} from '../public/library/chaobu-model.js';

test('朝布翻领、里层、五道银扣与皮搭扣可以独立成型',()=>{
  const robe=buildChaobu();
  for (const name of ['ChaobuCollar','ChaobuLining','ChaobuHem','ChaobuPlacket','ChaobuSleeveL','ChaobuSleeveR']) {
    assert.ok(robe.getObjectByName(name)?.isMesh);
  }
  assert.equal(robe.children.filter(mesh=>mesh.name.startsWith('ChaobuButton')).length,5);
  const leather=buildChaobu({closure:'leather',length:1.08,buttons:7,spacing:1.15,flare:1.4});
  assert.equal(leather.children.filter(mesh=>mesh.name.startsWith('ChaobuToggle')).length,7);
  assert.ok(new T.Box3().setFromObject(leather).min.y < new T.Box3().setFromObject(robe).min.y);
  for (const mesh of leather.children) {
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite),mesh.name);
  }
});

test('朝布转身时衣摆与袖口滞后，领口固定，停止后回落',()=>{
  const robe=buildChaobu();
  const attributes=['ChaobuBody','ChaobuCuffL','ChaobuCollar'].map(name=>robe.getObjectByName(name).geometry.attributes.position);
  const snapshots=attributes.map(position=>position.array.slice());
  for(let i=0;i<20;i++)robe.userData.advance(1/60,0,.06);
  assert.notDeepEqual(attributes[0].array,snapshots[0]);
  assert.notDeepEqual(attributes[1].array,snapshots[1]);
  assert.deepEqual(attributes[2].array,snapshots[2]);
  for(let i=0;i<180;i++)robe.userData.advance(1/60,0,0);
  attributes.forEach((pos,i)=>assert.deepEqual(pos.array,snapshots[i]));
});

test('朝布袖筒和袖口绑定左右手臂，权重和为一',()=>{
  const bones=['Spine','UpperArmL','ForearmL','UpperArmR','ForearmR'].map(name=>Object.assign(new T.Bone(),{name}));
  const model=new T.Group();
  const host=new T.SkinnedMesh();
  host.bind(new T.Skeleton(bones));model.add(host);
  const robe=buildChaobu({model});
  for(const side of ['L','R']){
    for(const part of ['Sleeve','Cuff']){
      const sleeve=robe.getObjectByName('Chaobu'+part+side);
      assert.equal(sleeve.skeleton,host.skeleton);
      const weights=sleeve.geometry.attributes.skinWeight;
      for(let i=0;i<weights.count;i++)assert.ok(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)-1)<1e-6);
    }
  }
});

test('朝布从肩头到袖口连续放宽，小翻领与首扣留有间距',()=>{
  const robe=buildChaobu();
  const sleeve=robe.getObjectByName('ChaobuSleeveR').geometry.attributes.position;
  let previous=0;
  for(let row=0;row<=36;row++){
    const outer=sleeve.getX(row*49+12);
    assert.ok(outer>=previous);
    previous=outer;
  }
  const bounds=name=>new T.Box3().setFromObject(robe.getObjectByName(name));
  const collar=bounds('ChaobuCollar');
  assert.ok(collar.max.x<.18&&collar.min.y>bounds('ChaobuButton0').max.y);
  assert.ok(bounds('ChaobuHem').min.y<.23);
});

test('朝布左右袖山在不同袖长下都盖住锁骨外段和肩峰',()=>{
  for(const sleeve of [.8,1,1.12]){
    const robe=buildChaobu({sleeve,width:.9,collar:.8});
    for(const side of ['L','R']){
      const mesh=robe.getObjectByName('ChaobuSleeve'+side);
      for(const [x,y] of [[.124,1.912],[.157,1.894],[.194,1.877],[.222,1.855],[.236,1.838]]){
        const ray=new T.Raycaster(new T.Vector3(side==='L'?-x:x,2,0),new T.Vector3(0,-1,0));
        const hit=ray.intersectObject(mesh)[0];
        assert.ok(hit?.point.y>y,`${side} sleeve=${sleeve} x=${x}`);
      }
    }
  }
});

test('共用素体保留完整手臂，左右肩坡均处于袄裙、旗袍和雨袍内',async()=>{
  const {attachSmoothUnderbody,buildAoqun,buildQipao}=await import('../public/library/garment-patterns-model.js');
  const avatar=new T.Group();
  const body=attachSmoothUnderbody(avatar);
  const garments=[buildAoqun(),buildQipao(),buildChaobu()];
  const ray=new T.Raycaster(),point=new T.Vector3();
  for(const side of ['L','R']){
    const arm=body.getObjectByName('PreviewArm'+side);
    const box=new T.Box3().setFromObject(arm);
    assert.ok(box.max.y>1.9&&box.min.y<1.3);
    const pos=arm.geometry.attributes.position;
    for(let i=0;i<pos.count;i+=2){
      point.fromBufferAttribute(pos,i);
      if(point.y<1.765)continue;
      // Cast out from the centre of the chest through the skin sample.
      ray.ray.direction.set(point.x,0,point.z).normalize().negate();
      ray.ray.origin.copy(point).addScaledVector(ray.ray.direction,-1);
      for(const garment of garments){
        const hit=ray.intersectObject(garment)[0];
        assert.ok(hit?.distance<.999,`${garment.name} / ${side} / ${i}`);
      }
    }
  }
});
