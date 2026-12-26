import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {paintCharts} from '../public/library/paint-charts/catalog.js';
import {esc} from '../public/library/region-entry-cards.js';
import {findPaintCharts} from '../public/library/paint-charts/browser.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import data from './fixtures/library-data.mjs';

const byModel=model=>paintCharts.find(card=>card.model===model);

test('每款材料有唯一标识、厂商出处、产品和原卡或线样，米珠按货号区分同号色',()=>{
  assert.equal(new Set(paintCharts.map(c=>c.id)).size,paintCharts.length);
  for(const card of paintCharts){
    assert.match(card.source,/^https:\/\/(order\.kuretake\.co\.jp|www\.kuretakezig\.us|www\.chinamaries\.com|www\.preciosa-ornela\.com|www\.dmc\.com)\//);
    for(const path of card.brand==='DMC'?[card.product]:[card.product,card.chart]){
      assert.match(path,/^\/library\/paint-charts\/[a-z0-9-]+\.(jpg|png)$/);
      assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path);
    }
    assert.notEqual(card.product,card.chart);
    assert.ok(card.colors.length>0);
    const codes=new Set();
    for(const {code,name,finish,art} of card.colors){
      if(art){
        assert.match(art,/^3[13]1 [123]9 001$/);
        assert.ok(finish.trim());
      }else assert.ok(name.trim());
      if(code==='')continue;
      assert.match(code,card.brand==='PRECIOSA'?/^[0-9A-Z]{5}$/:card.brand==='DMC'?/^(\d+|B5200|BLANC|ECRU)$/:/^\d+$/);
      const key=[art,code].join(':');
      assert.ok(!codes.has(key),card.model+' '+code);
      codes.add(key);
    }
  }
});

test('马利六张原卡和 PRECIOSA 压制珠卡保留 PNG 透明通道',()=>{
  const cards=paintCharts.filter(c=>c.brand==='马利'||c.id==='pressed-2444');
  assert.equal(cards.length,7);
  for(const card of cards)assert.equal(readFileSync(new URL('../public'+card.chart,import.meta.url))[25],6);
});

test('PRECIOSA 依原卡保留五位色号、字母、货号和工艺，压制珠另有逐色原名',()=>{
  const cards=findPaintCharts('捷克珠').map(r=>r.card);
  assert.deepEqual(cards.map(c=>c.colors.length),[142,137,147,121,36]);
  for(const [i,card] of cards.slice(0,4).entries()){
    assert.ok(card.imageSource.endsWith('Rocailles-Sample-Cards_web.pdf#page='+(i+2)));
    const positions=card.colors.map(c=>c.sample);
    assert.equal(new Set(positions.map(String)).size,positions.length);
    assert.ok(positions.every(([x,y])=>x>=0&&x+154<=1241&&y>=10&&y+10<=1759));
  }
  assert.deepEqual(findPaintCharts('09351')[0].hits.map(c=>[c.art,c.finish]),[
    ['331 19 001','Coraline Solgel'],['331 39 001','Coraline Solgel - Matt']
  ]);
  assert.equal(findPaintCharts('３８２ｐｉ')[0].hits[0].code,'382PI');
  assert.equal(findPaintCharts('33139001').length,4);
  assert.equal(findPaintCharts('00030')[0].hits[0].name,'Crystal');
  assert.equal(findPaintCharts('10050')[0].hits.length,2);
  assert.equal(findPaintCharts("Marie's").length,6);
});

test('DMC 法文色系、色名、线号和原线样一一对应，缺样不补造',()=>{
  const card=byModel('117MC-E');
  assert.equal(card.colors.length,500);
  assert.equal(new Set(card.colors.map(c=>c.group)).size,12);
  assert.deepEqual(card.colors.filter(c=>!c.swatch).map(c=>c.code),['3685']);
  for(const c of card.colors.filter(c=>c.swatch)){
    assert.equal(c.swatch,'/library/paint-charts/dmc/'+c.code+'.jpg');
    assert.ok(existsSync(new URL('../public'+c.swatch,import.meta.url)));
  }
  assert.equal(findPaintCharts('117MC-E_01')[0].hits[0].name,'Etain pur');
  assert.equal(findPaintCharts('mouline special')[0].card,card);
  assert.equal(findPaintCharts('lumiere blanche nacree')[0].hits[0].code,'B5200');
  assert.equal(findPaintCharts('310')[0].hits[0].name,'Noir');
  assert.equal(findPaintCharts('Ronce')[0].hits[0].code,'3685');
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
  for(const {id,chart,product,colors,workshop} of paintCharts){
    const html=show(id);
    assert.match(html,new RegExp('data-ai-section="ethnic-colors:paint-'+id+'">\\s*<h2'));
    assert.ok(html.includes('src="'+product+'"'));
    if(chart)assert.ok(html.includes('src="'+chart+'"'));
    else assert.ok(colors.every(c=>html.includes(c.swatch||'暂无原图')));
    if(workshop)assert.ok(html.includes('href="'+workshop[1]+'"'));
    assert.ok(html.includes('href="#/asset/color-spectrum"')&&html.includes('color-shelves'));
    assert.ok(colors.every(c=>html.includes(esc(c.name||c.finish))&&html.includes(c.code)));
  }
  assert.equal(show('missing'),show(paintCharts[0].id));
});
