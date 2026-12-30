import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import data from './fixtures/library-data.mjs';
import {deriveLibrary} from '../public/library/library-store.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import { addAustralianMuseumRecords } from '../lib/australian-museum.mjs';
import { withResearchPresets } from '../public/library/research-presets.js';
import { imageLibrary, recordImages } from '../public/library/image-library.js';
import { createAssetPreview } from '../public/library/asset-preview.js';
import { entryLocationMapHTML, equalEarthPoint, formatCoordinates } from '../public/library/entry-location-map.js';
import { buildShellForeheadBand, shellForeheadBandDefaults, shellForeheadBandGLB } from '../public/library/shell-forehead-band-model.js';

test('澳大利亚博物馆站点与机构预设齐备且含底栏 Logo、建筑天际线与悉尼经纬度', () => {
  const resources = withResearchPresets([]);
  const site = resources.find(r => r.id === 'australian-museum-site');
  const museum = resources.find(r => r.id === 'australian-museum');
  assert.ok(site, 'australian-museum-site exists');
  assert.ok(museum, 'australian-museum institution exists');

  assert.equal(site.kind, 'websites');
  assert.equal(site.regionId, 'world-036');
  assert.equal(site.brandHeading, true);
  assert.ok(statSync(new URL('../public' + site.cover, import.meta.url)).size > 0);
  assert.equal(typeof site.coordinates?.lat, 'number');
  assert.equal(typeof site.coordinates?.lng, 'number');
  assert.ok(site.relatedResources.includes('australian-museum'));

  assert.equal(museum.kind, 'institutions');
  assert.equal(museum.institutionType, '博物馆');
  assert.equal(museum.buildingSticker, true);
  assert.equal(museum.regionId, 'world-036');
  assert.ok(statSync(new URL('../public' + museum.cover, import.meta.url)).size > 0);
  assert.ok(statSync(new URL('../public' + museum.logo, import.meta.url)).size > 0);
  assert.ok(statSync(new URL('../public/assets/research/australian-museum/am-wordmark.svg', import.meta.url)).size > 0);
  assert.ok(museum.relatedResources.includes('australian-museum-site'));

  const html = entryLocationMapHTML(museum);
  assert.match(html, /data-toc-title="地理位置"/);
  assert.match(html, /data-entry-map-region="036"/);
  assert.doesNotMatch(html, /\bstyle=/i);
  assert.equal(formatCoordinates(-33.8744, 151.2133), '33.87°S, 151.21°E');
  const [sx, sy] = equalEarthPoint(-33.8744, 151.2133);
  assert.ok(sx > 800 && sx < 870 && sy > 140 && sy < 200);
});

test('北昆士兰贝片额带馆藏图像建库、关联节点样式并入头带组及 GLB 生成', () => {
  const db = { records: [{ id: 'WW-LOCAL', title: '本地记录' }] };
  addAustralianMuseumRecords(db);
  const before = structuredClone(db);
  addAustralianMuseumRecords(db);
  assert.deepEqual(db, before);

  const obj = db.records.find(r => r.id === 'WW-AM-SHELL-BAND');
  assert.ok(obj);
  assert.equal(obj.category, '图像');
  assert.equal(obj.source.site_id, 'australian-museum');
  assert.equal(obj.source.website_id, 'australian-museum-site');
  assert.equal(obj.source.country, '澳大利亚');
  assert.equal(statSync(new URL('../public' + obj.media[0].path, import.meta.url)).size > 0, true);

  const manifest = JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json', import.meta.url), 'utf8'));
  const entry = manifest.entries.find(n => n.id === 'shell-forehead-band');
  assert.ok(entry, 'shell-forehead-band in manifest');
  assert.equal(entry.group, 'headbands');
  assert.equal(entry.record_id, 'WW-AM-SHELL-BAND');
  assert.ok(statSync(new URL('../public' + entry.image, import.meta.url)).size > 0);
  assert.ok(statSync(new URL('../public/assets/node-styles/headbands-family.webp', import.meta.url)).size > 0);

  const all = { ...data, records: db.records, nodes: manifest.entries };
  const rows = recordImages(db.records).filter(r => r.source === 'australian-museum');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].href, '#/asset/WW-AM-SHELL-BAND');
  const gallery = imageLibrary(all, new URLSearchParams({ source: 'australian-museum' })).html;
  assert.match(gallery, /北昆士兰贝片额带/);

  const detail = createAssetPreview(all).render('asset:WW-AM-SHELL-BAND');
  assert.match(detail, /data-ai-section="WW-AM-SHELL-BAND:description"/);
  assert.match(detail, /data-entry-map-region="036"/);
  assert.match(detail, /href="#\/asset\/node-shell-forehead-band"/);

  const groupView = createAssetPreview(all).render('asset:node-headbands');
  assert.match(groupView, /href="#\/asset\/node-shell-band"/);
  assert.match(groupView, /href="#\/asset\/node-shell-forehead-band"/);
  assert.match(groupView, /href="#\/asset\/node-norse-band"/);

  const nodeView = createAssetPreview(all).render('asset:node-shell-forehead-band');
  assert.match(nodeView, /data-ai-section="node-shell-forehead-band:notes"/);
  assert.match(nodeView, /WW-AM-SHELL-BAND/);
  assert.equal(nodeView.match(/template data-source-site/g)?.length, 3);
  assert.match(nodeView, /class="ap-download-menu"/);
  assert.match(nodeView, /data-portrait/);
  assert.match(nodeView, /data-sfb="count"/);
  assert.doesNotMatch(nodeView, /\bstyle=/i);

  const group = buildShellForeheadBand(shellForeheadBandDefaults);
  const plaques = group.getObjectByName('ShellPlaques');
  assert.ok(plaques && plaques.count === 59);
  for (let i = 0; i < plaques.count; i++) {
    const [x, y, z] = plaques.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15);
    const cosine = (z + .012) / .334;
    assert.ok(Math.abs(Math.hypot(x / .310, cosine) - 1) < 1e-6);
    assert.ok(Math.abs(y - .330 - .055 * cosine) < 1e-6);
  }
  const glb = shellForeheadBandGLB(shellForeheadBandDefaults);
  assert.ok(glb.byteLength > 4096);
  const magic = new DataView(glb).getUint32(0, true);
  assert.equal(magic, 0x46546c67);
});

test('澳大利亚州与领地按采集地关联馆藏，悉尼馆址独立关联',async()=>{
  const {adminCountries}=await import('../public/library/adm1.js');
  const {renderWorldArticle}=await import('../public/library/world-map.js');
  const {australianMuseumObjects}=await import('../lib/australian-museum.mjs');
  const map=JSON.parse(readFileSync(new URL('../public/library/australia.geo.json',import.meta.url)));
  assert.deepEqual(map.features.map(f=>f.properties),adminCountries['036'].rows);
  assert.equal(map.features.length,9);
  const directory=JSON.parse(readFileSync(new URL('../public/library/world-m49.json',import.meta.url)));
  for(const id of ['world-036','world-036-au-qld']){
    const html=renderWorldArticle(id,directory,australianMuseumObjects);
    assert.match(html,/class="region-entry-card" href="[^"]*WW-AM-SHELL-BAND"/);
  }
  assert.doesNotMatch(renderWorldArticle('world-036-au-nsw',directory,australianMuseumObjects),/WW-AM-SHELL-BAND/);
  assert.ok(withResearchPresets().find(r=>r.id==='australian-museum').nodeRefs.includes('#/region/world-036/adm1/au-nsw'));
});

test('贝片额带和参考实物共用有来源的著录项与多条嵌套主题',()=>{
  const db={...data,records:[]};
  addAustralianMuseumRecords(db);
  const record=db.records[0],node=db.nodes.find(n=>n.id==='shell-forehead-band');
  const snapshot=deriveLibrary(db,LIBRARY_TAGS,(_,base)=>base);
  assert.deepEqual(new Set(node.tagIds),new Set(record.tagIds));
  for(const tag of record.tagIds)assert.ok(snapshot.records[0]._tagIds.includes(tag),tag);
  const page=createAssetPreview(db);
  for(const id of [record.id,'node-shell-forehead-band']){
    const html=page.render('asset:'+id,'all',new URLSearchParams('wear=necklace'));
    for(const field of ['本地名称','语群','采集时间','采集地','尺寸与数量','材质','佩戴方式','描述','采集人','收藏']){
      assert.ok(html.includes('<dt>'+field+'</dt>'),field);
    }
    assert.ok(html.includes('119 cm')&&html.includes('59 片')&&html.includes('Roth Collection'));
    assert.ok(html.includes('lang="gvn"')&&html.includes('古古亚兰吉语'));
    assert.ok((html.match(/ap-bookmark-chain/g)||[]).length>=5);
    assert.doesNotMatch(html,/海贝头圈|昆士兰州 · |<dt>产地<|<dt>年代</);
    if(id.startsWith('node-'))assert.match(html,/data-wear="necklace" aria-pressed="true"/);
  }
});

test('两种戴法保持同一贝片尺寸和数量，绳体有捻股、绕线和可复位的自由端',()=>{
  for(const wear of ['forehead','necklace']){
    const group=buildShellForeheadBand({wear});
    const plaques=group.getObjectByName('ShellPlaques');
    assert.equal(plaques.count,59);
    plaques.geometry.computeBoundingBox();
    assert.ok(Math.abs(plaques.geometry.boundingBox.max.y*2-.0576)<1e-6);
    assert.equal(group.getObjectByName('BoreThread').count,59);
    for(const name of ['TwineStitchPly2','RedInnerFiberWrapBinding','RedTransitionWrapLBinding','RearBarkCordRFibre1','NapeKnot'])assert.ok(group.getObjectByName(name),name);
    const strand=group.getObjectByName('Tail1').geometry.attributes.position.array;
    const start=strand.slice(),matrix=plaques.instanceMatrix.array,front=29*16+12;
    const initial=matrix[front];
    const step=group.userData.advance;
    for(let i=0;i<18;i++)step(1/60,.07);
    assert.ok(Math.abs(strand.at(-3)-start.at(-3))>.012);
    assert.equal(matrix[front]===initial,wear==='forehead');
    assert.ok(Math.abs(strand[0]-start[0])<.01);
    for(let i=0;i<190;i++)step(1/60,0);
    assert.ok(Math.abs(strand.at(-3)-start.at(-3))<.01);
    assert.equal(step(1/60,0),false);
    step(1/60,.2,true);
    assert.deepEqual(strand,start);
    assert.equal(matrix[front],initial);
    assert.ok([...matrix,...strand].every(Number.isFinite));
    const bytes=shellForeheadBandGLB({wear}),size=new DataView(bytes).getUint32(12,true);
    const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
    assert.equal(gltf.nodes.filter(n=>n.name.startsWith('ShellPlaques_')).length,59);
    assert.ok(gltf.nodes.find(n=>n.name==='RedTransitionWrapRBinding'));
  }
});
