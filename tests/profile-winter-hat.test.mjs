import test from 'node:test';
import assert from 'node:assert/strict';
import {Bone, Group} from '../public/vendor/three/build/three.module.js';
import {createProfileModelRig} from '../public/library/profile-wardrobe.js';

test('主页冬帽复用同一顶，保存回读不重新触发翻折，暂停待机时仍能操作护耳', t => {
  const model = new Group();
  for (const name of ['Head','Spine']) {
    const joint = new Bone();
    joint.name = name;
    model.add(joint);
  }
  const rig = createProfileModelRig(model);
  t.after(() => rig.dispose());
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
