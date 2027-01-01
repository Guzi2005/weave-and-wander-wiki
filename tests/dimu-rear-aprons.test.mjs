import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addDimuRecords} from '../lib/dimu.mjs';
import {createStyleItems} from '../public/library/style-catalog.js';
import {plainApron} from '../public/library/plain-apron.js';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {rearPresets} from '../public/library/rear-apron.js';
import {skirtViews} from '../public/library/lem-study.js';
const file=path=>readFileSync(new URL('../public/'+path,import.meta.url));

test('BM78875 保留瑞典文、六张馆图和使用地层级，重复补录不新增',()=>{
  const db={records:[]};addDimuRecords(db);addDimuRecords(db);
  assert.equal(db.records.length,1);
  const [r]=db.records;
  assert.equal(r.source.site_id,'boras-museums');
  assert.equal(r.source.website_id,'digitaltmuseum');
  assert.equal(r.museumObject.maker,undefined);
  assert.match(r.museumObject.dimu.about,/17,3 cm/);
  assert.deepEqual(r.tagIds.slice(0,4),['world-752','se-vastergotland','se-marks-harad','se-kungsater']);
  assert.equal(new Set(r.media.map(p=>p.originalUrl)).size,6);
  r.media.forEach(p=>assert.ok(file(p.path).length>10000));
  assert.equal(skirtViews('bm78875').lining[0],'裙摆内侧');
});
test('BM78875 闭合贴边、腰围与展开下摆符合馆录',()=>{
  const bytes=file('assets/models/bm78875.glb'),len=bytes.readUInt32LE(12);
  const doc=JSON.parse(bytes.subarray(20,20+len));
  const points=name=>{
    const a=doc.accessors[doc.meshes.find(m=>m.name===name).primitives[0].attributes.POSITION];
    const start=bytes.byteOffset+28+len+doc.bufferViews[a.bufferView].byteOffset;
    return new Float32Array(bytes.buffer,start,3*a.count);
  };
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' / '+b);
  const ring=(p,start)=>{
    let sum=0;
    for(let j=start+3;j<=start+640*3;j+=3)sum+=Math.hypot(p[j]-p[j-3],p[j+2]-p[j-1]);
    close(p[start],p[start+640*3]);close(p[start+2],p[start+640*3+2]);
    return sum;
  };
  const skirt=points('Skirt'),band=points('Waistband'),facing=points('InnerFacing173mm');
  close(band[1],.94);close(band[1]-skirt[1],.025);close(facing[1]-facing.at(-2),.173);
  close(ring(skirt,0),.8);close(ring(skirt,skirt.length-641*3),2.83);
  for(let i=0;i<facing.length;i+=641*3)ring(facing,i);
});
test('围裙目录包含基础围裙、两款屁股帘和邦典，试穿与平铺使用同一腰头',()=>{
  const items=createStyleItems([{id:'plain-apron',label:'基础围裙',group:'aprons'},...Object.keys(rearPresets).map(id=>({id,group:'rear-aprons',label:id}))]);
  const apron=items.find(row=>row.id==='node-aprons');
  assert.equal(apron.children.find(c=>c.title==='邦典').children[0].id,'node-bangdian');
  assert.equal(apron.children.find(c=>c.title==='屁股帘').children.length,2);
  const form=createForm(Uint8Array.from(file('experience/flat-cut/forms.bin')).buffer,'toddler').userData.form;
  for(const apronStyle of Object.keys(rearPresets)){
    const obj=plainApron({apronStyle},form);
    const band=obj.getObjectByName('RearApronWaist').geometry.attributes.position.array;
    const body=obj.getObjectByName('RearApronPanel').geometry.attributes.position.array;
    const before=band.slice(),top=body.slice(0,81*3);
    obj.userData.advance(.02,.13);
    assert.deepEqual(band,before);assert.deepEqual(body.slice(0,81*3),top);
    assert.ok(body.every(Number.isFinite));assert.ok(body[2]<0);
    const flat=plainApron({apronStyle,flat:true},form);
    const g=flat.getObjectByName('RearApronPanel').geometry;g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.max.x-g.boundingBox.min.x-rearPresets[apronStyle].width)<1e-5);
  }
});
