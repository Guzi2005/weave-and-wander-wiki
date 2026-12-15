import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Vector3} from '../public/vendor/three/build/three.module.js';
import {applyHatFit, hatFitControls, normalizeHatFit} from '../public/library/hat-fit.js';

test('佩戴角度统一归一化，旧参数、非法值和越界角度都可安全试戴', () => {
  const neutral = {wearPitch:0,wearRoll:0,wearYaw:0};
  assert.deepEqual(normalizeHatFit(),neutral);
  assert.deepEqual(normalizeHatFit({wearPitch:NaN,wearRoll:'',wearYaw:Infinity}),neutral);
  assert.deepEqual(normalizeHatFit({wearPitch:-17,wearRoll:'15',wearYaw:'-90',height:1}),
    {wearPitch:-12,wearRoll:12,wearYaw:-30});
  const markup = hatFitControls();
  for (const key of Object.keys(neutral)) {
    assert.ok(markup.includes(`data-fit-dial="${key}"`));
    assert.ok(markup.includes(`data-fit-number="${key}"`));
    assert.ok(markup.includes(`data-fit-axis="${key}" aria-pressed="${key==='wearPitch'}"`));
  }
  assert.equal(markup.match(/class="fit-view" hidden/g)?.length,2);
  assert.match(markup,/class="fit-view">\s*<svg data-fit-dial="wearPitch"/);
  assert.doesNotMatch(markup,/data-param=|data-key=/);
});

test('帽子绕头部固定支点调整俯仰、侧倾和朝向，反复调整不累积位移', () => {
  const hat = new Group(),pivot = new Vector3(0,.29,0);
  const front = new Vector3(0,.29,.3),top = new Vector3(0,.6,0);
  const placed = point => hat.localToWorld(point.clone());
  applyHatFit(hat,{wearPitch:10});
  assert.ok(placed(front).y<pivot.y);
  applyHatFit(hat,{wearRoll:10});
  assert.ok(placed(top).x<0);
  applyHatFit(hat,{wearYaw:10});
  assert.ok(placed(front).x>0);
  const pose = {wearPitch:-12,wearRoll:7,wearYaw:23};
  applyHatFit(hat,pose);
  const original = placed(front);
  for (let i=0;i<100;i++) {
    applyHatFit(hat,{wearPitch:12,wearYaw:-30});
    applyHatFit(hat,pose);
  }
  assert.ok(placed(pivot).distanceTo(pivot)<1e-12);
  assert.ok(placed(front).distanceTo(original)<1e-12);
  applyHatFit(hat,{});
  assert.deepEqual(placed(front),front);
  assert.deepEqual(placed(top),top);
});
