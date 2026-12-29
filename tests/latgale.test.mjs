import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {addLatgale} from '../lib/latgale.mjs';
import {deriveLibrary} from '../public/library/library-store.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {garmentTags} from '../public/library/latgale-tags.js';
import {garmentPlace,latgalePlaces} from '../public/library/latgale-places.js';
import {buildRelations} from '../public/library/relations.js';
import {imageInfo} from '../public/library/image-attribution.js';
import {mapEditions} from '../public/library/map-editions.js';

test('三个馆与所有展品双向相连，采集地不使用馆址',()=>{
  const data={records:[],collections:[]};
  addLatgale(data);
  const graph=buildRelations({data:structuredClone(data),state:{}},[],{provinces:[],ethnicities:[],provinceMap:new Map(),ethnicMap:new Map()});
  for(const [id,count] of [['pvlmm',1],['lnvm',33],['lebm',4]]){
    const museum=graph.get('#/research/item/'+id);
    assert.equal(museum.edges.filter(e=>e.label==='馆藏展品').length,count);
  }
  for(const r of data.records){
    const asset=graph.get('#/asset/'+r.id);
    assert.ok(asset.edges.some(e=>e.label==='收藏机构'&&e.href==='#/research/item/'+r.source.site_id));
    for(const key of r.museumObject.places){
      const place=garmentPlace(key);
      assert.ok(asset.edges.some(e=>e.href===place.href));
      assert.ok(graph.get(place.href).edges.some(e=>e.href===asset.href));
    }
  }
  const record=data.records.find(r=>r.id==='WW-TB-Q142');
  const html=imageInfo({record,entry:record.media[0]});
  assert.match(html,/class="ap-accession"[^>]*>PVLMM 11516<\/bdi> <strong>女子节庆裙装<\/strong>/);
  assert.doesNotMatch(html,/女子节庆裙装 · PVLMM|<span>馆藏号/);
  assert.match(html,/采集地 .*region=Q118.*>Daugavpils<\/a>/);
  assert.match(html,/institutions\/entries\/pvlmm/);
  assert.match(html,/Item:Q142.*>Textilebase/);
});

test('服饰著录地分开呈现旧区治、乡界及民族志区域，可反查原始地点',()=>{
  const data={records:[]};
  addLatgale(data);
  const layer=mapEditions('latvia').textilebase;
  const geo=JSON.parse(readFileSync('public/library/'+layer.file+'.geo.json','utf8'));
  assert.equal(geo.features.length,11);
  assert.equal(latgalePlaces.filter(p=>p.lon).length,7);
  assert.equal(new Set(latgalePlaces.map(p=>p.href)).size,19);
  for(const p of latgalePlaces){
    if(!p.lon&&p.id!=='LVL')assert.ok(geo.features.some(f=>f.properties.id===p.id&&f.properties.name===p.nativeName));
    const params=new URLSearchParams(p.records.split('?')[1]);
    const html=imageLibrary(data,params).html;
    const expected=data.records.filter(r=>r.museumObject.places.includes(p.key));
    assert.ok(expected.length);
    assert.equal((html.match(/class="lg-row" href/g)||[]).length,expected.length);
  }
});

test('拉特加莱 38 件入库字段完整', () => {
  const db = {records: []};
  addLatgale(db);
  assert.equal(db.records.length, 38);
  const groups = {Q232: 0, Q233: 0, Q234: 0};
  for (const r of db.records) {
    assert.equal(r.record_type, 'object');
    assert.equal(r.collection_id, 'latgale');
    const id = r.id.match(/^WW-TB-Q(\d+)$/);
    assert.ok(id, `ID 格式应为 WW-TB-Q编号：${r.id}`);
    assert.equal(r.source.url, 'https://reprexbase.eu/textilebase/Item:Q' + id[1]);
    assert.ok(Array.isArray(r.tagIds) && r.tagIds.includes('world-428') && r.tagIds.includes('lv-latgale'));
    assert.ok(r.museumObject.accession);
    if (!r.media.length) assert.equal(r.source.license, undefined);
    groups[r.museumObject.group] = (groups[r.museumObject.group] || 0) + 1;
  }
  assert.deepEqual(groups, {Q232: 27, Q233: 9, Q234: 2});
  assert.equal(new Set(db.records.map(r => r.museumObject.accession)).size, 38);
});

test('保留年代下限及年份字段，按单件区分采集地、使用地和用途', () => {
  const db={records:[]};
  addLatgale(db);
  const get=n=>db.records.find(r=>r.id==='WW-TB-Q'+n);
  for(const [n,lower,year] of [[165,1877,1878],[166,1898,1899]]){
    assert.equal(get(n).date_text,lower+'年或以后');
    assert.equal(get(n).museumObject.timeStatement,String(year));
  }
  assert.equal(get(140).museumObject.placeRole,'使用地');
  assert.equal(get(142).museumObject.placeRole,'采集地');
  assert.equal(get(182).museumObject.use,'');
  assert.deepEqual(get(159).museumObject.techniques,['平纹','花纹织']);
  assert.equal(get(142).museumObject.doi,'10.5281/zenodo.15164550');
  assert.ok(get(142).citations.some(c=>c.url.endsWith('/15164551')));
});

test('旧标签树补入地域、服装和分集，标签与影像过滤可往返',()=>{
  const db={records:[]};
  addLatgale(db);
  const {nodes,records}=deriveLibrary(db,LIBRARY_TAGS,(key,fallback)=>key.includes('trees')?[]:fallback);
  const ids=new Set(nodes.map(n=>n.id));
  for(const record of records){
    for(const id of record.tagIds){
      assert.match(id,/^[A-Za-z0-9:_-]{1,120}$/);
      assert.ok(ids.has(id)&&record._tagIds.includes(id),id);
    }
    assert.ok(record._tagIds.includes('garment-root'));
    assert.equal(record._tagIds.includes('representation-2'),!!record.media.length);
  }
  const photos=recordImages(records);
  assert.equal(photos.length,5);
  assert.ok(photos.every(r=>r.source==='textilebase'&&r.imageKind==='photo'&&r.photoTone==='color'));
  const wool=garmentTags(records.find(r=>r.id==='WW-TB-Q140')).find(t=>t.label==='羊毛');
  const params=new URLSearchParams(wool.href.split('?')[1]);
  const results=()=>[...imageLibrary(db,params).html.matchAll(/class="lg-row" href="#\/asset\/([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(results(),['WW-TB-Q140','WW-TB-Q142']);
  params.set('colors','黑色');
  assert.deepEqual(results(),['WW-TB-Q142']);
});

test('再次入库不重复并保留手改标题', () => {
  const db = {records: []};
  addLatgale(db);
  const target = db.records.find(r => r.id === 'WW-TB-Q179');
  assert.ok(target);
  target.title = '手改标题 · 拉特加莱';
  const count = db.records.length;
  addLatgale(db);
  assert.equal(db.records.length, count);
  assert.equal(db.records.filter(r => r.id === 'WW-TB-Q179').length, 1);
  assert.equal(db.records.find(r => r.id === 'WW-TB-Q179').title, '手改标题 · 拉特加莱');
  assert.equal(new Set(db.records.map(r => r.id)).size, 38);
});

test('四件原配照片和一件补录局部照均有许可，原图符合白名单', () => {
  const db = {records: []};
  addLatgale(db);
  const withMedia = db.records.filter(r => r.media.length);
  assert.deepEqual(withMedia.map(r => r.id).sort(), ['WW-TB-Q142', 'WW-TB-Q153', 'WW-TB-Q179', 'WW-TB-Q180', 'WW-TB-Q181']);
  for (const r of db.records) if (!withMedia.includes(r)) assert.deepEqual(r.media, []);
  const rule = readFileSync('build-public.mjs', 'utf8').match(/const publicMediaPath=\/(.+)\/;/);
  assert.ok(rule);
  const allowed = new RegExp(rule[1]);
  for (const r of withMedia) {
    assert.equal(r.media.length, 1);
    assert.equal(r.source.license, 'CC BY 4.0');
    assert.match(r.museumObject.photographer, /Ieva/);
    const m = r.media[0];
    assert.ok(allowed.test(m.path), `媒体路径未通过白名单：${m.path}`);
    assert.ok(existsSync('public' + m.path), `本地原图不存在：public${m.path}`);
    if(r.id==='WW-TB-Q153'){
      assert.equal(r.museumObject.accession,'CVVM 12753');
      assert.equal(m.originalUrl,'https://zenodo.org/records/16914850/files/txb-preprint.pdf#page=13');
      assert.deepEqual([m.label,m.width,m.height],['领口与肩部局部',1147,718]);
      assert.ok(r.citations.some(c=>c.url==='https://zenodo.org/records/16914850'));
    }else assert.ok(m.originalUrl.startsWith('https://upload.wikimedia.org/wikipedia/commons/'));
    assert.ok(!m.originalUrl.includes('/thumb/'));
  }
});

test('馆方图版依馆藏号定位，外链不计入站内照片',()=>{
  const db={records:[]};
  addLatgale(db);
  const linked=db.records.filter(r=>r.museumObject.photoReferences);
  const expected={12665:[191,192],12667:[167],177640:[179],12765:[275],172286:[276],10765:[0]};
  assert.equal(linked.length,6);
  const html=imageLibrary(db,new URLSearchParams({topic:'latgale',type:'images',photo:'馆方图版'})).html;
  assert.equal((html.match(/class="lg-row" href/g)||[]).length,6);
  for(const r of linked){
    const {accession,photoReferences}=r.museumObject;
    assert.ok(html.includes('#/asset/'+r.id));
    assert.equal(r.media.length,0);
    assert.ok(!r.tagIds.includes('representation-2'));
    assert.deepEqual(photoReferences.map(ref=>{
      if(accession==='CVVM 10765'){
        assert.equal(ref.url,'https://chat-api.nmkk.lv/file/thumbnail/1312361/592827');
        return 0;
      }
      assert.equal(new URL(ref.url).hostname,'emuzejs.lnvm.lv');
      assert.match(ref.title,/第 \d+ 页 · 图 \d+/);
      return Number(ref.url.split('#page=')[1]);
    }),expected[accession.split(' ')[1]]);
  }
});

import {latgaleMuseums,latgaleSites} from '../public/library/latgale-museums.js';
import {latgaleBooks} from '../public/library/latgale-books.js';
import {garmentEvidence} from '../public/library/latgale-citations.js';
import {additionalNames} from '../public/library/web-reference.js';

test('机构有独立馆徽和透明馆舍，名称显示拉脱维亚旗，知识段落均可追溯', async()=>{
  const {default:sharp}=await import('sharp');
  for(const m of latgaleMuseums){
    assert.match(additionalNames(m.title,m.names),/🇱🇻/);
    assert.ok(m.buildingSticker && !m.nonArchitectural && m.facadeCredit);
    assert.match(m.facadeSource,/^https:\/\//);
    assert.ok(m.cover!==m.logo && existsSync('public'+m.logo));
    const meta=await sharp('public'+m.cover).metadata();
    assert.ok(meta.hasAlpha && meta.width===2000);
    assert.equal(m.facadeWidth,Math.round(1021*meta.width/meta.height));
    for(const s of latgaleSites)assert.ok(s.relatedResources.includes(m.id)&&m.relatedResources.includes(s.id));
  }
  for(const r of [...latgaleMuseums,...latgaleSites]){
    for(const ref of [r.summaryReference,...(r.sections||[]).map(s=>s.reference)]){
      assert.ok(ref.author && ref.section && ref.accessed && ref.url.startsWith('https://'),r.id);
    }
  }
});
test('逐件核对脚注、来源站点、国家馆藏号及图录链接',()=>{
  const data={records:[],collections:[]};addLatgale(data);
  const ids=new Set();
  for(const r of data.records){
    assert.equal(r.source.website_id,'textilebase');
    const html=garmentEvidence(r);
    const sections=[...html.matchAll(/data-ai-section="([^"]+)"/g)].map(m=>m[1]);
    assert.ok(sections.length);
    for(const key of sections){assert.ok(!ids.has(key));ids.add(key);}
    for(const p of html.matchAll(/<p>(.*?)<\/p>/g))assert.match(p[1],/data-section-cite=/);
    for(const id of r.related_ids||[])assert.ok(latgaleBooks.some(b=>b.id===id));
    const n=r.museumObject.nmkk;
    if(n){
      assert.match(additionalNames(r.title,r.names),/🇱🇻/);
      assert.ok(html.includes(n.url)&&html.includes(n.original));
    }
  }
  assert.equal(data.records.filter(r=>r.museumObject.nmkk).length,5);
  assert.equal(data.records.filter(r=>r.related_ids?.length).length,6);
  const skirt=data.records.find(r=>r.id==='WW-TB-Q142');
  assert.ok(skirt.date_text.includes('1950')&&skirt.date_text.includes('19世纪下半叶'));
  assert.deepEqual(skirt.museumObject.originalPlaces,['Daugavpils']);
  assert.equal(skirt.museumObject.nmkk.manufacture,'Preiļi');
  const {id}=skirt;
  const info=imageInfo({record:skirt,entry:skirt.media[0]});
  assert.ok(!info.includes('LV0042200'),id);
  assert.ok(garmentEvidence(skirt).includes('LV0042200'));
  for(const b of latgaleBooks)assert.ok(existsSync('public'+b.media[0].path));
});
