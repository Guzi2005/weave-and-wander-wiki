import {domesticDirectory} from '../public/library/area-techniques.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fitDivisionProjection,guizhouChildren,guizhouDivision,guizhouProvinceMap,guizhouTown,renderGuizhouDivision,townsIn} from '../public/library/guizhou-divisions.js';
import {geometryPath} from '../public/library/region-map.js';

test('贵州三级区划覆盖省与黔南州，甲茶镇挂在平塘县下',async()=>{
  assert.equal(guizhouChildren('520000').length,9);
  assert.equal(guizhouChildren('522700').length,12);
  assert.equal(guizhouChildren('522727').length,0);
  assert.equal(guizhouDivision('522700').name,'黔南布依族苗族自治州');
  assert.equal(guizhouDivision('522727').name,'平塘县');
  assert.equal(guizhouDivision('520000').parent,undefined);
  assert.doesNotMatch(guizhouProvinceMap('520000'),/sc-division-links/);
  assert.match(guizhouProvinceMap('520000'),/2021-06-04/);
  assert.ok(domesticDirectory('520000',{provinceMap:new Map()},[]).includes('#/region/522700'));
  assert.equal(guizhouProvinceMap('530000'),'');
  const towns=townsIn('522727');
  assert.equal(towns.length,1);
  assert.equal(towns[0].id,'522727106');
  assert.equal(guizhouTown('522727106').name,'甲茶镇');
  assert.equal(guizhouTown('522727106').villages.length,13);
});

test('贵州区划页渲染上级链、下辖链接与乡镇入口',()=>{
  const prefecture=renderGuizhouDivision('522700');
  assert.ok(prefecture.includes('黔南布依族苗族自治州'));
  assert.ok(prefecture.includes('#/region/520000'));
  assert.ok(domesticDirectory('522700',{provinceMap:new Map()},[]).includes('#/region/522727'));
  const county=renderGuizhouDivision('522727');
  assert.ok(county.includes('平塘县'));
  assert.ok(county.includes('#/region/522700'));
  assert.ok(county.includes('#/region/522727106'));
  const town=renderGuizhouDivision('522727106');
  assert.ok(town.includes('甲茶镇'));
  assert.ok(town.includes('522727106000'));
  assert.ok(town.includes('摆河村'));
  assert.ok(town.includes('#/region/522727'));
  assert.equal(renderGuizhouDivision('530000'),null);
  assert.equal(renderGuizhouDivision('520000'),null);
});

test('贵州边界数据可投影，甲茶镇落点落在黔南州图内',async()=>{
  for(const [parent,count] of [['520000',9],['522700',12]]){
    const url=new URL('../public/library/guizhou/'+parent+'.geo.json',import.meta.url);
    const {features}=JSON.parse(await readFile(url,'utf8'));
    assert.equal(features.length,count);
    assert.equal(new Set(features.map(f=>String(f.properties.adcode))).size,count);
    const project=fitDivisionProjection(features);
    for(const {properties,geometry} of features){
      const [x,y]=project(properties.centroid||properties.center);
      assert.ok(x>0&&x<480&&y>0&&y<360,properties.name);
      const path=geometryPath(geometry,project);
      assert.match(path,/^M[0-9.]+,[0-9.]+ L/);
      assert.ok(!path.includes('NaN'));
      if(parent!=='520000')assert.ok(renderGuizhouDivision(String(properties.adcode)).includes(properties.name));
    }
  }
  const {features}=JSON.parse(await readFile(new URL('../public/library/guizhou/522700.geo.json',import.meta.url),'utf8'));
  const project=fitDivisionProjection(features);
  const [x,y]=project(guizhouTown('522727106').coordinates);
  assert.ok(x>0&&x<480&&y>0&&y<360);
});
