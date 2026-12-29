import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atlasRecords} from '../public/atlas.js';
import {recordCard,regionCardGrid} from '../public/library/region-entry-cards.js';
import {addLimisSkirts} from '../lib/limis-skirt.mjs';
import {limisDetails} from '../public/library/limis.js';
import {loadLibraryAssets} from '../lib/library-assets.mjs';
import {fileURLToPath} from 'node:url';

const db={records:[]};
addLimisSkirts(db);
const skirt=db.records.find(r=>r.id==='WW-LIMIS-LEM-AD-1062');
test('1062 的局部索引固定到两份图档，换序不改变来源',()=>{
  const {detailViews,limis}=skirt.museumObject;
  assert.equal(detailViews.length,8);
  assert.equal(skirt.media.length,2);
  assert.deepEqual(new Set(detailViews.map(d=>d.objectId)),new Set(limis.digitalObjectDataList.map(d=>d.id)));
  for(const {x,y,zoom} of detailViews)assert.ok(x>0&&x<1&&y>0&&y<1&&zoom>1&&zoom<=6);
  const copy=structuredClone(skirt);
  copy.media.reverse();
  const html=limisDetails(copy,String);
  assert.equal(html.match(/data-lem-detail=/g).length,8);
  assert.match(html,/data-lem-detail="0"[^>]*>\s*<span><img[^>]*lem-ad-1062-2\.jpg/);
  assert.match(html,/绒带接头/);
  assert.ok(!limisDetails(db.records.find(r=>r!==skirt),String).includes('data-lem-detail'));
});
test('机构与展览卡片仅为可读取的模型给出独立的三面立方体链接',async()=>{
  const {assets}=await loadLibraryAssets(fileURLToPath(new URL('../public/',import.meta.url)));
  const records=atlasRecords({data:{...db,records:structuredClone(db.records),assets}}).filter(r=>r.collection_id==='limis');
  const html=regionCardGrid(records.map(recordCard));
  assert.equal((html.match(/class="region-model-link"/g)||[]).length,5);
  assert.equal((html.match(/data-symbol="models"/g)||[]).length,5);
  assert.ok(html.includes('</a><a class="region-model-link" href="#/asset/'+skirt.id+'?view=model"'));
  assert.ok(!html.includes('1506?view=model'));
  assert.ok(!recordCard(skirt,{[skirt.id]:{model:'missing',modelAvailable:false}}).modelHref);
});
test('1062 的毛线短束逐一闭合，绒带有绒面反射、法线与短绒',()=>{
  const data=readFileSync(new URL('../public/assets/models/lem_ad_1062.glb',import.meta.url));
  const length=data.readUInt32LE(12),g=JSON.parse(data.subarray(20,20+length));
  const mat=g.materials.find(m=>m.name==='Black velvet');
  assert.ok(mat.normalTexture&&mat.extensions.KHR_materials_sheen);
  assert.ok(g.meshes.find(m=>m.name==='Velvet pile'));
  for(const name of ['Skaistgijos · crimson','Skaistgijos · ivory','Ochre marker']){
    const p=g.meshes.find(m=>m.name===name).primitives[0];
    const a=g.accessors[p.indices],view=g.bufferViews[a.bufferView];
    const Index=a.componentType===5123?Uint16Array:Uint32Array;
    const indices=new Index(data.buffer,data.byteOffset+length+28+view.byteOffset,a.count);
    assert.ok(g.materials[p.material].pbrMetallicRoughness.baseColorTexture);
    assert.equal(a.count/84,g.accessors[p.attributes.POSITION].count/16);
    const paired=new Map();
    for(let i=0;i<84;i++){
      const first=indices[i],second=indices[i%3===2?i-2:i+1];
      const key=[Math.min(first,second),Math.max(first,second)].join('-');
      paired.set(key,(paired.get(key)||0)+(first<second?1:-1));
    }
    assert.ok([...paired.values()].every(n=>n===0));
  }
});
