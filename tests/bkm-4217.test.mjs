import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {lemProof} from '../public/library/lem-proof.js';
import {skirtViews} from '../public/library/lem-study.js';

const file=path=>new URL('../public'+path,import.meta.url);
const id='WW-4DC-LT-FIG-15';
const entry=JSON.parse(readFileSync(file('/assets/catalog.json'))).assets[id];

test('BKM GEK 4217 保留原图、出处和五个视角，正交投影与图版轮廓相符',async t=>{
  const db={records:[]};
  addFourDCultureRecords(db);
  const record=db.records.find(r=>r.id===id);
  assert.match(JSON.stringify(record),/BKM GEK 4217/);
  assert.equal(record.media[0].path,'/assets/research/4dculture/lt-15.png');
  assert.deepEqual(Object.keys(skirtViews(entry.model)),['front','side','top','edge','inside']);
  const proof=lemProof(record);
  assert.match(proof,/整帽轮廓.*冠顶.*窄檐/);
  assert.match(proof,/复刻层不透明度/);
  const photo=await sharp(readFileSync(file(record.media[0].path))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([photo.info.width,photo.info.height],[229,204]);
  // Plate area in the 4DCulture frame, using a single scale for both axes.
  const mask=await sharp(readFileSync(file(entry.cover))).resize(167).extractChannel('alpha').raw().toBuffer();
  let intersection=0,union=0;
  for(let y=0;y<159;y++)for(let x=0;x<167;x++){
    const k=4*((y+27)*229+x+29);
    const a=photo.data[k+3]>127&&photo.data[k]<120,b=mask[167*y+x]>127;
    if(a&&b)intersection++;
    if(a||b)union++;
  }
  t.diagnostic('轮廓交并比 '+(intersection/union).toFixed(4));
  assert.ok(intersection/union>.97);
});

test('毡壳由外冠绕过檐缘接回内冠，表面、双排缝线与纤维均可独立读取',()=>{
  const glb=readFileSync(file('/assets/models/'+entry.model+'.glb'));
  assert.equal(glb.readUInt32LE(8),glb.length);
  const end=20+glb.readUInt32LE(12);
  const doc=JSON.parse(glb.subarray(20,end));
  assert.equal(doc.asset.extras.inventory,'BKM GEK 4217');
  assert.equal(doc.asset.extras.estimatedHeadCm,57);
  const [shell,marks,fibres]=doc.meshes;
  assert.deepEqual(entry.focusNodes,[shell.name]);
  assert.match(marks.name,/Double row of brim stitches/);
  assert.match(fibres.name,/felt fibres/);
  const {attributes,material}=shell.primitives[0];
  assert.ok(doc.materials[material].normalTexture);
  function values(key,n){
    const acc=doc.accessors[attributes[key]],view=doc.bufferViews[acc.bufferView];
    return new Float32Array(glb.buffer,glb.byteOffset+end+8+view.byteOffset,acc.count*n);
  }
  const xyz=values('POSITION',3);
  assert.ok(xyz.every(Number.isFinite)&&values('TANGENT',4).every(Number.isFinite));
  // Opposite sides of the 12-step rim, with one shared vertex at each pole.
  const point=(row,i)=>xyz.slice(3*(1+row*321+i),3*(2+row*321+i));
  for(const row of [25,60,100,120]){
    for(const i of [0,80,160,240]){
      const outer=point(row,i),inner=point(252-row,i);
      const thickness=Math.hypot(...outer.map((x,j)=>x-inner[j]));
      assert.ok(thickness>.002&&thickness<.005);
    }
  }
});
