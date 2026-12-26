import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {paintCharts} from '../public/library/paint-charts/catalog.js';
import {findPaintCharts} from '../public/library/paint-charts/browser.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import data from './fixtures/library-data.mjs';

const byModel=model=>paintCharts.find(card=>card.model===model);

test('每款画材有唯一标识、厂商出处、产品图与原卡，色号只在本卡内去重',()=>{
  assert.equal(new Set(paintCharts.map(c=>c.id)).size,paintCharts.length);
  for(const card of paintCharts){
    assert.match(card.source,/^https:\/\/(order\.kuretake\.co\.jp|www\.kuretakezig\.us|www\.chinamaries\.com)\//);
    for(const path of [card.product,card.chart]){
      assert.match(path,/^\/library\/paint-charts\/[a-z0-9-]+\.(jpg|png)$/);
      assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path);
    }
    assert.notEqual(card.product,card.chart);
    assert.ok(card.colors.length>0);
    const codes=new Set();
    for(const {code,name} of card.colors){
      assert.ok(name.trim());
      if(code==='')continue;
      assert.match(code,/^\d+$/);
      assert.ok(!codes.has(code),card.model+' '+code);
      codes.add(code);
    }
  }
});

test('吴竹保留原卡顺序、日文读音与英文名，四季套装单独排序',()=>{
  const {colors}=byModel('MC20/48V');
  assert.equal(colors.length,48);
  assert.deepEqual([colors[0],colors.at(-1)].map(c=>[c.code,c.name]),[['10','白'],['72','小豆']]);
  assert.equal(byModel('MC20/12V/NW').colors.at(-1).name,'鉛色');
  for(const term of ['５０３','青竹色','あおたけいろ','COBALT GREEN']){
    const [{card,hits}]=findPaintCharts(term);
    assert.equal(card.model,'MC20/24V/NW');
    assert.deepEqual(hits,[{code:'503',name:'青竹色',reading:'あおたけいろ',english:'COBALT GREEN'}]);
  }
  assert.equal(byModel('MC20GN3/5V').colors[0].code,'781');
  assert.equal(byModel('MC20GN/5V').colors[0].code,'771');
  assert.notEqual(byModel('MC20GN3/5V').source,byModel('MC20GN3/5V').imageSource);
});

test('马利保留未编号色名、同名异号、套装图例和原卡星标',()=>{
  const solid=byModel('Z-4136').colors;
  assert.equal(solid.length,36);
  assert.ok(solid.every(c=>c.code===''));
  assert.equal(solid[7].name,'硃磦');
  const {colors}=byModel('No.64');
  assert.equal(colors.length,37);
  assert.equal(colors[30].code,'684');
  assert.deepEqual(colors.at(-1),{code:'132',name:'Gold',mark:'Z-6032'});
  assert.deepEqual(findPaintCharts('phthalo blue').map(r=>r.hits[0].code),['451','450','451']);
  assert.equal(byModel('Z-2024').colors[4].mark,'★★★★');
  assert.equal(findPaintCharts('不存在的色名').length,0);
});

test('民族色直达指定原卡，保留审阅入口、光谱与书架，未知型号回到默认卡',()=>{
  const preview=createAssetPreview(data);
  const show=id=>preview.render('assets','colors',new URLSearchParams({paint:id}));
  for(const {id,chart,product,colors} of paintCharts){
    const html=show(id);
    assert.match(html,new RegExp('data-ai-section="ethnic-colors:paint-'+id+'">\\s*<h2'));
    assert.ok(html.includes('src="'+chart+'"')&&html.includes('src="'+product+'"'));
    assert.ok(html.includes('href="#/asset/color-spectrum"')&&html.includes('color-shelves'));
    assert.ok(colors.every(c=>html.includes(c.name)));
  }
  assert.equal(show('missing'),show(paintCharts[0].id));
});
