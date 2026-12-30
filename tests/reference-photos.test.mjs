import {buildServer} from '../server.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fixture from './fixtures/library-data.mjs';
import {normalizeModelCatalogRecords} from '../lib/model-catalog.mjs';
import {createAssetItems,createAssetPreview} from '../public/library/asset-preview.js';
import {catalogRecords,referenceHref,referencePhotos,validRegions} from '../public/library/reference-photos.js';
import {recordImages} from '../public/library/image-library.js';
import {buildRelations} from '../public/library/relations.js';
import {validateMotifsManifest,MOTIFS_SCHEMA} from '../public/motifs.js';

const data=structuredClone(fixture);
normalizeModelCatalogRecords(data);
const host='WW-UKR-001', source='/assets/ukrainian-source.jpg';
const legacy=data.motifs.map(m=>({id:m.legacy_record_id,parent_id:host,media:[{path:source}],notes:'保留个人补录'}));

test('旧配方不再生成影像卡或独立档案，保留底库和其他同图记录',()=>{
  const records=[...legacy,...data.records];
  assert.deepEqual(catalogRecords(records,data.motifs),data.records);
  assert.equal(records[0].notes,'保留个人补录');
  assert.deepEqual(catalogRecords(legacy,data.motifs),legacy);
  const items=createAssetItems({...data,records});
  assert.ok(!items.some(item=>legacy.some(old=>old.id===item.record?.id)));
  assert.equal(items.find(item=>item.id===host).presets.length,2);
  const gallery=recordImages([...records].reverse(),{},data.assets).filter(row=>row.cover===source);
  assert.equal(gallery.length,1);
  assert.equal(gallery[0].href,referenceHref(host));
});

test('配方及部件的框选在原图范围内，来源、复刻对象和旧入口对应',()=>{
  const photos=referencePhotos(data);
  const ukr=photos.find(p=>p.id===host);
  assert.equal(ukr.entries.length,8);
  assert.equal(photos.find(p=>p.id==='WW-MOS-001').entries.length,5);
  for(const photo of photos){
    for(const [id,boxes] of Object.entries(photo.parts)){
      assert.ok(data.assets[id]&&validRegions(boxes),id);
    }
  }
  for(const entry of data.motifs){
    assert.equal(entry.record_id,host);
    assert.equal(entry.source_image,ukr.path);
    assert.ok(ukr.parts[entry.component_id]);
    for(const regions of [[],[[0,0,101,1]],[[0,-1,1,1]],[[0,0,1,0]],[[1,2,3,NaN]]]){
      const entries=data.motifs.map(row=>row===entry?{...row,regions}:row);
      assert.throws(()=>validateMotifsManifest({entries,title:'配方',description:'',schema:MOTIFS_SCHEMA}),/regions/);
    }
  }
});

test('原图局部与复刻双向直达，旧链接按配方定位，图谱共用一个参考节点',()=>{
  const preview=createAssetPreview(data);
  for(const recipe of data.motifs){
    const direct=preview.render('asset:images-'+host,'all',new URLSearchParams({ref:recipe.id}));
    for(const prefix of ['','images-']){
      const old=preview.render('asset:'+prefix+recipe.legacy_record_id);
      assert.ok(old.includes(`data-ref-key="${recipe.id}" aria-pressed="true"`));
      assert.equal(old,direct);
    }
    assert.ok(direct.includes(`#/asset/${host}?preset=motif-${recipe.id}`));
    const preset=preview.render('asset:motif-'+recipe.id);
    assert.ok(preset.includes(referenceHref(host,recipe.id)));
    assert.ok(preset.includes(recipe.recipe));
    assert.ok(preview.render('asset:'+recipe.component_id).includes(referenceHref(host,recipe.component_id)));
  }
  const graph=buildRelations({data,state:{}});
  const page=referenceHref(host);
  assert.equal(graph.get(page).edges.filter(e=>e.label==='被引用于').length,7);
  assert.ok(graph.get('#/asset/'+host+'-C04').edges.some(e=>e.href===page&&e.label==='参考实物'));
});

test('管理列表筛选时也能找到原图，隐藏生成条目并保留按编号调阅原始记录的途径',async t=>{
  const records=[...data.records.filter(r=>r.id===host||r.parent_id===host),...legacy];
  const server=buildServer({
    count:()=>records.length,
    list:({q})=>records.filter(r=>!q||r.id.includes(q)),
    get(id){
      const record=records.find(r=>r.id===id);
      return record?{record,children:records.filter(r=>r.parent_id===id)}:null;
    }
  },{auth:{current:()=>null}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const read=async path=>(await fetch('http://127.0.0.1:'+server.address().port+'/api/records'+path)).json();
  const filtered=await read('?q='+host+'-M');
  assert.equal(filtered.count,0);
  assert.equal(filtered.total,7);
  assert.equal((await read('/'+host)).children.length,6);
  assert.equal((await read('/'+legacy[1].id)).record.notes,'保留个人补录');
});
