import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  fabricCatalog,
  qipaoPresets,
  aoqunPresets,
  qipaoDefaults,
  aoqunDefaults,
  buildQipao,
  buildAoqun,
  updateGarmentPhysics,
  garmentPatternGLB,
} from '../public/library/garment-patterns-model.js';
import { createAssetPreview, assetHref } from '../public/library/asset-preview.js';

function assertFiniteUVGeometry(group, requiredNames) {
  const seen = new Set();
  group.traverse(node => {
    if (node.name) seen.add(node.name);
    if (!node.isMesh) return;
    const pos = node.geometry.getAttribute('position');
    const uv = node.geometry.getAttribute('uv');
    assert.ok(pos && pos.count > 0, `${node.name} has positions`);
    assert.ok(uv && uv.count === pos.count, `${node.name} has matching UVs`);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(
        Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
        `${node.name} finite vertex`,
      );
    }
  });
  for (const name of requiredNames) {
    assert.ok(seen.has(name), `missing mesh/group ${name}`);
  }
}

test('buildQipao & buildAoqun render finite UV meshes across all curated colorway schemes', () => {
  for (const preset of qipaoPresets) {
    const qipao = buildQipao({ ...qipaoDefaults, ...preset });
    assertFiniteUVGeometry(qipao, ['QipaoBody', 'QipaoCollar', 'QipaoSleeveL', 'QipaoSleeveR', 'QipaoFrogButtons']);
    assert.equal(updateGarmentPhysics(qipao, 0.016, 0.14), true);
  }
  for (const preset of aoqunPresets) {
    const aoqun = buildAoqun({ ...aoqunDefaults, ...preset });
    assertFiniteUVGeometry(aoqun, [
      'AoqunTop',
      'AoqunCollar',
      'AoqunSleeveL',
      'AoqunSleeveR',
      'AoqunSleeveLiningL',
      'AoqunSleeveLiningR',
      'AoqunSkirt',
      'AoqunFrogButtons',
    ]);
    assert.equal(updateGarmentPhysics(aoqun, 0.016, 0.14), true);
  }
});

test('all 7 procedural silk/jacquard fabric textures exist and valid GLBs export for qipao and aoqun', () => {
  for (const entry of Object.values(fabricCatalog)) {
    if (!entry.url) continue;
    const fileUrl = new URL('../public' + entry.url, import.meta.url);
    assert.ok(existsSync(fileUrl), `missing fabric swatch ${entry.url}`);
  }
  for (const kind of ['qipao', 'aoqun']) {
    const ab = garmentPatternGLB(kind);
    const view = new DataView(ab);
    assert.equal(view.getUint32(0, true), 0x46546c67, 'glTF magic');
    assert.equal(view.getUint32(4, true), 2, 'glTF v2');
    const jsonLen = view.getUint32(12, true);
    const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen)));
    assert.ok(doc.meshes.length >= 6);
    assert.ok(doc.meshes.some(m => m.primitives?.[0]?.attributes?.TEXCOORD_0 !== undefined), 'TEXCOORD_0 preserved');
  }
});

test('node-styles exposes 服装版型 summary card and editable Qipao/Aoqun pattern pages', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const preview = createAssetPreview({ records: [], assets: {}, motifs: [], nodes: manifest.entries });
  const gallery = preview.render('assets', 'nodes');
  assert.ok(gallery.includes(`href="${assetHref('node-garment-patterns')}"`));
  assert.match(gallery, /服装版型/);
  assert.equal(gallery.includes(assetHref('node-qipao')), false, 'child grouped under 服装版型');

  const family = preview.render('asset:node-garment-patterns');
  assert.match(family, /<h1>服装版型<\/h1>/);
  assert.ok(family.includes(`href="${assetHref('node-qipao')}"`));
  assert.ok(family.includes(`href="${assetHref('node-aoqun')}"`));

  const qipaoHtml = preview.render('asset:node-qipao');
  assert.match(qipaoHtml, /<h1>旗袍<\/h1>/);
  assert.match(qipaoHtml, /data-gp-preset="crimson-floral"/);
  for(const key of ['ball-broken','ball-pointed']){
    assert.ok(qipaoHtml.includes('data-gp-cloth="'+key+'"'));
    assert.ok(qipaoPresets.some(p=>p.fabric===key&&p.useOriginalFabric));
    assert.ok(fabricCatalog[key].pattern.startsWith('WW-PAT-CN-JIANGNAN-'));
  }
  assert.match(qipaoHtml, /data-gp="fabric"/);

  const aoqunHtml = preview.render('asset:node-aoqun');
  assert.match(aoqunHtml, /<h1>民国袄裙<\/h1>/);
  assert.match(aoqunHtml, /data-gp-preset="apricot-black"/);
  assert.match(aoqunHtml, /data-gp-preset="royal-black"/);
  assert.match(aoqunHtml, /data-gp="topFabric"/);
  assert.match(aoqunHtml, /data-gp="skirtFabric"/);
});

test('qipao and aoqun collars form a curved Yuanbao collar (front center dips smoothly below sides)', () => {
  for (const [label, garment, groupName] of [
    ['qipao', buildQipao(qipaoDefaults), 'QipaoCollar'],
    ['aoqun', buildAoqun(aoqunDefaults), 'AoqunCollar'],
  ]) {
    const collarGroup = garment.getObjectByName(groupName);
    const shell = collarGroup?.getObjectByName('CollarShell');
    assert.ok(shell, `${label} CollarShell exists`);
    const pos = shell.geometry.getAttribute('position');
    let frontMaxY = -Infinity;
    let sideMaxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (z > 0.07 && Math.abs(x) < 0.028) frontMaxY = Math.max(frontMaxY, y);
      if (Math.abs(x) > 0.08) sideMaxY = Math.max(sideMaxY, y);
    }
    assert.ok(Number.isFinite(frontMaxY) && Number.isFinite(sideMaxY), `${label} collar vertices sampled`);
    assert.ok(
      sideMaxY - frontMaxY >= 0.025,
      `${label} Yuanbao collar front (${frontMaxY.toFixed(4)}) should curve below side height (${sideMaxY.toFixed(4)})`,
    );
  }
});
