import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Box3} from '../public/vendor/three/build/three.module.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {clocheDefaults,clocheFields,clocheColors,clocheLooks} from '../public/library/cloche-settings.js';
import {buildCloche} from '../public/library/cloche-model.js';
import {createProfileNodeAccessories} from '../public/library/profile-wardrobe-nodes.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {normalizePreferences} from '../cloud/accounts.mjs';

const file=path=>readFileSync(new URL('../public'+path,import.meta.url));

test('钟形帽归入现代配饰，保留独立模型、试戴和对应的参数下载',()=>{
  const nodes=JSON.parse(file('/assets/node-styles/manifest.json')).entries;
  const entry=nodes.find(n=>n.id==='cloche');
  const preview=createAssetPreview({records:[],assets:{},motifs:[],nodes});
  assert.equal(entry.group,'modern-accessories');
  assert.ok(file(entry.image).length>1000);
  assert.ok(preview.render('asset:node-modern-accessories').includes('#/asset/node-cloche'));
  assert.ok(!preview.render('asset:node-hats').includes('#/asset/node-cloche'));
  const page=preview.render('asset:node-cloche');
  assert.match(page,/data-try-on/);
  for(const [key,label] of clocheFields){
    assert.ok(page.includes(`type="range" aria-label="${label}" name="${key}"`));
    assert.ok(page.includes(`type="number" aria-label="${label}数值" name="${key}"`));
  }
  assert.deepEqual(JSON.parse(file(entry.recipe)).parameters,clocheDefaults);
  assert.deepEqual(file('/assets/models/cloche.glb'),Buffer.from(wearableGLB(buildCloche(),entry.id,clocheDefaults)));
});

test('钟形帽保持开口，极值网格有效，内外层、折结和饰扣随配方变化',()=>{
  for(const look of [...clocheLooks.map(([,p])=>p),...[2,3].map(i=>Object.fromEntries(clocheFields.map(row=>[row[0],row[i]])))]){
    const hat=buildCloche(look);
    for(const name of ['ClocheCrown','ClocheLining','ClocheBrim','ClocheBinding','ClocheRibbon'])assert.ok(hat.getObjectByName(name));
    assert.equal(!!hat.getObjectByName('ClochePin'),look.clocheBow!==0);
    assert.ok(Math.abs(new Box3().setFromObject(hat).max.y-look.clocheHeight/100)<.0001);
    hat.traverse(m=>{
      if(!m.isMesh)return;
      const {position,normal}=m.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
      assert.ok(m.geometry.index.array.every(i=>i<position.count));
    });
    const base=hat.getObjectByName('ClocheLining').geometry.attributes.position;
    assert.ok(Math.abs(base.getZ(0)-9.45)<.001);
  }
});

test('钟形帽试戴跟随头骨，支持换色、取消折结、卸下和云端参数校验',()=>{
  const model=new Group(),head=new Group();
  head.name='Head';model.add(head);
  const api=createProfileNodeAccessories(model,{hostBones:new Map(),wardrobeGroup:model});
  const wardrobe={hat:'cloche',...clocheLooks[2][1]};
  const save=wardrobe=>JSON.parse(normalizePreferences({wardrobe},{},{role:'user'})[2]);
  const saved=save(wardrobe);
  for(const [key] of [...clocheFields,...clocheColors])assert.equal(saved[key],wardrobe[key]);
  const invalid=save({hat:'cloche',clochePitch:96,clocheFelt:'invalid'});
  assert.equal(invalid.clochePitch,undefined);assert.equal(invalid.clocheFelt,undefined);
  api.update(saved);
  assert.equal(head.getObjectByName('ClocheCrown').material.color.getHexString(),saved.clocheFelt.slice(1));
  api.update({...saved,clocheBow:0,clocheFelt:'#bb7788'});
  assert.equal(head.getObjectByName('ClocheCrown').material.color.getHexString(),'bb7788');
  assert.equal(head.getObjectByName('ClochePin'),undefined);
  api.update({hat:'none'});assert.equal(head.getObjectByName('Cloche'),undefined);
  api.dispose();
});
