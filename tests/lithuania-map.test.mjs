import {recordHref} from '../public/library/geography.js';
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
      assert.equal(html.split('href="'+recordHref(id)+'"').length-1,2);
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
});

test('十个县治的经纬度各自只落入对应的行政县',()=>{
  const seats=[
    ['AL',24.045,54.397],['KU',23.897,54.897],['KL',21.144,55.704],
    ['MR',23.353,54.557],['PN',24.354,55.734],['SA',23.314,55.934],
    ['TA',22.286,55.252],['TE',22.247,55.981],['UT',25.604,55.498],['VL',25.284,54.689]
  ];
  for(const [id,x,y] of seats)assert.deepEqual(covering(counties,x,y).map(f=>f.properties.id),['WW-LT-COUNTY-'+id]);
});

test('两市灰区避开 EKGT 指明的三处区域公园',()=>{
  for(const [x,y] of [[25.328,54.778],[25.3565,54.6853],[24.031,54.8876]]){
    const overlays=covering(ethnic,x,y).filter(row=>!row.properties.id);
    assert.equal(overlays.length,1);
    assert.equal(overlays[0].properties.protected,true);
  }
});

test('LEM 展品按产地定位，重名、区划不符或存疑时不标村镇点',async()=>{
  const {lemOrigin}=await import('../public/library/lem-origins.js');
  const {lemExhibition}=await import('../public/library/lem-exhibition.js');
  const unpinned=[];
  for(const {recordId} of lemExhibition.exhibits){
    const {area,layer,point,place}=lemOrigin(recordId);
    assert.equal(lithuaniaEntryLayer(recordId),layer);
    assert.doesNotMatch(place,/·/);
    const html=renderLithuaniaFeatures(layer==='county'?counties:ethnic,layer,recordId);
    assert.equal(html.split('aria-current="page"').length-1,1);
    assert.doesNotMatch(html,/立陶宛\s*·/);
    if(point){
      assert.deepEqual(covering(counties,point.lng,point.lat).map(f=>f.properties.id),[area]);
      assert.ok(html.includes(point.href)&&html.includes(point.updated));
    }else{
      unpinned.push(recordId.split('-').at(-1));
      assert.doesNotMatch(html,/查看产地地名资料/);
      if(layer==='ethnic')assert.match(html,/Dzūkija（存疑）/);
    }
  }
  assert.deepEqual(unpinned.sort(),['1138','1246','1392']);
});
