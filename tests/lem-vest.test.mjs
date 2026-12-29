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
import catalog from '../public/assets/catalog.json' with {type:'json'};
const file=path=>readFileSync(new URL('../public'+path,import.meta.url));
const db={records:[]};
addLemVest(db);addLemVest(db);
const [r]=db.records;
test('马甲独立著录，保留两张原图、两项日期、登记号、许可和各处局部定位',async()=>{
  assert.equal(db.records.length,1);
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
