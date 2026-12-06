import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  AIGALA_PRESETS,
  AIGALA_SCHEMA,
  computeAigalaLayout,
  defaultAigala,
  exportAigalaSvg,
  makeAigalaPreset,
  parseAigala,
} from '../public/experience/aigala/model.js';
import { createAigalaPhysics } from '../public/experience/aigala/physics.js';
import { applyAigalaPhysics, buildAigalaMesh, exportAigalaGLB } from '../public/experience/aigala/mesh.js';
import { workThumbnail } from '../public/experience/work-thumbnails.js';
import { createAssetPreview, assetHref } from '../public/library/asset-preview.js';
import { tabSections } from '../public/library/navigation-sections.js';

function assertFiniteMesh(group, minMeshes = 3) {
  let count = 0;
  group.traverse(node => {
    if (!node.isMesh) return;
    count++;
    const pos = node.geometry.getAttribute('position');
    assert.ok(pos && pos.count > 0, `${node.name} has vertices`);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(
        Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
        `${node.name} finite vertex`,
      );
    }
  });
  assert.ok(count >= minMeshes, `expected >= ${minMeshes} meshes, got ${count}`);
}

test('6 套德昂族爱情之眼预设往返校验、边界夹紧与 SVG/缩略图导出', () => {
  assert.equal(AIGALA_PRESETS.length, 6);
  for (let i = 0; i < AIGALA_PRESETS.length; i++) {
    const raw = makeAigalaPreset(i);
    const parsed = parseAigala(raw);
    assert.equal(parsed.schema, AIGALA_SCHEMA);
    assert.deepEqual(parsed, raw);

    const layout = computeAigalaLayout(parsed);
    assert.ok(layout.totalHeightCm > 15 && Number.isFinite(layout.totalHeightCm));
    assert.ok(layout.nodeCount >= 4);

    const svg = exportAigalaSvg(parsed);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.doesNotMatch(svg, /NaN|undefined/);

    const thumb = workThumbnail({ kind: 'drawing', payload: parsed });
    assert.match(thumb, /^<span class="xp-work-thumb"><img/);
  }

  assert.throws(() => parseAigala(null), /JSON 对象/);
  assert.throws(() => parseAigala({ schema: 'other', version: 1 }), /schema/);
  assert.throws(() => parseAigala({ ...defaultAigala(), eye: { ...defaultAigala().eye, rings: [{ color: '#ff0000', turns: 1 }] } }), /2 至 10/);
  assert.throws(() => parseAigala({ ...defaultAigala(), tails: { branches: [{}, {}, {}, {}] } }), /最多支持 3 条/);

  const clamped = parseAigala({
    ...defaultAigala(),
    eye: { ...defaultAigala().eye, arms: 99, size: 999, aspect: 0.1 },
    pompoms: { ...defaultAigala().pompoms, radius: 50 },
  });
  assert.equal(clamped.eye.arms, 4);
  assert.equal(clamped.eye.size, 11);
  assert.equal(clamped.eye.aspect, 0.72);
  assert.equal(clamped.pompoms.radius, 2.6);

  // Verify SVG branch coordinates stay below main eye bottom (never overlap eye center)
  // and twin branch anchors stay tucked inside the bottom pompom radius
  const classicLayout = computeAigalaLayout(defaultAigala());
  assert.equal(classicLayout.branches.length, 2);
  for (const b of classicLayout.branches) {
    assert.ok(Math.abs(b.anchorLocal[0]) < defaultAigala().pompoms.radius * 0.01, 'branch anchor tucked within bottom pompom');
    assert.ok(b.particles[1].worldInit[1] < classicLayout.eyeCenterY + classicLayout.eyeBottomLocalM * 0.8);
  }
  const classicSvg = exportAigalaSvg(defaultAigala());
  const minBeadY = Math.min(...[...classicSvg.matchAll(/<ellipse[^>]*cy="([^"]+)"/g)].map(m => Number(m[1])));
  const eyeCenterSvgY = -classicLayout.eyeCenterY / classicLayout.cmToM;
  assert.ok(minBeadY > eyeCenterSvgY + classicLayout.ryCm, `beads cy (${minBeadY}) should be below main eye bottom (${eyeCenterSvgY + classicLayout.ryCm})`);
});

test('程序化三维网格支持 4/6/8 臂、双层错位及全类型挂链节点并导出合法 GLB', () => {
  for (const arms of [4, 6, 8]) {
    const design = parseAigala({
      ...makeAigalaPreset('elder-loom'),
      eye: { ...makeAigalaPreset('elder-loom').eye, arms, doubleLayer: true },
    });
    const built = buildAigalaMesh(design);
    assertFiniteMesh(built.root, 10);
    built.dispose();
  }

  for (const style of ['flocked', 'yarn']) {
    const d = parseAigala({
      ...defaultAigala(),
      pompoms: { ...defaultAigala().pompoms, style },
    });
    const built = buildAigalaMesh(d);
    assertFiniteMesh(built.root, 12);
    built.dispose();
    const glb = exportAigalaGLB(d);
    assert.equal(new DataView(glb).getUint32(0, true), 0x46546c67);
    const svg = exportAigalaSvg(d);
    assert.match(svg, /^<svg/);
  }

  const ab = exportAigalaGLB(defaultAigala());
  const view = new DataView(ab);
  assert.equal(view.getUint32(0, true), 0x46546c67, 'glTF magic');
  assert.equal(view.getUint32(4, true), 2, 'glTF v2');
  const jsonLen = view.getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen)));
  assert.ok(doc.meshes.length > 8);
  assert.ok(doc.materials.length >= 5);
});

test('多级挂件物理：静止平衡、角速度扭转滞后、流苏离心张开、分支碰撞与回稳', () => {
  const design = defaultAigala();
  const physics = createAigalaPhysics(design);
  const built = buildAigalaMesh(design);

  // Rest equilibrium stays still
  for (let i = 0; i < 30; i++) physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  const restSnap = physics.snapshot();
  assert.equal(restSnap.moving, false);
  const restDist = Math.hypot(
    restSnap.tails[0].worldPoints.at(-1)[0] - restSnap.tails[1].worldPoints.at(-1)[0],
    restSnap.tails[0].worldPoints.at(-1)[2] - restSnap.tails[1].worldPoints.at(-1)[2],
  );

  // Spin with positive angular velocity -> negative twist lag & tassel centrifugal flare & branch spread
  let spinSnap;
  for (let i = 0; i < 90; i++) {
    spinSnap = physics.step(1 / 60, { mode: 'spin', angularVelocity: 7.5 });
    applyAigalaPhysics(built.rig, spinSnap);
  }
  assert.ok(spinSnap.twistLag < -0.02, `expected negative twistLag, got ${spinSnap.twistLag}`);
  assert.ok(spinSnap.tails[0].tasselFlare > 0.12, `expected centrifugal tassel flare, got ${spinSnap.tails[0].tasselFlare}`);
  const spinDist = Math.hypot(
    spinSnap.tails[0].worldPoints.at(-1)[0] - spinSnap.tails[1].worldPoints.at(-1)[0],
    spinSnap.tails[0].worldPoints.at(-1)[2] - spinSnap.tails[1].worldPoints.at(-1)[2],
  );
  assert.ok(spinDist > restDist, `expected spin branch separation (${spinDist}) > rest (${restDist})`);

  // Reverse angular velocity flips twist lag sign
  physics.reset();
  let revSnap;
  for (let i = 0; i < 90; i++) {
    revSnap = physics.step(1 / 60, { mode: 'spin', angularVelocity: -7.5 });
  }
  assert.ok(revSnap.twistLag > 0.02, `expected positive twistLag on reverse spin, got ${revSnap.twistLag}`);

  // Multi-turn wind-up must unwind all the way back to zero (no 2π trap)
  physics.reset();
  physics.impulse({ twist: Math.PI * 3.5, torque: 4.5, swingX: 0.3, swingZ: 0.8 });
  const wound = physics.snapshot();
  assert.ok(wound.twistLag > Math.PI * 3, `expected > 1.5 turns wind-up, got ${wound.twistLag}`);
  applyAigalaPhysics(built.rig, wound);

  let unwound = wound;
  for (let i = 0; i < 540; i++) {
    unwound = physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  }
  assert.ok(Math.abs(unwound.twistLag) < 0.08, `cord should automatically unwind back near 0, got ${unwound.twistLag}`);
  assert.ok(Math.abs(unwound.tails[0].twist - unwound.diamondYaw) < 0.12, 'tail chain twist synced after unwind');

  // Impulse & settle back
  physics.impulse({ torque: 8.0, swingX: 0.9, swingZ: 1.4 });
  const kicked = physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  assert.ok(kicked.moving);

  let settled = kicked;
  for (let i = 0; i < 420; i++) {
    settled = physics.step(1 / 60, { mode: 'manual', angularVelocity: 0 });
  }
  assert.ok(Math.abs(settled.twistLag) < 0.03, `twistLag settled (${settled.twistLag})`);
  assert.ok(Math.abs(settled.tiltX) < 0.04 && Math.abs(settled.tiltZ) < 0.04, 'pendulum tilt settled');
  assert.ok(settled.tails[0].tasselFlare < 0.05, 'tassel flare collapsed after stopping');

  // Segment lengths remain well-constrained without explosion or NaN
  for (const tail of settled.tails) {
    for (const pt of tail.worldPoints) {
      assert.ok(pt.every(Number.isFinite));
    }
  }
  built.dispose();
});

test('节点样式列表纳入「民族挂件」分组并连通「德昂族爱情之眼（艾格拉）」与工坊入口', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const preview = createAssetPreview({ records: [], assets: {}, motifs: [], nodes: manifest.entries });

  const gallery = preview.render('assets', 'nodes');
  assert.ok(gallery.includes(`href="${assetHref('node-ethnic-pendants')}"`));
  assert.match(gallery, /民族挂件/);
  assert.equal(gallery.includes(assetHref('node-deang-aigala')), false, 'child grouped under 民族挂件');

  const family = preview.render('asset:node-ethnic-pendants');
  assert.match(family, /<h1>民族挂件<\/h1>/);
  assert.ok(family.includes(`href="${assetHref('node-deang-aigala')}"`));

  const detail = preview.render('asset:node-deang-aigala');
  assert.match(detail, /<h1>德昂族爱情之眼（艾格拉）<\/h1>/);
  assert.match(detail, /href="#\/experience\/aigala"/);
  assert.match(detail, /data-ai-section="node-deang-aigala:notes"/);
  assert.match(detail, /data-ag-node-omega/);

  for (const rel of [
    '../public/assets/node-styles/deang-aigala.webp',
    '../public/assets/node-styles/ethnic-pendants-family.webp',
    '../public/assets/node-styles/deang-aigala.json',
    '../public/assets/models/deang_aigala.glb',
    '../public/experience/aigala/icon.webp',
  ]) {
    assert.ok(existsSync(new URL(rel, import.meta.url)), `missing asset ${rel}`);
  }

  assert.ok(tabSections.experience.some(item => item.href === '#/experience/aigala'));
});
