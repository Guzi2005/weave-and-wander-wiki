import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {countryFlagEmoji,renderWorldArticle,topologyGeometryPath,validateWorldMapData,worldCountryRoute} from '../public/library/world-map.js';

const readJson=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));

test('MNR country polygons are fully linked to UN M49 and render as SVG paths',async()=>{
  const [topology,data]=await Promise.all([readJson('../public/library/world-map.topo.json'),readJson('../public/library/world-m49.json')]);
  const {countries}=validateWorldMapData(topology,data);
  assert.equal(countries.length,212);
  assert.ok(countries.every(row=>/^\d{3}$/.test(row.m49Code)));
  const china=countries.find(row=>row.m49Codes.includes('156'));
  assert.equal(china.name,'中华人民共和国');
  assert.equal(worldCountryRoute(china),'world-156');
  const geometry=topology.objects['分国设色无底色'].geometries[china.featureIndex];
  assert.match(topologyGeometryPath(topology,geometry),/^M-?\d/);
  assert.match(topologyGeometryPath(topology,geometry),/Z/);
});

test('M49 country article uses official region hierarchy and retains composite map labels',async()=>{
  const data=await readJson('../public/library/world-m49.json');
  const china=renderWorldArticle('world-156',data);
  assert.match(china,/中华人民共和国/);
  assert.doesNotMatch(china,/亚洲/);
  assert.doesNotMatch(china,/东亚/);
  assert.match(china,/156/);
  const palestine=renderWorldArticle('world-275',data);
  assert.match(palestine,/以色列\/巴勒斯坦/);
  assert.match(palestine,/376、275|275、376/);
  assert.equal(renderWorldArticle('region-156',data),null);
});

test('country list flags use regional-indicator emoji and reject invalid codes',()=>{
  assert.equal(countryFlagEmoji('CN'),'🇨🇳');
  assert.equal(countryFlagEmoji('GB'),'🇬🇧');
  assert.equal(countryFlagEmoji(''),'');
  assert.equal(countryFlagEmoji('CHN'),'');
});
