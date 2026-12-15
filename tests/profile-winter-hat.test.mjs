import test from 'node:test';
import assert from 'node:assert/strict';
import {Bone, Group} from '../public/vendor/three/build/three.module.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';
import {normalizePreferences, validateProfile, withProfile} from '../cloud/accounts.mjs';

function wardrobeRig(t) {
  const model = new Group();
  for (const name of ['Head','Spine']) {
    const joint = new Bone();
    joint.name = name;
    model.add(joint);
  }
  const rig = createProfileModelRig(model);
  t.after(() => rig.dispose());
  return {model,rig};
}

test('主页冬帽复用同一顶，保存回读不重新触发翻折，暂停待机时仍能操作护耳', t => {
  const {model,rig} = wardrobeRig(t);
  const saved = {hat:'buryat-tassel', tasselStyle:'white', tasselFurTurn:0, tasselFlaps:'down'};
  rig.apply(saved);
  const hat = model.getObjectByName('BuryatTasselHat');
  const targets = t.mock.method(hat.userData, 'setFlaps');
  const frames = t.mock.method(hat.userData, 'advance');
  const original = globalThis.matchMedia;
  let reduced = false;
  globalThis.matchMedia = query => ({matches:reduced && query.includes('prefers-reduced-motion')});
  t.after(() => {
    if (original) globalThis.matchMedia = original;
    else delete globalThis.matchMedia;
  });
  rig.apply({...saved});
  assert.equal(targets.mock.callCount(), 0);
  const up = {...saved, tasselFlaps:'up'};
  rig.apply(up);
  rig.tickIdle(.02, false, .1);
  rig.apply({...up});
  rig.tickIdle(.03, true, -.05, true);
  rig.apply(saved);
  rig.setFreezeLook(true);
  assert.equal(rig.tickIdle(.01), true);
  reduced = true;
  rig.apply(up);
  assert.equal(model.getObjectByName('BuryatTasselHat'), hat);
  assert.deepEqual(targets.mock.calls.map(call => call.arguments),
    [['up',{immediate:false}],['down',{immediate:false}],['up',{immediate:true}]]);
  assert.deepEqual(frames.mock.calls.map(call => call.arguments),
    [[.02,0,.1,{reset:false}],[.03,0,-.05,{reset:true}],[.01,0,0,{reset:false}]]);
  rig.apply({...up, tasselFurTurn:1});
  assert.notEqual(model.getObjectByName('BuryatTasselHat'), hat);
});

test('主页三款帽饰各自保留佩戴角度，调整时保留翻折、飘带和发辫实例', t => {
  const {model,rig} = wardrobeRig(t);
  const angles = {tasselWearPitch:5,yudenWearRoll:-4,simunaWearYaw:17};
  const winter = {...angles,hat:'buryat-tassel',tasselStyle:'white'};
  const deg = Math.PI/180;
  rig.apply(winter);
  const hat = model.getObjectByName('BuryatTasselHat');
  assert.equal(hat.rotation.x,5*deg);
  assert.equal(hat.rotation.z,0);
  const winterRefits = t.mock.method(hat.userData,'applyHatFit');
  rig.apply({...winter,tasselFlaps:'down'});
  rig.tickIdle(.01);
  const lowered = {...winter,tasselFlaps:'down',tasselWearPitch:-8};
  rig.apply(lowered);
  rig.apply({...lowered});
  assert.equal(winterRefits.mock.callCount(),1);
  assert.equal(model.getObjectByName('BuryatTasselHat'),hat);
  assert.equal(hat.rotation.x,-8*deg);
  const silk = hat.getObjectByName('BuryatRedSilk');
  const ear = hat.getObjectByName('BuryatEarFlap1');
  const tuning = {...lowered,tasselLength:2.1,tasselDensity:.65,tasselColor:'#811010'};
  rig.apply(tuning);
  const changedSilk = hat.getObjectByName('BuryatRedSilk');
  assert.notEqual(changedSilk,silk);
  assert.equal(changedSilk.material.color.getHexString(),'811010');
  rig.apply({...tuning});
  assert.equal(model.getObjectByName('BuryatRedSilk'),changedSilk);
  assert.equal(model.getObjectByName('BuryatEarFlap1'),ear);
  assert.equal(winterRefits.mock.callCount(),1);
  const yuden = {...angles,hat:'yuden'};
  rig.apply(yuden);
  const hood = model.getObjectByName('BuryatYuden');
  assert.equal(hood.rotation.z,-4*deg);
  assert.equal(hood.rotation.x,0);
  rig.apply({...yuden,yudenWearRoll:0});
  assert.equal(model.getObjectByName('BuryatYuden'),hood);
  assert.equal(hood.rotation.z,0);
  const simuna = {...angles,hat:'none',simunaHat:'on',simunaBraid:'on',simunaCrownHeight:1.15};
  rig.apply(simuna);
  const head = model.getObjectByName('SimunaHead');
  const blue = head.getObjectByName('SimunaHat');
  const braid = head.getObjectByName('SimunaBraid');
  assert.ok(braid);
  assert.equal(head.userData.parameters.crownHeight,1.15);
  assert.equal(blue.rotation.y,17*deg);
  const changed = {...simuna,simunaWearYaw:-13};
  const refits = t.mock.method(head.userData,'applyHatFit');
  rig.apply(changed);
  rig.apply({...changed});
  assert.equal(refits.mock.callCount(),1);
  assert.equal(model.getObjectByName('SimunaHat'),blue);
  assert.equal(model.getObjectByName('SimunaBraid'),braid);
  assert.equal(blue.rotation.y,-13*deg);
  assert.equal(head.rotation.y,0);
});

test('账户装扮往返保存三组帽饰参数，过滤越界值和非法系绳颜色', () => {
  const wardrobe = {
    hat:'buryat-tassel',tasselStyle:'white',tasselFlaps:'down',
    tasselTieColor:'#152f4a',tasselTieLength:1.6,tasselTopSlope:18,tasselTopWidth:.7,
    tasselHeight:1.25,tasselWidth:1.01,tasselBrim:.75,tasselDensity:.5,tasselStiffness:1.8,
    tasselWearPitch:-12,tasselWearRoll:0,tasselWearYaw:30,
    yudenWearPitch:12,yudenWearRoll:-12,yudenWearYaw:-30,
    simunaWearPitch:3,simunaWearRoll:12,simunaWearYaw:14,
    simunaCrownHeight:1.18,simunaCrownSlope:29,simunaRibbonWidth:.7,simunaRimWidth:1.5,
  };
  assert.equal(validateProfile({wardrobe}),'');
  const json = normalizePreferences({wardrobe})[2];
  assert.deepEqual(withProfile({},null,{wardrobe:json}).wardrobe,wardrobe);
  for(const [key,value] of Object.entries({
    tasselWearPitch:13,yudenWearYaw:-31,simunaWearRoll:'12',simunaCrownSlope:4,
    tasselTopWidth:1.51,tasselTopSlope:0,tasselTieLength:NaN,tasselTieColor:'#xyz',
  })){
    const input = {wardrobe:{[key]:value}};
    assert.ok(validateProfile(input),key);
    assert.equal(normalizePreferences(input)[2],'{}',key);
  }
});
