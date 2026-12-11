import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createAssetPreview} from '../public/library/asset-preview.js';
import colors from '../public/library/color-spectrum/colors.json' with {type:'json'};
import data from './fixtures/library-data.mjs';

test('颜色目录从群青原图进入 IrisVista 国色光谱，返回同一页签',()=>{
  const preview=createAssetPreview(data);
  const gallery=preview.render('assets','colors');
  assert.match(gallery,/href="#\/asset\/color-spectrum"/);
  assert.match(gallery,/src="\/library\/color-spectrum\/qunqing.png"/);
  const cover=readFileSync(new URL('../public/library/color-spectrum/qunqing.png',import.meta.url));
  assert.equal(createHash('sha256').update(cover).digest('hex'),'e96a942afa63ff157123db1de62a897fba3e55d9fa186dec64c63800f9e01e50');
  const page=preview.render('asset:color-spectrum');
  assert.match(page,/class="iv-spectrum"/);
  assert.match(page,/href="#\/assets\?type=colors"/);
  assert.equal(preview.render('assets','colors'),gallery);
});

test('保留原始国色顺序、同名异色及封面群青',()=>{
  assert.equal(colors.length,901);
  assert.ok(colors.every(c=>c.name&&/^#[0-9a-f]{6}$/i.test(c.hex)));
  assert.deepEqual(colors.filter(c=>c.name==='群青').map(c=>c.hex),['#4C8DAE','#1772B4']);
  assert.deepEqual(colors[674],{name:'群青',hex:'#1772B4'});
});
