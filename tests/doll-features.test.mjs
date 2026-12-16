import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {applyAvatarFlat} from '../public/library/avatar-flat.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {createAvatarAppearance} from '../public/library/avatar-appearance.js';
import {scalpChoices} from '../public/library/doll-features.js';
import {normalizePreferences} from '../cloud/accounts.mjs';
import {eyeFields,defaultsFor} from '../public/library/eyewear.js';

test('贴头发型、双低髻和五官可以独立切换并恢复',async()=>{
  const bytes=readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const appearance=createAvatarAppearance(scene,()=>{});
  const get=name=>scene.getObjectByName(name);
  const eye=get('BeanEye').geometry;
  const state={eyeSpacing:115,eyeHeight:-18,eyeSize:135,blush:'peach',expression:'short',eyeShape:'dot',braidStyle:'none'};
  assert.equal(scalpChoices.length,8);
  for(const [scalpStyle] of scalpChoices.slice(1)){
    const wardrobe={...state,scalpStyle};
    assert.deepEqual(JSON.parse(normalizePreferences({wardrobe},{},{role:'reader'})[2]),wardrobe);
    appearance.update(wardrobe);
    assert.equal(get('ScalpHair').userData.style,scalpStyle);
    assert.equal(get('HairCap').visible,false);
    assert.equal(get('LowBun').visible,true);
    assert.equal(get('Smile').visible,true);
    assert.notEqual(get('BeanEye').geometry,eye);
    for(const key of ['ScalpHair','DollBlush']){
      const node=get(key);
      assert.equal(node.parent,get('Head'));
      assert.ok(node.visible&&node.geometry.attributes.position.array.every(Number.isFinite));
    }
  }
  const blush=get('DollBlush').geometry;
  assert.equal(blush.attributes.color,undefined);
  const p=blush.attributes.position;
  // One disk per side, with constant radius measured on the local plane.
  const stride=65,perSide=stride*11;
  assert.equal(p.count,2*perSide);
  for(const start of [0,perSide]){
    const x=p.getX(start),y=p.getY(start),z=p.getZ(start);
    const nx=x/.272**2,ny=(y-.29)/.30**2,nz=z/.29**2;
    for(let j=start+10*stride;j<start+perSide;j++){
      const dx=p.getX(j)-x,dy=p.getY(j)-y,dz=p.getZ(j)-z;
      const depth=(dx*nx+dy*ny+dz*nz)/Math.hypot(nx,ny,nz);
      assert.ok(Math.abs(Math.sqrt(dx*dx+dy*dy+dz*dz-depth*depth)-.064)<.00001);
    }
  }
  const panels=[0,0];
  for(let i=0;i<blush.index.count;i+=3){
    const [a,b,c]=blush.index.array.subarray(i,i+3);
    const cross=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
    if(cross<-1e-9)panels[Number(p.getX(a)>0)]++;
  }
  assert.ok(panels[0]>0);
  assert.equal(panels[0],panels[1]);
  for(const eyeShape of ['original','dot','round','closed']){
    appearance.update({eyeShape,eyeSpacing:125,eyeHeight:30,eyeSize:150});
    const bounds=get('BeanEye').geometry.boundingBox;
    const lid=get('ClosedEye').geometry;
    const blink=lid.boundingBox.clone().setFromBufferAttribute(lid.attributes.position);
    assert.ok(Math.abs((bounds.min.x+bounds.max.x)/2+(eyeShape==='dot'?.143:.108)*1.25)<.0001);
    assert.ok(Math.abs(bounds.min.x+bounds.max.x-blink.min.x-blink.max.x)<.005);
    assert.ok(Math.abs((bounds.min.y+bounds.max.y)/2-(eyeShape==='dot'?2.298:2.342))<.001);
    appearance.update({eyeShape,eyeSpacing:75,eyeHeight:-30,eyeSize:60});
    const small=get('BeanEye').geometry.boundingBox;
    assert.ok(small.max.x-small.min.x<(bounds.max.x-bounds.min.x)/2);
  }
  appearance.update({});
  assert.equal(get('ScalpHair'),undefined);
  assert.equal(get('HairCap').visible,true);
  assert.equal(get('Smile').visible,true);
  assert.notEqual(get('BeanEye').geometry,eye);
  assert.equal(get('DollBlush').visible,false);
  appearance.dispose();
  assert.equal(get('BeanEye').geometry,eye);
});

test('隐藏耳朵时两侧耳廓、内耳与耳饰一起收起，恢复后保留款式',async()=>{
  const bytes=readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const appearance=createAvatarAppearance(scene,()=>{});
  const wardrobe={ears:'off',earrings:'hoop',earColor:'#bf9454',glasses:'on'};
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe},{},{role:'reader'})[2]),wardrobe);
  const ears=['Ear','EarInner','_MeshInstance3D_3','_MeshInstance3D_4'].map(n=>scene.getObjectByName(n));
  for(const value of [undefined,'off','on','off']){
    appearance.update({...wardrobe,ears:value});
    assert.ok(ears.every(m=>m.visible===(value!=='off')));
    assert.equal(scene.getObjectByName('AvatarAccessories').children.some(n=>n.visible),value!=='off');
  }
  appearance.dispose();
  assert.ok(ears.every(m=>m.visible));
});

test('默认纯色眼、眉毛、眼睑与三种嘴型贴合实际面片',async()=>{
  const bytes=readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  applyAvatarFlat(scene);
  const get=name=>scene.getObjectByName(name);
  const base=get('BeanEye').geometry;
  assert.equal(base.attributes.color,undefined);
  const face=new T.Mesh(get('Head2').geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster();
  ray.ray.direction.set(0,0,-1);
  const appearance=createAvatarAppearance(scene,()=>{});
  for(const [eyeShape,expression,eyeSpacing,eyeHeight,eyeSize] of [
    ['dot','short',125,-30,150],['round','neutral',75,30,60],['original','smile',100,0,100],['closed','smile',125,30,150]
  ]){
    appearance.update({eyeShape,expression,eyeSpacing,eyeHeight,eyeSize,eyeColor:'#526d82'});
    assert.equal(get('ClosedEye').visible,eyeShape==='closed');
    assert.equal(get('BeanEye').visible,eyeShape!=='closed');
    for(const name of ['BeanEye','_MeshInstance3D_5','ClosedEye','_MeshInstance3D_6','Smile','Eyebrow','_MeshInstance3D_7']){
      const mesh=get(name),{position,skinIndex,skinWeight}=mesh.geometry.attributes;
      for(let i=0;i<position.count;i+=13){
        assert.equal(mesh.skeleton.bones[skinIndex.getX(i)].name,'Head');
        assert.equal(skinWeight.getX(i),1);
        ray.ray.origin.set(position.getX(i),position.getY(i),1);
        const z=ray.intersectObject(face,false)[0].point.z;
        assert.ok(Math.abs(position.getZ(i)-z-.0012)<1e-6,name);
      }
    }
    assert.equal(get('BeanEye').material.color.getHexString(),'526d82');
    assert.equal(get('BeanEye').geometry.attributes.color,undefined);
    for(const name of ['Eyebrow','_MeshInstance3D_7']){
      const normals=get(name).geometry.attributes.normal;
      assert.ok(normals.getZ(Math.floor(normals.count/2))>.5);
    }
  }
  const wardrobe={eyeMode:'glass',eyeColor:'#526d82'};
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe},{},{role:'reader'})[2]),wardrobe);
  appearance.update(wardrobe);
  const eye=get('BeanEye'),[iris,cornea]=eye.material;
  assert.ok(iris.vertexColors&&cornea.isMeshPhysicalMaterial&&cornea.transmission===1);
  assert.ok(cornea.envMap.isDataTexture);
  assert.equal(eye.geometry.groups.length,2);
  const {position,color}=eye.geometry.attributes;
  const apex=eye.geometry.index.getX(eye.geometry.groups[1].start);
  assert.ok(position.getZ(apex)-position.getZ(0)>.006);
  assert.ok(color.getZ(0)>color.getX(0));
  const previous=eye.geometry;
  appearance.update({...wardrobe,eyeColor:'#926c48'});
  assert.notEqual(eye.geometry,previous);
  assert.ok(eye.geometry.attributes.color.getX(0)>eye.geometry.attributes.color.getZ(0));
  for(const eyeShape of ['round','original','dot'])for(const eyeSpacing of [75,125])for(const eyeHeight of [-30,30]){
    appearance.update({...wardrobe,eyeShape,eyeSpacing,eyeHeight,eyeSize:150});
    const p=eye.geometry.attributes.position;
    const c=new T.Vector3().fromBufferAttribute(p,0);
    const radii=Array.from({length:64},(_,i)=>new T.Vector3().fromBufferAttribute(p,i+1).distanceTo(c));
    assert.ok(Math.max(...radii)/Math.min(...radii)<1.02);
  }
  appearance.update({eyeMode:'flat'});
  assert.ok(eye.material.isMeshBasicMaterial&&!eye.material.vertexColors);
  assert.equal(eye.geometry.groups.length,0);
  appearance.dispose();
  assert.equal(get('BeanEye').geometry,base);
  face.material.dispose();
});

test('眼镜分组保留无障碍名称，默认关闭的鼻托不展开',()=>{
  const row=([key])=>key;
  const html=eyeFields(defaultsFor('round'),{choices:row,colors:row,specs:row});
  assert.doesNotMatch(html,/<h3/);
  assert.match(html,/role="group" aria-label="鼻托"/);
  assert.match(html,/data-eye-field="nosePad" disabled/);
});
