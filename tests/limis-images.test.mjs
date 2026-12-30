import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {limisImages,looseImages,museumPostcards} from '../public/library/limis-images.js';
import {imageCatalog,imageLibrary} from '../public/library/image-library.js';
import {looseHref,cardCategories} from '../public/library/image-navigation.js';

const page=href=>imageLibrary({records:[]},new URLSearchParams(href.split('?')[1]));
test('LIMIS 两张明信片与四件散张分栏，附图不重复计件',()=>{
  assert.deepEqual(museumPostcards.map(x=>x.accession),['Kė KM F 5192','TIM AT 23240']);
  assert.deepEqual(looseImages.map(x=>x.accession),['ŠAM F–Pg 1634','ŠM Fp 255/1-3','VŽM F 62','SSKCM F2 9217']);
  const postcards=page(cardCategories.find(c=>c.id==='postcards').href).html;
  const loose=page(looseHref).html;
  assert.equal(typeof page(looseHref).mount,'function');
  const {rows}=imageCatalog({records:[]});
  for(const item of limisImages){
    assert.equal(postcards.includes(item.href),item.postcard);
    assert.equal(loose.includes(item.href),!item.postcard);
    assert.equal(rows.filter(row=>row.href===item.href).length,1);
    const {html,mount}=page(item.href);
    assert.equal(typeof mount,'function');
    for(const term of [item.record.title,item.accession,item.record.primaryAccountingNo,item.record.inventoryInfo.author.title,item.record.museum.title].filter(Boolean))assert.ok(html.includes(term),term);
    assert.ok(html.includes('aria-label="馆藏号 '+item.accession+'"'));
    assert.match(html,/lang="lt"/);
    assert.doesNotMatch(html,/imageBinary|undefined|null<\/dd>/);
  }
});
test('数字对象逐件核实许可、文件分辨率与深链',async()=>{
  const views=limisImages.flatMap(item=>item.views);
  assert.equal(views.length,9);
  assert.equal(views.filter(v=>v.src.startsWith('/assets/')).length,5);
  for(const item of limisImages)for(const v of item.views){
    const html=page(item.href).html;
    assert.ok(html.includes(v.source)&&html.includes(v.obj.media.originalFile.name));
    assert.ok(html.includes(v.src));
    if(v.src.startsWith('https:')){
      assert.ok(v.src.startsWith('https://www.limis.lt/api/media/image/'+item.record.id+'/'));
      if(!v.obj.licence.allowDownload)assert.ok(v.src.includes('/'+v.obj.media.lowQualityImage.id+'/'));
    }else{
      assert.ok(['PD','CC BY-NC-ND','CC BY-NC'].includes(v.obj.licence.abbreviation));
      const m=await sharp('public'+v.src).metadata();
      assert.deepEqual([m.width,m.height],[v.width,v.height]);
    }
  }
});
