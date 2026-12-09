import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizePreferences } from '../cloud/accounts.mjs';
import { PROFILE_NODE_CATALOG } from '../public/library/profile-wardrobe-nodes.js';

test('个人主页形象换装完整覆盖全站节点样式（含百褶裙与贝片额带）', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const mappedIds = new Set(PROFILE_NODE_CATALOG.map(entry => entry.id));
  for (const node of manifest.entries) {
    assert.ok(mappedIds.has(node.id), `node-style ${node.id} 必须接入个人主页形象换装`);
  }
  assert.ok(mappedIds.has('pleated-skirt'), '百褶裙必须接入个人主页形象换装');
});

test('云端账号规范化保留全部个人主页节点换装字段', () => {
  const inputWardrobe = {
    braidStyle: 'double-yak',
    hat: 'yi-adu-hat',
    hatColor: '#33303c',
    headband: 'shell-forehead-band',
    headbandColor: '#f5efe3',
    headbandAccent: '#9e3c2c',
    jewelry: 'necklace',
    necklacePreset: 'ainu',
    necklaceLength: 1.02,
    bracelet: 'ainu-bracelet',
    pendant: 'deang-aigala',
    pendantPreset: 'santai-classic',
    top: 'qipao',
    bottom: 'pleated',
    garmentPreset: 'crimson-floral',
    pleatedPreset: 'plum',
    legWarmers: 'striped',
    legWarmerColor: '#24232b',
    umbrella: 'yi-yellow',
    umbrellaColor: '#e5b847',
    umbrellaOpen: 0.85,
  };
  const [, , rawWardrobe] = normalizePreferences({ wardrobe: inputWardrobe }, {}, { role: 'user' });
  const saved = JSON.parse(rawWardrobe);
  for (const [k, v] of Object.entries(inputWardrobe)) {
    assert.equal(saved[k], v, `wardrobe key ${k} 应原样持久化`);
  }
});
