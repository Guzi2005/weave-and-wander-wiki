import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {tabSections} from '../public/library/navigation-sections.js';
import {propsHref,propFilter,props,relatedProps} from '../public/library/prop-catalog.js';
import {propPage,propDirectory} from '../public/library/prop-pages.js';
import {overviewGraph} from '../public/library/relation-overview.js';
import {buildRelations} from '../public/library/relations.js';
import {addLithuaniaCounties} from '../lib/lithuania-counties.mjs';

const file=path=>readFileSync(new URL('../public'+path,import.meta.url));
const p=props.find(row=>row.accession==='LEM B 1799');
const v=JSON.parse(file('/assets/guide/props/lem-b-1799.json'));
test('游戏指南第二项是可筛选的独立模型资产目录',()=>{
  assert.deepEqual(tabSections.guide.slice(0,3).map(t=>t.href),['#/guide',propsHref,'#/practice']);
  assert.equal(tabSections.guide[1].label,'模型资产');
  assert.ok(file(p.cover).length);
  assert.ok(propDirectory('家具').includes(p.href));
  assert.ok(!propDirectory('其他').includes(p.href));
  assert.equal(new Set(props.map(row=>row.id)).size,props.length);
});
test('LEM B 1799 两张原图、著录、描述和独立署名',async()=>{
  const html=propPage(p);
  assert.equal(v.id,1282503999);
  assert.equal(p.original,v.title);
  assert.equal(p.accession,v.inventoryNo);
  assert.deepEqual(v.digitalObjectDataList.map(f=>f.id),[1282504033,1282504042]);
  for(const text of [v.primaryAccountingNo,...v.measurements,v.inventoryInfo.author.title,
      v.publicityInformation.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ').trim(),
      '立陶宛语','Jonas Aleksejūnas','LEM B 1799','Rimgaudas Žaltauskas','馆方未列','CC BY-NC-ND 4.0']){
    assert.ok(html.includes(text),text);
  }
  for(const [i,f] of v.digitalObjectDataList.entries()){
    const {width,height}=await sharp(file(p.views[i].photo)).metadata();
    assert.equal(width+'x'+height,f.media.highestQualityImage.resolution);
    assert.ok(html.includes(f.media.originalFile.name));
    assert.ok(html.includes('digitalObjectId='+f.id));
  }
  assert.ok(!v.digitalObjectDataList[1].descriptionMetadata.descriptionInfo.authors);
  const keys=[...html.matchAll(/data-ai-section="([^"]+)"[^>]*><(?:h2|summary)>/g)].map(m=>m[1]);
  assert.equal(keys.length,4);
  assert.equal(new Set(keys).size,4);
});
test('馆藏、站点、地图和标签双向关联',()=>{
  const data={records:[]};
  addLithuaniaCounties(data);
  const graph=buildRelations({data});
  assert.ok(overviewGraph(graph).get('#/relations?group=props').members.some(n=>n.href===p.href));
  for(const other of [propsHref,p.areaHref,p.countryHref,'#/research/item/'+p.site,'#/research/item/'+p.museum,...p.tags.map(propFilter)]){
    assert.ok(graph.get(p.href).edges.some(e=>e.href===other),other);
    assert.ok(graph.get(other).edges.some(e=>e.href===p.href),other);
  }
  for(const id of [p.site,p.museum,p.country,p.area])assert.ok(relatedProps(id).some(row=>row.href===p.href));
});
test('小桌 GLB 落地、实尺、单材质，木纹 UV 和顶点颜色导出完整',()=>{
  const bytes=file(p.model);
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const size=bytes.readUInt32LE(12),j=JSON.parse(bytes.toString('utf8',20,20+size));
  assert.deepEqual(j.nodes[0].extras.referenceViews,v.digitalObjectDataList.map(f=>f.id));
  assert.equal(j.materials.length,1);
  assert.equal(j.images.length,1);
  assert.ok(j.images[0].bufferView!=null);
  assert.ok(!j.animations&&!j.skins);
  const mesh=j.meshes[0].primitives[0],pos=j.accessors[mesh.attributes.POSITION];
  assert.equal(pos.min[1],0);
  for(const [i,m] of [.58,.76,.377].entries())assert.ok(Math.abs(pos.max[i]-pos.min[i]-m)<.00001);
  assert.ok(j.accessors[mesh.indices].count/3<3500);
  function values(name,offset,read){
    const a=j.accessors[mesh.attributes[name]],view=j.bufferViews[a.bufferView];
    const start=28+size+(view.byteOffset||0)+(a.byteOffset||0)+offset;
    return new Set(Array.from({length:a.count},(_,i)=>bytes[read](start+i*(view.byteStride||8))));
  }
  assert.ok(values('TEXCOORD_0',0,'readFloatLE').size>80);
  const buffer=a=>28+size+(j.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0);
  const uv=j.accessors[mesh.attributes.TEXCOORD_0];
  for(let i=0;i<uv.count*2;i++){
    const x=bytes.readFloatLE(buffer(uv)+4*i);
    assert.ok(x>0&&x<1,'木纹不应跨过贴图边界');
  }
  // Sample independent heights along the curved front leg. The foot comes
  // forward again after the long, shallow return below the shelf.
  const points=Array.from({length:pos.count},(_,i)=>[0,1,2].map(k=>
    Math.round(1000*bytes.readFloatLE(buffer(pos)+12*i+4*k))));
  for(const sign of [-1,1]){
    const front=h=>Math.max(...points.filter(([x,y])=>sign*x>210&&Math.abs(y-h)<2).map(v=>v[2]));
    assert.ok(front(562)>front(668)+8);
    assert.ok(front(562)>front(410)+18);
    assert.ok(front(25)>front(215)+16&&front(215)>front(370)+4);
  }
  // The top of the shelf is one notched polygon with no interior break.
  const index=j.accessors[mesh.indices];
  let area=0;
  for(let i=0;i<index.count;i+=3){
    const tri=[0,1,2].map(k=>points[bytes.readUInt16LE(buffer(index)+(i+k)*2)]);
    if(!tri.every(v=>v[1]===409))continue;
    const [[x,,z],[u,,v],[a,,b]]=tri;
    area+=Math.abs((u-x)*(b-z)-(v-z)*(a-x))/2;
  }
  assert.ok(area>137000&&area<141000,'连续板面面积 '+area);
  assert.deepEqual([...values('COLOR_0',6,'readUInt16LE')],[65535]);
});
