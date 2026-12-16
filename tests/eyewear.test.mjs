import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {eyewear,defaultsFor,controlsFor} from '../public/library/eyewear.js';
import {buildGlasses,updateEyewear} from '../public/library/eyewear-model.js';
import {eyewearIcon} from '../public/library/eyewear-icons.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {addEyewearRecords} from '../lib/eyewear.mjs';
import {eyewearResources} from '../public/library/eyewear-resources.js';
import {normalizePreferences} from '../cloud/accounts.mjs';
import {PROFILE_NODE_CATALOG} from '../public/library/profile-wardrobe-nodes.js';
import * as T from '../public/vendor/three/build/three.module.js';

const file=path=>new URL('../public'+path,import.meta.url);
const manifest=JSON.parse(readFileSync(file('/assets/node-styles/manifest.json'))).entries;
const nodes=manifest.filter(e=>e.group==='eyewear');
const data={records:[],assets:{},motifs:[],nodes};
addEyewearRecords(data);
addEyewearRecords(data);
const preview=createAssetPreview(data);

test('眼镜分类、单卡、导出文件、个人换装、账号持久化采用相同的款式编号',()=>{
  assert.equal(nodes.length,11);
  assert.equal(data.records.length,8);
  const page=preview.render('asset:node-eyewear');
  for(const {id,shape,record} of eyewear){
    const entry=nodes.find(e=>e.id===id);
    assert.ok(page.includes('#/asset/node-'+id));
    assert.ok(PROFILE_NODE_CATALOG.some(c=>c.id===id&&c.tab==='eyewear'));
    const html=preview.render('asset:node-'+id);
    assert.equal(html.includes('data-ai-section="node-'+id+':notes"'),Boolean(record));
    assert.equal(html.includes('形制与佩戴'),Boolean(record));
    assert.equal(html.includes('data-section-cite='),Boolean(record));
    if(record){
      for(const [markup,key] of [[html,'node-'+id+':notes'],[preview.render('asset:'+record),record+':description']]){
        assert.ok(markup.includes('data-ai-section="'+key+'"'));
        assert.match(markup,/data-content-origin="original-edited"/);
        assert.ok(markup.includes('data-section-cite='));
        assert.ok(markup.includes(data.records.find(r=>r.id===record).source.url));
      }
    }
    assert.ok(html.includes('data-eyewear="'+id+'"'));
    assert.equal(entry.record_id??null,record);
    assert.ok(existsSync(file(entry.image)));
    const recipe=JSON.parse(readFileSync(file(entry.recipe)));
    assert.equal(recipe.parameters.frameShape,shape);
    assert.equal(recipe.record_id,record);
    const bytes=readFileSync(file('/assets/models/'+entry.model+'.glb'));
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
    assert.equal(doc.nodes.filter(n=>n.name.startsWith('GlassesLens')).length,shape==='snow'?0:shape==='monocle'?1:2);
    const wardrobe={glasses:'on',...defaultsFor(shape)};
    assert.deepEqual(JSON.parse(normalizePreferences({wardrobe},{},{role:'reader'})[2]),wardrobe);
    for(const [key] of controlsFor(shape).specs)assert.ok(html.includes('data-acc="'+key+'"'));
    assert.ok(!eyewearIcon(shape,'<script>','red"').includes('<script>'));
  }
});

test('影像著录、实物尺寸、站点和机构双向关联',()=>{
  for(const r of data.records){
    const entry=nodes.find(n=>n.record_id===r.id);
    const html=preview.render('asset:'+r.id);
    assert.ok(html.includes('#/asset/node-'+entry.id));
    assert.ok(html.includes('data-ai-section="'+r.id+':description"'));
    assert.ok(preview.render('asset:node-'+entry.id).includes('#/asset/'+r.id));
    assert.ok(r.museumObject.dimensions&&r.museumObject.material&&r.date_text);
    assert.ok(r.citations.length&&r.citations.every(c=>html.includes(c.url)));
    assert.ok(existsSync(file(r.media[0].path)));
    const org=eyewearResources.find(e=>e.id===r.source.site_id);
    const site=eyewearResources.find(e=>e.id===r.source.website_id);
    assert.ok(org&&site&&existsSync(file(site.logo)));
    if(org!==site){
      assert.ok(org.relatedResources.includes(site.id)&&site.relatedResources.includes(org.id));
      assert.ok(org.coordinates&&existsSync(file(org.cover)));
      assert.ok(html.includes('data-entry-map-region'));
      const key=org.coordinates.lat+','+org.coordinates.lng;
      assert.ok(html.includes('/assets/research/locations/'+key+'.webp'));
      assert.ok(existsSync(file('/assets/research/locations/'+key+'.webp')));
    }
  }
  const snow=data.records.find(r=>r.id==='WW-EYE-SNOW');
  assert.equal(snow.museumObject.accession,'2019.456.13');
  assert.match(snow.museumObject.dimensions,/2.9 × 宽 12.7/);
  assert.match(data.records.find(r=>r.id==='WW-EYE-MONOCLE').museumObject.dimensions,/镜盒直径/);
});

test('分件开关、封闭耳挂与飞行员双梁焊点',()=>{
  const bare=buildGlasses({frameShape:'round',temples:'off',lenses:'off'});
  assert.deepEqual(bare.children.map(c=>c.name),['Frame']);
  const round=buildGlasses({frameShape:'round',pads:'on'});
  assert.ok(round.getObjectByName('NosePadR').material.opacity<.5);
  assert.ok(!buildGlasses({frameShape:'cable',pads:'on'}).getObjectByName('NosePads'));
  assert.ok(!controlsFor('snow').specs.some(([k])=>k==='lensOpacity'));
  const edges=new Map(),indices=round.getObjectByName('EarSleeveL').geometry.index.array;
  for(let i=0;i<indices.length;i++){
    const a=indices[i],b=indices[i%3===2?i-2:i+1];
    const key=Math.min(a,b)+'-'+Math.max(a,b);
    edges.set(key,(edges.get(key)||0)+1);
  }
  assert.deepEqual([...new Set(edges.values())],[2]);
  for(const faceCurve of [0,.048]){
    const g=buildGlasses({frameShape:'aviator',faceCurve});
    assert.ok(g.getObjectByName('EarSleeveR').material.transparent);
    for(const name of ['GlassesBridge','DoubleBridge']){
      const path=g.getObjectByName(name).geometry.parameters.path;
      for(const [i,side] of ['R','L'].entries()){
        const rim=g.getObjectByName('GlassesRim'+side).geometry.parameters.path;
        assert.ok(rim.points.some(point=>point.distanceTo(path.getPoint(i))<1e-6));
      }
    }
  }
});

test('图勒雪镜狭缝真实透空，刻纹和头带可拆，镜体比例与藏品一致',()=>{
  const mask=buildGlasses({frameShape:'snow',snowStrap:'off',engraving:'off'});
  assert.equal(mask.children.length,1);
  const box=new T.Box3().setFromObject(mask);
  const size=box.getSize(new T.Vector3());
  assert.ok(Math.abs(size.x/size.y-12.7/2.9)<.005);
  const hits=(x,y)=>new T.Raycaster(new T.Vector3(x,y,1),new T.Vector3(0,0,-1)).intersectObject(mask).length;
  for(const x of [-.108,.108]){
    assert.equal(hits(x,2.312),0);
    assert.ok(hits(x,2.344)>0);
  }
  assert.ok(hits(0,2.312)>0);
});

test('单片镜左右镜像、后托、链环、摆动和重置',()=>{
  for(const side of ['left','right']){
    const group=buildGlasses({frameShape:'monocle',monocleSide:side,retainer:'chain'});
    assert.equal(group.children.filter(c=>c.name==='Gallery').length,2);
    const pivot=group.getObjectByName('MonocleDrop');
    assert.equal(Math.sign(pivot.position.x),side==='left'?1:-1);
    assert.ok(pivot.children.length>10);
    updateEyewear(group,.016,.09);
    assert.notEqual(pivot.rotation.z,0);
    updateEyewear(group,.016,0,true);
    assert.ok(Math.abs(pivot.rotation.z)<1e-8);
  }
});

test('镜架调高后耳侧和鼻托仍固定，头骨坐标与预览同步',()=>{
  for(const {shape} of eyewear.slice(0,9)){
    const a=buildGlasses({frameShape:shape,glassesHeight:-.018});
    const b=buildGlasses({frameShape:shape,glassesHeight:.018,attachMode:'bone'});
    b.position.add(new T.Vector3(0,2.004,.035));
    for(const n of ['NosePadL','NosePadR','GlassesTempleL','GlassesTempleR']){
      if(n.startsWith('NosePad')&&['round','cable'].includes(shape)){
        assert.equal(a.getObjectByName(n),undefined);continue;
      }
      const end=g=>{const m=g.getObjectByName(n);return m.geometry.parameters.path?.getPoint(1).add(g.position)||m.getWorldPosition(new T.Vector3())};
      assert.ok(end(a).distanceTo(end(b))<1e-6);
    }
  }
});

test('单色图标、无镜脚款和钥匙孔负形',()=>{
  for(const {shape} of eyewear){
    const icon=eyewearIcon(shape);
    assert.match(icon,/currentColor/);
    assert.doesNotMatch(icon,/#|gradient/i);
    const g=buildGlasses({frameShape:shape,temples:'off'});
    assert.ok(!g.getObjectByName('GlassesTempleL')&&!g.getObjectByName('HingeR'));
  }
  for(const shape of ['monocle','snow']){
    const g=buildGlasses({frameShape:shape,temples:'on'});
    assert.ok(!g.getObjectByName('GlassesTempleL')&&!g.getObjectByName('HeadTie'));
  }
  const g=buildGlasses({frameShape:'lemtosh'});
  g.updateMatrixWorld();
  const solid=(x,y)=>new T.Raycaster(new T.Vector3(x,g.position.y+y,1),new T.Vector3(0,0,-1)).intersectObject(g).length>0;
  assert.ok(!solid(0,0)&&!solid(.014,.029)&&solid(.014,0)&&solid(0,.055));
  const cord=buildGlasses({frameShape:'monocle'}).getObjectByName('SafetyCord').geometry.parameters.path;
  assert.ok(cord.closed&&cord.getPoint(0).distanceTo(cord.getPoint(1))<1e-6);
  assert.ok(cord.getPoints(80).some(v=>v.z<-.36));
});
