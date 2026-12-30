import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizePreferences,validateProfile} from '../cloud/accounts.mjs';
import {addStomff} from '../lib/stomff.mjs';
import {referencePhotos} from '../public/library/reference-photos.js';
import {furDefaults,furParameters} from '../public/library/fur-hat-settings.js';
import {buildFurHat} from '../public/library/fur-hat-model.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';
import {Bone,Group,Box3} from '../public/vendor/three/build/three.module.js';
import {stomffResources} from '../public/library/stomff.js';
import {proofPair} from '../public/library/lem-proof.js';

test('一张供图只登记一次，保留版本、框选、来源与双向的机构关系',()=>{
  const db={records:[]};
  addStomff(db);addStomff(db);
  assert.equal(db.records.length,1);
  const [record]=db.records;
  const {entries:nodes}=JSON.parse(readFileSync('public/assets/node-styles/manifest.json'));
  const {assets}=JSON.parse(readFileSync('public/assets/catalog.json'));
  const [photo]=referencePhotos({...db,nodes,assets});
  assert.equal(photo.entries[0].href,'#/asset/node-fur-hat');
  assert.equal(record.media.length,1);
  assert.equal(proofPair(record).photo[0],photo.path);
  assert.equal(record.museumObject.postcard.printNumber,'34');
  assert.equal(record.museumObject.objectId,'2065');
  const [site,host]=stomffResources;
  assert.equal(site.id,record.source.website_id);
  assert.equal(host.id,record.source.site_id);
  assert.ok(site.relatedResources.includes(host.id)&&host.relatedResources.includes(site.id));
  assert.deepEqual(nodes.find(n=>n.id==='fur-hat').parameters,furDefaults);
  const bytes=readFileSync('public/assets/models/fur_hat_nicolae.glb');
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const locks=doc.meshes[doc.nodes.find(n=>n.name==='FurShellLocks').mesh].primitives[0];
  assert.ok(doc.accessors[locks.attributes.COLOR_0].count>100000);
});
test('帽顶、外翻与绒毛组合，包含毛根与毛尖顶点色',()=>{
  const hats=['round','point','fold'].map(furCrown=>buildFurHat({furCrown,furTilt:0,furCuff:4},true));
  const [flat,point,fold]=hats.map(h=>new Box3().setFromObject(h));
  assert.ok(point.max.y>flat.max.y&&fold.max.y<point.max.y&&fold.max.x>point.max.x);
  for(const hat of hats){
    for(const part of ['FurShellLocks','TurnbackLocks']){
      const g=hat.getObjectByName(part).geometry;
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      assert.ok(g.attributes.color.array.every(v=>v>=0&&v<=1));
    }
  }
  assert.equal(furParameters({furHeight:100}).furHeight,27);
});
test('个人形象可戴、可摘、能保存帽型和毛面参数',t=>{
  const wardrobe={hat:'fur-hat',...furDefaults,furCuff:4,furCrown:'fold'};
  assert.equal(validateProfile({wardrobe}),'');
  assert.deepEqual(JSON.parse(normalizePreferences({wardrobe})[2]),wardrobe);
  for(const [key,val] of Object.entries({furCrown:'unknown',furLength:40,furTip:'red'}))
    assert.ok(validateProfile({wardrobe:{[key]:val}}));
  const model=new Group(),head=new Bone(),spine=new Bone();
  head.name='Head';spine.name='Spine';model.add(head,spine);
  const rig=createProfileModelRig(model);
  t.after(()=>rig.dispose());
  rig.apply(wardrobe);
  assert.ok(head.getObjectByName('Turnback'));
  rig.apply({...wardrobe,furCrown:'point',furCuff:0});
  assert.equal(head.getObjectByName('FurHat').userData.parameters.furCrown,'point');
  assert.ok(!head.getObjectByName('Turnback'));
  rig.apply({hat:'none'});
  assert.ok(!head.getObjectByName('FurHat'));
});
