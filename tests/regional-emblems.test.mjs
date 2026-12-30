import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLithuaniaCounties} from '../lib/lithuania-counties.mjs';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {adminCountries} from '../public/library/adm1.js';
import {renderWorldArticle} from '../public/library/world-map.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import japan from '../public/library/japan-boundaries.json' with {type:'json'};
import emblems from '../public/library/regional-emblems.json' with {type:'json'};

test('地方标题按区划编号配徽，同名行政区与城市各自独立',()=>{
  const pages=new Map();
  for(const code of ['040','112','233','246','276','428','616','643','756']){
    for(const {id} of adminCountries[code].rows){
      pages.set(id,renderWorldArticle('world-'+code+'-'+id.toLowerCase(),{}));
    }
  }
  for(const {code} of japan){
    const id='world-392-'+code;
    pages.set(id,renderWorldArticle(id,{}));
  }
  const db={records:[],assets:{},nodes:[],motifs:[]};
  addLithuaniaCounties(db);
  const ids=db.records.map(r=>r.id);
  addFourDCultureRecords(db);
  const preview=createAssetPreview(db);
  for(const region of ['AUKSTAITIJA','ZEMAITIJA','SUVALKIJA','DZUKIJA','MINOR']){
    const id='WW-4DC-LT-'+region;
    ids.push(id);
    assert.equal(Boolean(emblems[id].small),region!=='AUKSTAITIJA');
  }
  for(const id of ids)pages.set(id,preview.render('asset:'+id));
  assert.deepEqual([...pages.keys()].sort(),Object.keys(emblems).sort());
  for(const [id,html] of pages){
    assert.equal(html.split('data-emblem=').length,2,id);
    assert.ok(html.includes('data-emblem="'+id+'"')&&html.includes('/regional-emblems/'+id+'.webp'),id);
    if(emblems[id].small||emblems[id].shieldLayer)assert.match(html,/-small\.webp"[^>]*><img class="emblem-greater"/,id);
  }
  assert.equal(emblems['BY-HM'].file,'Coat_of_arms_of_Minsk.svg');
  assert.equal(emblems['BY-MI'].file,'Coat_of_Arms_of_Minsk_province.svg');
  assert.equal(emblems['world-392-26'].file,'Emblem_of_Kyoto_Prefecture.svg');
  assert.equal(emblems['world-392-26100'].file,'Emblem_of_Kyoto,_Kyoto.svg');
  assert.equal(emblems['world-392-17'].label,'石川县旗标章');
  assert.equal(emblems['LV-JEL'].file,'Jelgava_COA_great.svg');
  assert.equal(emblems['LV-041'].file,'Jelgavas_novads_COA.svg');
  assert.equal(emblems['LV-REZ'].file,'Coat_of_Arms_of_Rēzekne.svg');
  assert.equal(emblems['LV-077'].file,'Coat_of_Arms_of_Rēzeknes_novads.svg');
  assert.equal(emblems['LV-VEN'].file,'LVA_Ventspils_COA.svg');
  assert.equal(emblems['LV-106'].file,'Ventspils_novads_COA.svg');
  assert.equal(emblems['FI-01'].file,'Coat_of_arms_of_Åland_3.svg');
  assert.equal(emblems['PL-20'].file,'POL_województwo_podlaskie_COA.svg');
});

test('每枚地方徽章有独立可读的本地图片与原图记录，署名许可保留作者',async()=>{
  const seen=new Set();
  for(const [id,{file,author,license,small,shieldLayer}] of Object.entries(emblems)){
    if(license)assert.ok(author&&/^CC BY(?:-SA)? (?:1\.0|2\.5|[34]\.0)$/.test(license),id);
    for(const source of small||shieldLayer?[file,small||file+'#'+shieldLayer]:[file]){
      assert.ok(/\.(svg|jpg|png|gif)(?:#.+)?$/i.test(source)&&!seen.has(source),id);
      seen.add(source);
      const key=id+(source===file?'':'-small');
      const bytes=readFileSync(new URL('../public/assets/research/regional-emblems/'+key+'.webp',import.meta.url));
      const info=await sharp(bytes).metadata();
      assert.equal(info.format,'webp',key);
      assert.equal(Math.max(info.height,info.width),source===file?680:200,key);
    }
  }
});
