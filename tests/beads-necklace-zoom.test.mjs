import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AINU_NECKLACE } from '../public/experience/beads/necklace-ainu.js';
import { makePreset, parseStrand, strandLayout, strandDrawing } from '../public/experience/beads/model.js';

test('修长项链轮廓贴近实物垂挂比例，固定顶点后首尾顶珠不随转动偏移', () => {
  assert.equal(AINU_NECKLACE.pinApex, true, '阿伊努项链默认固定顶点');
  const preset = makePreset('ainu-necklace');
  assert.equal(preset.pinApex, true);
  assert.deepEqual(parseStrand(preset), preset, 'pinApex 字段应可往返解析');

  const laid = strandLayout(preset, { yaw: 1.35, pitch: 0.44, mode: 'necklace' });
  const xs = laid.positions.map(p => p.x);
  const ys = laid.positions.map(p => p.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  const aspect = width / height;
  assert.ok(aspect >= 0.42 && aspect <= 0.62, `项链垂挂宽高比应修长自然（0.42–0.62），实际=${aspect.toFixed(3)}`);

  // 锁定顶点时即使传入非零 yaw，首颗扣珠也保持 x=0 位于正上方顶心
  assert.ok(Math.abs(laid.positions[0].x) < 1e-6, `顶部固定珠 x 应为 0，实际=${laid.positions[0].x}`);
  assert.ok(laid.positions[0].y < -height * 0.45, '顶部固定珠应处于项链最顶端');

  const unpinned = strandLayout({ ...preset, pinApex: false }, { yaw: 1.2, pitch: 0.44, mode: 'necklace', pinApex: false });
  assert.ok(Math.abs(unpinned.positions[0].x) > 10, '取消固定顶点后拖转应允许改变首珠位置');

  const svg = strandDrawing(preset, { prefix: 'test', interactive: true, mode: 'necklace', yaw: 0.8 });
  assert.match(svg, /data-apex-pins/, '固定顶点交互绘图应包含顶点标记');
});

test('串珠工坊支持至多 12× 放大与固定顶点UI开关', () => {
  const editorSrc = readFileSync(new URL('../public/experience/beads/editor.js', import.meta.url), 'utf8');
  const controlsSrc = readFileSync(new URL('../public/experience/beads/controls.js', import.meta.url), 'utf8');
  const dragSrc = readFileSync(new URL('../public/experience/beads/drag.js', import.meta.url), 'utf8');
  assert.ok(editorSrc.includes('clamp(view.zoom*factor,.45,12)'), '应支持 45% 至 12× 视角缩放');
  assert.ok(editorSrc.includes('zoomView'), 'drag 与 editor 应打通 zoomView');
  assert.ok(dragSrc.includes('zoomView?.('), '滚轮与放大回调应接入 drag.js');
  assert.ok(controlsSrc.includes('data-bead-action="pin-apex"'), '工具栏应含固定顶点切换按钮');
  assert.ok(controlsSrc.includes('data-bead-action="zoom-in"'), '工具栏应含放大/缩小控件');
});
