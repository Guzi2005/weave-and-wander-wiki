import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lithuaniaEntryLayer,renderLithuaniaFeatures,renderLithuaniaMap} from '../public/library/lithuania-map.js';

const readFeatures=async file=>JSON.parse(await readFile(new URL('../public/library/'+file,import.meta.url),'utf8')).features;
const ethnic=await readFeatures('lithuania-ethnography.geo.json');
const counties=await readFeatures('lithuania-counties.geo.json');

function containsRing(ring,x,y){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[i],[bx,by]=ring[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}
function covering(features,x,y){
  return features.filter(f=>{
    const g=f.geometry,polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;
    return polygons.some(([shell,...holes])=>containsRing(shell,x,y)&&!holes.some(r=>containsRing(r,x,y)));
  });
}

test('立陶宛两类区划分别链接到五个民族志区域与十个行政县，当前地区只高亮一次',()=>{
  for(const [layer,features,count] of [['ethnic',ethnic,5],['county',counties,10]]){
    const ids=features.map(f=>f.properties.id).filter(Boolean);
    assert.equal(new Set(ids).size,count);
    const html=renderLithuaniaFeatures(features,layer);
    for(const id of ids){
      assert.equal(lithuaniaEntryLayer(id),layer);
      assert.equal(html.split('href="#/asset/'+id+'"').length-1,2);
      const sidebar=renderLithuaniaFeatures(features,layer,id);
      assert.equal(sidebar.split('aria-current="page"').length-1,1);
      assert.ok(sidebar.includes('href="#/region/world-440'+(layer==='county'?'?layer=counties':'')+'"'));
    }
  }
  assert.equal(lithuaniaEntryLayer('WW-4DC-LT-VYZOS'),'');
  assert.ok(renderLithuaniaMap().includes('aria-pressed="true" data-lt-layer="ethnic"'));
});

test('官方民族志图保留库尔斯沙嘴、小立陶宛大陆及两处城市留白',()=>{
  for(const [name,x,y] of [['特尔希艾',22.247,55.981],['乌田纳',25.598,55.497],['阿利图斯',24.045,54.397],['马里扬泊列',23.353,54.557],['希卢泰',21.483,55.343],['尼达',21.004,55.303],['考纳斯',23.897,54.897],['维尔纽斯',25.284,54.689]]){
    const expected={'特尔希艾':'ZEMAITIJA','乌田纳':'AUKSTAITIJA','阿利图斯':'DZUKIJA','马里扬泊列':'SUVALKIJA','希卢泰':'MINOR','尼达':'MINOR','考纳斯':'','维尔纽斯':''}[name];
    const areas=covering(ethnic,x,y);
    assert.ok(areas.length,name);
    assert.equal(areas.at(-1).properties.id,expected?'WW-4DC-LT-'+expected:'',name);
  }
  assert.equal(covering(counties,23.897,54.897).at(-1).properties.id,'WW-LT-COUNTY-KU');
  assert.equal(covering(counties,25.284,54.689).at(-1).properties.id,'WW-LT-COUNTY-VL');
});
