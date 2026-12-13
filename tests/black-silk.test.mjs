import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {blackSilkRecords} from '../lib/black-silk.mjs';
import {blackSilkPlate,selectedKamonVariant} from '../public/library/black-silk.js';

const root=new URL('../public/',import.meta.url);
const json=async name=>JSON.parse(await readFile(new URL('library/'+name,root),'utf8'));
test('京の黒染屋纹族沿用原站编号、图序与国家关联，樱纹保留既有条目',async()=>{
  const [catalog,plates,patterns]=await Promise.all(['black-silk-catalog.json','black-silk-plates.json','patterns.json'].map(json));
  const records=blackSilkRecords(catalog,plates,patterns);
  const families=new Map(records.filter(row=>row.blackSilk).map(row=>[row.blackSilk.slug,row]));
  assert.equal(families.size,catalog.length);
  for(const group of catalog){
    const row=families.get(group.slug);
    assert.equal(row.source.url,group.url);
    assert.equal(row.source.regionHref,'#/region/world-392');
    assert.deepEqual(row.blackSilk.variants.map(([number,name])=>[number,name]),group.variants.map(v=>[v.number,v.name]));
    for(const url of [plates[group.slug].image,plates[group.slug].cover])await access(new URL(url.slice(1),root));
  }
  assert.equal(families.get('crest-cherry-blossom').id,'WW-PAT-JP-SAKURA-00');
  const muko=records.find(row=>row.id==='WW-PAT-JP-SAKURA-14');
  assert.equal(muko.blackSilkNumber,'2011');
  assert.ok(muko.citations.some(ref=>ref.author?.includes('赏录园')));
  const cherry=families.get('crest-cherry-blossom');
  const index=cherry.blackSilk.variants.findIndex(([number])=>number===muko.blackSilkNumber);
  const params=new URLSearchParams({no:muko.blackSilkNumber,slot:String(index+1)});
  const alias={id:'images-'+muko.id,title:muko.title,record:muko};
  const grid=blackSilkPlate(cherry,new URLSearchParams(),[alias]);
  assert.match(grid,/向山樱/);
  assert.ok(grid.includes('?no=2011&slot='+(index+1)));
  assert.doesNotMatch(grid,/>2011</);
  assert.equal(selectedKamonVariant(cherry.blackSilk,params)[0],'2011');
  const detail=blackSilkPlate(cherry,params);
  assert.match(detail,/kamon-single/);
  assert.doesNotMatch(detail,/<a |返回整组图版|原站图像|2011/);
  params.set('no','0000');
  assert.equal(selectedKamonVariant(cherry.blackSilk,params),null);
});

test('飞书家纹单项覆盖全部纹系，复用已有樱纹并区分同系重号',async()=>{
  const {kamonChildren}=await import('../tools/kamon-children.mjs');
  const {patternCode}=await import('../public/library/pattern-code.js');
  const records=blackSilkRecords(...await Promise.all(['black-silk-catalog.json','black-silk-plates.json','patterns.json'].map(json)));
  const parents=records.filter(x=>x.blackSilk).map(x=>({编号:patternCode(x.id),record_id:x.id}));
  const children=kamonChildren(records,parents,'/');
  assert.equal(children.length,4533);
  assert.equal(new Set(children.map(x=>x.编号)).size,children.length);
  assert.equal(new Set(children.map(x=>x.父记录[0].id)).size,180);
  assert.equal(children.filter(x=>x.父记录[0].id==='WW-PAT-JP-SAKURA-00').length,53);
  const families=new Map(records.map(r=>[r.id,r]));
  for(const x of children){
    const r=families.get(x.父记录[0].id);
    const params=new URLSearchParams(x.Wiki链接.split('?')[1]);
    assert.equal(selectedKamonVariant(r.blackSilk,params)[1],x.纹样名);
  }
});
