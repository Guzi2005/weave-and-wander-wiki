import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {syliankaResources} from '../public/library/sylianka-resources.js';
import {addSyliankaRecords} from '../lib/sylianka.mjs';

test('登记系统、收藏机构和藏品分别著录封面、简介与出处',()=>{
  const site=syliankaResources.find(r=>r.kind==='websites');
  const museum=syliankaResources.find(r=>r.kind==='institutions');
  assert.deepEqual(site.siteImages.map(i=>i.src),[site.logo,site.cover]);
  assert.match(site.cover,/\/home\.webp$/);
  assert.equal(site.summarySourceUrl,site.url+'about');
  assert.equal(site.coordinates,undefined);
  assert.match(museum.cover,/-skyline\.webp$/);
  for(const entry of [site,museum]){
    assert.doesNotMatch(entry.summary,/西良卡|137538/);
    assert.ok(entry.sources.every(s=>!s.url.includes('137538')));
    assert.ok(readFileSync(new URL('../public'+entry.cover,import.meta.url)).length);
  }
  const db={records:[]};
  addSyliankaRecords(db);
  const [object]=db.records;
  assert.match(object.source.url,/sylyanka-137538$/);
  assert.match(object.media[0].path,/\/137538\.jpg$/);
  assert.equal(object.source.website_id,site.id);
  assert.equal(object.source.site_id,museum.id);
  assert.deepEqual(object.source.coordinates,museum.coordinates);
});
