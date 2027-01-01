import test from 'node:test';
import assert from 'node:assert/strict';
import {addMiaoSamplerRecords} from '../lib/miao-samplers.mjs';
import {okinawaDolls} from '../lib/okinawa-dolls.mjs';
import {referenceUrl} from '../public/library/web-reference.js';
import {imageInfo} from '../public/library/image-attribution.js';

test('全屏著录跟随当前正背面和馆藏号，原图直链留在侧栏，分开图像与文字许可',()=>{
  const db={records:[]};
  addMiaoSamplerRecords(db);
  const record=db.records.find(r=>r.id==='WW-NMP-20070800018');
  for(const [i,view] of ['正面','背面'].entries()){
    const entry=record.media[i];
    const html=imageInfo({record,entry});
    assert.ok(html.includes('<strong>'+record.title+'</strong>'));
    assert.ok(html.includes('data-primary-tag>'+view+'</span>'));
    assert.ok(html.includes('20070800018'));
    assert.ok(html.includes('苗族 · 采集地 '+record.museumObject.acquisitionPlace));
    assert.ok(!html.includes(entry.originalUrl.replaceAll('&','&amp;')));
    assert.ok(html.includes(record.source.url.replaceAll('&','&amp;')));
    assert.ok(!html.includes(record.media[1-i].originalUrl.replaceAll('&','&amp;')));
    assert.match(html,/國立臺灣史前文化博物館.*by-nc\/3.0\/tw\/.*>CC BY-NC<.*馆藏描述.*by\/3.0\/tw\/.*>CC BY</);
  }
});

test('图版使用自己的题名和署名，逐图许可优先，完整图注另行显示',()=>{
  const record={title:'图版题名',source:{site:'原站',license:'CC BY 4.0'},
    museumObject:{credit:'捐赠来源',photographer:'默认署名'}};
  const entry={title:'图版题名',label:'这是一条完整的原图注。',license:'CC BY-NC-ND 4.0',credit:'A & B'};
  const html=imageInfo({record,entry,title:'上级条目',caption:entry.label});
  assert.match(html,/<strong>图版题名<\/strong>.*ap-image-description">这是一条完整的原图注。<\/div>/);
  assert.match(html,/A &amp; B.*creativecommons.org\/licenses\/by-nc-nd\/4.0\/.*>CC BY-NC-ND 4.0</);
  assert.doesNotMatch(html,/上级条目|默认署名|捐赠来源|CC BY 4.0/);
});

test('保留来源给出的改作说明，未知许可不补写，题名和外链安全转义',()=>{
  const record={title:'<img onerror="bad">',source:{url:'javascript:bad()',site:'图集'},
    citations:[{title:'CC0 1.0 · 本站缩小并转为 WebP',url:'https://creativecommons.org/publicdomain/zero/1.0/'}]};
  const entry={originalUrl:'data:text/html,x',description:'照片 & 说明'};
  const html=imageInfo({record,entry});
  assert.match(html,/&lt;img onerror=&quot;bad&quot;&gt;.*照片 &amp; 说明.*图集/);
  assert.doesNotMatch(html,/href=|<img|CC0|Public Domain/);
  assert.match(imageInfo({record,entry:{...entry,license:'CC0 1.0'}}),/>CC0 1.0 · 本站缩小并转为 WebP</);
});

test('商品图只链接原帖中的商品标题，原图保留给侧栏操作',()=>{
  const record=okinawaDolls().find(r=>r.id==='WW-CAT-OKI-SK-3259');
  const entry=record.media[0],sourceHref=referenceUrl(record.source);
  assert.equal(decodeURIComponent(sourceHref),'https://mochishiba.skj.jp/goods/cf-3259.html#:~:text=(エイサーおかか)');
  assert.match(entry.originalUrl,/4544815049923\.jpg$/);
  const info=imageInfo({record,entry,sourceHref});
  assert.ok(info.includes(sourceHref));
  assert.match(info,/忠犬もちしば ↗/);
  assert.doesNotMatch(info,/原图|\.jpg/);
});
