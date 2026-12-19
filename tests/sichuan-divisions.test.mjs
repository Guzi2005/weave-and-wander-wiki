import {archiveDate} from '../public/library/archive-date.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sichuanChildren,fitDivisionProjection,localityMapHref,renderSichuanDivision,sichuanProvinceMap} from '../public/library/sichuan-divisions.js';
import {localityEntries} from '../public/library/liangshan-regions.js';
import {geometryPath} from '../public/library/region-map.js';

test('四川两地县界覆盖全域，服饰地区连接到当代行政单位',async()=>{
  assert.equal(localityMapHref('峨边'),'#/region/511132');
  assert.equal(localityMapHref('马边'),'#/region/511133');
  assert.equal(localityMapHref('会理'),'#/region/513402');
  for (const {id,name} of localityEntries) {
    const href = localityMapHref(name);
    assert.ok(href,name);
    assert.ok(renderSichuanDivision(href.slice(9)).includes('#/ethnic/'+id),name);
  }
  assert.deepEqual(sichuanChildren('510000').map(d=>d.id).sort(),['511100','513400']);
  assert.doesNotMatch(sichuanProvinceMap('510000'),/sc-division-links/);
  assert.match(sichuanProvinceMap('510000'),/2021-06-04/);
  assert.equal(sichuanProvinceMap('530000'),'');
  for (const [parent,count] of [['510000',21],['513400',17],['511100',11]]) {
    const url = new URL('../public/library/sichuan/'+parent+'.geo.json',import.meta.url);
    const {features} = JSON.parse(await readFile(url,'utf8'));
    assert.equal(features.length,count);
    assert.equal(new Set(features.map(f=>f.properties.adcode)).size,count);
    const project=fitDivisionProjection(features);
    for (const {properties,geometry} of features) {
      const [x,y]=project(properties.label);
      assert.ok(x>0&&x<480&&y>0&&y<360,properties.name);
      const path=geometryPath(geometry,project);
      assert.match(path,/^M[0-9.]+,[0-9.]+ L/);
      assert.ok(!path.includes('NaN'));
      if(parent!=='510000') assert.ok(renderSichuanDivision(properties.adcode).includes(properties.name));
    }
    const north=project([102,30]), south=project([102,29]), east=project([103,30]);
    assert.ok(north[1]<south[1] && east[0]>north[0]);
  }
});

test('档案日期统一补零，保留精度和无法确定的日期',()=>{
  for(const raw of ['2021 年 6 月 4 日','2021/6/4','2021-06-04T22:00:00Z'])assert.equal(archiveDate(raw),'2021-06-04');
  for(const raw of ['2021','2021-06','2021-02-29','年代不详'])assert.equal(archiveDate(raw),raw);
});
