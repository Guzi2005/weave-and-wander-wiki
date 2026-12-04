import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import data from './fixtures/library-data.mjs';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {recordImages,imageLibrary,heritageImages,imageTag} from '../public/library/image-library.js';
import {seedUploadTrees} from '../public/library/contribution-trees.js';
import {createAssetItems,createAssetPreview} from '../public/library/asset-preview.js';
const read=name=>JSON.parse(readFileSync(new URL('../public/'+name,import.meta.url)));

test('五国图像逐张入库，由图像标签检索并直接打开选中原图',()=>{
  const db={records:[]};addFourDCultureRecords(db);
  const all={...data,records:db.records};
  const rows=recordImages(db.records).filter(row=>row.source==='fourdculture');
  assert.equal(rows.length,83);
  assert.equal(new Set(rows.map(row=>row.cover)).size,83);
  const tagged=seedUploadTrees([],all).find(row=>row.id===imageTag);
  for(const record of db.records)assert.equal(tagged.recordIds.includes(record.id),record.media.length>0);
  const gallery=imageLibrary(all,new URLSearchParams({source:'fourdculture'})).html;
  assert.equal((gallery.match(/class="ap-card ap-kind-images"/g)||[]).length,48);
  const next=imageLibrary(all,new URLSearchParams({source:'fourdculture',page:'2'})).html;
  assert.equal((next.match(/class="ap-card ap-kind-images"/g)||[]).length,35);
  const images=new Map(db.records.filter(r=>r.category==='图像').map(r=>[r.media[0].path,r]));
  for(const row of rows){
    const record=images.get(row.cover);
    assert.equal(row.href,'#/asset/'+record.id);
    assert.equal(row.title,record.title);
  }
  const group=db.records.find(r=>r.media.length>1);
  const second=group.media[1],row=rows.find(item=>item.cover===second.path);
  const [route,query]=row.href.split('?');
  const detail=createAssetPreview(all).render(route.replace('#/asset/','asset:'),'all',new URLSearchParams(query));
  assert.ok(detail.includes('class="ap-main-image"><img src="'+second.path+'"'));
  assert.ok(detail.includes('href="'+second.originalUrl+'"'));
  assert.ok(detail.includes('href="#/assets?type=images">图像</a>'));
  assert.ok(!detail.includes('class="ap-thumbnails"'));
  const oldDetail=createAssetPreview(all).render('asset:'+group.id,'all',new URLSearchParams({media:second.path}));
  assert.ok(oldDetail.includes('data-illustration="'+route.split('/').pop()+'" data-selected-illustration'));
  assert.equal(oldDetail.split('src="'+second.path+'"').length-1,1);
  assert.ok(oldDetail.includes('<a href="'+route+'" aria-label="'+row.title+'"><img'));
});

test('服装与地区正文嵌入有明确依据的图版，木底鞋另引博物馆实物照片',()=>{
  const db={records:[]};addFourDCultureRecords(db);
  const byId=new Map(db.records.map(record=>[record.id,record]));
  const preview=createAssetPreview({...data,records:db.records});
  const garments=db.records.filter(r=>r.id.startsWith('WW-4DC-LT-') && ['服装','头饰','饰品','鞋履'].includes(r.category));
  assert.equal(garments.length,17);
  for(const garment of garments){
    const html=preview.render('asset:'+garment.id);
    assert.ok(garment.illustration_ids.length);
    for(const id of garment.illustration_ids){
      const plate=byId.get(id);
      assert.ok(plate.related_ids.includes(garment.id));
      assert.ok(html.includes('data-illustration="'+id+'"'));
      assert.ok(html.includes('src="'+plate.media[0].path+'"'));
      assert.ok(html.replace(/<\/?span\b[^>]*>/g,'').includes('href="#/asset/'+id+'">'+plate.title+'</a>'));
    }
    assert.equal((html.match(/class="ap-lightbox"/g)||[]).length,1);
  }
  const skirt=byId.get('WW-4DC-LT-SKIRT');
  assert.deepEqual(skirt.illustration_ids.map(id=>id.slice(-2)),['02','03','04']);
  const clog=byId.get('WW-4DC-LT-MEDPADZIAI');
  assert.deepEqual(clog.illustration_ids,['WW-LIMIS-ZM-E-1819']);
  assert.notEqual(byId.get(clog.illustration_ids[0]).source.site_id,'fourdculture');
  const region=preview.render('asset:WW-4DC-LT-AUKSTAITIJA');
  assert.equal((region.match(/data-illustration="/g)||[]).length,18);
  const group=byId.get('WW-4DC-BG-SUKMAN');
  const groupHtml=preview.render('asset:'+group.id);
  assert.ok(groupHtml.includes('data-illustration="WW-4DC-BG-FIG-11-12"'));
  assert.ok(groupHtml.includes('data-illustration="WW-4DC-BG-FIG-03"'));
  assert.ok(!byId.get('WW-4DC-DE-SORBIAN-DRESS').illustration_ids.includes('WW-4DC-DE-FIG-05'));
  delete skirt.illustration_ids;skirt.related_ids.push('personal');
  addFourDCultureRecords(db);
  assert.equal(skirt.illustration_ids.length,3);
  assert.ok(skirt.related_ids.includes('personal'));
});

test('四国条目中的每幅配图恰好出现一次，图片本身指向独立图版',()=>{
  const db={records:[]};addFourDCultureRecords(db);
  const preview=createAssetPreview({...data,records:[...data.records,...db.records]});
  const byId=new Map(db.records.map(r=>[r.id,r]));
  for(const topic of db.records.filter(r=>/^WW-4DC-(BG|DE|GR|PT)-/.test(r.id) && r.category!=='图像')){
    const html=preview.render('asset:'+topic.id);
    for(const id of topic.illustration_ids){
      const file=byId.get(id).media[0].path;
      assert.equal(html.split('src="'+file+'"').length-1,1,topic.id+' → '+id);
      assert.ok(html.includes('href="#/asset/'+id+'" aria-label=') && html.includes('data-illustration="'+id+'"'));
    }
  }
  for(const record of [byId.get('WW-4DC-LT-FIG-17'),...data.records.filter(r=>r.media?.length)]){
    assert.doesNotMatch(preview.render('asset:'+record.id),/data-color-editor|#\/experience\/(swatches|palette)\?source=/);
  }
});

test('馆刊内页、模型参考图和用户图可查，书封与生成模型图保留原入口',()=>{
  const book={id:'b',title:'书名',_bookFormatIds:['book-format-craft'],media:[
    {path:'/cover.png',role:'source',label:'书名封面'},{path:'/plate.png',role:'source',label:'图版'}]};
  const model={id:'m',title:'服装',media:[{path:'/photo.png',role:'source'},{path:'/game.png',role:'generated_concept'},
    {path:'/audio.mp3',role:'source'},{path:'/file.woff2',role:'source'},{path:'/note.docx',role:'source'},
    {path:'/fake.jpg',role:'source',type:'audio/mpeg'},
    {path:'blob:temporary',role:'source'}],_files:[{id:'file:upload-1',path:'blob:temporary',type:'image/png'}]};
  const rows=recordImages([book,model]);
  const assetsOnly={...data,records:[]};
  const models=imageLibrary(assetsOnly,new URLSearchParams({source:'records'}),createAssetItems(assetsOnly));
  assert.equal((models.html.match(/<img [^>]*src="[^"]*lhasa-reference/g)||[]).length,6);
  assert.deepEqual(rows.map(row=>row.cover),['/plate.png','/photo.png','blob:temporary']);
  assert.equal(new URLSearchParams(rows.at(-1).href.split('?')[1]).get('media'),'file:upload-1');
});

test('非遗照片索引对应实际本地图像及所属项目，展览卡链接到相应插图',()=>{
  const rows=heritageImages(read('assets/ich-photos/photos.json'),read('library/ich/catalog.json').entries);
  const files=readdirSync(new URL('../public/assets/ich-photos/images/',import.meta.url));
  assert.deepEqual(new Set(rows.map(row=>row.cover.split('/').at(-1))),new Set(files));
  assert.match(rows[0].href, /^#\/research\/techniques\/element\/\d+\?photo=\d+$/);
  const html=imageLibrary(data,new URLSearchParams({source:'exhibitions'})).html;
  assert.match(html,/research\/exhibitions\/entries\/moroccan-caftan-2026\?photo=/);
  assert.match(html,/gallery-6.png/);
  assert.match(html,/figure-4.jpg/);
});
