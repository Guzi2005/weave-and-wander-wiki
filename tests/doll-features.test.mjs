import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
    assert.equal(get('Smile').visible,false);
    assert.notEqual(get('BeanEye').geometry,eye);
    for(const key of ['ScalpHair','DollSmile','DollBlush']){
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
    // Exclude the GLB's unused morph targets from the visible eyelid bounds.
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
  assert.equal(get('BeanEye').geometry,eye);
  assert.equal(get('DollBlush').visible,false);
  appearance.dispose();
  assert.equal(get('DollSmile'),undefined);
});

test('眼镜分组保留无障碍名称，默认关闭的鼻托不展开',()=>{
  const row=([key])=>key;
  const html=eyeFields(defaultsFor('round'),{choices:row,colors:row,specs:row});
  assert.doesNotMatch(html,/<h3/);
  assert.match(html,/role="group" aria-label="鼻托"/);
  assert.match(html,/data-eye-field="nosePad" disabled/);
});
