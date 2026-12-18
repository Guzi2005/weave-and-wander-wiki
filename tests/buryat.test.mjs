import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizePreferences,withProfile} from '../cloud/accounts.mjs';
import {existsSync} from 'node:fs';
import {addBuryatRecords} from '../lib/buryat.mjs';
import {rainSets,yudenModes,photoLink} from '../public/library/buryat-presets.js';
import {buildYuden} from '../public/library/yuden-model.js';
import {buildChaobu} from '../public/library/chaobu-model.js';
import {buildTasselHat} from '../public/library/buryat-tassel-model.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {PROFILE_NODE_CATALOG} from '../public/library/profile-wardrobe-nodes.js';

test('布里亚特影像幂等补入，摄影署名只用于首组',()=>{
  const db={records:[]};
  addBuryatRecords(db);
  addBuryatRecords(db);
  assert.equal(db.records.length,4);
  for(const row of db.records)assert.deepEqual(row.ethnicities,['ethnic-02','ethnic-buryat']);
  const paths=new Set(db.records.flatMap(r=>r.media.map(m=>m.path)));
  assert.equal(paths.size,20);
  for(const path of paths)assert.ok(existsSync('public'+path));
  assert.deepEqual(db.records.map(r=>r.source.url),[photoLink,undefined,undefined,undefined]);
  assert.equal(new Set(rainSets.map(s=>s.id)).size,6);
  assert.equal(yudenModes.length,6);
  for(const set of rainSets)for(const key of ['color','trim','cord'])assert.match(set.params[key],/^#[a-f0-9]{6}$/i);
});

test('布里亚特衣帽可穿戴、可导出独立几何和带色顶点',()=>{
  const wardrobe={yudenMode:'back',buryatPreset:'black',tasselColor:'#941621',tasselStyle:'white',
    tasselFlaps:'down',tasselLength:2.4,tasselFurTurn:0,tasselEarCut:'lobe',tasselEarOffset:-15,
    tasselEarDepth:1.2,braidStyle:'double-mosuo',crownProfile:.78};
  const saved=normalizePreferences({wardrobe})[2];
  assert.deepEqual(withProfile({},null,{wardrobe:saved}).wardrobe,wardrobe);
  for(const [key,build] of [['yuden',buildYuden],['chaobu',buildChaobu],['buryat-tassel',buildTasselHat]]){
    assert.ok(PROFILE_NODE_CATALOG.some(item=>item.id===key));
    const group=build({mode:'front',embroidery:true});
    const bytes=wearableGLB(group,key);
    const view=new DataView(bytes);
    assert.equal(view.getUint32(0,true),0x46546c67);
    assert.equal(view.getUint32(8,true),bytes.byteLength);
    const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,view.getUint32(12,true))));
    assert.ok(doc.meshes.length>3);
    if(key!=='yuden')assert.ok(doc.meshes.some(m=>m.primitives[0].attributes.COLOR_0!=null));
    for(const mesh of doc.meshes){
      const primitive=mesh.primitives[0];
      const pos=doc.accessors[primitive.attributes.POSITION];
      assert.ok(pos.count>0&&pos.min.every(Number.isFinite)&&pos.max.every(Number.isFinite));
      assert.equal(doc.accessors[primitive.indices].count%3,0);
    }
  }
});

test('初次装载模特时通用衣摆效果不替换正在模拟的网格',async()=>{
  const T=await import('../public/vendor/three/build/three.module.js');
  const {createWearableLag}=await import('../public/library/wearable-lag.js');
  const model=new T.Group(),skirt=new T.Group();
  skirt.name='LongSkirt';
  const hat=buildYuden();
  model.add(skirt,hat,buildTasselHat(),buildChaobu());
  const buffers=new Map();
  model.traverse(part=>{if(part.isMesh)buffers.set(part,part.geometry.attributes.position);});
  createWearableLag(model);
  for(const [part,buffer] of buffers)assert.equal(part.geometry.attributes.position,buffer);
  const tie=hat.getObjectByName('YudenTie');
  hat.userData.setMode('front');
  for(let i=0;i<120;i++)hat.userData.advance(1/60);
  assert.ok(tie.geometry.attributes.position.getY(0)>.5);
});
