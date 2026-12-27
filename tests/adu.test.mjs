import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Bone,Group} from '../public/vendor/three/build/three.module.js';
import {aduOptions,buildAduHat} from '../public/library/adu-hat.js';
import {normalizePreferences,validateProfile} from '../cloud/accounts.mjs';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';
import {addAduRecords} from '../lib/adu.mjs';
import {sourceStyles} from '../public/library/source-styles.js';
import {schemes} from '../public/library/liangshan-schemes.js';
import {renderSichuanDivision} from '../public/library/sichuan-divisions.js';
import {parseGLB} from '../tools/glb-parts.mjs';

test('光面与包布共用配方比例，包布有八片、竹架与可调的褶',()=>{
  const smooth=buildAduHat({aduSurface:'smooth'});
  assert.equal(smooth.userData.parameters.aduFlare,.655);
  assert.ok(!smooth.getObjectByName('BambooRib0'));
  const {json}=parseGLB('public/assets/models/yi_adu_hat.glb');
  assert.equal(json.nodes.filter(n=>n.name.startsWith('ClothPanel')).length,8);
  const points=ease=>buildAduHat({aduEase:ease}).getObjectByName('ClothPanel0').geometry.attributes.position.array;
  assert.notDeepEqual(points(0),points(1));
});

test('实戴保留包布与系绳参数，旋转影响绳尾，摘帽移除整组',t=>{
  const model=new Group(),spine=new Bone(),head=new Bone();
  spine.name='Spine';head.name='Head';model.add(spine,head);
  const rig=createProfileModelRig(model);
  t.after(()=>rig.dispose());
  const wardrobe={hat:'yi-adu-hat',...aduOptions({aduCord:'on',aduFolds:11})};
  assert.equal(validateProfile({wardrobe}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe})[2]),wardrobe);
  rig.apply(wardrobe);
  const hat=head.getObjectByName('AduHat'),tail=hat.getObjectByName('CordTail1');
  assert.equal(hat.userData.parameters.aduFolds,11);
  const initial=tail.position.clone();
  head.rotation.y=.4;
  hat.userData.advance(.04,0,0);
  assert.ok(initial.distanceTo(tail.position)>.0001);
  rig.apply({hat:'none'});
  assert.ok(!head.getObjectByName('AduHat'));
});

test('五张供图独立著录并回链，区域图例保留重叠和部分分布',()=>{
  const db={records:[]};
  addAduRecords(db);addAduRecords(db);
  const {entries}=JSON.parse(readFileSync('public/assets/node-styles/manifest.json'));
  const photos=db.records.filter(r=>r.collection_id==='adu');
  assert.equal(photos.length,5);
  for(const r of db.records){
    assert.equal(sourceStyles(entries,r.id)[0].href,'#/asset/node-yi-adu-hat');
    if(!r.media.length)continue;
    assert.ok(r.ethnicities.includes('ethnic-07'));
    const png=readFileSync('public'+r.media[0].path);
    assert.equal(png.readUInt32BE(20),r.media[0].height);
    assert.equal(png.readUInt32BE(16),r.media[0].width);
  }
  assert.equal(schemes[0].rows.filter(r=>r.partial.includes('金阳')).length,2);
  assert.equal(schemes[1].rows.length,7);
  const map=renderSichuanDivision('513400');
  assert.equal(map.match(/data-view=/g).length,3);
  assert.doesNotMatch(map,/sc-division-links|sc-scheme-row/);
  assert.equal(map.match(/class="av-region-legend"/g).length,2);
  assert.equal(map.match(/data-key=/g).length,10);
  assert.match(map,/class="region-entry-card" href="#\/region\/513429"/);
  for(const id of ['513400','513429','513428'])assert.match(renderSichuanDivision(id),/node-yi-adu-hat/);
});

test('截图默认参数与两种帽面的轮廓保持一致',()=>{
  const s=aduOptions();
  assert.deepEqual([s.aduSurface,s.aduHeight,s.aduBase,s.aduFlare,s.aduTilt,s.aduEase,s.aduFolds,s.aduScallop,s.aduVelvet,s.aduCord],['wrapped',.406,.299,.655,16,.63,8,.08,.57,'off']);
  const custom={...s,aduCurve:-.048,aduTilt:21};
  assert.deepEqual(aduOptions({...aduOptions({...custom,aduSurface:'smooth'}),aduSurface:'wrapped'}),custom);
});
