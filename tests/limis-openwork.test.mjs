import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLemVest} from '../lib/lem-vest.mjs';
import {addLimisOpenwork} from '../lib/limis-openwork.mjs';
import {buildRelations} from '../public/library/relations.js';
import {lemOrigin} from '../public/library/lem-origins.js';
import {limisDetails} from '../public/library/limis.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const db={records:[]};
for(let i=0;i<2;i++){addLemVest(db);addLimisOpenwork(db)}
const [vest,skirt,apron,shirt,towel,curtain]=db.records;
const file=path=>readFileSync(new URL('../public'+path,import.meta.url));
test('7241 四件互查，衬衫保留家庭织造存疑和两个年代字段，标注衬衫试作',()=>{
  assert.equal(db.records.length,6);
  const members=[apron,vest,skirt,shirt];
  for(const [i,item] of members.entries()){
    assert.equal(item.museumObject.limis.primaryAccountingNo,'LEM LEM 54572/'+(i+1));
    assert.equal(item.museumObject.accession,'LEM AD 7241/'+(i+1));
    assert.match(item.museumObject.limis.publicityInformation,/Jonkaitytei-Banionienei/);
    for(const peer of members)if(peer!==item){
      assert.equal(item.related_ids.filter(id=>id===peer.id).length,1);
      assert.ok(limisDetails(item,String).includes('#/asset/'+peer.id));
    }
  }
  assert.equal(shirt.museumObject.modelStatus,'三维试作，待审');
  assert.ok(!shirt.tagIds.includes('feature-home-weaving'));
  assert.match(limisDetails(shirt,String),/Namų audimas \(\?\)/);
  assert.match(shirt.museumObject.dimensions,/53 cm.*64 cm.*38.5 cm.*53 cm/);
  const manual={records:[{id:'manual',museumObject:{accession:shirt.museumObject.accession},title:'手工著录'}]};
  addLemVest(manual);
  assert.equal(manual.records.length,4);
  assert.equal(manual.records[0].title,'手工著录');
  assert.ok(manual.records[1].related_ids.includes('manual'));
});
test('三件藏品四幅原图的编号、尺寸、许可和局部对位，剪纸不标钩针',async()=>{
  for(const [item,objectId,count,views] of [[shirt,1266188678,2,9],[towel,1171414544,1,7],[curtain,1071780159,1,8]]){
    const {limis:v,detailViews,metadataPath}=item.museumObject;
    assert.equal(v.id,objectId);
    assert.deepEqual(v,JSON.parse(file(metadataPath)));
    if(item===shirt)assert.equal(catalog.assets[item.id].model,'lem_ad_7241_4');
    else assert.equal(catalog.assets[item.id],undefined);
    assert.equal(item.media.length,count);
    assert.equal(detailViews.length,views);
    assert.equal(limisDetails(item,String).match(/data-lem-detail=/g).length,views);
    for(const [i,media] of item.media.entries()){
      const {width,height}=await sharp(file(media.path)).metadata(),source=v.digitalObjectDataList[i];
      assert.equal(width+'x'+height,source.media.highestQualityImage.resolution);
      assert.equal(item.source.license,source.licence.abbreviation+' 4.0');
      assert.ok(media.originalUrl.endsWith('/'+source.media.highestQualityImage.id+'/false'));
      assert.ok(detailViews.some(view=>view.objectId===source.id));
    }
    for(const key of item.tagIds.filter(t=>t.startsWith('feature-')||t.startsWith('object-'))){
      const tag=LIBRARY_TAGS.find(t=>t.id===key);assert.ok(tag,key);
      if(tag.parentId)assert.ok(item.tagIds.includes(tag.parentId)||tag.parentId.startsWith('object-kind-'),key);
    }
  }
  assert.equal(curtain.source.license,'CC BY 4.0');
  assert.ok(!curtain.tagIds.includes('feature-lace'));
  assert.ok(towel.tagIds.includes('feature-crochet-lace'));
  assert.equal(curtain.museumObject.makerRole,'作者');
  assert.equal(curtain.museumObject.placeRole,'创作地');
});
test('LIMIS、两家馆、国家和地区反向关联，区分同名村与民族志区',()=>{
  const graph=buildRelations({data:structuredClone(db)});
  for(const item of [shirt,towel,curtain]){
    const origin=lemOrigin(item.id),page='#/asset/'+item.id;
    const repo=item===curtain?'national-museum-of-lithuania':'lem-lithuania';
    for(const href of ['#/research/item/'+repo,'#/research/item/limis','#/region/world-440',origin.href,origin.ethnic?.href].filter(Boolean)){
      assert.ok(graph.get(page).edges.some(e=>e.href===href),href);
      assert.ok(graph.get(href).edges.some(e=>e.href===page),href);
    }
  }
  assert.equal(lemOrigin(shirt.id).point,null);
  assert.match(lemOrigin(towel.id).point.href,/11312061/);
  assert.match(lemOrigin(curtain.id).point.href,/11307001/);
});
