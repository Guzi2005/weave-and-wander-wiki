import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogMuseums} from '../public/library/catalog-museums.js';
import {museumBooks,museumCredit} from '../public/library/museum-credits.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';
import {entryLocationMapHTML} from '../public/library/entry-location-map.js';
import {framingHeight} from '../public/experience/flat-cut/preview.js';

test('新增机构的简介、地图、配图及主办关系可以追溯',()=>{
  const all=withResearchPresets();
  for(const org of catalogMuseums){
    assert.equal(all.filter(r=>r.id===org.id).length,1);
    assert.ok(org.summaryReference.url&&org.sources.includes(org.summaryReference));
    assert.ok(org.coverMask.length>=3&&org.coverAspect>0);
    const src=entryLocationMapHTML(org).match(/src="(\/assets\/research\/locations\/[^"]+)"/)?.[1];
    assert.ok(src,org.title);
    for(const url of [src,org.logo,org.cover])assert.ok(readFileSync(new URL('../public'+url,import.meta.url)).length);
    for(const id of org.relatedResources||[])assert.ok(all.find(r=>r.id===id)?.relatedResources.includes(org.id));
  }
});
test('同一物件保留资料来源和实际收藏方，馆方反向列表不重复',()=>{
  const records=[{id:'WW-FIT-FEZ',title:'菲兹帽',category:'图像',record_type:'object',source:{site_id:'fitnyc'},
    museumObject:{repository:'维多利亚与阿尔伯特博物馆（伦敦）'}}];
  const graph=buildRelations({data:{records,collections:[]},state:{}});
  const item=graph.get('#/asset/WW-FIT-FEZ');
  for(const id of ['fitnyc',museumCredit('Victoria and Albert Museum')]){
    const org=graph.get('#/research/item/'+id);
    assert.equal(item.edges.filter(e=>e.href===org.href).length,1);
    assert.equal(org.edges.filter(e=>e.href===item.href).length,1);
  }
});
test('图录分开记录编者和出版者，不截取相似机构名',()=>{
  const links=museumBooks({id:'WW-BIB-1',notes:'编者：国立歴史民俗博物館\n出版社：人間文化研究機構国立歴史民俗博物館'});
  assert.deepEqual([...links.get('rekihaku')],['编者','出版者']);
  assert.equal(museumCredit('歴史民俗博物館振興会'),undefined);
  assert.equal(museumCredit('British Museum Press'),undefined);
});
test('平裁默认取景容纳工具条和展开的袖口',()=>{
  for(const [w,h] of [[565,694],[940,670],[322,400]]){
    const half=framingHeight(null,[0,0],w,h,95);
    assert.ok(half*w/h>=1.059);
    assert.ok(half*(h-190)/h>1.27);
    const form={H:1.7,span:.68,S:.21,arm:.62};
    assert.ok(framingHeight(form,[90,0],w,h,64)*w/h>1.03);
  }
});
