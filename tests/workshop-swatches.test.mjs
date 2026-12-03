import test from 'node:test';
import assert from 'node:assert/strict';
import {parseColorSet, swatchThumbnail} from '../public/experience/swatches.js';
import {parsePalette} from '../public/experience/skirt-model.js';

test('enumerated colors retain their identity separately from ordered stripe patterns', () => {
  const colors = ['#aabbcc', '#112233'];
  const payload = {schema: 'ww-color-set', version: 1, colors};
  assert.deepEqual(parseColorSet({...payload, colors: ['#AAbbCC', '#112233']}), payload);
  for (const invalid of [[], ['#123'], ['#aabbcc','#AABBCC'], Array(513).fill('#000000')]) {
    assert.throws(() => parseColorSet({...payload, colors: invalid}));
  }
  assert.throws(() => parsePalette(payload));
  assert.match(swatchThumbnail(payload), /fill="#112233"/);
});

test('IrisLoom JSON export retains repeated bands and their relative width', () => {
  const stripes = [
    {color_name: '蓝', hex_code: '#104f82', weight_percent: 55},
    {color_name: '白', hex_code: '#ffffff', weight_percent: 15},
    {color_name: '蓝', hex_code: '#104f82', weight_percent: 30},
  ];
  const parsed = parsePalette({palette_meta: {title: '靛青'}, stripes});
  assert.deepEqual(parsed.stripes, stripes.map(row => ({color: row.hex_code, weight: row.weight_percent})));
});

test('sources round-trip as canonical Wiki image paths with bounded labels', () => {
  const base = {schema: 'ww-color-set', version: 1, colors: ['#000000']};
  const imported = parseColorSet({...base, sourceImage:'/assets/蓝 布.png', sourceName:'蓝'.repeat(120)});
  assert.equal(imported.sourceImage, '/assets/%E8%93%9D%20%E5%B8%83.png');
  assert.equal(imported.sourceName.length, 100);
  assert.deepEqual(parseColorSet(imported), imported);
  for (const sourceImage of ['https://other.example/a.png','/assets/%2e%2e/private.png',null]) {
    assert.deepEqual(parseColorSet({...base, sourceImage, sourceName:'来源'}), base);
  }
});
