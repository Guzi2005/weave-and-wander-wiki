import test from 'node:test';
import assert from 'node:assert/strict';
import {mountSwatches, parseColorSet, swatchThumbnail} from '../public/experience/swatches.js';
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

test('EasyPalette hands off an unsaved draft to the fine editor before saving to the shelf', () => {
  const origin = 'https://wiki.example', frames = [], messages = [], entries = [];
  let onMessage;
  const frame = html => frames.push({html, contentWindow: {postMessage: data => messages.push(data)}});
  const root = {querySelector: () => frames.at(-1)};
  const shelf = {list: () => entries, put: row => {entries.push({...row, id:'test'}); return entries.at(-1);}};
  const asset = '/assets/cloth.png';
  const payload = {schema:'ww-color-set', version:1, colors:['#123456','#ffffff']};
  const deliver = (data, source=frames.at(-1).contentWindow) => onMessage({origin, source, data});
  const oldWindow = globalThis.window, oldLocation = globalThis.location;
  globalThis.window = {addEventListener: (_type, listener) => {onMessage=listener;}};
  globalThis.location = {origin};
  try {
    let confirmName;
    mountSwatches({root, frame, shelf, sourceImage:asset, sourceName:'布样', notice:assert.fail,
      requestName:(_root,_signal,name,save)=>{assert.equal(name,'手工色样');confirmName=save;}});
    assert.match(frames[0].html, /palettemaker\/original\/\?embed=1/);
    deliver({type:'ww-swatches-ready'});
    assert.deepEqual(messages.pop(), {type:'ww-swatches-image', name:'布样', url:asset});
    deliver({type:'ww-swatches-edit', name:'手工色样', sourceImage:asset, payload});
    assert.equal(entries.length, 0);
    assert.match(frames[1].html, /palettemaker\/\?embed=1/);
    deliver({type:'ww-swatches-save', name:'过期消息', payload}, frames[0].contentWindow);
    assert.equal(entries.length, 0);
    deliver({type:'ww-swatches-ready'});
    const loaded = messages.pop();
    assert.equal(loaded.sourceImage, asset);
    assert.deepEqual(loaded.payload.colors, payload.colors);
    deliver({type:'ww-swatches-save', name:loaded.name, sourceImage:null, payload:loaded.payload});
    assert.equal(entries.length,0);
    confirmName('手工色样');
    assert.deepEqual(entries[0].payload, payload);
    mountSwatches({root, frame, shelf, drawing:'test', notice:assert.fail});
    assert.match(frames.at(-1).html, /palettemaker\/\?embed=1/);
    deliver({type:'ww-swatches-ready'});
    assert.equal(messages.pop().name, '手工色样');
  } finally {
    if (oldWindow === undefined) delete globalThis.window; else globalThis.window=oldWindow;
    if (oldLocation === undefined) delete globalThis.location; else globalThis.location=oldLocation;
  }
});
