import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import data from './fixtures/library-data.mjs';
import { addBrooklynMuseumRecords } from '../lib/brooklyn-museum.mjs';
import { withResearchPresets } from '../public/library/research-presets.js';
import { imageLibrary, recordImages } from '../public/library/image-library.js';
import { createAssetPreview } from '../public/library/asset-preview.js';

test('布鲁克林博物馆机构预设不写死单件馆藏文字且天际线与字标资源齐备', () => {
  const resources = withResearchPresets([]);
  const museum = resources.find(r => r.id === 'brooklyn-museum');
  assert.ok(museum, 'brooklyn-museum preset exists');
  assert.equal(museum.kind, 'institutions');
  assert.equal(museum.institutionType, '博物馆');
  assert.equal(museum.buildingSticker, true);
  assert.equal(museum.regionId, 'world-840');
  assert.ok(Array.isArray(museum.nodeRefs) && museum.nodeRefs.includes('#/region/world-840'));
  assert.equal(museum.relatedLinks, undefined);
  assert.ok(museum.sections.every(s => !/12\.446|珠串编辑器/.test(s.text)), 'no hardcoded exhibit prose in museum preset');
  assert.ok(statSync(new URL('../public' + museum.cover, import.meta.url)).size > 0);
  assert.ok(statSync(new URL('../public' + museum.backdropLogo, import.meta.url)).size > 0);
  assert.ok(statSync(new URL('../public/assets/research/brooklyn-museum/brooklyn-museum-wordmark.svg', import.meta.url)).size > 0);
  for (const s of museum.sources) {
    assert.ok(!s.url.includes('brownstoner.com/architecture/building-of-the-246/'));
    assert.match(s.url, /^https:\/\//);
  }
});

test('串绳玻璃珠（12.446）动态关联机构与珠串节点样式且支持图库筛选', () => {
  const db = { records: [{ id: 'WW-LOCAL', title: '本地记录' }] };
  addBrooklynMuseumRecords(db);
  const before = structuredClone(db);
  addBrooklynMuseumRecords(db);
  assert.deepEqual(db, before);

  const obj = db.records.find(r => r.id === 'WW-BKM-12-446');
  assert.ok(obj);
  assert.equal(obj.category, '图像');
  assert.equal(obj.source.site_id, 'brooklyn-museum');
  assert.equal(obj.source.country, '日本');
  assert.equal(obj.source.regionHref, '#/region/world-392');
  assert.equal(statSync(new URL('../public' + obj.media[0].path, import.meta.url)).size > 0, true);

  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const all = { ...data, records: db.records, nodes: manifest.entries };
  const rows = recordImages(db.records).filter(r => r.source === 'brooklyn-museum');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].href, '#/asset/WW-BKM-12-446');

  const gallery = imageLibrary(all, new URLSearchParams({ source: 'brooklyn-museum' })).html;
  assert.match(gallery, /href="#\/asset\/WW-BKM-12-446"/);
  assert.match(gallery, /串绳玻璃珠/);

  const detail = createAssetPreview(all).render('asset:WW-BKM-12-446');
  assert.match(detail, /人文机构/);
  assert.match(detail, /布鲁克林博物馆/);
  assert.match(detail, /data-ai-section="WW-BKM-12-446:description"/);
  assert.match(detail, /关联节点样式/);
  assert.match(detail, /href="#\/asset\/node-ainu-necklace"/);
  assert.match(detail, /href="#\/asset\/node-ainu-bracelet"/);
  assert.match(detail, /On ceremonial occasions, some of which are still celebrated in Ainu communities/);
  const intro = '布鲁克林博物馆（Brooklyn Museum）亚洲艺术部藏阿伊努玻璃珠串，入藏编号 12.446。';
  assert.equal(detail.split(intro).length - 1, 1);
});
