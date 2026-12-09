import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeModelCatalogRecords } from '../lib/model-catalog.mjs';
import { modelGallery } from '../public/library/recipe-gallery.js';

function readGlbHeaderInfo(relPath) {
  const buf = readFileSync(new URL(`../public/assets/models/${relPath}`, import.meta.url));
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${relPath} 必须为合法 glTF 二进制`);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const meshNodes = gltf.nodes.filter(n => n.mesh !== undefined).map(n => n.name);
  const anims = (gltf.animations || []).map(a => a.name);
  const bones = gltf.skins?.[0]?.joints?.length || 0;
  return { meshNodes, anims, bones };
}

test('拆分后的乌克兰绑带鞋、摩梭织花腰带与摩梭上衣 GLB 均含正确网格、22 骨骼与动作', () => {
  const ukrShoes = readGlbHeaderInfo('ukrainian_shoes_001.glb');
  assert.deepEqual(new Set(ukrShoes.meshNodes), new Set([
    'WhiteSockInstep', 'InstepStrap', 'FlatSole', 'ShoeUpper',
    'WhiteSockInstep2', 'InstepStrap2', 'FlatSole2', 'ShoeUpper2',
  ]));
  assert.equal(ukrShoes.bones, 22);
  assert.ok(ukrShoes.anims.some(n => n.endsWith('idle')) && ukrShoes.anims.some(n => n.endsWith('walk')));

  const mosuoSash = readGlbHeaderInfo('mosuo_sash_001.glb');
  assert.deepEqual(new Set(mosuoSash.meshNodes), new Set([
    'MosuoBroadWaistSash', 'MosuoSashWovenLine0', 'MosuoSashWovenLine1',
    'MosuoSashWovenLine6', 'MosuoSashWovenLine7',
  ]));
  assert.equal(mosuoSash.bones, 22);
  assert.ok(mosuoSash.anims.some(n => n.endsWith('handwork')));

  const mosuoTop = readGlbHeaderInfo('mosuo_top_001.glb');
  assert.ok(!mosuoTop.meshNodes.includes('MosuoBroadWaistSash'), '摩梭上衣拆出腰带后不应再包含腰带网格');
  assert.ok(mosuoTop.meshNodes.includes('MosuoBlouse'));
  assert.equal(mosuoTop.bones, 22);
});

test('normalizeModelCatalogRecords 重命名圆头鞋与乌克兰套装并幂等补充拆分部件', () => {
  const db = {
    records: [
      { id: 'WW-GEN-001', title: '深色鞋履（通用基底）', record_type: 'object', collection_id: null },
      { id: 'WW-UKR-001', title: '乌克兰套装（参考照片适配）', record_type: 'ensemble', collection_id: 'ukrainian_photo_001' },
      { id: 'WW-MOS-001', title: '摩梭人服饰套装', record_type: 'ensemble', collection_id: 'mosuo_photo_001' },
      { id: 'WW-MOS-001-C02', title: '红底多彩花纹上衣', record_type: 'component', parent_id: 'WW-MOS-001', collection_id: 'mosuo_photo_001' },
    ],
  };
  normalizeModelCatalogRecords(db);
  normalizeModelCatalogRecords(db);

  const shoes = db.records.find(r => r.id === 'WW-GEN-001');
  assert.equal(shoes.title, '圆头鞋');
  assert.equal(shoes.collection_id, 'ww_game_basics');

  const ukr = db.records.find(r => r.id === 'WW-UKR-001');
  assert.equal(ukr.title, '乌克兰套装');

  const ukrShoes = db.records.filter(r => r.id === 'WW-UKR-001-C06');
  assert.equal(ukrShoes.length, 1);
  assert.equal(ukrShoes[0].title, '绑带鞋');
  assert.equal(ukrShoes[0].parent_id, 'WW-UKR-001');

  const mosuoSash = db.records.filter(r => r.id === 'WW-MOS-001-C04');
  assert.equal(mosuoSash.length, 1);
  assert.equal(mosuoSash[0].title, '宽幅织花腰带');
  assert.equal(mosuoSash[0].parent_id, 'WW-MOS-001');

  const catalog = JSON.parse(readFileSync(new URL('../public/assets/catalog.json', import.meta.url), 'utf8'));
  assert.equal(catalog.assets['WW-GEN-001'].label, '圆头鞋');
  assert.equal(catalog.assets['WW-UKR-001-C06'].model, 'ukrainian_shoes_001');
  assert.equal(catalog.assets['WW-MOS-001-C04'].model, 'mosuo_sash_001');
});

test('modelGallery 按复刻套装（含原照对照）与游戏基础模型分区呈现，viewer 支持跨模型动画互通', () => {
  const html = modelGallery([
    {
      id: 'WW-UKR-001',
      title: '乌克兰套装',
      cover: '/assets/ukrainian_ensemble-cover.png',
      record: { record_type: 'ensemble', media: [{ path: '/assets/ukrainian-source.jpg', role: 'source' }] },
    },
    {
      id: 'WW-UKR-001-C06',
      title: '绑带鞋',
      cover: '/assets/ukrainian_shoes_001-cover.png',
      record: { record_type: 'component', parent_id: 'WW-UKR-001' },
    },
    {
      id: 'WW-GEN-001',
      title: '圆头鞋',
      cover: '/assets/basic_shoes-cover.png',
      record: { record_type: 'object', collection_id: 'ww_game_basics' },
    },
  ], item => `<a href="#/asset/${item.id}">${item.title}</a>`);

  assert.match(html, /class="ap-model-showcase"/);
  assert.match(html, /class="ap-model-hero-ref"[^>]*>.*ukrainian-source\.jpg/);
  assert.match(html, /游戏基础模型/);
  assert.match(html, /圆头鞋/);
  assert.match(html, /绑带鞋/);

  const viewerSrc = readFileSync(new URL('../public/viewer.js', import.meta.url), 'utf8');
  assert.ok(viewerSrc.includes('loadSharedClips') && viewerSrc.includes('filterClipForModel'));
  assert.ok(viewerSrc.includes('preferredMotionMode'));
});
