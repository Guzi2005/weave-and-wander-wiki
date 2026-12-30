import {lemProof,proofPair} from '../public/library/lem-proof.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLemVest} from '../lib/lem-vest.mjs';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {buildRelations} from '../public/library/relations.js';
import {lemOrigin} from '../public/library/lem-origins.js';
import {limisDetails} from '../public/library/limis.js';
import {skirtViews} from '../public/library/lem-study.js';
import {vestPlates,clothBase,vestClothPanel} from '../public/library/lem-vest-cloth.js';
import {museumPick,repeat} from '../tools/lem-vest-weave.mjs';
import {bands,expandBand,sampler} from '../public/library/lem-7241-pattern.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};
const file=path=>readFileSync(new URL('../public'+path,import.meta.url));
const db={records:[]};
addLemVest(db);addLemVest(db);
const [r]=db.records;
test('同套裙子区分两幅原图和八处局部，按原号关联马甲、馆录、区域和 3D',async()=>{
  const s=db.records[1],v=s.museumObject.limis;
  assert.equal(s.id,'WW-LIMIS-LEM-AD-7241-3');
  assert.ok(r.related_ids.includes(s.id)&&s.related_ids.includes(r.id));
  assert.equal(v.inventoryNo,'LEM AD 7241/3');
  assert.equal(v.primaryAccountingNo,'LEM LEM 54572/3');
  assert.equal(lemOrigin(s.id).area,lemOrigin(r.id).area);
  assert.equal(s.museumObject.detailViews.length,8);
  assert.equal(s.media.length,2);
  assert.deepEqual(v,JSON.parse(file(s.museumObject.metadataPath)));
  for(const m of s.media){
    const img=await sharp(file(m.path)).metadata();
    assert.deepEqual([img.width,img.height],[m.width,m.height]);
  }
  assert.match(limisDetails(s,String),/data-band-export="umber,indigo"/);
  assert.match(limisDetails(r,String),/data-band-export="vest"/);
  const data=file('/assets/models/'+catalog.assets[s.id].model+'.glb');
  const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
  assert.ok(data.length<20*1024*1024);
  assert.deepEqual(g.asset.extras.flatMeasuresCm,[87.5,33,101.5]);
  const part=g.meshes[0].primitives[0].attributes;
  const a=g.accessors[part.POSITION],start=28+data.readUInt32LE(12)+g.bufferViews[a.bufferView].byteOffset;
  const point=i=>[0,1,2].map(j=>data.readFloatLE(start+12*i+4*j));
  const width=a.count/105;
  for(const [j,length] of [[0,.66],[104,2.03]]){
    let total=0;
    for(let i=j*width;i<(j+1)*width-1;i++){
      const p=point(i),q=point(i+1);
      total+=Math.hypot(...q.map((x,k)=>x-p[k]));
    }
    assert.ok(Math.abs(total-length)<.002,String(total));
  }
  assert.ok(a.max[0]<.38&&a.min[0]>-.38);
  assert.ok(Math.abs(g.asset.extras.indigoYaw*180/Math.PI-skirtViews('lem_ad_7241_3').blue[1])<.1);
});
test('黄带单元可重复，裙料侧列对称，马甲第二个半波上下翻转',()=>{
  for(const b of Object.values(bands)){
    const read=sampler(b);
    for(const p of expandBand(b)){
      assert.ok(read(p.at,p.cross));
      assert.equal(read(p.at,p.cross).type,read(p.at-b.period,p.cross).type);
      const shift=b.axis==='horizontal'?b.period/2:0;
      assert.equal(read(p.at,p.cross).type,read(p.at+shift,-p.cross).type);
    }
  }
  assert.equal(bands.umber.cells,bands.indigo.cells);
  assert.ok(bands.umber.span>bands.indigo.span);
});
test('背中蓝花隔行错半格，黄带波峰位于下一行花上方',()=>{
  const raised=(x,y)=>museumPick(x,y,1)[2]>.8;
  for(const a of [0,1,-1]){
    const cells=[-.197,-.087,0,.087,.197];
    for(const y of [.296,.416,.584,.704]){
      const counts=[0,1,2].map(b=>cells.filter(x=>raised(a+x+b*.5,y+b)).length);
      const count=y===.296||y===.704?2:3;
      assert.deepEqual(counts,[count,count,count]);
      assert.equal(raised(a+.087,y+1),false);
    }
    assert.ok(raised(a+.08,-.091)&&raised(a+.42,.091));
    assert.ok(!raised(a+.08,.091)&&!raised(a+.42,-.091));
  }
});
test('每组试样绑定同一图版的纹样、配色和原照，有独立纹理与法线',async()=>{
  assert.deepEqual(vestPlates[0].cm,repeat.map(n=>n*2));
  assert.deepEqual(vestPlates.map(p=>p.id),['lem','iv','vi','i','x']);
  assert.equal(vestClothPanel().match(/aria-pressed="true"/g).length,1);
  for(const p of vestPlates){
    const path=clothBase+p.id;
    assert.equal((await sharp(file(path+'-sample.webp')).metadata()).width,320);
    if(p.id==='lem')continue;
    assert.ok(p.url.endsWith('Sm_'+p.id.toUpperCase()+'_kostiumas.htm'));
    assert.match(p.image,/lnkc\.lt\/eknygos\/lt_kostiumas\/Foto\/Suvalkija\/Moterys\/.+\.jpg$/);
    for(const ext of ['.jpg','-normal.jpg']){
      const {width,height}=await sharp(file(path+ext)).metadata();
      assert.deepEqual([width,height],p.size);
    }
  }
});
test('马甲独立著录，保留两张原图、两项日期、登记号、许可和各处局部定位',async()=>{
  assert.equal(db.records.length,3);
  const {metadataPath,limis:v,detailViews}=r.museumObject;
  assert.deepEqual(v,JSON.parse(file(metadataPath)));
  assert.equal(v.id,1266187360);assert.equal(v.inventoryNo,'LEM AD 7241/2');
  assert.equal(v.primaryAccountingNo,'LEM LEM 54572/2');
  assert.equal(v.manufactureDateStr,'~1930 m.');
  assert.match(r.date_text,/1930–1932/);
  assert.equal(r.source.license,'CC BY-NC-ND 4.0');
  assert.deepEqual(r.media.map(m=>[m.width,m.height]),[[1954,2146],[2026,2071]]);
  for(const [i,m] of r.media.entries()){
    const {width,height}=await sharp(file(m.path)).metadata();
    assert.equal(m.width,width);assert.equal(m.height,height);
    assert.ok(m.originalUrl.includes('/'+v.digitalObjectDataList[i].media.highestQualityImage.id+'/'));
  }
  assert.equal(detailViews.length,8);
  assert.equal(limisDetails(r,String).match(/纸样第 1 页/g).length,4);
  for(const key of ['object-type-1-1','object-type-vest','feature-3','feature-pressed-pleats','feature-2','feature-stripes','feature-horizontal-stripes'])assert.ok(r.tagIds.includes(key));
});
test('苏瓦尔基亚按区域定位，文献、机构、LIMIS 与展品可互查',()=>{
  const origin=lemOrigin(r.id);
  assert.equal(origin.layer,'ethnic');assert.equal(origin.point,null);
  assert.equal(origin.href,'#/region/world-440/ethno/suvalkija');
  const data=structuredClone(db);
  includePrintBook(data);
  const graph=buildRelations({data});
  const url='#/asset/'+r.id;
  for(const other of ['#/region/world-440',origin.href,'#/research/item/lem-lithuania','#/research/item/limis',...r.related_ids.map(id=>'#/asset/'+id)]){
    assert.ok(graph.get(url).edges.some(e=>e.href===other),other);
    assert.ok(graph.get(other).edges.some(e=>e.href===url),other);
  }
});
test('平展与围合版保留六处真实折返、连续织纹、里布和前侧加硬层',()=>{
  const {model}=catalog.assets[r.id];
  assert.ok(skirtViews(model).folds);
  for(const variant of ['','_flat']){
    const data=file('/assets/models/'+model+variant+'.glb');
    assert.ok(data.length<20*1024*1024);
    const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
    const offset=28+data.readUInt32LE(12);
    const attr=(name,key='POSITION')=>{
      const index=g.meshes.find(m=>m.name===name).primitives[0].attributes[key];
      const a=g.accessors[index],w=key==='POSITION'?3:2;
      const start=offset+g.bufferViews[a.bufferView].byteOffset;
      return Array.from({length:a.count},(_,i)=>Array.from({length:w},(_,j)=>data.readFloatLE(start+4*(i*w+j))));
    };
    for(const side of ['R','L']){
      const name='Back '+side+' pressed peplum | 3 returns';
      const points=attr(name),n=points.length/33;
      // On a dressed torso X also reverses at the outer hip. Follow the
      // azimuth to count cloth returns without counting the turn at the side.
      const x=points.slice(-n).map(([x,,z])=>variant?Math.abs(x):Math.atan2(Math.abs(x),-z));
      const u=attr(name,'TEXCOORD_0').slice(-n).map(q=>q[0]);
      let folds=0;
      for(let i=1;i<n-1;i++){
        if(x[i-1]<x[i]&&x[i+1]<x[i])folds++;
        assert.equal(Math.sign(u[i+1]-u[i]),side==='R'?1:-1);
      }
      assert.equal(folds,3);
      for(const panel of ['Front '+side,'Back '+side]){
        assert.ok(attr(panel+' lining 1').length>100);
        assert.ok(attr(panel+' side support').length>100);
      }
      assert.ok(attr('Front '+side+' facing support').length>100);
    }
    if(variant){
      const widths=[attr('Front R cloth 0')[88][0],attr('Front R cloth 1').at(-1)[0],attr('Front R cloth 2').at(-1)[0]];
      assert.deepEqual(widths.map(x=>Math.round(2000*x)),[375,400,440]);
      assert.equal(Math.round(1000*(attr('Front R cloth 0')[0][1]-attr('Front R cloth 2').at(-89)[1])),520);
    }
  }
});

test('7241/1 以馆号去重，原始照片、十八处定位、区域、站馆与同套三件互通',async()=>{
  const a=db.records[2],{limis:v,detailViews,metadataPath}=a.museumObject;
  assert.equal(a.id,'WW-LIMIS-LEM-AD-7241-1');
  assert.deepEqual(v,JSON.parse(file(metadataPath)));
  assert.equal(v.primaryAccountingNo,'LEM LEM 54572/1');
  assert.equal(v.inventoryNo,'LEM AD 7241/1');
  assert.match(a.museumObject.dimensions,/77 cm.*腰宽 51 cm.*下摆宽 71 cm/);
  assert.equal(a.source.license,'CC BY-NC-ND 4.0');
  assert.equal(a.media.length,1);
  const {width,height}=await sharp(file(a.media[0].path)).metadata();
  assert.deepEqual([width,height],[1946,2155]);
  assert.equal(detailViews.length,18);
  assert.ok(detailViews.every(d=>d.objectId===1313847887&&d.x>0&&d.x<1&&d.y>0&&d.y<1));
  for(const tag of ['object-type-1-2','object-type-apron','feature-wool-yarn','feature-skaistgijos','feature-flower-inlay','feature-horizontal-stripes','lt-suvalkija'])assert.ok(a.tagIds.includes(tag));
  const graph=buildRelations({data:structuredClone(db)}),url='#/asset/'+a.id;
  for(const other of ['#/region/world-440',lemOrigin(a.id).href,'#/research/item/lem-lithuania','#/research/item/limis',...db.records.slice(0,2).map(r=>'#/asset/'+r.id)]){
    assert.ok(graph.get(url).edges.some(e=>e.href===other),other);
    assert.ok(graph.get(other).edges.some(e=>e.href===url),other);
  }
  for(const member of db.records)for(const peer of db.records)if(peer!==member){
    assert.equal(member.related_ids.filter(id=>id===peer.id).length,1);
    assert.ok(limisDetails(member,String).includes('href="#/asset/'+peer.id+'"'));
  }
  assert.match(limisDetails(a,String),/背面与系结为推定/);
  const proof=lemProof(a);
  assert.equal(proof.match(/data-proof-view=/g).length,16);
  assert.equal(proof.match(/data-proof-mode=/g).length,4);
  const {model}=proofPair(a);
  assert.deepEqual((await sharp(file(model[0])).metadata()).height,2800);
});
test('围系和平展版都沿布面量宽，十二花独立成网，系带与腰头共边',()=>{
  const model=catalog.assets[db.records[2].id].model;
  for(const flat of [true,false]){
    const data=file('/assets/models/'+model+(flat?'_flat':'')+'.glb');
    const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
    assert.equal(g.asset.extras.flat,flat);
    assert.equal(g.meshes.filter(m=>m.name.startsWith('Flower ')).length,12);
    const vertex=(name,i)=>{
      const mesh=g.meshes.find(m=>m.name===name);
      const a=g.accessors[mesh.primitives[0].attributes.POSITION];
      const start=28+data.readUInt32LE(12)+g.bufferViews[a.bufferView].byteOffset;
      return [0,1,2].map(k=>data.readFloatLE(start+12*i+4*k));
    };
    const width=(name,offset)=>{
      let d=0;
      for(let i=offset;i<offset+320;i++){
        const p=vertex(name,i);
        d+=Math.hypot(...vertex(name,i+1).map((x,j)=>x-p[j]));
      }
      return d;
    };
    const belt='Grey binding, 51 cm';
    assert.ok(Math.abs(width(belt,0)-.51)<.0001);
    assert.ok(Math.abs(width('Apron face',140*321)-.71)<.0005);
    assert.ok(Math.abs(vertex(belt,0)[1]-vertex('Apron face',140*321)[1]-.77)<1e-6);
    for(const side of [0,1])for(let i=0;i<=8;i++)
      assert.deepEqual(vertex('Continuous tie '+side,i),vertex(belt,i*321+side*320));
  }
});
