import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addLemVest} from '../lib/lem-vest.mjs';
import {normalizeModelCatalogRecords} from '../lib/model-catalog.mjs';
import {addLimisSkirts} from '../lib/limis-skirt.mjs';
import {lemProof,proofPair} from '../public/library/lem-proof.js';
import {downloadModel} from '../public/library/model-download.js';
import {modelControls} from '../public/library/asset-detail-ui.js';
import {modelGallery} from '../public/library/model-gallery.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const id='WW-LIMIS-LEM-AD-7241';
const bytes=path=>readFileSync(new URL('../public'+path,import.meta.url));
test('7241 合穿试作四件齐备，四份原始馆录均可回查',()=>{
  const db={records:[]};
  addLemVest(db);
  normalizeModelCatalogRecords(db);
  normalizeModelCatalogRecords(db);
  const family=db.records.filter(r=>r.id.startsWith(id));
  assert.equal(family.length,5);
  assert.equal(family.find(r=>r.id===id).related_ids.length,4);
  assert.deepEqual(family.filter(r=>r.parent_id===id).map(r=>r.id.at(-1)).sort(),['1','2','3','4']);
  const rows=family.filter(r=>catalog.assets[r.id]).map(r=>({...r,record:r,kind:'models',asset:catalog.assets[r.id]}));
  assert.equal(rows.length,5);
  const html=modelGallery(rows,()=>'<span>单件</span>');
  assert.match(html,/苏瓦尔基亚女装/);
  assert.equal(html.match(/单件/g).length,4);
  const controls=modelControls(rows.find(r=>r.id===id));
  assert.equal(controls.match(/data-lem-layer/g).length,4);
  assert.match(controls,/后腰六褶/);
});

test('合穿模型保留六道后褶、十二朵花和接合的两端系带',()=>{
  const b=bytes('/assets/models/lem_ad_7241_set.glb');
  assert.ok(b.length<20*1024*1024);
  const len=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+len));
  const positions=prefix=>{
    const m=doc.meshes.find(m=>m.name.startsWith(prefix));
    const a=doc.accessors[m.primitives[0].attributes.POSITION];
    return new Float32Array(b.buffer,b.byteOffset+28+len+doc.bufferViews[a.bufferView].byteOffset,a.count*3);
  };
  assert.equal(doc.meshes.filter(m=>m.name.startsWith('Apron_Flower')).length,12);
  assert.equal(doc.meshes.filter(m=>m.name.includes('pressed peplum | 3 returns')).length,2);
  const band=positions('Apron_Grey');
  for(const end of [0,1]){
    const p=positions('Apron_Continuous tie '+end);
    for(let i=0;i<9;i++){
      const j=(i*321+320*end)*3;
      assert.deepEqual(p.slice(i*3,i*3+3),band.slice(j,j+3));
    }
  }
});

test('1045 花心叠合使用馆图和新模型的微距投影',()=>{
  const db={records:[]};
  addLimisSkirts(db);
  const skirt=db.records.find(r=>r.id==='WW-LIMIS-LEM-AD-1045');
  const pair=proofPair(skirt);
  assert.match(pair.photo[0],/1045-1.jpg$/);
  assert.match(pair.model[0],/1045-proof-3.webp$/);
  assert.ok(bytes(pair.model[0]).length>10000);
  assert.match(lemProof(skirt),/斜向错行/);
});

test('三维资源遇到错误正文或截断重取一次，取消加载不重试',async t=>{
  const raw=bytes('/assets/models/lem_ad_1045.glb').subarray(0,32);
  const ok=Buffer.from(raw);ok.writeUInt32LE(ok.length,8);
  const ctrl=new AbortController(),progress=[];
  const fetch=t.mock.method(globalThis,'fetch',async (_url,{cache})=>new Response(cache==='reload'?ok:raw));
  const result=await downloadModel('/test.glb',ctrl.signal,s=>progress.push(s));
  assert.equal(fetch.mock.callCount(),2);
  assert.deepEqual(Buffer.from(result),ok);
  assert.ok(progress.some(s=>s.includes('重试')));
  fetch.mock.mockImplementation(async()=>new Response('<html>error</html>'));
  await assert.rejects(downloadModel('/test.glb',ctrl.signal,()=>{}),/GLB incomplete/);
  assert.equal(fetch.mock.callCount(),4);
  ctrl.abort();
  await assert.rejects(downloadModel('/test.glb',ctrl.signal,()=>{}),{name:'AbortError'});
  assert.equal(fetch.mock.callCount(),4);
});
