import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CATEGORIES, STATUSES} from '../lib/store.mjs';

const root = new URL('../public/library/', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const json = async path => JSON.parse(await read(path));
const rows = await json('metadata/examples.json');
const handbook = await read('metadata/handbook.html');
const byKey = new Map(rows.map(row => [row.key, row]));
const keys = objects => new Set(objects.flatMap(Object.keys));

test('规范章节、示例小节和互引目标可稳定定位', () => {
  assert.equal(byKey.size,rows.length);
  const sections = [...handbook.matchAll(/<section id="([^"]+)" data-ai-section="([^"]+)">\s*<h2>/g)];
  assert.equal(sections.length, handbook.match(/<section\b/g).length);
  const ids = sections.map(([,id,key]) => { assert.ok(id && key.startsWith('metadata-guide:')); return key; });
  for (const row of rows) {
    assert.match(row.key,/^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(row.title && row.template && row.sections.length && row.links.length);
    for (const part of row.sections) {
      assert.ok(part.key && part.text && part.heading);
      ids.push('metadata-example-' + row.key + ':' + part.key);
    }
    for (const target of row.links) assert.ok(byKey.has(target),row.key + ' → ' + target);
  }
  assert.equal(new Set(ids).size,ids.length);
  for (const value of [...CATEGORIES,...STATUSES]) assert.ok(handbook.includes(value),value);
});

test('正式书目、地图、技艺名录及穿搭配方的字段在相应示例中具备取值位置', async () => {
  const [books,world,international,national,ethnic,provinces,outfit] = await Promise.all([
    'research/book-bibliography.json','world-m49.json','ich/catalog.json','ich/china-catalog.json',
    'research/ethnic-a.json','research/provinces.json','../assets/models/lhasa-recipe.json'
  ].map(json));
  const covers = (sample, real) => {
    for (const key of keys(real)) assert.ok(Object.hasOwn(sample,key),'示例缺字段 ' + key);
  };
  covers(byKey.get('book').supplement,Object.values(books));
  covers(byKey.get('country').supplement,world.countries);
  covers(byKey.get('international').data,international.entries);
  covers(byKey.get('national').data,national.entries);
  covers(byKey.get('heritage-country').data,international.countries);
  covers(byKey.get('concept').data,international.concepts);
  covers(byKey.get('community').data,ethnic);
  covers(byKey.get('province').supplement,provinces);
  covers(byKey.get('outfit-recipe').data,[outfit]);
  covers(byKey.get('outfit-recipe').data.outfits[0],outfit.outfits);
});

test('公开档案、来源与媒体的导出字段均可在虚构档案中找到', async () => {
  const build = await read('../../build-public.mjs');
  const projection = build.split('const publicRecords = sourceRecords.map(r => ({')[1].split('const publicQuestions')[0];
  const records = rows.map(row => row.data).filter(data => data.record_type);
  const fields = keys(records), sources = keys(records.map(row => row.source || {}));
  for (const [,name] of projection.matchAll(/\br\.(\w+)/g)) assert.ok(fields.has(name),'档案字段 ' + name);
  for (const [,name] of projection.matchAll(/r\.source\?\.(\w+)/g)) assert.ok(sources.has(name),'来源字段 ' + name);
  const media = keys(records.flatMap(row => row.media || []));
  for (const [,name] of projection.matchAll(/\bm\.(\w+)/g)) assert.ok(media.has(name),'媒体字段 ' + name);
  const recordIds = new Set(records.map(row => row.id));
  for (const row of records) {
    for (const ref of [row.parent_id,row.region_parent_id,row.source?.record_id,...row.related_ids||[],
      ...row.illustration_ids||[],...row.local_entry_ids||[]].filter(Boolean)) assert.ok(recordIds.has(ref),ref);
  }
  assert.equal(byKey.get('unidentified').data.source.license,null);
});

test('示例插画的来源标记、文件与正文引用一致', async () => {
  const byId = new Map(rows.filter(row => row.data.id).map(row => [row.data.id,row]));
  for (const row of rows) {
    for (const id of row.illustrations || row.data.illustration_ids || []) {
      const media = byId.get(id)?.data.media;
      assert.ok(media?.length,row.key + ' 引用的图版没有媒体');
      for (const item of media) {
        assert.equal(item.role,'generated_concept');
        assert.match(item.label,/虚构示例 · AI 生成插画/);
        assert.match(item.path,/^\/assets\/research\/metadata-examples\/[a-z-]+\.webp$/);
        const bytes = await readFile(new URL('..' + item.path,root));
        assert.equal(bytes.toString('ascii',8,12),'WEBP');
        assert.ok(item.width > 0 && item.height > 0);
      }
    }
  }
});
