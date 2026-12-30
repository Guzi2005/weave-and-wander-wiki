import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLemBand} from '../lib/lem-band.mjs';
import {buildRelations} from '../public/library/relations.js';
import {lemOrigin} from '../public/library/lem-origins.js';
import {limisDetails} from '../public/library/limis.js';
import {lemProof} from '../public/library/lem-proof.js';
import {bandCell} from '../public/library/lem-631-pattern.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const data={records:[]};
addLemBand(data);
addLemBand(data);
const [r]=data.records;
const file=path=>readFileSync(new URL('../public'+path,import.meta.url));
test('LEM AD 631 一件一图，保留著录、区级产地和民族志区，反向引用两种纹样',async()=>{
  assert.equal(data.records.length,1);
  const {limis:v,metadataPath,detailViews}=r.museumObject;
  assert.deepEqual(v,JSON.parse(file(metadataPath)));
  assert.equal(v.id,110000004296060);
  assert.equal(v.primaryAccountingNo,'LEM LBM 81');
  assert.equal(r.date_text,'1920');
  assert.equal(r.media.length,1);
  assert.equal(detailViews.length,6);
  assert.ok(detailViews.every(d=>d.objectId===v.digitalObjectDataList[0].id));
  const {width,height}=await sharp(file(r.media[0].path)).metadata();
  assert.deepEqual([width,height],[2048,1303]);
  const geo=lemOrigin(r.id);
  assert.equal(geo.point,null);
  assert.equal(geo.place,'Kaišiadorys 区');
  const g=buildRelations({data:structuredClone(data)}),url='#/asset/'+r.id;
  const html=limisDetails(r,String);
  assert.ok(!html.includes('LIMIS 馆图 1、2'));
  for(const {id} of r.patternReferences)assert.ok(html.includes('#/asset/'+id));
  for(const to of ['#/research/item/lem-lithuania','#/research/item/limis','#/region/world-440',geo.href,geo.ethnic.href,
    ...r.patternReferences.map(p=>'#/asset/'+p.id),...r.related_ids.map(id=>'#/asset/'+id)]){
    assert.ok(g.get(url).edges.some(e=>e.href===to),to);
    assert.ok(g.get(to).edges.some(e=>e.href===url),to);
  }
});

test('花心留眼、四点与菱网错行连续，三组对照图来自带有双面材质的实尺模型',async()=>{
  assert.equal(bandCell(0,0),'');
  assert.equal(bandCell(2,0),'flower');
  assert.equal(bandCell(8,0),'dot');
  assert.equal(bandCell(7,7),'frame');
  for(let i=-28;i<=28;i++)for(let j=-21;j<=21;j++){
    assert.equal(bandCell(i,j),bandCell(i+14,j+14));
    assert.equal(bandCell(i,j),bandCell(i+28,j));
  }
  const glb=file('/assets/models/'+catalog.assets[r.id].model+'.glb');
  const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  assert.deepEqual(doc.asset.extras.dimensionsCm,{length:282,width:7});
  const [a,b]=doc.meshes.filter(m=>m.name.includes('rosettes')).map(m=>m.primitives[0]);
  assert.notEqual(a.material,b.material);
  assert.equal(doc.accessors[a.attributes.POSITION].count,doc.accessors[b.attributes.POSITION].count);
  assert.equal(doc.meshes.filter(m=>m.name.startsWith('Loose warp')).length,2);
  assert.equal(lemProof(r).match(/data-proof-view=/g).length,5);
  for(let i=1;i<=3;i++){
    const {width,height}=await sharp(file(r.museumObject.metadataPath.replace('.json','-proof-'+i+'.webp'))).metadata();
    assert.deepEqual([width,height],[1400,1000]);
  }
});
