import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {addSamplerRecords} from '../lib/samplers.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {patternModelsHref,textileSamplesHref} from '../public/library/image-navigation.js';
import {imageLibrary} from '../public/library/image-library.js';
import {samplerReadings} from '../public/library/sampler-readings.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {buildRelations} from '../public/library/relations.js';
import data from './fixtures/library-data.mjs';

const db={records:[]};
addSamplerRecords(db);
const {records}=db;
const nmp=records.filter(r=>r.source.site_id==='nmp-taiwan');
const gallery=query=>imageLibrary(db,new URLSearchParams('type=images&topic=textile-samples'+query)).html;
const mother=query=>gallery('&purpose=model'+query);
const other=query=>gallery('&purpose=other'+query);
const lookup=id=>records.find(row=>row.id===id);
const documented=new Map([
  ['WW-KKU-86106-2','เก็บรักษาแม่ลาย'],
  ['WW-QSDS-KK-PRAESAEW','ผ้าต้นแบบลวดลาย'],
  ['WW-SNRU-58425117110-19','kept and conserved'],
  ['WW-SNRU-58425117110-21','จัดเก็บรวบรวมลายขิด'],
  ['WW-MET-14055','later referred to'],
  ['WW-SFO-L2017-0302-010','updated, visual catalog']
]);
const expectedMother=r=>documented.has(r.id)||r.id.startsWith('WW-CNACS-')||
  (r.collection_id==='miao-samplers'&&!['WW-NMP-20070800036','WW-NMP-20070800037'].includes(r.id));

test('母花与绣织样本按馆藏号收录，分片和局部归入原件，保留本地校订',()=>{
  assert.equal(records.length,159);
  const objects=records.filter(r=>!r.museumObject.figure);
  assert.equal(objects.length,144);
  assert.equal(new Set(objects.map(r=>r.museumObject.accession)).size,144);
  assert.ok(objects.every(r=>r.museumObject.accession));
  assert.equal(nmp.length,20);
  assert.equal(nmp.flatMap(r=>r.media).length,96);
  const saved={id:nmp[0].id,title:'校订',revision:7};
  const target={records:[saved]};
  addSamplerRecords(target);
  addSamplerRecords(target);
  assert.equal(target.records.length,159);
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

test('所有样本在同一目录只出现一次，旧母花链接沿用用途和民族筛选',()=>{
  const html=gallery('');
  assert.match(html,/144 件馆藏 · 15 则文献图例/);
  assert.match(html,/母花 34/);
  assert.match(html,/其他样本 125/);
  assert.doesNotMatch(html,/topic=samplers|undefined/);
  for(const r of records){
    assert.equal(r.museumObject.topic,'textile-samples');
    assert.equal(html.split('href="#/asset/'+r.id+'"').length,2,r.id);
  }
  const old=new URLSearchParams('type=images&topic=samplers&group=miao&side=back');
  assert.equal(imageLibrary(db,old).html,mother('&group=miao&side=back'));
  assert.equal(old.get('topic'),'samplers');
  const edited=structuredClone(lookup('WW-CNACS-GEYI'));
  edited.museumObject.topic='samplers';
  delete edited.museumObject.patternModel;
  assert.ok(imageLibrary({records:[edited]},old).html.includes(edited.id));
});

test('母花只收有存样取用依据的记录，翻面和民族筛选可以组合',()=>{
  const all=mother(''),miao=mother('&group=miao'),back=mother('&group=miao&side=back');
  const samples=other(''),samplesBack=other('&side=back'),miaoSamples=other('&group=miao&side=back');
  const european=gallery('&group=darning&side=back');
  assert.ok(all.includes('data-ai-section="samplers:shidong"><h2>'));
  assert.doesNotMatch(samples,/samplers:shidong/);
  const maya=mother('&group=maya');
  assert.doesNotMatch(maya,/WW-SMM-|织补样布/);
  assert.match(maya,/Muestrario Extragrande/);
  assert.equal(maya.match(/href="#\/asset\/WW-/g).length,1);
  assert.match(miao,/老母花/);
  assert.ok(miao.includes(patternModelsHref+'&group=miao&side=back'));
  assert.match(european,/DP363100.jpg/);
  assert.equal(european.match(/仅全貌/g).length,9);
  assert.equal(miao.match(/馆方看图 ↗/g).length,3);
  assert.equal(back.match(/仅全貌/g).length,1);
  assert.doesNotMatch(back,/未标背面/);
  assert.equal(miaoSamples.match(/仅全貌/g).length,21);
  assert.equal(miaoSamples.match(/未标背面/g).length,1);
  for(const r of records){
    const path='#/asset/'+r.id,model=expectedMother(r);
    assert.equal(all.split('href="'+path+'"').length,model?2:1,r.id);
    assert.equal(samples.split('href="'+path+'"').length,model?1:2,r.id);
    const isMiao=r.museumObject.people==='苗族';
    assert.equal(miao.includes(path),isMiao&&model);
    assert.equal(miaoSamples.includes(path),isMiao&&!model);
    assert.equal(european.includes(path),r.museumObject.comparison==='darning');
    const reverse=r.media.find(view=>view.label==='背面');
    if(reverse)assert.ok((model?back:samplesBack).includes(path+'?media='+encodeURIComponent(reverse.path)));
  }
});

test('题头只用原名，著录行位于正文，图例和实物都不再另列侧栏元数据',()=>{
  const preview=createAssetPreview({...data,...db});
  for(const id of ['WW-SMM-A79-1-51','WW-NMP-20070800020','WW-CNACS-SHIDONG-2']){
    const r=lookup(id),page=preview.render('asset:'+id);
    const head=page.match(/<header class="ap-detail-heading[^]*?<\/header>/)[0];
    assert.ok(head.includes('<h1>'+r.title+'</h1>'));
    assert.doesNotMatch(head,/ap-caption|mp-asset-links|民族|A79:1:51|20070800020|台江县/);
    assert.doesNotMatch(page,/data-asset-metadata|kamon-metadata/);
    const facts=page.match(/<dl [^>]*aria-label="元数据"[^]*?<\/dl>/g);
    assert.equal(facts.length,1);
    for(const value of ['民族',r.museumObject.people,r.museumObject.figure||r.museumObject.accession,'档案编号',id]){
      assert.ok(facts[0].includes(value),value);
    }
    assert.ok(page.indexOf(facts[0])>page.indexOf('ap-main-image'));
    assert.ok(page.indexOf(facts[0])<page.indexOf(id+':description'));
    assert.ok(page.includes(textileSamplesHref.replaceAll('&','&amp;')));
    if(!expectedMother(r))assert.doesNotMatch(page,/母花/);
  }
});

test('逐图核对像素、原图、许可，分件链接在正文可读',async()=>{
  const preview=createAssetPreview({...data,...db});
  const paths=new Set();
  for(const r of records.filter(r=>r.collection_id!=='mek-samplers')){
    const page=preview.render('asset:'+r.id);
    assert.ok(page.includes('data-ai-section="'+r.id+':description"><h2>'));
    assert.ok(page.includes(r.museumObject.accession||r.museumObject.figure),r.id);
    if(r.museumObject.people)assert.ok(page.includes(r.museumObject.people),r.id);
    if(!r.media.length){
      assert.ok(page.includes(r.source.url.replaceAll('&','&amp;')),r.id);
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
  assert.equal(paths.size,229);
});

test('跨地区母花均有存样或取样的原文，核对族群、地区、馆录原题和图页',()=>{
  const preview=createAssetPreview({...data,...db});
  for(const [id,words] of documented){
    const r=lookup(id),o=r.museumObject;
    assert.ok(o.people&&r.source.regionHref&&r.place&&o.original===r.title,id);
    const evidence=r.citations.find(c=>c.quote?.includes(words));
    assert.ok(evidence?.url&&evidence.accessed,id);
    const html=preview.render('asset:'+id);
    assert.ok(html.includes(words)&&html.includes(evidence.url),id);
    assert.ok(html.includes('data-ai-section="'+id+':description"><h2>'),id);
    assert.ok(!html.includes('data-asset-metadata'),id);
    if(o.figure)assert.ok(!o.accession&&r.media.length&&html.includes(r.source.url),id);
  }
  const thai=mother('&group=pu-thai&area=泰国'),lao=mother('&group=pu-thai&area=老挝');
  assert.match(thai,/ผ้าแส่ว: ต้นแบบแห่งลวดลายบนผืนผ้า/);
  assert.match(thai,/ผ้าแพรแส่ว/);
  assert.match(thai,/kku-86106-2.png/);
  assert.match(preview.render('asset:WW-KKU-86106-2'),/78670#page=8/);
  assert.doesNotMatch(thai,/WW-SNRU-/);
  assert.match(preview.render('asset:WW-SNRU-58425117110-19'),/ch4.pdf#page=4/);
  assert.match(preview.render('asset:WW-SNRU-58425117110-21'),/ch4.pdf#page=6/);
  assert.doesNotMatch(lao,/WW-KKU-|WW-QSDS-/);
  const model=lookup('WW-MET-14055');
  assert.equal(model.title,'Amish sampler with lettering and motifs');
  assert.equal(model.museumObject.accession,'34.100.216');
  assert.equal(model.media.length,3);
  assert.equal(samplerReadings(model).length,2);
  assert.equal(samplerReadings({...model,media:model.media.slice(1)}).length,0);
  assert.match(mother('&group=amish&detail=1'),/DP255522-thumb.jpg/);
});

test('图谱只回链到所属专题，保留馆藏和地域的双向关联',()=>{
  const graph=buildRelations({data:structuredClone(db)});
  const links=(a,b)=>graph.get(a).edges.some(edge=>edge.href===b);
  for(const r of records){
    const entry='#/asset/'+r.id;
    const refs=[textileSamplesHref];
    assert.ok(!links(entry,patternModelsHref)&&!graph.has(patternModelsHref),r.id);
    if(r.source.site_id)refs.push('#/research/item/'+r.source.site_id);
    if(r.source.regionHref)refs.push(r.source.regionHref);
    for(const target of refs)assert.ok(links(entry,target)&&links(target,entry),r.id+' '+target);
  }
});

test('目录按民族和地域筛选，图注、馆录题名与馆藏号互不替代',()=>{
  const all=gallery('');
  assert.doesNotMatch(all,/research\/institutions|sampler-collection|菱心彩绣|彩格与冠饰|花瓶与飞鸟织补/);
  assert.match(mother(''),/23 件馆藏 · 11 则文献图例/);
  assert.match(other(''),/121 件馆藏 · 4 则文献图例/);
  assert.ok(records.every(r=>r.title===r.museumObject.original));
  assert.ok(nmp.every(r=>r.title==='刺繡樣本'));
  assert.equal(lookup('WW-FJU-0079340000').title,'刺繡花樣本');
  assert.equal(lookup('WW-MEK-540069').title,'MZ ANNO 1728');
  assert.equal(lookup('WW-MEK-540043').title,'A (18 C 4)');
  assert.equal(lookup('WW-MET-228077').title,'Darning sampler');
  assert.equal(lookup('WW-MET-313093').culture.text,'纳斯卡（Nasca）');
  assert.equal(lookup('WW-CNACS-CHENGGONG').museumObject.accession,undefined);
  assert.match(mother('&kind=figures'),/文献所记地区 云南省呈贡地区/);
  assert.match(gallery('&group=maori'),/Whakarewarewa/);
  assert.match(gallery('&group=ainu'),/刺繍構図見本/);
  assert.match(gallery('&group=miao'),/采集地 贵州一带（馆方推测）/);
  const maya=gallery('&group=maya&area=墨西哥');
  assert.equal(maya.match(/#\/asset\/WW-SMM-/g).length,16);
  assert.doesNotMatch(maya,/WW-NMP/);
  const mayaBack=gallery('&group=maya&side=back');
  assert.equal(mayaBack.match(/未标背面/g).length,15);
  assert.match(mayaBack,/smm-a79-1-12-2.jpg/);
  assert.match(mayaBack,/smm-a79-1-21-1.jpg/);
  assert.match(maya,/Courtesy of the Science Museum of Minnesota/);
  assert.match(maya,/smm.org\/collections\/policy/);
  assert.match(maya,/Tzotzil Maya.*恰帕斯州/);
  const back=gallery('&area=秘鲁&side=back');
  assert.match(back,/1979\.206\.889_back.jpg/);
  assert.match(back,/文化归属 纳斯卡/);
  assert.doesNotMatch(back,/WW-NMP|WW-MEK/);
});

test('新增母花保留原图题、同名异件、馆方族称与不确定地区',()=>{
  const figures=mother('&kind=figures&group=miao');
  assert.match(figures,/施洞母花本（女英雄务么席）/);
  assert.match(figures,/cnacs-shidong-9.jpg/);
  assert.doesNotMatch(figures,/WW-CMA-|WW-CNACS-CHENGGONG/);
  assert.deepEqual(records.filter(r=>r.title==='Muka Sampler').map(r=>r.museumObject.accession).sort(),['ME024281','ME024282']);
  const maya=gallery('&group=maya');
  assert.match(maya,/Tzotal Maya/);
  assert.match(maya,/Tzotzil Maya/);
  assert.equal(lookup('WW-SMM-A79-1-52').title,'Bag, Carrying');
  assert.match(gallery('&group=pennsylvania-dutch'),/1943\.105/);
  assert.match(gallery('&group=unspecified&area=瑞典'),/馆方存疑/);
  assert.match(gallery('&group=unspecified&area=中国'),/1981-28-19/);
  assert.equal(lookup('WW-VAM-O475755').title,'Goldwork Sampler');
  assert.equal(lookup('WW-VAM-O70576').date_text,'1840-10-15');
  assert.equal(records.flatMap(r=>r.media).length,263);
});

test('局部与具体原图绑定，有说明的样本可按民族和地域交叉筛选',async()=>{
  const preview=createAssetPreview({...data,...db});
  const items=records.filter(r=>samplerReadings(r).length);
  assert.equal(items.length,29);
  assert.equal(items.flatMap(samplerReadings).length,58);
  assert.match(preview.render('asset:WW-CNACS-SHIDONG-6'),/红框 1.*红框 3.*核对原文/s);
  for(const r of items){
    const m=r.media[0],page=preview.render('asset:'+r.id);
    assert.ok(page.includes('data-ai-section="'+r.id+':details"'));
    assert.ok(r.source.license&&r.source.url&&m.originalUrl);
    for(const {box,label,note} of samplerReadings(r)){
      const [x,y,w,h]=box;
      assert.ok(label&&note&&box.every(Number.isFinite));
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=m.width&&y+h<=m.height,r.id);
      assert.ok(page.includes('viewBox="'+box.join(' ')+'"'));
    }
    if(m.thumbnail){
      const info=await sharp('public'+m.thumbnail).metadata();
      assert.ok(Math.abs(info.width/info.height-m.width/m.height)<.02);
    }
    assert.deepEqual(samplerReadings({...r,media:[{path:'/media/replacement.jpg'}]}),[]);
  }
  const selected=gallery('&group=miao&area=中国&detail=1');
  const models=mother('&group=miao&area=贵州&detail=1');
  assert.equal(models.match(/class="sampler-piece"/g).length,4);
  assert.match(models,/WW-CNACS-SHIDONG-6/);
  for(const n of [20,26,30])assert.ok(models.includes('WW-NMP-200708000'+n));
  assert.doesNotMatch(models,/WW-MIA-|WW-SMM-/);
  assert.equal(selected.match(/class="sampler-piece"/g).length,13);
  assert.match(selected,/mia-94609-thumb.jpg/);
  assert.doesNotMatch(selected,/WW-MIA-97594/);
  assert.equal(gallery('&detail=1&group=maya').match(/class="sampler-piece"/g).length,2);
  assert.doesNotMatch(preview.render('asset:WW-MIA-97594'),/97594:details/);
});

test('沿用原题，区别民族、文化与地点，文献图例随原文出处入库',()=>{
  assert.equal(lookup('WW-MIA-128118').title,'Sampler textile');
  assert.equal(lookup('WW-NMAFA-EJ10702').title,'Wrapper');
  assert.match(gallery('&group=ewe'),/Anfoega/);
  assert.match(gallery('&group=dine'),/美国 · 西南部/);
  assert.match(gallery('&group=hutsul'),/98080-105/);
  assert.match(gallery('&group=palestinian'),/Ain al-Hilweh/);
  assert.match(gallery('&group=unspecified&area=乌克兰'),/Зразок вишивки/);
  assert.match(gallery('&group=unspecified&area=泰国'),/96\.158\.6/);
  assert.equal(lookup('WW-KH-TK-5610').source.license,'CC BY 4.0');
  const figures=records.filter(r=>r.museumObject.figure);
  assert.equal(figures.length,15);
  assert.equal(figures.flatMap(r=>r.media).length,17);
  const html=gallery('&kind=figures');
  assert.equal(html.match(/class="sampler-piece"/g).length,15);
  assert.doesNotMatch(html,/sampler-register|未标背面/);
  for(const r of figures){
    assert.ok(r.media.length&&r.media.every(m=>m.path.startsWith('/assets/research/samplers/')&&m.originalUrl),r.id);
    assert.ok(r.museumObject.photographer||r.museumObject.imageCredit,r.id);
    assert.equal(r.source.license,'未注明开放许可');
  }
  assert.deepEqual(lookup('WW-QSDS-KK-PRAESAEW').media.map(m=>m.label),['第 1 页，上图','第 1 页，下图']);
  assert.equal(lookup('WW-PHT-0411').media.length,2);
  assert.equal(lookup('WW-PHT-0411').date_text,undefined);
});

test('史前馆用康乐本馆建筑和官网标志构成机构图，保留可追溯的原照',async()=>{
  const entry=withResearchPresets().find(r=>r.id==='nmp-taiwan');
  assert.ok(entry.buildingSticker&&!entry.nonArchitectural);
  assert.match(entry.buildingName,/康乐本馆/);
  assert.equal(entry.cover,'/assets/research/samplers/nmp-kangle.jpg');
  assert.ok(!records.flatMap(r=>r.media).some(m=>m.path===entry.cover));
  assert.ok(entry.sources.some(s=>s.url==='https://tour.taitung.gov.tw/image/33941/1024x768'));
  const photo=await sharp('public'+entry.cover).metadata();
  assert.equal(entry.coverAspect,photo.width/photo.height);
  assert.equal(entry.coordinates.lat,22.76069);
});
