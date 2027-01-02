import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formChoices,clothChain} from '../public/library/museum-fit.js';
import {cutWaist,hangingSkirt,clearSeat} from '../public/library/doll-skirt.js';
import {samShirt} from '../public/library/sam-shirt.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {prepareCutDoll,poseCutArm} from '../public/experience/flat-cut/doll-body.js';
import {fitSamLayer,samWaist} from '../public/library/sam-fit.js';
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
    if(!entry.staticPreview)continue;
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

test('SAM 衬衣按肩肘腕放码，保留套装顶点顺序和袖口宽度',()=>{
  const form={W:samWaist,S:1.936,H:2.66,doll:true,elbow:{x:.359,y:1.53,z:0},wrist:{x:.482,y:1.244,z:.025}};
  const source=samShirt(),fitted=samShirt(form);
  for(const [i,part] of fitted.entries()){
    assert.equal(part.position.length,source[i].position.length);
    assert.deepEqual(part.indices,source[i].indices);
    assert.ok(part.position.every(Number.isFinite));
    if(i===0)continue;
    const ring=part.position.slice(-73*3);
    const xs=ring.filter((_,j)=>j%3===0),ys=ring.filter((_,j)=>j%3===1);
    const mid=a=>(Math.max(...a)+Math.min(...a))/2;
    assert.ok(Math.abs(mid(xs)-(i===1?-1:1)*form.wrist.x)<.025);
    assert.ok(Math.abs(mid(ys)-form.wrist.y-.05)<.01);
    assert.ok(Math.max(...xs)-Math.min(...xs)>.15);
  }
});

test('SAM 转身时同高处的围裙、格裙与垂带保持由内向外的层次',()=>{
  const form={W:samWaist,S:1.936,doll:true};
  const depth=name=>{
    const p=[0,.52,.35];
    fitSamLayer(p,[0,.3,.18],name,form);
    return p[2];
  };
  assert.ok(depth('Skirt_full')<depth('Apron_five_borders'));
  assert.ok(depth('Apron_five_borders')<depth('Belt_long'));
  assert.equal(depth('Belt_long'),depth('Belt_long_picks'));
});

test('SAM 合并文件不可达时从原五件及试配衬衣恢复，保留版本号',async t=>{
  const bytes=new Uint8Array(20);
  bytes.set([103,108,84,70]);bytes[8]=20;
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url.href);
    return url.pathname.endsWith('_set.glb')?new Response('',{status:503}):new Response(bytes);
  });
  const data=await downloadPreview(new URL('https://wiki.invalid/assets/models/sam_eo_23_set.glb?v=abc'),new AbortController().signal,()=>{});
  assert.equal(data.length,6);
  assert.equal(new Set(calls).size,7);
  assert.ok(calls.some(url=>url.endsWith('sam_eo_23_shirt.glb?v=abc')));
  assert.ok(calls.every(s=>s.endsWith('?v=abc')));
});

test('试穿与平裁共用溜肩蒙皮，保持原颈部和逐段下落的上臂',async()=>{
  const bytes=asset('../experience/profile-granddaughter.glb');
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const neck=scene.getObjectByName('Neck'),original=neck.scale.clone();
  prepareCutDoll(scene);
  for(const side of ['L','R'])poseCutArm(scene,side,0);
  scene.updateMatrixWorld(true);
  assert.deepEqual(neck.scale,original);
  for(const side of ['L','R']){
    const arm=scene.getObjectByName('PreviewArm'+side);
    assert.ok(arm.isSkinnedMesh);
    const y=i=>arm.getVertexPosition(33*i+(side==='L'?24:8),new Vector3()).y;
    assert.ok(y(0)>y(3)+.07);
  }
});

test('SAM 小人以参考图的腰线与裙长为准',()=>{
  const p=[0,0,0,0,0,0];
  fitSamLayer(p,[0,.914,.11,0,.009,.19],'Skirt_full',{doll:true,W:samWaist,S:1.936});
  assert.ok(Math.abs((2.64-p[1])/2.64-575/1361)<.005);
  assert.ok(Math.abs((2.64-p[4])/2.64-1199/1361)<.01);
});

test('平裁小人半裙固定自然腰，重力预垂、转身滞后和停转后回稳',()=>{
  assert.equal(cutWaist,1.52);
  const cloth=hangingSkirt(cutWaist,1.26,.47);
  const base=[0,cutWaist,.16,0,1.18,.246,0,.26,.362,.46,.26,0];
  const p=base.slice(),follow=cloth.bind(base);
  follow(p);
  const rest=p.slice();
  assert.ok(rest[7]<base[7]);
  for(let frame=0;frame<16;frame++)cloth.advance(1/60,.08);
  follow(p);
  assert.deepEqual(p.slice(0,3),base.slice(0,3));
  assert.ok(p[6]<rest[6]-.04);
  assert.ok(Math.abs(p[6]-rest[6])>Math.abs(p[3]-rest[3]));
  assert.ok(Math.hypot(p[9],p[11])<.56);
  for(let frame=0;frame<158;frame++)cloth.advance(1/60,0);
  follow(p);
  assert.deepEqual(p,rest);
  assert.equal(cloth.advance(1/60,0),false);
});

test('贴近大腿的褶谷向外让位，腰头和裙摆不受挤压',()=>{
  const p=[.195,cutWaist,0,.16,1.12,.105,.36,.26,0];
  clearSeat(p,cutWaist);
  assert.ok(p[3]>.16&&p[5]>.105);
  assert.equal(p[0],.195);
  assert.equal(p[6],.36);
});
