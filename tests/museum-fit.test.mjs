import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formChoices,clothChain} from '../public/library/museum-fit.js';
import {downloadPreview} from '../public/library/model-download.js';
import {contactFit} from '../public/library/lem-contact.js';
import {lemProof} from '../public/library/lem-proof.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const asset=path=>readFileSync(new URL('../public/assets/'+path,import.meta.url));

test('7241/4 小领和袖身是穿透孔，前后面和三个局部可检验',()=>{
  const buf=asset('models/lem_ad_7241_4.glb');
  const doc=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
  const holes=doc.materials.filter(m=>m.alphaMode==='MASK');
  assert.equal(holes.length,2);
  for(const part of ['Fall','Sleeve','Wrist','EyeFastener0']){
    assert.equal(doc.meshes.filter(m=>m.name.startsWith('Shirt_'+part+'_')).length,2);
  }
  const proof=lemProof({id:'WW-LIMIS-LEM-AD-7241-4'});
  for(const name of ['领角花孔','袖身花孔','袖口与扣眼','差异'])assert.ok(proof.includes(name));
  for(const i of [1,2])assert.ok(asset('research/limis/lem-ad-7241-4-proof-'+i+'.webp').length>10000);
});

test('原尺寸与三种试穿体型覆盖已数字化的静态馆藏服饰',()=>{
  for(const [id,entry] of Object.entries(catalog.assets)){
    if(!entry.staticPreview||!/^WW-(LIMIS|4DC|RO|DIMU)/.test(id))continue;
    const controls=formChoices(entry.model);
    for(const k of ['source','female','child','doll'])assert.ok(controls.includes('data-fit-form="'+k+'"'),id);
  }
});

test('袖窿和腰头接触在层间产生反力，远处自由点不动',()=>{
  const shirt={name:'Shirt_Front',p:[.1,1.14,.08,0,.85,.1]};
  const skirt={name:'Skirt_full',p:[0,.85,.09]};
  const vest={name:'Vest_Front',p:[.1,1.14,.07,.1,1.14,.073,0,.85,.08,0,.79,.18,0,.35,.19]};
  contactFit([shirt,skirt,vest]);
  assert.ok(vest.p[2]>.08&&skirt.p[2]>.1&&vest.p[8]>skirt.p[2]);
  assert.ok(Math.abs(vest.p[5]-vest.p[2]-.003)<1e-6);
  assert.ok(vest.p[11]>.18&&vest.p[11]<.181); // adjacent cloth transmits tension
  assert.equal(vest.p.at(-1),.19);
});

test('下摆受转动惯性和重力驱动，腰头固定，停止后回稳',()=>{
  const chain=clothChain(.84,t=>.04*t);
  chain.advance(.016,.24);
  assert.ok(chain.rows.at(-1).x<0);
  for(let i=0;i<180;i++){
    chain.advance(1/60,0);
    assert.equal(chain.rows[0].x,0);
    for(const r of chain.rows)assert.ok(Number.isFinite(r.y)&&Math.abs(r.x)<.041);
  }
  assert.equal(chain.rows.at(-1).x,0);
});

test('SAM 合并文件不可达时从独立的五个部件恢复，保留版本号',async t=>{
  const bytes=new Uint8Array(20);
  bytes.set([103,108,84,70]);bytes[8]=20;
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url.href);
    return url.pathname.endsWith('_set.glb')?new Response('',{status:503}):new Response(bytes);
  });
  const data=await downloadPreview(new URL('https://wiki.invalid/assets/models/sam_eo_23_set.glb?v=abc'),new AbortController().signal,()=>{});
  assert.equal(data.length,5);
  assert.equal(new Set(calls).size,6);
  assert.ok(calls.every(s=>s.endsWith('?v=abc')));
});
