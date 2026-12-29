import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {coatBlock} from '../public/library/nmp-cut.js';
import {buildNmp} from '../public/library/nmp-model.js';

function joined(a,b){
  assert.ok(a.every((x,i)=>Number.isFinite(x)&&Math.abs(x-b[i])<1e-6),a+' / '+b);
}

test('史前馆两件上衣的布幅比例、肩折、腋下接袖和袖底缝在展开及人台上保持闭合',()=>{
 for(const short of [true,false])for(const flat of [true,false])for(const wear of flat?[false]:[true,false]){
  for(const [width,length,sleeve] of [[1,1,1],[1.25,.75,1.3],[.88,1.25,.8]]){
   const {H,W,arm,reach,neckU,surface,sleeve:armAt}=coatBlock(short,{flat,wear,width,length,sleeve});
   if(width===1){
    const ratio=(2*W+2*reach)/H;
    assert.ok(Math.abs(ratio-(short?903/257:792/502))<.04);
   }
   for(const s of [-1,1])for(let i=0;i<=32;i++){
    const u=i/32;
    const q=neckU+(1-neckU)*u;
    joined(surface(s,true,q,0),surface(s,false,q,0));
    joined(surface(s,true,1,arm/H+(1-arm/H)*u),surface(s,false,1,arm/H+(1-arm/H)*u));
    for(const edge of [0,1])joined(armAt(s,true,edge,u),armAt(s,false,edge,u));
    for(const b of [true,false])joined(surface(s,b,1,u*arm/H),armAt(s,b,u,0));
   }
  }
 }
});

test('只在北势群长衣附加领铃、三对系绳和带孔珠穗，翻襟保留独立里外织纹',async()=>{
 for(const id of ['atayal-coat','seediq-shirt']){
  const long=id==='atayal-coat';
  const obj=buildNmp(id,{inside:true,flat:true});
  const textures=new Set(obj.children.map(o=>o.material?.name).filter(Boolean));
  assert.equal(textures.size,long?6:5);
  for(const name of textures){
   const path=new URL('../public/assets/research/nmp-oceania/weaves/'+name+'.webp',import.meta.url);
   const {width,height}=await sharp(readFileSync(path)).metadata();
   assert.ok(width>=704&&height>=1152);
  }
  assert.equal(obj.children.filter(o=>o.name==='Brass bell').length,long?16:0);
  assert.equal(obj.children.filter(o=>o.name==='Braided red tie').length,long?6:0);
  assert.equal(obj.children.filter(o=>o.name==='Button strand').length,long?80:0);
  if(long){
   const buttons=obj.getObjectByName('Hem buttons');
   assert.equal(buttons.count,80);
   assert.equal(buttons.geometry.parameters.shapes.holes.length,2);
   obj.userData.advance(1/30,.08,false);
   assert.ok(buttons.instanceMatrix.array.every(Number.isFinite));
  }
 }
});

test('长衣在默认试穿时包住人台裙腰，平展参数不受试穿避让影响',()=>{
 const p={wear:true,length:1,width:1,sleeve:1};
 const block=coatBlock(false,p);
 for(const side of [-1,1])for(const rear of [true,false]){
  for(let i=0;i<=32;i++){
   const [x,,z]=block.surface(side,rear,i/32,.66);
   assert.ok(Math.hypot(x/.288,z/.213)>1);
  }
 }
 const flat=coatBlock(false,{...p,flat:true});
 assert.equal(flat.surface(1,false,1,1)[0],.346);
});
