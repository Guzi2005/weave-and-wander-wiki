import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAssetItems,createAssetPreview} from '../public/library/asset-preview.js';
import data from './fixtures/library-data.mjs';
const bytes=readFileSync(new URL('../public/assets/models/mosuo_insole_001.glb',import.meta.url));
const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length)),bin=bytes.subarray(28+length);
const point=(accessor,i)=>{const a=doc.accessors[accessor],v=doc.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12);return [0,1,2].map(k=>bin.readFloatLE(offset+4*k));};

test('standalone insole has no character actions and its closed binding keeps a constant radius',()=>{
  assert.equal(doc.animations?.length||0,0);
  const edge=doc.nodes.find(n=>n.name==='MosuoInsoleBinding'),p=doc.meshes[edge.mesh].primitives[0],a=doc.accessors[p.attributes.POSITION];
  const {sides}=doc.extras.wwInsole;
  assert.ok(a.count>1000);
  for(let i=0;i<a.count;i+=sides){
    const ring=Array.from({length:sides},(_,j)=>point(p.attributes.POSITION,i+j));
    const center=[0,1,2].map(k=>ring.reduce((sum,v)=>sum+v[k],0)/sides);
    for(const v of ring)assert.ok(Math.abs(Math.hypot(...v.map((n,k)=>n-center[k]))-.006)<1e-6);
  }
  const ensemble=readFileSync(new URL('../public/assets/models/mosuo_ensemble.glb',import.meta.url)),d=JSON.parse(ensemble.subarray(20,20+ensemble.readUInt32LE(12)));
  assert.ok(d.animations.some(a=>a.name==='handwork'));
});

test('insole detail uses static controls, central ensemble stickers and accessible icon downloads',()=>{
  const item=createAssetItems(data).find(item=>item.id==='WW-MOS-001-P01');
  assert.equal(item.asset.staticPreview,true);
  const html=createAssetPreview(data).render('asset:'+item.id);
  assert.doesNotMatch(html,/id="motion-mode"|暂停动作|待机/);
  assert.match(html,/ap-related-center[^>]*href="#\/asset\/WW-MOS-001"/);
  for(const id of ['C01','C02','C03','P01'])assert.match(html,new RegExp('href="#/asset/WW-MOS-001-'+id+'"'));
  const group=html.match(/<nav class="ap-related-stickers"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(group&&!group.includes('ap-format'));
  assert.match(html,/class="ap-download-icon"[^>]*aria-label="下载模型"[^>]*><svg/);
  assert.doesNotMatch(html,/>下载模型 ↓</);
});
