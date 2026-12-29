import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLimisSkirts} from '../lib/limis-skirt.mjs';
import {buildRelations} from '../public/library/relations.js';
import {lemExhibition} from '../public/library/lem-exhibition.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {limisDetails} from '../public/library/limis.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const db={records:[]};
addLimisSkirts(db);
const r=db.records.find(row=>row.id==='WW-LIMIS-LEM-AD-1138');
const original=r.museumObject.limis;
const file=path=>readFileSync(new URL('../public'+path,import.meta.url));

test('LIMIS 原始馆录与逐图署名保持对应，补录可重复执行',async()=>{
  addLimisSkirts(db);
  assert.equal(db.records.length,13);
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
  const graph=buildRelations({data:structuredClone(db)}),href='#/asset/'+r.id;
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

test('LIMIS 展览按馆方顺序、选图和藏品编号收录，末页图版不另立藏品',async()=>{
  const show=lemExhibition,slides=JSON.parse(file(show.catalogUrl)).exhibitionEntries;
  assert.equal(slides.length,14);
  assert.equal(slides.at(-1).title,show.closingPlate.original);
  assert.ok(slides.at(-1).exhibitionSections[0].relations[0].sectionAttachment);
  assert.ok(file(show.cover).length&&file(show.closingPlate.image).length);
  assert.equal(show.exhibits.length,13);
  assert.equal(new Set(show.exhibits.map(e=>e.recordId)).size,13);
  assert.equal(db.records.flatMap(r=>r.media).length,23);
  for(const [i,{recordId,cover}] of show.exhibits.entries()){
    const record=db.records.find(r=>r.id===recordId);
    const object=record.museumObject,raw=JSON.parse(file(object.metadataPath));
    const slide=slides[i].exhibitionSections[0].relations[0].sectionRelatedValuable.relatedValuable;
    assert.deepEqual(object.limis,raw);
    assert.equal(raw.id,slide.valuableId);
    assert.equal(raw.museum.id,slide.museumId);
    assert.equal(recordId,'WW-LIMIS-'+raw.inventoryNo.replaceAll(' ','-'));
    const display=record.media.find(m=>m.path===cover);
    assert.ok(display.originalUrl.endsWith('/'+slide.image.relatedObjectFileId+'/false'));
    const html=limisDetails(record,String);
    assert.equal(html.includes('三维复原依据'),Boolean(catalog.assets[recordId]));
    assert.ok(html.includes(object.metadataPath));
    for(const [j,d] of raw.digitalObjectDataList.entries()){
      const m=record.media[j],meta=await sharp(file(m.path)).metadata();
      assert.equal(meta.width+'x'+meta.height,d.media.highestQualityImage.resolution);
      assert.ok(html.includes(d.media.originalFile.name));
      assert.ok(m.label.includes(d.licence.abbreviation));
      assert.equal(record.citations[0].url,d.licence.link);
    }
  }
});
test('展览、机构、站点互链，十三件藏品与三者各有且只有一条双向关系',()=>{
  const graph=buildRelations({data:structuredClone(db)});
  const resources=withResearchPresets();
  const ids=[lemExhibition.id,'lem-lithuania','limis'];
  const href=id=>'#/research/item/'+id;
  const check=(a,b)=>assert.equal(graph.get(a).edges.filter(e=>e.href===b).length,1,a+' → '+b);
  for(const id of ids){
    const row=resources.find(o=>o.id===id);
    for(const other of ids.filter(n=>n!==id)){
      assert.ok(row.relatedResources.includes(other));
      check(href(id),href(other));
    }
    for(const r of db.records){
      check(href(id),'#/asset/'+r.id);
      check('#/asset/'+r.id,href(id));
    }
  }
});

test('四件裙子的独立裁片、实测腰摆、饰带与工艺细节可从 GLB 复核',()=>{
  const specs=[
    [1065,3,.8,2.6,.75,2,['Brush fringe','Inside hem facing']],
    [1246,6,.8,2.4,.72,3,['Slit welt','Inset pocket bag','Brush fringe']],
    [1045,5,.8,2.5,.86,2,['Coiled cord rosettes 1','Coiled cord rosettes 2','Inside hem facing']],
    [1062,4,.95,3.04,.8,1,['Skaistgijos · crimson','Skaistgijos · ivory','Yellow pick']]
  ];
  for(const [n,count,length,hem,waist,bands,features] of specs){
    const id='WW-LIMIS-LEM-AD-'+n,record=db.records.find(row=>row.id===id);
    const asset=catalog.assets[id],bytes=file('/assets/models/'+asset.model+'.glb');
    assert.equal(bytes.toString('ascii',0,4),'glTF');
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    assert.ok(asset.staticPreview&&asset.physicalMaterials&&file(asset.cover).length);
    const end=20+bytes.readUInt32LE(12),g=JSON.parse(bytes.toString('utf8',20,end));
    const meta=g.asset.extras;
    assert.deepEqual(meta.measurements,record.museumObject.limis.measurements);
    assert.equal(meta.waistSource==='measured',n===1065);
    const panels=g.meshes.filter(m=>m.name.startsWith('Panel '));
    assert.equal(panels.length,count);
    assert.equal(g.meshes.filter(m=>m.name.startsWith('Applied ribbon')).length,bands);
    for(const name of [...features,'Vertical panel joins'])assert.ok(g.meshes.some(m=>m.name===name),name);
    function vertices(m){
      const acc=g.accessors[m.primitives[0].attributes.POSITION];
      const points=new Float32Array(bytes.buffer,bytes.byteOffset+end+8+g.bufferViews[acc.bufferView].byteOffset,acc.count*3);
      assert.ok(points.every(Number.isFinite),m.name);
      return points;
    }
    const edge=row=>{
      let total=0;
      for(let i=3;i<row.length;i+=3)total+=Math.hypot(row[i]-row[i-3],row[i+1]-row[i-2],row[i+2]-row[i-1]);
      return total;
    };
    const top=vertices(g.meshes.find(m=>m.name==='Waistband')).slice(0,601*3);
    const bottom=panels.map(m=>vertices(m).slice(-(600/count+1)*3));
    const avg=row=>row.filter((_,i)=>i%3===1).reduce((x,y)=>x+y)*3/row.length;
    assert.ok(Math.abs(edge(top)-waist)<.0001);
    assert.ok(Math.abs(bottom.reduce((sum,p)=>sum+edge(p),0)-hem)<.0001);
    assert.ok(Math.abs(avg(top)-bottom.reduce((sum,p)=>sum+avg(p),0)/count-length)<.001);
    assert.ok(g.materials.some(m=>m.normalTexture));
  }
});

test('展览对每件藏品给出评估或复原说明，引用的书目可反查展览',async()=>{
  const {includePrintBook}=await import('../public/library/uyghur-print-book.js');
  const {skirtViews,skirtStudy}=await import('../public/library/lem-study.js');
  for(const row of db.records){
    const study=skirtStudy(row.id),asset=catalog.assets[row.id];
    assert.equal(study.modeled,Boolean(asset));
    if(asset)assert.ok(Object.keys(skirtViews(asset.model)).length>=5);
    assert.ok(limisDetails(row,String).includes(row.id+':reconstruction'));
  }
  assert.equal(db.records.filter(r=>skirtStudy(r.id).modeled).length,5);
  const data={records:[]};
  includePrintBook(data);
  const id=lemExhibition.sources.find(s=>s.bookId).bookId,book=data.records.find(r=>r.id===id);
  assert.equal(book.bookTitles.foreign,'11 sijonų');
  assert.match(book.notes,/978-609-96110-0-6/);
  assert.doesNotMatch(book.notes,/简介：/);
  const graph=buildRelations({data:{records:[book]}}),a='#/research/item/limis-sijonai',b='#/asset/'+id;
  for(const [from,to] of [[a,b],[b,a]])assert.ok(graph.get(from).edges.some(e=>e.href===to));
});

test('LEM 产地与服装按真实父子关系嵌套，并列特征独立，存疑地名不进确定标签',async()=>{
  const {deriveLibrary}=await import('../public/library/library-store.js');
  const {LIBRARY_TAGS}=await import('../public/library/tag-vocabulary.js');
  const {bookmarkChains}=await import('../public/library/bookmark-tags.js');
  const {nodes,records}=deriveLibrary({records:structuredClone(db.records),assets:{},nodes:[]},LIBRARY_TAGS,(k,f)=>f);
  const tags=new Map(nodes.map(n=>[n.id,n]));
  const item=n=>records.find(r=>r.id==='WW-LIMIS-LEM-AD-'+n);
  const ids=item(1506)._tagIds.filter(id=>tags.get(id)?.dimension!=='group');
  const paths=bookmarkChains(ids.map(id=>'tag:'+id),nodes).map(chain=>chain.map(i=>tags.get(ids[i]).label));
  assert.deepEqual(paths.sort(),[['服装','裙装'],['花纹','格纹'],['褶裥','抽褶'],['立陶宛','阿利图斯县','Varėna 区','Barčiai 村']].sort());
  for(const id of ['feature-3','feature-checks','feature-ties','lt-geonames-600653'])assert.ok(ids.includes(id),id);
  assert.deepEqual(item(1392)._tagIds.filter(id=>id==='world-440'||id.startsWith('lt-')),['world-440']);
});
