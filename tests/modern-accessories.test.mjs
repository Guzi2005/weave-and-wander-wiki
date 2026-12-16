import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {
  buildStaffBadge,
  updateBadgePhysics,
  buildArmband, buildGlasses, frameShapes,
  modernAccessoryGLB,
  staffBadgeDefaults,
  armbandDefaults,
} from '../public/library/modern-accessories-model.js';
import { createAssetPreview, assetHref } from '../public/library/asset-preview.js';
import { adminWardrobeKeys, normalizePreferences, withProfile } from '../cloud/accounts.mjs';

function assertFiniteGeometry(group, minMeshes = 1) {
  let meshes = 0;
  group.traverse(node => {
    if (!node.isMesh) return;
    meshes++;
    const pos = node.geometry.getAttribute('position');
    assert.ok(pos && pos.count > 0, `${node.name} has vertices`);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), `${node.name} finite pos`);
    }
  });
  assert.ok(meshes >= minMeshes, `expected >= ${minMeshes} meshes, got ${meshes}`);
}

test('buildStaffBadge & updateBadgePhysics produce valid meshes, bone offsets and turn response', () => {
  const worldBadge = buildStaffBadge({ ...staffBadgeDefaults, orientation: 'horizontal', attachMode: 'world' });
  assertFiniteGeometry(worldBadge, 5);
  const boneBadge = buildStaffBadge({ ...staffBadgeDefaults, lanyardLength: 0.34, attachMode: 'bone' });
  assertFiniteGeometry(boneBadge, 5);
  const wBox = new T.Box3().setFromObject(worldBadge);
  const bBox = new T.Box3().setFromObject(boneBadge);
  assert.ok(wBox.min.y > 1.2 && wBox.max.y < 2.2);
  assert.ok(bBox.max.y < wBox.max.y - 0.5, 'bone attachMode shifts coordinates relative to Spine (y=1.54)');
  assert.equal(updateBadgePhysics(worldBadge, 0.016, 0.12), true);
  assert.notEqual(worldBadge.userData.badgeMotion.pendant.rotation.z, 0);
});

test('buildArmband supports left, right, and both arms cleanly in world and bone modes', () => {
  for (const side of ['left', 'right', 'both']) {
    for (const style of ['stripe', 'emblem', 'plain']) {
      const band = buildArmband({ ...armbandDefaults, side, style, attachMode: 'bone' });
      assertFiniteGeometry(band, side === 'both' ? 4 : 2);
      const signs = new Set();
      band.traverse(n => { if (n.isMesh && n.userData.sideSign) signs.add(n.userData.sideSign); });
      if (side === 'both') assert.deepEqual([...signs].sort((a, b) => a - b), [-1, 1]);
      else assert.deepEqual([...signs], [side === 'left' ? 1 : -1]);
    }
  }
});

test('modernAccessoryGLB exports valid binary glTF 2.0 assets for modern accessories', () => {
  for (const kind of ['staff-badge', 'armband', 'glasses']) {
    const ab = modernAccessoryGLB(kind);
    const view = new DataView(ab);
    assert.equal(view.getUint32(0, true), 0x46546c67, 'glTF magic');
    assert.equal(view.getUint32(4, true), 2, 'glTF v2');
    const jsonLen = view.getUint32(12, true);
    const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen)));
    assert.ok(doc.meshes.length > 0);
    assert.equal(doc.nodes.filter(n=>n.mesh!==undefined).length,doc.meshes.length);
    if(kind==='glasses')assert.ok(doc.nodes.some(n=>n.name==='Temples'&&n.children.length));
  }
});

test('node-styles gallery exposes 现代配饰 summary card and 工牌/袖章 detail editors', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const preview = createAssetPreview({ records: [], assets: {}, motifs: [], nodes: manifest.entries });
  const gallery = preview.render('assets', 'nodes');
  assert.ok(gallery.includes(`href="${assetHref('node-modern-accessories')}"`));
  assert.match(gallery, /现代配饰/);
  assert.equal(gallery.includes(assetHref('node-staff-badge')), false, 'child stays grouped under 现代配饰');

  const family = preview.render('asset:node-modern-accessories');
  assert.match(family, /<h1>现代配饰<\/h1>/);
  assert.ok(family.includes(`href="${assetHref('node-staff-badge')}"`));
  assert.ok(family.includes(`href="${assetHref('node-armband')}"`));

  assert.ok(!family.includes(assetHref('node-glasses')));
  assert.ok(gallery.includes(assetHref('node-eyewear')));
  assert.ok(preview.render('asset:node-eyewear').includes(assetHref('node-glasses')));
  assert.match(preview.render('asset:node-glasses'), /data-acc="frameShape"/);
  const badgeHtml = preview.render('asset:node-staff-badge');
  assert.match(badgeHtml, /<h1>工牌<\/h1>/);
  assert.match(badgeHtml, /data-acc="lanyardColor"/);
  assert.match(badgeHtml, /data-acc="orientation"/);

  const armbandHtml = preview.render('asset:node-armband');
  assert.match(armbandHtml, /<h1>袖章<\/h1>/);
  assert.match(armbandHtml, /data-acc="armbandColor"/);
  assert.match(armbandHtml, /data-acc="side"/);
  assert.match(armbandHtml, /data-acc="pin"/);
});

test('admin-only wardrobe accessories are stripped for readers and preserved for admins', () => {
  const payload = {
    wardrobe: {
      top: 'lhasa',
      staffBadge: 'on',
      lanyardColor: '#7b2d26',
      armband: 'right', armbandPin: 'off', glasses: 'on', frameShape: 'square', lensOpacity: .3,
      armbandColor: '#264b6e',
      armbandStyle: 'emblem',
    },
  };
  const [, , readerJson] = normalizePreferences(payload, {}, { id: 'u1', role: 'reader' });
  const readerSaved = JSON.parse(readerJson);
  assert.equal(readerSaved.glasses, 'on');
  assert.equal(readerSaved.frameShape, 'square');
  assert.equal(readerSaved.lensOpacity, .3);
  assert.equal(readerSaved.top, 'lhasa');
  for (const key of adminWardrobeKeys) assert.equal(key in readerSaved, false);

  const [, , adminJson] = normalizePreferences(payload, {}, { id: 'u2', role: 'admin' });
  const adminSaved = JSON.parse(adminJson);
  assert.equal(adminSaved.armbandPin, 'off');
  assert.equal(adminSaved.staffBadge, 'on');
  assert.equal(adminSaved.lanyardColor, '#7b2d26');
  assert.equal(adminSaved.armband, 'right');

  const demoted = withProfile({ id: 'u2', role: 'reader' }, {}, { wardrobe: adminJson });
  assert.equal(demoted.wardrobe.top, 'lhasa');
  assert.equal(demoted.wardrobe.staffBadge, undefined);
  assert.equal(demoted.wardrobe.armband, undefined);

  const kept = withProfile({ id: 'u2', role: 'admin' }, {}, { wardrobe: adminJson });
  assert.equal(kept.wardrobe.staffBadge, 'on');
  assert.equal(kept.wardrobe.armband, 'right');
});

test('enlarged staff badge uses W&W Wiki color-blocking and exposes dynamic avatar hook', () => {
  assert.equal(staffBadgeDefaults.lanyardColor, '#3936a5');
  assert.equal(staffBadgeDefaults.holderColor, '#247d72');
  assert.equal(staffBadgeDefaults.cardAccent, '#bb4e59');
  assert.ok(staffBadgeDefaults.strapWidth >= 0.026, 'default lanyard strap widened proportionally to badge');
  const vert = buildStaffBadge({ ...staffBadgeDefaults, orientation: 'vertical', avatarUrl: '/media/sample.jpg' });
  assert.ok(vert.userData.badgeDimensions.cardW >= 0.11);
  assert.ok(vert.userData.badgeDimensions.cardH >= 0.16);
  assert.equal(typeof vert.userData.updateBadgeAvatar, 'function');
  const wideStrap = buildStaffBadge({ ...staffBadgeDefaults, strapWidth: 0.036 });
  assertFiniteGeometry(wideStrap, 5);
  const horiz = buildStaffBadge({ ...staffBadgeDefaults, orientation: 'horizontal' });
  assert.ok(horiz.userData.badgeDimensions.cardW >= 0.16);
  assert.ok(horiz.userData.badgeDimensions.cardH >= 0.11);

  const wardrobeSrc = readFileSync(new URL('../public/library/profile-wardrobe.js', import.meta.url), 'utf8');
  assert.match(wardrobeSrc, /avatarUrl:\s*adminUser\?\.avatar/);
  const pageSrc = readFileSync(new URL('../public/library/modern-accessories-page.js', import.meta.url), 'utf8');
  assert.match(pageSrc, /\/api\/auth\/session/);
  assert.match(pageSrc, /updateBadgeAvatar/);
});

test('both fabric edges are normal to the arm axis, with optional pins', () => {
  for (const attachMode of ['world', 'bone']) {
    const pair = buildArmband({ side: 'both', pin: 'off', attachMode });
    assert.equal(pair.children.length, 2);
    for (const band of pair.children) {
      const pos = band.geometry.attributes.position;
      const rim = row => Array.from({ length: 48 }, (_, j) => new T.Vector3().fromBufferAttribute(pos, row * 49 + j));
      const center = points => points.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(points.length);
      const axis = center(rim(8)).sub(center(rim(0)));
      assert.ok(Math.abs(axis.length() - armbandDefaults.width) < 1e-6);
      assert.ok(axis.normalize().x * band.userData.sideSign < -.15);
      for (const edge of [rim(0), rim(8)]) {
        const c = center(edge);
        for (const p of edge) assert.ok(Math.abs(p.sub(c).dot(axis)) < 1e-6);
      }
    }
  }
  assert.equal(buildArmband({ side: 'both' }).children.filter(n => n.name.startsWith('ArmbandPin')).length, 2);
});

test('glasses have two tinted lenses, bridge, rims and temples across shapes', () => {
  for (const [frameShape] of frameShapes) {
    const glasses = buildGlasses({ frameShape, lensOpacity: .35 });
    if (['monocle','snow'].includes(frameShape)) {
      assertFiniteGeometry(glasses, 4);
      continue;
    }
    assertFiniteGeometry(glasses, 7);
    for (const side of ['L', 'R']) assert.equal(glasses.getObjectByName('GlassesLens' + side).material.opacity, .35);
  }
  const data = modernAccessoryGLB('glasses');
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, new DataView(data).getUint32(12, true))));
  assert.equal(doc.materials.filter(m => m.alphaMode === 'BLEND').length, 2);
});
