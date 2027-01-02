import test from 'node:test';
import assert from 'node:assert/strict';
import {placeTags} from '../public/library/place-tags.js';
import {regionById,regionByName,regionTrail,regionLocator} from '../public/library/region-bookmarks.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';
import {renderWorldArticle} from '../public/library/world-map.js';
import {neprajzDolls} from '../lib/neprajz-dolls.mjs';
import {dollPictureKey} from '../public/library/doll-pictures.js';
import {museumPhoto} from '../cloud/museum-photo.mjs';
import world from '../public/library/world-m49.json' with {type:'json'};
test('全站地域词表只进入地域条目，欧洲各分区能返回上级及国家',()=>{
  for(const p of placeTags.filter(t=>t.id!=='places')){
    const route=regionById(p.id).href;
    assert.ok(route.startsWith('#/region/'),p.id);
    if(route.includes('world-tag-')){
      assert.match(route,/^#\/region\/world-tag-[a-z0-9-]+$/);
      assert.ok(renderWorldArticle(route.slice(9),world).includes('<h1>'),p.id);
    }
  }
  for(const label of ['东欧','西欧','北欧','南欧']){
    const group=regionByName(label);
    assert.deepEqual(regionTrail(group).map(p=>p.label),['欧洲',label]);
    const html=renderWorldArticle(group.href.slice(9),world,neprajzDolls());
    assert.ok(html.includes('#/region/world-continent-150'));
    assert.ok(html.includes('国家与地区'));
  }
});
test('嘉兴聚焦浙江市界，原刊历史地区嵌在服饰国家内',()=>{
  const trail=regionTrail(regionByName('嘉兴'));
  assert.deepEqual(trail.map(p=>p.label),['中国','浙江省','嘉兴市']);
  assert.deepEqual(bookmarkChains(trail.map(p=>p.href)),[[0,1,2]]);
  assert.deepEqual(regionLocator(trail.at(-1).href),{id:'330400',country:'156'});
  assert.deepEqual(bookmarkChains(['#/region/world-804','tag:people','#/region/world-804-place-hdm-scl-ni9']),[[0,2]]);
});
test('合并款按原馆对象绑定编辑，只接收在选目录的馆图编号',async()=>{
  const r=neprajzDolls().find(r=>r.id==='WW-NM-101085815');
  assert.deepEqual(r.media.map(m=>dollPictureKey(r,m)),['museum-photo:101085815','museum-photo:101085816']);
  for(const input of ['101085824','https://example.org/','../101085815'])
    assert.equal((await museumPhoto(input)).status,404);
});
