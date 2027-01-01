import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {tabSections} from '../public/library/navigation-sections.js';
import {propsHref,propFilter,props,relatedProps} from '../public/library/prop-catalog.js';
import {reserveSeats} from '../public/library/game-guide.js';
import {propPage,propDirectory} from '../public/library/prop-pages.js';
import {overviewGraph} from '../public/library/relation-overview.js';
import {buildRelations} from '../public/library/relations.js';
import {lithuaniaEntryLayer,renderLithuaniaFeatures} from '../public/library/lithuania-map.js';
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
      '立陶宛语','Jonas Aleksejūnas','LEM B 1799','Rimgaudas Žaltauskas','CC BY-NC-ND 4.0']){
    assert.ok(html.includes(text),text);
  }
  for(const [i,f] of v.digitalObjectDataList.entries()){
    const {width,height}=await sharp(file(p.views[i].photo)).metadata();
    assert.equal(width+'x'+height,f.media.highestQualityImage.resolution);
    assert.ok(html.includes(f.media.originalFile.name));
    assert.ok(html.includes('data-photo-ref="'+i+'"'));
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
  const table=j.nodes.find(node=>node.name==='LEM B 1799');
  assert.deepEqual(table.extras.referenceViews,v.digitalObjectDataList.map(f=>f.id));
  assert.equal(j.materials.length,1);
  assert.equal(j.images.length,1);
  assert.ok(j.images[0].bufferView!=null);
  assert.ok(!j.skins);
  const mesh=j.meshes[table.mesh].primitives[0],pos=j.accessors[mesh.attributes.POSITION];
  assert.equal(pos.min[1],0);
  for(const [i,m] of [.58,.76,.377].entries())assert.ok(Math.abs(pos.max[i]-pos.min[i]-m)<.00001);
  const triangles=j.meshes.flatMap(m=>m.primitives).reduce((n,m)=>n+j.accessors[m.indices].count/3,0);
  assert.ok(triangles<3500);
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
test('抽屉可逆地沿桌面纵向抽拉，前板和屉盒一起移动，拉到底仍有支承',()=>{
  const bytes=file(p.model),size=bytes.readUInt32LE(12);
  const j=JSON.parse(bytes.toString('utf8',20,20+size));
  const drawerId=j.nodes.findIndex(n=>n.name==='Drawer');
  assert.deepEqual(j.nodes.find(n=>n.name==='LEM B 1799').children,[drawerId]);
  const clip=j.animations.find(a=>a.name==='OpenDrawer');
  assert.deepEqual(clip.channels.map(c=>c.target),[{node:drawerId,path:'translation'}]);
  const sampler=clip.samplers[clip.channels[0].sampler];
  const floats=i=>{
    const a=j.accessors[i],view=j.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    return Array.from({length:a.count*(a.type==='VEC3'?3:1)},(_,k)=>
      bytes.readFloatLE(28+size+(view.byteOffset||0)+(a.byteOffset||0)+4*k));
  };
  assert.deepEqual(floats(sampler.input),[0,.5]);
  const [x,y,z,dx,dy,dz]=floats(sampler.output);
  assert.ok([x,y,z,dx,dy].every(n=>n===0));
  assert.ok(Math.abs(dz-.164)<1e-6);
  const drawer=j.meshes[j.nodes[drawerId].mesh].primitives[0];
  const pos=j.accessors[drawer.attributes.POSITION];
  assert.ok(pos.min[0]>-.106&&pos.max[0]<.106&&pos.min[1]>.684&&pos.max[1]<.742);
  assert.ok(pos.min[2]+dz<.136&&pos.max[2]+dz>.33);
  const vertices=floats(drawer.attributes.POSITION);
  // The drawer floor, not a lid, is the highest horizontal face in the cavity.
  const indices=j.accessors[drawer.indices],buffer=j.bufferViews[indices.bufferView];
  const triangles=Array.from({length:indices.count},(_,i)=>
    bytes.readUInt16LE(28+size+buffer.byteOffset+(indices.byteOffset||0)+i*2));
  const levels=[];
  for(let i=0;i<triangles.length;i+=3){
    const points=triangles.slice(i,i+3).map(n=>vertices.slice(n*3,n*3+3));
    if(points.every(v=>v[1]===points[0][1])&&[0,2].every(axis=>
      Math.min(...points.map(v=>v[axis]))<0&&Math.max(...points.map(v=>v[axis]))>0))levels.push(points[0][1]);
  }
  assert.equal(Math.round(1000*Math.max(...levels)),691);
  assert.match(propPage(p),/data-drawer hidden>拉开抽屉/);
});
test('LEM B 968 三足圆凳的馆图、著录、尺寸与资产关联',async()=>{
  const chair=props.find(row=>row.id==='WW-LIMIS-LEM-B-968');
  assert.ok(chair);
  assert.equal(chair.accession,'LEM B 968');
  assert.equal(chair.original,'Kėdė be atlošo');
  assert.ok(propDirectory('家具').includes(chair.href));
  assert.ok(!propDirectory('考纳斯').includes(chair.href));
  assert.deepEqual([chair.museum,chair.site,chair.country],['lem-lithuania','limis','world-440']);
  assert.ok(!chair.area&&!chair.areaHref);
  for(const id of [chair.museum,chair.site,chair.country])assert.ok(relatedProps(id).some(row=>row.href===chair.href),id);
  const doc=JSON.parse(file('/assets/guide/props/lem-b-968.json'));
  assert.equal(doc.museum.id,805307);
  assert.equal(doc.id,1281970955);
  assert.deepEqual(doc.digitalObjectDataList.map(f=>f.id),[1281970980,1281970988]);
  const html=propPage(chair);
  const description=doc.publicityInformation.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ').trim();
  for(const text of [description,...doc.measurements,'Rimgaudas Žaltauskas'])assert.ok(html.includes(text),text);
  for(const [i,f] of doc.digitalObjectDataList.entries()){
    const {width,height}=await sharp(file(chair.views[i].photo)).metadata();
    assert.equal(width+'x'+height,f.media.highestQualityImage.resolution);
  }
  const keys=[...html.matchAll(/data-ai-section="([^"]+)"[^>]*><(?:h2|summary)>/g)].map(m=>m[1]);
  assert.equal(keys.length,4);
  assert.equal(new Set(keys).size,4);
  for(const key of keys)assert.ok(key.startsWith(chair.id+':'),key);
});

test('三足圆凳 GLB 按实尺落地，三脚和横撑相隔 120°，座心低于圆边',()=>{
  const stool=props.find(row=>row.accession==='LEM B 968');
  assert.ok(file(stool.cover).length);
  const bytes=file(stool.model),size=bytes.readUInt32LE(12);
  const j=JSON.parse(bytes.toString('utf8',20,20+size));
  assert.deepEqual(j.nodes[0].extras.referenceViews,[1281970980,1281970988]);
  assert.equal(j.materials.length,1);
  assert.ok(j.images[0].bufferView!=null);
  const mesh=j.meshes[0].primitives[0],pos=j.accessors[mesh.attributes.POSITION];
  assert.ok(j.accessors[mesh.indices].count/3<8000);
  assert.equal(pos.min[1],0);
  assert.ok(Math.abs(pos.max[1]-.445)<1e-6);
  const view=j.bufferViews[pos.bufferView],offset=28+size+(view.byteOffset||0)+(pos.byteOffset||0);
  const points=Array.from({length:pos.count},(_,i)=>{
    const [x,y,z]=[0,1,2].map(k=>1000*bytes.readFloatLE(offset+i*(view.byteStride||12)+4*k));
    return {height:y,r:Math.hypot(x,z),angle:Math.atan2(x,z)*180/Math.PI};
  });
  const seat=points.filter(q=>q.height>412);
  assert.ok(Math.abs(Math.max(...seat.map(q=>q.r))-170)<.01);
  const center=Math.max(...seat.filter(q=>q.r<10).map(q=>q.height));
  assert.ok(center>432&&center<441);
  for(const angle of [60,180,300]){
    const near=points.filter(q=>Math.abs((q.angle-angle+540)%360-180)<7);
    assert.ok(near.some(q=>q.height===0&&q.r>155),'脚 '+angle);
    assert.ok(near.some(q=>q.height>55&&q.height<91&&q.r>86&&q.r<100),'横撑 '+angle);
  }
});

test('LEM B 2164 的两种开合状态、馆录描述和地域关联',async()=>{
  const cabinet=props.find(row=>row.accession==='LEM B 2164');
  const doc=JSON.parse(file(cabinet.model.replace('.glb','.json')));
  assert.equal(doc.id,1271068323);
  assert.equal(doc.inventoryNo,cabinet.accession);
  assert.equal(doc.title,cabinet.original);
  assert.deepEqual(doc.digitalObjectDataList.map(v=>v.id),[1295626449,1295626462]);
  const html=propPage(cabinet);
  for(const t of [doc.publicityInformation.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' '),
    doc.primaryAccountingNo,...doc.measurements,'斯科迪尼艾村','DUB','39.5 厘米'])assert.ok(html.includes(t),t);
  for(const [i,view] of cabinet.views.entries()){
    const {width,height}=await sharp(file(view.photo)).metadata();
    assert.equal(width+'x'+height,doc.digitalObjectDataList[i].media.highestQualityImage.resolution);
  }
  assert.deepEqual(cabinet.views.map(v=>v.open),[[],['LowerLeft','LowerRight']]);
  assert.ok(propDirectory('餐具柜').includes(cabinet.href));
  const layer=lithuaniaEntryLayer(cabinet.id);
  assert.equal(layer,'county');
  const map=renderLithuaniaFeatures(JSON.parse(file('/library/lithuania-counties.geo.json')).features,layer,cabinet.id);
  assert.match(map,/596128[^>]+aria-label="制作与购入　潘涅维日"/);
  assert.match(map,/11299025[^>]+aria-label="使用地　斯科迪尼艾村"/);
  assert.equal(map.match(/<circle cx="[^"]+" cy="[^"]+" r="11"/g)?.length,2);
  assert.ok(map.includes('市、村参考点'));
  const data={records:[]};
  addLithuaniaCounties(data);
  const graph=buildRelations({data});
  for(const href of [cabinet.areaHref,cabinet.countryHref,...cabinet.tags.map(propFilter)]){
    assert.ok(graph.get(cabinet.href).edges.some(e=>e.href===href),href);
    assert.ok(graph.get(href).edges.some(e=>e.href===cabinet.href),href);
  }
});

test('餐具柜实尺落地，五门独立绕外侧铰链开启，两屉平移后仍留在柜内',()=>{
  const cabinet=props.find(row=>row.accession==='LEM B 2164');
  const bytes=file(cabinet.model),size=bytes.readUInt32LE(12);
  const j=JSON.parse(bytes.toString('utf8',20,20+size));
  const body=j.nodes.find(n=>n.name===cabinet.accession);
  const pos=mesh=>j.accessors[mesh.primitives[0].attributes.POSITION];
  const bounds=pos(j.meshes[body.mesh]);
  assert.deepEqual(body.extras.referenceViews,[1295626449,1295626462]);
  assert.deepEqual(bounds.min.map(v=>Math.round(v*1000)),[-660,0,-310]);
  assert.deepEqual(bounds.max.map(v=>Math.round(v*1000)),[660,1600,310]);
  const names=['UpperLeft','UpperGlass','UpperRight','LowerLeft','LowerRight','DrawerLeft','DrawerRight'];
  assert.equal(j.animations.length,names.length);
  assert.deepEqual(body.children.map(i=>j.nodes[i].name).sort(),names.sort());
  const floats=i=>{
    const a=j.accessors[i],view=j.bufferViews[a.bufferView];
    const start=28+size+(view.byteOffset||0)+(a.byteOffset||0);
    return Array.from({length:a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type])},(_,k)=>bytes.readFloatLE(start+4*k));
  };
  for(const name of names){
    assert.ok(propPage(cabinet).includes('data-part="'+name+'"'));
    const clip=j.animations.find(a=>a.name==='Open'+name);
    const id=j.nodes.findIndex(n=>n.name===name),node=j.nodes[id];
    const drawer=name.startsWith('Drawer');
    assert.deepEqual(clip.channels.map(c=>c.target),[{node:id,path:drawer?'translation':'rotation'}]);
    const sampler=clip.samplers[clip.channels[0].sampler];
    assert.deepEqual(floats(sampler.input),[0,.625]);
    const values=floats(sampler.output).map(v=>v===0?0:v);
    const mesh=j.meshes[node.mesh];
    if(drawer){
      assert.deepEqual(values.slice(0,3),node.translation);
      assert.deepEqual(values.slice(3,5),node.translation.slice(0,2));
      assert.ok(Math.abs(values[5]-.395)<1e-6);
      assert.ok(pos(mesh).min[2]+values[5]<.225&&pos(mesh).max[2]+values[5]>.65);
    }else{
      assert.deepEqual(values.slice(0,4),[0,0,0,1]);
      const sign=name.endsWith('Left')?-1:1;
      assert.ok(sign*node.translation[0]>.18);
      const angle=360*Math.atan2(values[5],values[7])/Math.PI;
      assert.ok(Math.abs(angle-sign*(name.startsWith('Lower')?92:90))<.001);
      if(name==='UpperGlass')assert.ok(mesh.primitives.some(p=>j.materials[p.material].alphaMode==='BLEND'));
      else{
        // Cast a normal through a bare patch inside the outline. A raised
        // plaque would give an extra hit in front of the uncut veneer.
        const upper=name.startsWith('Upper');
        const veneer=mesh.primitives.find(p=>j.materials[p.material].name==='Veneer');
        const points=floats(veneer.attributes.POSITION);
        const idx=j.accessors[veneer.indices],view=j.bufferViews[idx.bufferView];
        const start=28+size+(view.byteOffset||0)+(idx.byteOffset||0);
        const stride=idx.componentType===5125?4:2;
        function front(x,y){
          const at=k=>3*bytes.readUIntLE(start+k*stride,stride);
          let depth=-Infinity;
          for(let k=0;k<idx.count;k+=3){
            const a=at(k),b=at(k+1),c=at(k+2);
            const side=(i,j)=>(points[i]-x)*(points[j+1]-y)-(points[j]-x)*(points[i+1]-y);
            const u=side(b,c),v=side(c,a),w=side(a,b);
            if((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0)){
              if(u+v+w)depth=Math.max(depth,(u*points[a+2]+v*points[b+2]+w*points[c+2])/(u+v+w));
            }
          }
          return Math.round(depth*10000)/10;
        }
        // Door-local millimetres, hinge 3 mm ahead of the rails.
        const mid=upper ? .1345:.2565;
        const y=upper ? .174:.195;
        assert.equal(front(-sign*(mid+(upper ? .069:.159)),y),-12,name+' field');
        assert.equal(front(-sign*(mid+(upper ? .033:.075)),y),-16.5,name+' pocket');
        const relief=j.accessors[mesh.primitives.find(p=>j.materials[p.material].name==='Polished relief').attributes.POSITION];
        assert.ok(relief.min[2]<-.0165&&relief.max[2]>-.012);
      }
      // Even the tips of the applied ornament stay in front of the back face.
      assert.ok(pos(mesh).min[2]>=-.02701);
    }
  }
});

test('LEM B 2162 按馆方单图收录，不补年代或多图切换',async()=>{
  const table=props.find(row=>row.accession==='LEM B 2162');
  const doc=JSON.parse(file(table.model.replace('.glb','.json')));
  assert.equal(doc.id,1271044176);
  assert.equal(doc.inventoryNo,table.accession);
  assert.equal(doc.title,table.original);
  assert.deepEqual(doc.digitalObjectDataList.map(f=>f.id),[1295622970]);
  assert.equal(table.views.length,1);
  const {width,height}=await sharp(file(table.views[0].photo)).metadata();
  assert.equal(width+'x'+height,doc.digitalObjectDataList[0].media.highestQualityImage.resolution);
  const html=propPage(table);
  assert.doesNotMatch(html,/undefined|制作年代|<button[^>]*data-view=/);
  assert.match(html,/data-drawer hidden>拉开抽屉/);
  assert.ok(!propDirectory('裁缝').includes('undefined'));
  for(const t of [doc.publicityInformation.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ').trim(),
    doc.primaryAccountingNo,...doc.measurements,'克莱佩达区','Rimgaudas Žaltauskas','五块木板'])assert.ok(html.includes(t),t);
  const data={records:[]};
  addLithuaniaCounties(data);
  const graph=buildRelations({data});
  for(const href of [table.areaHref,table.countryHref,...table.tags.map(propFilter)]){
    assert.ok(graph.get(table.href).edges.some(e=>e.href===href),href);
    assert.ok(graph.get(href).edges.some(e=>e.href===table.href),href);
  }
});

test('裁缝用桌五板拼面、离地 33 厘米的三板搁架及有支承的单屉',()=>{
  const bytes=file(props.find(row=>row.accession==='LEM B 2162').model);
  const size=bytes.readUInt32LE(12),j=JSON.parse(bytes.toString('utf8',20,20+size));
  const table=j.nodes.find(n=>n.name==='LEM B 2162');
  assert.deepEqual(table.extras.referenceViews,[1295622970]);
  const drawer=j.nodes.findIndex(n=>n.name==='Drawer');
  assert.deepEqual(table.children,[drawer]);
  const get=i=>{
    const a=j.accessors[i],v=j.bufferViews[a.bufferView],start=28+size+(a.byteOffset||0)+(v.byteOffset||0);
    assert.equal(a.componentType,5126);
    return Array.from({length:a.count},(_,k)=>[0,1,2].map(m=>
      Math.round(1000*bytes.readFloatLE(start+k*(v.byteStride||12)+m*4))));
  };
  const position=node=>j.meshes[node.mesh].primitives[0].attributes.POSITION;
  const bounds=j.accessors[position(table)];
  assert.deepEqual(bounds.max.map(n=>Math.round(n*1000)),[835,790,415]);
  assert.deepEqual(bounds.min.map(n=>Math.round(n*1000)),[-835,0,-415]);
  const pts=get(position(table));
  for(const [level,count,depth] of [[790,5,830],[330,3,660]]){
    const edges=[...new Set(pts.filter(([x,y])=>y===level&&Math.abs(x)>640).map(p=>p[2]))].sort((a,b)=>a-b);
    const longBoards=edges.slice(1).filter((edge,i)=>edge-edges[i]>100);
    assert.equal(longBoards.length,count);
    assert.ok(Math.abs(edges.at(-1)-edges[0]-depth)<5);
  }
  const [clip]=j.animations;
  assert.equal(clip.name,'OpenDrawer');
  assert.deepEqual(clip.channels.map(c=>c.target),[{node:drawer,path:'translation'}]);
  assert.deepEqual(get(clip.samplers[0].output).map(row=>row.map(n=>n||0)),[[0,0,0],[0,0,456]]);
  const box=j.accessors[position(j.nodes[drawer])];
  assert.ok(box.min[2]+.456<.22&&box.max[2]+.456>.79);
  assert.ok(get(position(j.nodes[drawer])).some(([x,y,z])=>x>300&&y===626&&z<0));
});

test('LEM B 2457 单图、通高单门与五层置物空间，独立盖布先翻起',async()=>{
  const item=props.find(row=>row.accession==='LEM B 2457');
  const record=JSON.parse(file(item.model.replace(/\.glb$/,'.json')));
  assert.equal(record.id,1281277787);
  assert.equal(item.original,record.title);
  const [photo]=record.digitalObjectDataList;
  assert.equal(photo.id,1281277822);
  const {width,height}=await sharp(file(item.views[0].photo)).metadata();
  assert.equal(width+'x'+height,photo.media.highestQualityImage.resolution);
  const html=propPage(item);
  assert.ok(html.includes(record.publicityInformation.slice(3).split('&nbsp;')[0]));
  assert.match(html,/推定.*五层/);
  assert.match(html,/data-door.*data-cloth/);
  assert.ok(file(item.cover).length);
  function read(path){
    const b=file(path),size=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+size));
    function floats(id){
      const a=j.accessors[id],v=j.bufferViews[a.bufferView];
      assert.equal(a.componentType,5126);
      // Blender omits the fixed half of the cover from the morph buffers.
      if(a.sparse){
        const {count,indices,values}=a.sparse;
        assert.equal(indices.componentType,5123);
        const offset=data=>28+size+(data.byteOffset||0)+(j.bufferViews[data.bufferView].byteOffset||0);
        const result=Array(a.count*3).fill(0);
        for(let i=0;i<count;i++){
          const index=b.readUInt16LE(offset(indices)+2*i);
          for(let k=0;k<3;k++)result[3*index+k]=b.readFloatLE(offset(values)+12*i+4*k);
        }
        return result;
      }
      const start=28+size+(a.byteOffset||0)+(v.byteOffset||0);
      return Array.from({length:a.count*({VEC3:3,VEC4:4,SCALAR:1}[a.type])},(_,i)=>b.readFloatLE(start+i*4));
    }
    assert.deepEqual(j.nodes.find(n=>n.extras)?.extras.referenceViews,[photo.id]);
    assert.equal(j.animations.length,1);
    const [clip]=j.animations;
    return {j,clip,floats,out:floats(clip.samplers[0].output)};
  }
  const {j,clip,floats,out}=read(item.model);
  const frame=j.nodes.find(n=>n.name===item.accession),door=j.nodes.findIndex(n=>n.name==='Door');
  assert.equal(j.nodes.length,2);
  assert.deepEqual(frame.children,[door]);
  assert.deepEqual(j.nodes[door].translation.map(x=>Math.round(x*1000)),[324,113,190]);
  assert.equal(clip.name,'OpenDoor');
  assert.deepEqual(clip.channels.map(c=>c.target),[{node:door,path:'rotation'}]);
  assert.ok(Math.abs(Math.atan2(out.at(-3),out.at(-1))*360/Math.PI-101)<.001);
  const leaf=j.meshes[j.nodes[door].mesh].primitives;
  assert.deepEqual(leaf.map(p=>j.materials[p.material].name).sort(),['Dull metal','Glazing','Polished relief','Veneer']);
  assert.ok(leaf.some(p=>j.accessors[p.attributes.POSITION].max[1]>1.69));
  const pos=j.meshes[frame.mesh].primitives[0].attributes.POSITION;
  const a=j.accessors[pos];
  assert.deepEqual(a.max.map((v,i)=>Math.round((v-a.min[i])*1000)),[800,1850,420]);
  const pts=floats(pos).map(x=>Math.round(x*1000));
  for(const h of [123,438,766,1075,1431]){
    for(const side of [-1,1])assert.ok(pts.some((x,i)=>i%3===0&&x*side>340&&pts[i+1]===h&&pts[i+2]>120));
  }
  const cloth=read(item.cloth);
  assert.equal(cloth.j.nodes.length,1);
  assert.equal(cloth.j.nodes[0].name,'Cover');
  assert.equal(cloth.clip.name,'FoldCorner');
  assert.equal(cloth.clip.channels[0].target.path,'weights');
  const fabric=cloth.j.meshes[0].primitives[0];
  assert.equal(fabric.targets.length,6);
  assert.deepEqual(cloth.out.slice(-6),[0,0,0,0,0,1]);
  const base=cloth.floats(fabric.attributes.POSITION);
  const delta=cloth.floats(fabric.targets.at(-1).POSITION);
  assert.ok(base.some((v,i)=>i%3===1&&v<1.65&&base[i+1]>.21));
  assert.ok(base.every((v,i)=>i%3!==1||v+delta[i]>1.85));
});

test('LEM B 2375 两幅馆图分别还原闭合和右门、抽屉开启的状态',async()=>{
  const item=props.find(row=>row.accession==='LEM B 2375');
  const rec=JSON.parse(file(item.model.replace(/\.glb$/,'.json')));
  const html=propPage(item);
  assert.equal(rec.id,1282597244);
  assert.ok(html.includes('长 82 × 宽 52 × 高 94 厘米'));
  assert.ok(html.includes('模型尺寸（推定）')&&html.includes('正面宽 94 × 深 52 × 高 82 厘米'));
  assert.ok(html.includes('未经馆方确认'));
  assert.equal(item.original,rec.title);
  assert.equal(rec.primaryAccountingNo,'LEM LBM 11748');
  assert.ok(html.includes(rec.publicityInformation.slice(3).split('&nbsp;')[0]));
  assert.ok(file(item.cover).length);
  assert.deepEqual(rec.digitalObjectDataList.map(o=>o.id),[1282597277,1282597285]);
  for(const [i,o] of rec.digitalObjectDataList.entries()){
    const {width,height}=await sharp(file(item.views[i].photo)).metadata();
    assert.equal(width+'x'+height,o.media.highestQualityImage.resolution);
    assert.ok(html.includes(o.media.originalFile.name));
  }
  assert.deepEqual(item.views[0].open,[]);
  assert.deepEqual(item.views[1].open,['RightDoor']);
  assert.ok(item.views[1].partial.Drawer>0&&item.views[1].partial.Drawer<1);
  assert.doesNotMatch(html,/左柱刻纹|右柱刻纹/);
  assert.doesNotMatch(html,/制作地/);
  const graph=buildRelations({data:{records:[]}});
  for(const href of [item.countryHref,'#/research/item/'+item.museum,'#/research/item/'+item.site,...item.tags.map(propFilter)]){
    assert.ok(graph.get(item.href).edges.some(e=>e.href===href),href);
    assert.ok(graph.get(href).edges.some(e=>e.href===item.href),href);
  }
});

test('厨房小柜保留馆录，按两幅馆图推定长高，柱头内收，三件可动部件独立',()=>{
  const item=props.find(row=>row.accession==='LEM B 2375');
  const bytes=file(item.model),size=bytes.readUInt32LE(12);
  const j=JSON.parse(bytes.toString('utf8',20,20+size));
  const body=j.nodes.find(n=>n.name===item.accession);
  assert.deepEqual(body.extras.referenceViews,[1282597277,1282597285]);
  const id=j.meshes[body.mesh].primitives[0].attributes.POSITION;
  const a=j.accessors[id];
  assert.deepEqual(JSON.parse(file(item.model.replace('.glb','.json'))).measurements,
    ['aukštis – 94 cm','plotis – 52 cm','ilgis – 82 cm']);
  assert.match(body.extras.dimensionBasis,/Photo estimate/);
  assert.deepEqual(a.min.map(v=>Math.round(v*1000)),[-470,0,-260]);
  assert.deepEqual(a.max.map(v=>Math.round(v*1000)),[470,820,260]);
  const floats=i=>{
    const a=j.accessors[i],view=j.bufferViews[a.bufferView];
    const start=28+size+(view.byteOffset||0)+(a.byteOffset||0);
    return Array.from({length:a.count*({VEC3:3,VEC4:4}[a.type])},(_,k)=>bytes.readFloatLE(start+4*k));
  };
  const points=floats(id).map(x=>x*1000);
  const foot=j.meshes[body.mesh].primitives.find(p=>j.materials[p.material].name==='Rubbed foot');
  const feet=floats(foot.attributes.POSITION).map(x=>x*1000);
  const level=820/940;
  const near=(values,x,y,z)=>values.some((a,i)=>i%3===0&&Math.hypot(a-x,values[i+1]-y*level,values[i+2]-z)<.1);
  for(const sign of [-1,1]){
    const x=411*sign;
    assert.ok(near(feet,x,29,256.7)&&near(feet,x,60,230)&&near(feet,x,74,244),'扁圆脚、收腰和脚圈');
    assert.ok(near(points,x+1.5,82,237)&&near(points,x+28,268,223),'下柱宽面向脚圈收尖');
    for(const y of [307,726]){
      assert.ok(near(points,x+31.5,y,229+26.6*.961*level)&&near(points,x+31.5,y+26.6*.961,229),'卷饰保持圆形');
      const score=y===307 ? .56 : .716;
      assert.ok(near(points,x+31.5*.932,y,229+26.6*score*level),'端面同心刻槽');
      // Read the front meridian of the exported turning, omitting the
      // inset cheek behind it. Count the actual ridges between the collars.
      const meridian=new Map();
      for(let i=0;i<points.length;i+=3){
        const dx=points[i]-x,depth=points[i+2]-229;
        if(Math.abs(points[i+1]-y*level)<.01&&Math.abs(dx)<18&&depth>0)
          meridian.set(Math.round(dx*10)/10,depth);
      }
      const section=[...meridian].sort(([a],[b])=>a-b);
      const peaks=section.filter(([,r],i)=>i>0&&i<section.length-1&&r>section[i-1][1]&&r>section[i+1][1]);
      assert.equal(peaks.length,2,'卷饰中央只有两道窄脊');
      assert.ok(meridian.get(0)<20&&meridian.get(0)>19,'两脊之间为凹槽');
      for(const [u,r] of peaks){
        assert.ok(Math.abs(u)===5&&r>23,'两脊相距约 10 毫米');
        const waist=meridian.get(Math.sign(u)*14.8);
        assert.ok(waist>17&&waist<18&&r-waist>5,'两端沿曲面收腰');
      }
    }
    assert.ok(points.some((x,i)=>i%3===0&&x*sign>455&&points[i+1]>819&&points[i+2]>240));
    assert.ok(near(points,x+sign*31.65,726,212)&&near(points,x+sign*31.65,692,226),'侧面环抱卷饰并接入凹面');
    for(const [h,dir] of [[661,1],[381,-1]]){
      // Measure the valley and shoulders through the incised diamonds.
      const cuts=[];
      for(let i=0;i<points.length;i+=3){
        const v=dir*(points[i+1]/level-h);
        if(Math.abs(points[i]-x)<21&&Math.abs(v)<.01&&points[i+2]>207)cuts.push(points[i+2]);
        if(dir===1&&Math.abs(points[i]-x)<32&&v>0&&v<32)
          assert.ok(points[i+2]<226.1,'上卷饰下方没有外凸方棱');
      }
      const bed=dir===1?208:219.6;
      assert.ok(cuts.length>=6&&Math.min(...cuts)<bed+.03&&Math.max(...cuts)>bed+1.65);
      if(dir===-1)assert.ok(near(points,x+31,h-29,237.72),'下菱格面向卷饰翻出');
    }
  }
  assert.deepEqual(body.children.map(i=>j.nodes[i].name).sort(),['Drawer','LeftDoor','RightDoor']);
  assert.equal(j.animations.length,3);
  for(const i of body.children){
    const node=j.nodes[i],clip=j.animations.find(c=>c.name==='Open'+node.name);
    const drawer=node.name==='Drawer',out=floats(clip.samplers[0].output);
    assert.deepEqual(clip.channels.map(c=>c.target),[{node:i,path:drawer?'translation':'rotation'}]);
    if(drawer){
      assert.ok(Math.abs(out.at(-1)-.333)<.00001);
      const box=j.accessors[j.meshes[node.mesh].primitives[0].attributes.POSITION];
      assert.ok(box.min[2]+out.at(-1)<.14&&box.max[2]+out.at(-1)>.55);
    }else{
      const side=node.name==='LeftDoor'?-1:1;
      assert.equal(Math.round(node.translation[0]*1000),side*376);
      assert.ok(Math.abs(360*Math.atan2(out[5],out[7])/Math.PI-90*side)<.001);
    }
  }
});

test('LEM B 694 全貌、椅面俯视和制作地，两个近景各自取图',async()=>{
  const item=props.find(row=>row.accession==='LEM B 694');
  const rec=JSON.parse(file(item.model.replace(/\.glb$/,'.json')));
  assert.equal(rec.id,1282525616);
  assert.equal(item.original,rec.title);
  assert.equal(rec.primaryAccountingNo,'LEM LBM 29519');
  assert.equal(rec.manufactureLocation.title,'Plungė, Plungės r. sav., Lietuva');
  const html=propPage(item);
  assert.ok(html.includes(rec.publicityInformation.slice(3,-4).replaceAll('&nbsp;',' ').trim()));
  assert.ok(file(item.cover).length);
  assert.deepEqual(item.views.map(v=>v.label),['全貌','椅面俯视']);
  assert.deepEqual(rec.digitalObjectDataList.map(o=>o.id),[1282525645,1282525653]);
  for(const [i,o] of rec.digitalObjectDataList.entries()){
    const {width,height}=await sharp(file(item.views[i].photo)).metadata();
    assert.equal(width+'x'+height,o.media.highestQualityImage.resolution);
    assert.ok(html.includes(o.media.originalFile.name));
  }
  const data={records:[]};
  addLithuaniaCounties(data);
  const graph=buildRelations({data});
  for(const href of [item.areaHref,item.countryHref,...item.tags.map(propFilter)]){
    assert.ok(graph.get(item.href).edges.some(e=>e.href===href),href);
    assert.ok(graph.get(href).edges.some(e=>e.href===item.href),href);
  }
});

test('靠背椅实尺，后脚先直后弯，浅凹座板有 141 个真实通孔',()=>{
  const item=props.find(row=>row.accession==='LEM B 694');
  const b=file(item.model),size=b.readUInt32LE(12);
  const glb=JSON.parse(b.toString('utf8',20,20+size));
  const chair=glb.nodes.find(n=>n.name===item.accession);
  assert.deepEqual(chair.extras.referenceViews,[1282525645,1282525653]);
  const primitive=name=>glb.meshes[chair.mesh].primitives.find(p=>glb.materials[p.material].name===name);
  const offset=a=>28+size+(glb.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0);
  const positions=mesh=>{
    const a=glb.accessors[mesh.attributes.POSITION],start=offset(a);
    return Array.from({length:a.count},(_,i)=>[0,1,2].map(k=>b.readFloatLE(start+12*i+4*k)*1000));
  };
  const frame=primitive('Frame'),bounds=glb.accessors[frame.attributes.POSITION];
  assert.deepEqual(bounds.max.map((x,i)=>Math.round(1000*(x-bounds.min[i]))),[465,1030,440]);
  const points=positions(frame);
  for(const s of [-1,1]){
    function rear(y){
      const row=points.filter(([x,h,d])=>x*s>145&&Math.abs(h-y)<.1&&d<0).map(p=>p[2]);
      return (Math.min(...row)+Math.max(...row))/2;
    }
    assert.ok(Math.abs(rear(60)-rear(0))<2);
    assert.ok(rear(200)-rear(60)>12);
    assert.ok(rear(380)-rear(200)>23);
    assert.ok(rear(380)-rear(930)>38);
  }
  const seat=primitive('Seat'),verts=positions(seat);
  assert.ok(verts.some(([x,y,d])=>Math.abs(x)<5&&Math.abs(d-17)<6&&y<462));
  // Weld UV and split-normal seams and check the closed surface itself.
  // Each through-bore subtracts two from its Euler characteristic.
  const keys=new Map(),edges=new Map();
  const ids=verts.map(p=>{
    const key=p.join(',');
    if(!keys.has(key))keys.set(key,keys.size);
    return keys.get(key);
  });
  const index=glb.accessors[seat.indices],base=offset(index);
  assert.equal(index.componentType,5123);
  for(let i=0;i<index.count;i+=3){
    const t=[0,1,2].map(k=>ids[b.readUInt16LE(base+2*(i+k))]);
    for(let j=0;j<3;j++){
      const a=t[j],c=t[(j+1)%3],key=Math.min(a,c)*keys.size+Math.max(a,c);
      edges.set(key,(edges.get(key)||0)+1);
    }
  }
  assert.ok([...edges.values()].every(n=>n===2));
  assert.equal(keys.size-edges.size+index.count/3,2-2*141);
});

test('LEM B 2456 木制花架默认显示模型，可在同一画面切换实物原图',async()=>{
  const item=props.find(row=>row.accession==='LEM B 2456');
  const rec=JSON.parse(file(item.model.replace(/\.glb$/,'.json')));
  assert.equal(rec.id,1282547960);
  assert.equal(item.original,rec.title);
  assert.equal(rec.primaryAccountingNo,'LEM LBM 29596');
  assert.deepEqual(rec.digitalObjectDataList.map(o=>o.id),[1282547988]);
  assert.equal(item.views.length,1);
  const {width,height}=await sharp(file(item.views[0].photo)).metadata();
  assert.equal(width+'x'+height,rec.digitalObjectDataList[0].media.highestQualityImage.resolution);
  const html=propPage(item);
  for(const title of ['Jurgis Mažylis','Kazimieras Mažylis','Kauko al.',
      rec.publicityInformation.slice(3,-4).replaceAll('&nbsp;',' ').trim()])assert.ok(html.includes(title),title);
  assert.equal((html.match(/<figure\b/g)||[]).length,1);
  assert.match(html,/prop-single.*prop-model.*prop-photo"[^>]* hidden/);
  assert.match(html,/data-model aria-pressed="true">三维复刻.*data-original aria-pressed="false">实物原图/);
  assert.ok(file(item.cover).length);
  assert.ok(propDirectory('花架').includes(item.href));
  for(const id of [item.site,item.museum,item.country,item.area])assert.ok(relatedProps(id).some(row=>row.href===item.href));
});

test('花架四块托板、双向外撇的架腿和四组斜削托木与斜撑',()=>{
  const item=props.find(row=>row.accession==='LEM B 2456');
  const b=file(item.model),size=b.readUInt32LE(12);
  const glb=JSON.parse(b.toString('utf8',20,20+size));
  const stand=glb.nodes.find(n=>n.name===item.accession);
  assert.deepEqual(stand.extras.referenceViews,[1282547988]);
  const vertices=glb.meshes[stand.mesh].primitives.flatMap(mesh=>{
    const a=glb.accessors[mesh.attributes.POSITION],view=glb.bufferViews[a.bufferView];
    const start=28+size+(view.byteOffset||0)+(a.byteOffset||0);
    return Array.from({length:a.count},(_,i)=>[0,1,2].map(k=>b.readFloatLE(start+i*(view.byteStride||12)+4*k)*1000));
  });
  const xs=vertices.map(v=>v[0]),ys=vertices.map(v=>v[1]);
  assert.equal(Math.round(Math.max(...xs)-Math.min(...xs)),680);
  assert.equal(Math.min(...ys),0);
  assert.equal(Math.round(Math.max(...ys)),920);
  for(const s of [-1,1])for(const t of [-1,1]){
    const quadrant=vertices.map(([x,y,d])=>[s*x,y,t*d]).filter(([x,,d])=>x>0&&d>0);
    const near=(a,b,c,tol=2)=>quadrant.some(([x,y,d])=>Math.hypot(x-a,y-b,d-c)<tol);
    assert.ok(near(249,0,161)&&near(92,875,90),'外撇架腿');
    assert.ok(near(109,920,109)&&near(339,673,104)&&near(125,545,112),'三种高度');
    // Mirrored square cuts or a triangular brace just touching the post
    // would lose the two different heel profiles and the housed toe.
    const left=s<0;
    const top=left?(t>0?332.2:330):(t>0?329.4:329.2);
    const base=left?(t>0?640:640.5):(t>0?641:640.3);
    const reach=left?(t>0?237.6:242.6):(t>0?236.1:237.8);
    assert.ok(near(top,left?658.4:656.96,102.8,1.1),'托板下短直边');
    assert.ok(near(left?310.4:313.32,base+(left?2:1.74),102.8,1),'斜面转角');
    assert.ok(near(left?303.5:308.41,base,102.8,1),'圆过渡接平底');
    assert.ok(!quadrant.some(([x,y])=>x>322&&y<648&&y>635),'削去外下角');
    for(const dx of [-8.95,8.95])assert.ok(near(reach+dx,base,102.8,1.2),'斜撑上端平切');
    const low=left?(t>0?539.6:542):(t>0?535.6:537.7);
    const cheek=y=>249.8-157*y/876,depth=y=>150-71*y/876;
    assert.ok(near(cheek(low)+3.8,low,depth(low)+4.4,1),'斜撑短平底');
    for(const y of [low,low+14.8]){
      assert.ok(near(cheek(y)-3.4,y,depth(y)+3.6,.45),'槽底');
      assert.ok(near(cheek(y),y,depth(y)+4.26,1.05),'腿面削口');
    }
    const side=quadrant.filter(([x,y])=>y>low-1&&y<low+22&&x-cheek(y)>0&&x-cheek(y)<6);
    for(const [offset,width] of [[1.15,3.42],[5.35,4.8]]){
      assert.ok(side.some(([x,y,d])=>Math.abs(x-cheek(y)-offset)<.05&&Math.abs(d-depth(y)-width)<.2),'接头两侧收窄');
    }
  }
});

test('家具只提供日常浏览和部件操作，移除审核工具与局部镜头',()=>{
  for(const asset of props){
    const html=propPage(asset);
    assert.doesNotMatch(html,/叠合|不透明度|差异|核对接缝|type="range"|data-detail|data-proof|data-mode=/);
    assert.equal(asset.details,undefined);
    assert.equal(asset.proof,undefined);
    assert.equal(html.includes('data-drawer'),!!asset.drawer);
    assert.equal((html.match(/class="prop-canvas"/g)||[]).length,1);
    assert.match(html,/data-reset/);
  }
  assert.deepEqual(props.find(p=>p.game).views.map(v=>v.label),['全貌','正面','背面','俯视']);
});

test('模型资产沿用标题、标签链和侧栏，切图留在站内，所有下载收在标题菜单',()=>{
  for(const asset of props.filter(row=>row.site==='limis')){
    const html=propPage(asset);
    assert.match(html,/class="prop-stage prop-photo"/);
    assert.match(html,/data-credit/);
    if(!asset.single)assert.match(html,/<span>实物<\/span>.*prop-canvas.*<span>三维复刻<\/span>/);
    const heading=html.match(/<header class="ap-detail-heading">([\s\S]+?)<\/header>/)[1];
    assert.match(heading,/ap-title-row.*<h1>.*ap-accession.*entry-inline-names.*ap-download-menu.*ap-download-icon/);
    assert.match(heading,/mp-asset-links.*ap-bookmark-chain.*家具.*ap-bookmark-tag/);
    for(const tag of asset.tags)assert.ok(heading.includes('href="'+propFilter(tag)+'"'),tag);
    assert.match(html,/template data-source-site.*prop-facts.*kamon-metadata/);
    assert.match(html,new RegExp('org-reference.*'+asset.museum));
    assert.match(html,/rm-site-brand.*limis/);
    assert.doesNotMatch(html,/馆方未列|未列摄影者| · |digitalObjectId=|limis\.lt\/api\/media/);
    const downloads=[asset.model,...(asset.cloth?[asset.cloth]:[]),asset.model.replace(/\.glb$/,'.json'),...asset.views.map(v=>v.photo)];
    assert.equal((html.match(/ download>/g)||[]).length,downloads.length);
    for(const path of downloads)assert.ok(heading.includes('href="'+path+'" download>'));
    assert.equal((html.match(/href="https:\/\/www\.limis\.lt\//g)||[]).length,asset.craft==='wheel'?4:1);
    for(const i of asset.views.keys()){
      assert.ok(html.includes('data-view="'+i+'"'));
      assert.ok(html.includes('data-photo-ref="'+i+'"'));
    }
  }
  assert.ok(propDirectory('立陶宛').includes(p.href));
  assert.match(propDirectory('桌子'),/ap-bookmark-tag[^>]*aria-current="page">桌子/);
});

test('三人长椅保留原椅身与座垫，采用独立滚边靠垫，可检索和单独下载',async()=>{
  const asset=props.find(p=>p.id==='WW-GAME-REST-BENCH');
  const html=propPage(asset);
  assert.ok(propDirectory('长椅').includes(asset.href));
  assert.ok(!propDirectory('立陶宛').includes(asset.href));
  assert.equal(asset.displayTitle,'三人长椅');
  assert.match(html,/ap-title-row.*entry-inline-names.*ap-download-menu/);
  assert.doesNotMatch(html,/undefined|馆藏号|limis|参考馆图|馆藏著录/i);
  assert.match(html,/href="#\/guide\?section=rest"/);
  assert.equal((html.match(/ download>/g)||[]).length,1);
  assert.ok(html.includes('href="'+asset.model+'" download>'));
  for(const tag of asset.tags)assert.ok(html.includes('href="'+propFilter(tag)+'"'));
  for(const i of asset.views.keys())assert.ok(html.includes('data-view="'+i+'"'));
  const graph=buildRelations({data:{records:[]}});
  assert.ok(graph.get(propFilter('长椅')).edges.some(e=>e.href===asset.href));
  assert.equal((await sharp(file(asset.cover)).metadata()).format,'webp');
  const source=JSON.parse(file('/assets/bench/bench.json'));
  const bytes=file(asset.model),size=bytes.readUInt32LE(12);
  const gltf=JSON.parse(bytes.toString('utf8',20,20+size));
  assert.equal(bytes.length,bytes.readUInt32LE(8));
  assert.equal(gltf.nodes[0].extras.source,source.source);
  const primitive=gltf.meshes[0].primitives[0];
  // Only the old two cushions and their welts were removed from the export.
  const retained=source.indexCount-2*(14400+1296);
  assert.equal(gltf.nodes[0].extras.benchIndexCount,retained);
  assert.equal(gltf.accessors[primitive.indices].count,retained+2*(76*76*12+304*8*6));
  assert.match(html,/蓝底八角花/);
  assert.doesNotMatch(html,/拖动旋转|滚轮缩放|试着安排座位/);
  const position=gltf.accessors[primitive.attributes.POSITION];
  assert.equal(position.max[0]-position.min[0],4);
  for(const key of ['NORMAL','COLOR_0','TEXCOORD_0'])assert.equal(gltf.accessors[primitive.attributes[key]].count,position.count);
  const texture=gltf.bufferViews[gltf.images[0].bufferView];
  const atlas=await sharp(bytes.subarray(28+size+texture.byteOffset,28+size+texture.byteOffset+texture.byteLength)).metadata();
  assert.deepEqual([atlas.width,atlas.height],[4096,1024]);
});

test('长椅预约按体力与相邻空位安排，坐休取最左空位',()=>{
  for(const [mask,expected] of [[0,[0,1]],[1,[1,2]],[2,[0]],[3,[2]],[4,[0,1]],[5,[1]],[6,[0]],[7,[]]]){
    const occupied=[1,2,4].map(bit=>!!(mask&bit));
    for(const energy of [0,15])assert.deepEqual(reserveSeats(energy,occupied),expected);
    assert.deepEqual(reserveSeats(16,occupied),expected.slice(0,1));
  }
});
