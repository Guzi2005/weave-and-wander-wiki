import {museumImageSources} from '../lib/fu-museum-images.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {limisImages,looseImages,museumPostcards} from '../public/library/limis-images.js';
import {imageCatalog,imageLibrary} from '../public/library/image-library.js';
import {looseHref,cardCategories} from '../public/library/image-navigation.js';

const page=href=>imageLibrary({records:[]},new URLSearchParams(href.split('?')[1]));
test('LIMIS 四张明信片与散张与照片组分栏，附图不重复计件',()=>{
  assert.deepEqual(museumPostcards.map(x=>x.accession),['Kė KM F 5192','TIM AT 23240','Kė KM F 5224','LEM M 10584']);
  assert.deepEqual(looseImages.filter(x=>!x.show&&!x.sash).map(x=>x.accession),['ŠAM F–Pg 1634','ŠM Fp 255/1-3','VŽM F 62','SSKCM F2 9217','TKM F. 1745/13、TKM F. 1745/27、TKM F. 1745/30','VŽM F 587','LEM M 11024','ČDM Ta 5234/64(3586)、ČDM Ta 5234/63(3585)','ŠAM Poz. Nr. 872/VI','ŠAM Poz. Nr. 867/VI']);
  const postcards=page(cardCategories.find(c=>c.id==='postcards').href).html;
  const loose=page(looseHref).html;
  assert.equal(typeof page(looseHref).mount,'function');
  const {rows}=imageCatalog({records:[]});
  for(const item of limisImages){
    assert.equal(postcards.includes(item.href),item.postcard);
    assert.equal(loose.includes(item.href),!item.postcard&&!item.topic);
    assert.equal(rows.filter(row=>row.href===item.href).length,1);
    const {html,mount}=page(item.href);
    assert.equal(typeof mount,'function');
    const tool=item.tool||item.slide;
    const terms=[item.record.title,item.accession,item.record.primaryAccountingNo];
    if(tool){
      assert.ok(html.includes('#/research/institutions/entries/'+item.institution));
      assert.ok(html.includes(item.source));
      assert.doesNotMatch(html,/展签未列|馆录未列/);
    }else terms.push(item.record.inventoryInfo?.author?.title,item.record.museum.title);
    for(const term of terms.filter(Boolean))assert.ok(html.includes(term),term);
    if(item.accession)assert.ok(html.includes('aria-label="馆藏号 '+item.accession+'"'));
    else if(!tool)assert.match(html,/展签未列|馆录未列/);
    assert.ok(html.includes(item.record.attachment?'lang="en"':'lang="lt"'));
    assert.doesNotMatch(html,/imageBinary|undefined|null<\/dd>/);
  }
});
test('数字对象逐件核实许可、文件分辨率与深链',async()=>{
  const views=limisImages.flatMap(item=>item.views);
  assert.equal(views.length,164);
  assert.equal(views.filter(v=>v.src.startsWith('/assets/')).length,107);
  for(const item of limisImages)for(const v of item.views){
    const html=page(item.href).html;
    const name=v.member.attachment?.attachment.fileName||v.obj.media.originalFile.name;
    assert.ok(name&&v.source.startsWith('https://www.limis.lt/'));
    if((item.tool||item.slide)&&v!==item.views[0]){
      assert.ok(html.includes('data-tool-view="'+item.views.indexOf(v)+'"'));
    }else assert.ok(html.includes(v.source)&&html.includes(name));
    assert.ok(html.includes(v.src));
    if(v.src.startsWith('https:')){
      assert.ok(v.src.startsWith('https://www.limis.lt/api/media/image/'+v.member.id+'/'));
      if(!v.obj.licence.allowDownload)assert.ok(v.src.includes('/'+v.obj.media.lowQualityImage.id+'/'));
    }else{
      assert.ok(['PD','CC BY','CC BY-NC-ND','CC BY-NC'].includes(v.obj.licence.abbreviation));
      const m=await sharp('public'+v.src).metadata();
      assert.deepEqual([m.width,m.height],[v.width,v.height]);
    }
  }
});

test('图梅纳斯图录按馆藏号回查，同号异馆不合并，未开放照片只用馆方预览',async()=>{
  const {tumenasNotes}=await import('../public/library/tumenas-notes.js');
  const id='WW-BIB-LT-TUMENAS-2002',book=tumenasNotes(id);
  const bands=looseImages.filter(row=>row.sash);
  assert.equal(bands.length,19);
  assert.equal(new Set(bands.map(r=>r.record.id)).size,bands.length);
  assert.equal(bands.filter(r=>r.sash.uncertain).length,2);
  assert.ok(bands.find(r=>r.accession==='LNDM LA 1846').sash.uncertain);
  assert.ok(!bands.some(r=>/LA (1952|2034)$/.test(r.accession)));
  assert.ok(book.includes('ŠAM E–O 2519'));
  for(const row of bands){
    assert.ok(book.includes(row.href)&&book.includes(row.accession));
    const html=page(row.href).html;
    for(const source of row.sash.locators){
      assert.ok(html.includes('#/asset/'+id+'?pdfPage='+(source.page-1))&&html.includes(source.figure));
    }
    for(const view of row.views){
      if(!view.obj.licence.abbreviation){
        assert.ok(museumImageSources.includes(view.src));
        assert.ok(view.src.endsWith('/'+view.obj.media.lowQualityImage.id+'/false'));
      }
    }
  }
});

test('同日集会只列一组，三幅逐张核对著录、图注、脚注和图像权限',()=>{
  const event=looseImages.find(r=>r.record.id===1301050546);
  const {html}=page(event.href);
  assert.equal(event.views.length,3);
  assert.deepEqual(event.members.map(m=>m.id),[1301050546,1301291169,1302772270]);
  assert.equal((html.match(/data-section-cite=/g)||[]).length,4);
  assert.doesNotMatch(html,/放大正面|放大背面/);
  for(const v of event.views){
    const r=v.member;
    assert.equal(r.creationDateStr,'1988-10-30');
    assert.equal(v.obj.licence.abbreviation,'InC-EDU');
    assert.ok(museumImageSources.includes(v.src));
    assert.ok(v.source.includes('/'+r.id+'?digitalObjectId='+v.obj.id));
    assert.equal(page(looseHref+'&item='+r.id).html,html);
    for(const text of [r.inventoryNo,r.measurements[0],r.primaryAccountingNo,v.source])assert.ok(html.includes(text),text);
  }
  assert.ok(page('#/assets?type=images&topic=limis&tag=集会').html.includes(event.href));
});
test('三馆馆舍及来源完整，已收同馆照片可互查',async()=>{
  const {photoMuseums}=await import('../public/library/limis-photo-museums.js');
  const {buildRelations}=await import('../public/library/relations.js');
  const {withResearchPresets}=await import('../public/library/research-presets.js');
  const graph=buildRelations({data:{records:[],collections:[]},state:{}},withResearchPresets([]),{provinces:[],ethnicities:[],provinceMap:new Map(),ethnicMap:new Map()});
  assert.deepEqual(photoMuseums.map(r=>r.relatedLinks.length),[2,1,2]);
  for(const m of photoMuseums){
    assert.ok(m.facadeSource&&m.summaryReference&&m.coordinates&&m.names[0].lang==='lt');
    assert.ok((await sharp('public'+m.cover).metadata()).hasAlpha);
    for(const l of m.relatedLinks){
      assert.ok(page(l.href).html.includes('/institutions/entries/'+m.id));
      assert.ok(graph.get('#/research/item/'+m.id).edges.some(e=>e.href===l.href));
    }
  }
});
