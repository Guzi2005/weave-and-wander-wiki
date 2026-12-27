import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import data from './fixtures/library-data.mjs';
import {addSamplerRecords} from '../lib/mek-samplers.mjs';
import {patternModelsHref,textileSamplesHref,imageLibraryHref,stampsHref,dollsHref} from '../public/library/image-navigation.js';
import {imageLibrary} from '../public/library/image-library.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import {mek} from '../public/library/mek-berlin.js';

const db={records:[]};
addSamplerRecords(db);
const gallery=href=>imageLibrary(db,new URLSearchParams(href.split('?')[1])).html;
const home=gallery(textileSamplesHref);

test('柏林织补样布按实物入库，保留入藏编号、对象编号及已有的人工校订',()=>{
  assert.equal(db.records.length,14);
  assert.equal(new Set(db.records.map(r=>r.museumObject.accession)).size,14);
  const saved={id:db.records[0].id,title:'校订题名',revision:2};
  const other={records:[saved]};
  addSamplerRecords(other);addSamplerRecords(other);
  assert.equal(other.records.length,14);
  assert.equal(other.records[0],saved);
  for(const row of db.records){
    assert.equal(row.record_type,'object');
    assert.equal(row.source.site_id,mek.id);
    assert.equal(row.source.url,'https://search.smb.museum/object/obj-'+row.museumObject.objectId);
  }
  assert.equal(db.records.find(r=>r.id==='WW-MEK-540067').date_text,undefined);
  assert.equal(db.records.find(r=>r.id==='WW-MEK-540043').place,undefined);
});

test('织补样布只在绣织样本分栏，整页翻面保留对应藏品，每件只列一次',()=>{
  for(const href of [imageLibraryHref,stampsHref,dollsHref,patternModelsHref,textileSamplesHref]){
    const page=gallery(href);
    assert.doesNotMatch(page,/href="[^"]*topic=samplers"|>母花<\/a>/);
    assert.ok(page.includes('href="'+textileSamplesHref+'"'));
  }
  assert.doesNotMatch(gallery(patternModelsHref),/WW-MEK-/);
  assert.ok(!gallery(imageLibraryHref).includes('/mek-berlin/samplers/'));
  assert.equal(home.match(/class="sampler-piece"/g).length,9);
  assert.equal(home.match(/>馆方看图 ↗<\/a>/g).length,5);
  const back=gallery(textileSamplesHref+'&side=back');
  for(const r of db.records){
    const href='#/asset/'+r.id;
    assert.equal(home.split(href).length,2);
    if(r.media.length){
      assert.ok(home.includes('src="'+r.media[0].path+'"'));
      assert.ok(back.includes('href="'+href+'?media='+encodeURIComponent(r.media[1].path)+'"'));
    }else assert.ok(back.includes(r.source.url));
  }
});

test('图像逐幅对应馆方原件，未标明开放许可的藏品只提供原站入口',async()=>{
  const preview=createAssetPreview({...data,...db});
  const paths=new Set();
  for(const r of db.records){
    const page=preview.render('asset:'+r.id);
    assert.ok(page.includes('data-ai-section="'+r.id+':description"><h2>'));
    assert.ok(page.includes(r.museumObject.accession)&&page.includes(textileSamplesHref.replaceAll('&','&amp;')));
    assert.doesNotMatch(page,/母花|data-asset-metadata/);
    if(!r.media.length){
      assert.ok(page.includes('在馆方图录查看样布'));
      assert.doesNotMatch(page,/CC BY-SA|ap-main-image/);
      continue;
    }
    assert.match(page,/Christian Krug/);
    assert.match(page,/creativecommons.org\/licenses\/by-sa\/4.0/);
    assert.deepEqual(r.media.slice(0,2).map(m=>m.label),['正面','背面']);
    for(const m of r.media){
      const {width,height}=await sharp('public'+m.path).metadata();
      assert.deepEqual([width,height],[m.width,m.height]);
      assert.ok(m.originalUrl.includes('/'+m.path.split('/').pop().split('.')[0]+'.'));
      const selected=preview.render('asset:'+r.id,'all',new URLSearchParams({media:m.path}));
      assert.ok(selected.includes('href="'+m.originalUrl+'"'));
      paths.add(m.path);
    }
  }
  assert.equal(paths.size,34);
});

test('绣织样本专题、藏品与收藏机构在图谱中双向可达',()=>{
  const graph=buildRelations({data:structuredClone(db)});
  assert.ok(mek.relatedLinks.some(l=>l.href===textileSamplesHref+'&kind=darning'));
  assert.equal(graph.get(textileSamplesHref).edges.length,14);
  for(const r of db.records){
    const href='#/asset/'+r.id;
    for(const target of [textileSamplesHref,'#/research/item/'+mek.id]){
      assert.ok(graph.get(href).edges.some(edge=>edge.href===target));
      assert.ok(graph.get(target).edges.some(edge=>edge.href===href));
    }
  }
});
