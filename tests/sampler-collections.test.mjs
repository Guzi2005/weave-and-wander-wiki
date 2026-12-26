import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {addSamplerRecords} from '../lib/samplers.mjs';
import {samplersHref} from '../public/library/image-navigation.js';
import {imageLibrary} from '../public/library/image-library.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import data from './fixtures/library-data.mjs';

const db={records:[]};
addSamplerRecords(db);
const {records}=db;
const nmp=records.filter(r=>r.source.site_id==='nmp-taiwan');
const gallery=query=>imageLibrary(db,new URLSearchParams('type=images&topic=samplers'+query)).html;
const lookup=id=>records.find(row=>row.id===id);

test('母花按馆藏号收录，分片和局部归入原件，保留本地校订',()=>{
  assert.equal(records.length,48);
  assert.equal(new Set(records.map(r=>r.museumObject.accession)).size,48);
  assert.equal(nmp.length,20);
  assert.equal(nmp.flatMap(r=>r.media).length,96);
  const saved={id:nmp[0].id,title:'校订',revision:7};
  const target={records:[saved]};
  addSamplerRecords(target);
  addSamplerRecords(target);
  assert.equal(target.records.length,48);
  assert.equal(target.records[0],saved);
  for(const r of nmp){
    assert.ok(!r.museumObject.maker&&!r.date_text&&!r.place);
    assert.equal(r.source.license,'CC BY-NC');
    assert.equal(r.media[0].label,'正面');
    assert.equal(r.media[1].label,'背面');
    if(r.museumObject.acquisitionPlace.includes('推测'))assert.equal(r.source.regionHref,'#/region/520000');
  }
  assert.equal(nmp.filter(r=>r.source.regionHref==='#/region/522630').length,14);
  assert.equal(nmp.flatMap(r=>r.citations).length,15);
  assert.equal(lookup('WW-NMP-20070800031').media[7].label,'C 片 · 背面');
  assert.equal(lookup('WW-MET-228077').museumObject.maker,'Treijntje van der Kamp');
});

test('两类样布分开筛选，翻面保留筛选，单图不误标背面',()=>{
  const all=gallery(''),miao=gallery('&group=miao'),back=gallery('&group=miao&side=back');
  const european=gallery('&group=darning&side=back');
  assert.ok(all.includes('data-ai-section="samplers:shidong"><h2>'));
  assert.match(miao,/老母花/);
  assert.ok(miao.includes(samplersHref+'&group=miao&side=back'));
  assert.match(european,/DP363100.jpg/);
  assert.equal(european.match(/仅全貌/g).length,9);
  assert.equal(miao.match(/馆方看图 ↗/g).length,3);
  assert.equal(back.match(/仅全貌/g).length,1);
  for(const r of records){
    const path='#/asset/'+r.id;
    assert.equal(all.split(path).length,2,r.id);
    const isMiao=r.collection_id==='miao-samplers';
    assert.equal(miao.includes(path),isMiao);
    assert.equal(european.includes(path),!isMiao);
    if(r.media[1])assert.ok((isMiao?back:european).includes(path+'?media='+encodeURIComponent(r.media[1].path)));
  }
});

test('逐图核对像素、原图、许可，分件链接在正文可读',async()=>{
  const preview=createAssetPreview({...data,...db});
  const paths=new Set();
  for(const r of records.filter(r=>r.collection_id!=='mek-samplers')){
    const page=preview.render('asset:'+r.id);
    assert.ok(page.includes('data-ai-section="'+r.id+':description"><h2>'));
    assert.ok(page.includes(r.museumObject.accession),r.id);
    if(!r.media.length){
      assert.equal(r.source.site_id,'fju-chinese-costume-culture-center');
      assert.doesNotMatch(page,/ap-main-image|CC BY/);
      continue;
    }
    assert.ok(page.includes(r.source.license));
    if(r.citations?.length){
      assert.ok(page.includes('data-ai-section="'+r.id+':references"'));
      for(const c of r.citations)assert.ok(page.includes(c.url.replaceAll('&','&amp;')),r.id);
    }
    for(const m of r.media){
      const {width,height}=await sharp('public'+m.path).metadata();
      assert.deepEqual([width,height],[m.width,m.height]);
      const html=preview.render('asset:'+r.id,'all',new URLSearchParams({media:m.path}));
      assert.ok(html.includes('href="'+m.originalUrl.replaceAll('&','&amp;')+'"'),m.path);
      paths.add(m.path);
    }
  }
  assert.equal(paths.size,108);
});

test('母花图谱回链至专题、馆藏和台江县',()=>{
  const graph=buildRelations({data:structuredClone(db)});
  const links=(a,b)=>graph.get(a).edges.some(edge=>edge.href===b);
  for(const r of records){
    const entry='#/asset/'+r.id;
    const refs=[samplersHref];
    if(r.source.site_id)refs.push('#/research/item/'+r.source.site_id);
    if(r.source.regionHref)refs.push(r.source.regionHref);
    for(const target of refs)assert.ok(links(entry,target)&&links(target,entry),r.id+' '+target);
  }
});
