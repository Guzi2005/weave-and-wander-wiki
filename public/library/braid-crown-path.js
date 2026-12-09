// 盘辫（crown braid）路径：游戏头饰 Curve3D 配方 → three.js CurvePath。
// 抽成独立模块，供发辫页与彝族头帕节点样式共同复用。
import * as T from '../vendor/three/build/three.module.js';

const up = new T.Vector3(0, 1, 0);

// Godot serializes each Curve3D knot as incoming handle, outgoing handle, position.
export async function loadKnots(id, signal) {
  const response = await fetch('/assets/node-styles/' + id + '.tres', { signal });
  if (!response.ok) throw Error('盘辫路径读取失败');
  const values = /"points": PackedVector3Array\(([^)]+)\)/.exec(await response.text())[1].split(',').map(Number);
  const knots = [];
  for (let i = 0; i < values.length; i += 9) knots.push({
    incoming: new T.Vector3().fromArray(values, i),
    outgoing: new T.Vector3().fromArray(values, i + 3),
    position: new T.Vector3().fromArray(values, i + 6),
  });
  return knots;
}

// 圈数为 3 时把第二圈整体抬高，延长成一圈半的盘绕。
export function centerPath(knots, loops) {
  const points = [...knots];
  if (loops === 3) {
    const lift = .13;
    const lastTurn = knots.slice(25, 49).map(k => ({ ...k, position: k.position.clone().addScaledVector(up, lift) }));
    const last = knots.at(-1);
    points.splice(-1, 1, ...lastTurn, { ...last, position: last.position.clone().addScaledVector(up, lift) });
  }
  const path = new T.CurvePath();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    path.add(new T.CubicBezierCurve3(a.position, a.position.clone().add(a.outgoing), b.position.clone().add(b.incoming), b.position));
  }
  return path;
}

// 盘辫节点参数：与发辫页的 base 一致，供头帕等合成节点样式复用。
export const CROWN_BRAID_DEFAULTS = {
  '圈数': 1, '编织股数': 3, '辫半宽 / m': .075, '交叉节距 / m': .18, '径向厚度 / m': .042,
  '发色': '#352930', '单股粗细倍率': 1, '交叉相位 / °': 0, '纤维纹理强度': .5,
  weave_mode: 'classic', taper: .36, puffiness: 0, feed_mask: 0,
  ribbon_slot: -1, ribbon_color: '#ab454d', ribbon_tail: 0, bundle_tie: 0,
};
