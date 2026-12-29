import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLimisSkirt} from '../lib/limis-skirt.mjs';
import {buildRelations} from '../public/library/relations.js';
import {limisDetails} from '../public/library/limis.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const db={records:[]};
addLimisSkirt(db);
const [r]=db.records;
const original=r.museumObject.limis;
const file=path=>readFileSync(new URL('../public'+path,import.meta.url));

test('LIMIS 原始馆录与逐图署名保持对应，补录可重复执行',async()=>{
  addLimisSkirt(db);
  assert.equal(db.records.length,1);
  assert.equal(original.inventoryNo,'LEM AD 1138');
  assert.equal(original.primaryAccountingNo,'LEM LBM 1323');
  assert.equal(r.date_text,'1922');
  assert.match(original.publicityInformation,/geltonų šilkinių siūlų/);
  assert.deepEqual(original.digitalObjectDataList.map(d=>d.id),[1267431486,1267431514]);
  assert.match(r.media[0].label,/Rimgaudas Žaltauskas/);
  assert.doesNotMatch(r.media[1].label,/Žaltauskas/);
  const html=limisDetails(r,String);
  for(const value of [original.measurements[0],original.inventoryInfo.author.title,original.manufactureLocation.title,'2026-09-24','2026-09-25'])assert.ok(html.includes(value));
  for(const [i,m] of r.media.entries()){
    const photo=original.digitalObjectDataList[i],meta=await sharp(file(m.path)).metadata();
    assert.equal(meta.width+'x'+meta.height,photo.media.highestQualityImage.resolution);
    assert.ok(m.originalUrl.includes(String(photo.media.highestQualityImage.id)));
    assert.ok(html.includes(photo.media.originalFile.name));
    assert.match(m.label,/CC BY-NC-ND 4.0/);
  }
});
test('立陶宛、民族志博物馆及 LIMIS 与裙装相互关联',()=>{
  const graph=buildRelations({data:db}),href='#/asset/'+r.id;
  for(const other of ['#/region/world-440','#/research/item/lem-lithuania','#/research/item/limis']){
    assert.ok(graph.get(href).edges.some(edge=>edge.href===other),other);
    assert.ok(graph.get(other).edges.some(edge=>edge.href===href),other);
  }
});
test('裙装 GLB 按馆录尺寸围合，九道丝线逐针独立成形',()=>{
  const asset=catalog.assets[r.id],bytes=file('/assets/models/'+asset.model+'.glb');
  assert.ok(asset.physicalMaterials&&asset.staticPreview&&file(asset.cover).length);
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const end=20+bytes.readUInt32LE(12),g=JSON.parse(bytes.toString('utf8',20,end));
  const silk=g.meshes.filter(m=>m.name.startsWith('Silk row'));
  assert.equal(silk.length,9);
  for(const {primitives:[p]} of silk){
    assert.equal(g.accessors[p.attributes.POSITION].count,746*7*6);
    assert.equal(g.materials[p.material].pbrMetallicRoughness.metallicFactor,0);
    assert.equal(g.accessors[p.indices].count,746*6*6*6);
  }
  const positions=name=>{
    const p=g.meshes.find(m=>m.name===name).primitives[0],acc=g.accessors[p.attributes.POSITION];
    return new Float32Array(bytes.buffer,bytes.byteOffset+end+8+g.bufferViews[acc.bufferView].byteOffset,acc.count*3);
  };
  const top=positions('Waistband'),bottom=positions('Gathered skirt').slice(-577*3);
  const perimeter=row=>{
    let total=0;
    for(let i=3;i<=576*3;i+=3)total+=Math.hypot(row[i]-row[i-3],row[i+1]-row[i-2],row[i+2]-row[i-1]);
    return total;
  };
  assert.ok(Math.abs(perimeter(top)-.76)<.002);
  assert.ok(Math.abs(perimeter(bottom)-2.5)<.002);
  const meanHeight=row=>row.slice(0,576*3).filter((_,i)=>i%3===1).reduce((a,b)=>a+b)/576;
  assert.ok(Math.abs(meanHeight(top)-meanHeight(bottom)-.90)<.002);
});
