import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {
  UMBRELLA_WARDROBE_SCALE,
  UMBRELLA_HANDLE_GRIP_Y,
  evaluateUmbrellaPose,
  solveTwoBoneArmIK,
  applyUmbrellaHoldPose,
} from '../public/library/umbrella-hold.js';

test('收起手杖式伞姿伞尖精准落地、前倾避让裙摆且伞面完全收拢', () => {
  const pose = evaluateUmbrellaPose(0, { spineWorldY: 1.54, floorY: 0.012 });
  assert.equal(pose.canopyOpening, 0);
  const tipY = 1.54 + pose.gripInSpine.y + pose.shaftDir.y * pose.tipDist;
  assert.ok(Math.abs(tipY - 0.012) < 0.015, `手杖伞尖离地高度应接近 0.012 m，实际为 ${tipY.toFixed(4)}`);
  assert.ok(pose.shaftDir.z > 0.2, `手杖应向前倾，dir.z=${pose.shaftDir.z.toFixed(3)}`);
  assert.ok(pose.shaftDir.x > 0.05, `手杖应略向外倾避开裙摆，dir.x=${pose.shaftDir.x.toFixed(3)}`);
  assert.ok(pose.shaftDir.y < -0.85, `手杖应朝向地面，dir.y=${pose.shaftDir.y.toFixed(3)}`);
});

test('撑开举伞姿态伞盖越过头顶且伞杆避开头部与耳朵', () => {
  const pose = evaluateUmbrellaPose(1, { spineWorldY: 1.54, floorY: 0.012 });
  assert.equal(pose.canopyOpening, 1);
  const gripWorldY = 1.54 + pose.gripInSpine.y;
  const canopyCenterY = gripWorldY + pose.shaftDir.y * ((1.95 - UMBRELLA_HANDLE_GRIP_Y) * UMBRELLA_WARDROBE_SCALE);
  assert.ok(canopyCenterY >= 2.85, `伞盖高度应充足避开头顶与帽饰，实际=${canopyCenterY.toFixed(3)}`);

  const tHead = (2.31 - gripWorldY) / pose.shaftDir.y;
  const headX = pose.gripInSpine.x + pose.shaftDir.x * tHead;
  assert.ok(headX >= 0.29, `头部高度处的伞杆横距应 >= 0.29 m 避免穿模，实际=${headX.toFixed(3)}`);
});

test('收起到撑开的连续过渡角速度平稳且倒转期间伞面保持闭合', () => {
  let prevDir = null;
  for (let i = 0; i <= 20; i++) {
    const p = i / 20;
    const pose = evaluateUmbrellaPose(p, { spineWorldY: 1.54, floorY: 0.012 });
    assert.ok(Math.abs(pose.shaftDir.length() - 1) < 1e-5, 'shaftDir 应为单位向量');
    if (p <= 0.35) {
      assert.equal(pose.canopyOpening, 0, `翻转阶段 p=${p} 伞面应保持收拢`);
    }
    if (prevDir) {
      const dot = T.MathUtils.clamp(prevDir.dot(pose.shaftDir), -1, 1);
      const deg = T.MathUtils.radToDeg(Math.acos(dot));
      assert.ok(deg < 32, `相邻步进转向角应平稳（< 32°），p=${p} 处为 ${deg.toFixed(2)}°`);
    }
    prevDir = pose.shaftDir.clone();
  }
  const flipPose = evaluateUmbrellaPose(0.24, { spineWorldY: 1.54, floorY: 0.012 });
  assert.ok(flipPose.shaftDir.z > 0.5, `翻转中段应朝右前方甩出，实际 dir.z=${flipPose.shaftDir.z.toFixed(3)}`);
});

test('二段手臂解析 IK 严格保持骨长并精准命中手腕目标及握持锚点', () => {
  const shoulderPos = new T.Vector3(0.155, 0.250, 0);
  const v1Rest = new T.Vector3(0.115, -0.310, 0);
  const v2Rest = new T.Vector3(0.030, -0.310, 0.025);

  for (const p of [0, 0.24, 0.5, 1]) {
    const pose = evaluateUmbrellaPose(p, { spineWorldY: 1.54 });
    const wristTarget = pose.gripInSpine.clone().sub(new T.Vector3(0.002, -0.058, 0.018));
    const { qUpper, qForeLocal, elbowPos } = solveTwoBoneArmIK({ shoulderPos, v1Rest, v2Rest, wristTarget });

    const reachedElbow = shoulderPos.clone().add(v1Rest.clone().applyQuaternion(qUpper));
    assert.ok(reachedElbow.distanceTo(elbowPos) < 1e-4, `p=${p} 肘关节应精确对齐`);
    const qForeInSpine = qUpper.clone().multiply(qForeLocal);
    const reachedWrist = reachedElbow.clone().add(v2Rest.clone().applyQuaternion(qForeInSpine));
    assert.ok(reachedWrist.distanceTo(wristTarget) < 0.005, `p=${p} 腕部误差应 < 5 mm，实际=${reachedWrist.distanceTo(wristTarget).toFixed(5)}`);

    const spineBone = new T.Group();
    spineBone.position.set(0, 1.54, 0);
    const upperArmR = new T.Group();
    upperArmR.position.copy(shoulderPos);
    const forearmR = new T.Group();
    forearmR.position.copy(v1Rest);
    const handR = new T.Group();
    handR.position.copy(v2Rest);
    const umbrellaAnchor = new T.Group();
    spineBone.add(upperArmR);
    upperArmR.add(forearmR);
    forearmR.add(handR);
    handR.add(umbrellaAnchor);

    const res = applyUmbrellaHoldPose({
      spineBone,
      upperArmR,
      forearmR,
      handR,
      umbrellaAnchor,
      progress: p,
    });
    assert.ok(res && Math.abs(res.canopyOpening - pose.canopyOpening) < 1e-5);
    spineBone.updateMatrixWorld(true);
    const worldGrip = new T.Vector3();
    umbrellaAnchor.getWorldPosition(worldGrip);
    const expectedWorldGrip = pose.gripInSpine.clone().add(new T.Vector3(0, 1.54, 0));
    assert.ok(worldGrip.distanceTo(expectedWorldGrip) < 0.005, `p=${p} 锚点世界位置误差应 < 5 mm`);
  }
});

test('换装面板手持页含姿态快捷切换且支持暂留同步握持', () => {
  const src = readFileSync(new URL('../public/library/profile-wardrobe.js', import.meta.url), 'utf8');
  assert.ok(src.includes("'umbrellaPose'"), '手持换装面板应包含 umbrellaPose 姿态切换');
  assert.ok(src.includes('收起 · 手杖式'), '应包含手杖式快捷选项');
  assert.ok(src.includes('撑开 · 举伞'), '应包含举伞快捷选项');
  assert.ok(src.includes('nodeAccessories.syncPose?.()'), '暂停或抓拍头像时应维持手持伞姿态');
});
