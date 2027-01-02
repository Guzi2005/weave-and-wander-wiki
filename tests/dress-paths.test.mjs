import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogDolls} from '../lib/doll-catalogs.mjs';
import {neprajzDolls} from '../lib/neprajz-dolls.mjs';
import {dressPaths,dressMaps,dollBookmarks} from '../public/library/dress-paths.js';
import {dollKind} from '../public/library/doll-directory.js';
import {filterDolls} from '../public/library/doll-filters.js';
import {renderWorldArticle} from '../public/library/world-map.js';
const records=[...catalogDolls(),...neprajzDolls()];
const tags=r=>dollBookmarks(r,dollKind(r),String);
const labels=r=>Array.from(tags(r).matchAll(/>([^<>]+)<\/a>/g),m=>m[1]);
test('波兰第九期的城镇标签、侧栏定位点与地域反查共用入口',()=>{
  const r=records.find(r=>r.id==='WW-CAT-SET-PSL-009');
  assert.deepEqual(labels(r),['图像','波兰','西里西亚省','别尔斯科县','维拉莫维采市镇','维拉莫维采','民族服饰','女装','人偶','随刊赠品']);
  assert.equal(tags(r).match(/ap-bookmark-chain/g).length,2);
  const [place]=dressMaps(r);
  assert.equal(place.locator,'PL-2402093');
  assert.deepEqual(place.point,[19.15237,49.91701]);
  assert.equal(place.href,'#/region/world-616-place-wilamowice');
  assert.ok(tags(r).includes(place.href));
  const html=renderWorldArticle(place.href.slice(9),null,records);
  assert.ok(html.includes('Wilamowice')&&html.includes('#/asset/'+r.id));
});
test('人偶标题去重，服饰地域只进入地域条目，随刊赠品保留旧地址',()=>{
  let issues=0;
  for(const r of records){
    const names=labels(r);
    assert.equal(new Set(names).size,names.length,r.id);
    for(const p of dressPaths(r).flat())assert.ok(p.href.startsWith('#/region/'),r.id);
    if(r.museumObject.type==='随刊人偶'){
      assert.deepEqual(names.slice(-2),['人偶','随刊赠品'],r.id);
      issues++;
    }
  }
  assert.equal(issues,156);
  for(const tag of ['随刊人偶','随刊赠品'])
    assert.equal(filterDolls(new URLSearchParams({tag}),records,[],dollKind).visible.length,issues);
});
