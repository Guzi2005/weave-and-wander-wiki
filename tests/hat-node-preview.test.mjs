import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAssetItems,createAssetPreview,assetHref} from '../public/library/asset-preview.js';

// Node-style hats are ordinary node gallery entries that additionally carry a
// model. Keep the data synthetic so this test does not depend on generated
// manifest entries or model files.
const hats=[
  {
    id:'yi-adu-hat',
    label:'阿都女郎帽',
    group:'hats',
    image:'/assets/node-styles/yi-adu-hat.webp',
    model:'yi_adu_hat',
    recipe:'/assets/node-styles/yi-adu-hat.json',
    parameters:{base_color:'#3a2a24',crown_height:0.18},
  },
  {
    id:'yi-liberation-cap-plain',
    label:'彝族解放帽（无红色条饰）',
    group:'hats',
    image:'/assets/node-styles/yi-liberation-cap-plain.webp',
    model:'yi_liberation_cap_plain',
    recipe:'/assets/node-styles/yi-liberation-cap-plain.json',
    parameters:{base_color:'#24303d',crown_height:0.12},
  },
  {
    id:'beret',
    label:'贝雷帽',
    group:'hats',
    image:'/assets/node-styles/beret.webp',
    model:'beret',
    recipe:'/assets/node-styles/beret.json',
    parameters:{base_color:'#5a4638',crown_radius:0.24},
  },
];
const genericNode={
  id:'legacy-image-only',
  label:'仅图像节点样式',
  image:'/assets/node-styles/legacy-image-only.webp',
  recipe:'/assets/node-styles/legacy-image-only.tres',
  parameters:{base_color:'#444444'},
};
const braidNode={
  id:'legacy-single',
  label:'01  单圈盘旋 · 保留旧版',
  image:'/assets/node-styles/legacy-single.png',
  recipe:'/assets/node-styles/legacy-single.tres',
  parameters:{'辫半宽 / m':0.075},
};
const nodes=[...hats,genericNode,braidNode];
const data={records:[],assets:{},motifs:[],nodes};
const modelNodes=hats.filter(node=>node.model);

test('grouped hat entries stay addressable while the node gallery shows one node-hats summary',()=>{
  const rows=createAssetItems(data).filter(row=>row.kind==='nodes');
  const byId=new Map(rows.map(row=>[row.id,row]));
  for(const node of modelNodes){
    const item=byId.get('node-'+node.id);
    assert.ok(item,node.id);
    assert.equal(item.entry,node);
    assert.equal(item.cover,node.image);
    assert.equal(item.group,'hats');
    assert.deepEqual(item.asset,{model:node.model,cover:node.image,modelAvailable:true,staticPreview:true});
  }
  assert.equal(byId.get('node-legacy-image-only').asset,undefined);
  assert.equal(byId.get('node-legacy-image-only').group,undefined);
  // 发辫收在「发型」父卡片下，不再与帽子平级；旧直链仍由子卡片索引兜住。
  assert.equal(byId.has('node-braids'),false);
  assert.ok(byId.get('node-hair').children.some(child=>child.id==='node-braids'));
  assert.equal(byId.get('node-legacy-single'),undefined);

  const summary=byId.get('node-hats');
  assert.equal(summary.kind,'nodes');
  assert.equal(summary.title,'帽子');
  assert.equal(summary.cover,'/assets/node-styles/hats-family.webp');
  assert.equal(summary.families,undefined);
  // 彝族头帕是页面内合成的节点样式卡片（不进 manifest），排在 manifest 帽子之前。
  assert.deepEqual(summary.children.map(item=>item.id),['node-yi-headwrap',...hats.map(node=>'node-'+node.id)]);
});

test('node gallery keeps the hair and hat summaries level and leaves generic image nodes alone',()=>{
  const preview=createAssetPreview(data);
  const gallery=preview.render('assets','nodes');
  assert.ok(gallery.includes(`href="${assetHref('node-hair')}"`));
  assert.ok(gallery.includes(`href="${assetHref('node-hats')}"`));
  assert.match(gallery,/帽子/);
  assert.ok(gallery.includes(`href="${assetHref('node-legacy-image-only')}"`));
  assert.ok(gallery.includes('src="/assets/node-styles/legacy-image-only.webp"'));
  for(const node of hats)assert.equal(gallery.includes(assetHref('node-'+node.id)),false,node.id);
  assert.equal((gallery.match(/class="ap-card ap-kind-nodes/g)||[]).length,4);
  assert.ok(gallery.includes(assetHref('node-skirts')));
  assert.match(preview.render('asset:node-skirts'),/href="#\/experience\/skirt"/);
  assert.ok(gallery.indexOf(assetHref('node-hair'))<gallery.indexOf(assetHref('node-hats')));
  // 发辫只在「发型」页内出现，旧直链继续渲染发辫页。
  assert.equal(gallery.includes(assetHref('node-braids')),false);
  assert.ok(preview.render('asset:node-hair').includes(assetHref('node-braids')));
  assert.match(preview.render('asset:node-braids'),/<h1>发辫<\/h1>/);
});

test('node-hats summary shows four hat sub-cards with direct detail links and covers',()=>{
  const preview=createAssetPreview(data);
  const html=preview.render('asset:node-hats');
  assert.match(html,/<h1>帽子<\/h1>/);
  assert.match(html,/href="#\/assets\?type=nodes"/);
  assert.doesNotMatch(html,/ap-braid-family/);
  for(const node of hats){
    assert.ok(html.includes(`href="${assetHref('node-'+node.id)}"`),node.id);
    assert.ok(html.includes(`src="${node.image}"`),node.id);
    assert.ok(html.includes(node.label),node.id);
  }
  // 合成卡片彝族头帕不来自 manifest，自带封面与标题。
  assert.ok(html.includes(`href="${assetHref('node-yi-headwrap')}"`));
  assert.ok(html.includes('src="/assets/node-styles/yi-headwrap.webp"'));
  assert.ok(html.includes('彝族头帕'));
  assert.equal((html.match(/class="ap-card ap-kind-nodes/g)||[]).length,4);
});

test('beret shape edits use the profile panel and the square board belongs to the doctorate',()=>{
  const preview=createAssetPreview(data);
  const html=preview.render('asset:node-beret');
  assert.match(html,/data-hat-profile/);
  assert.match(html,/data-hat-anchor="height"/);
  assert.doesNotMatch(html,/value="mortarboard"|四角软顶|经典博士帽/);
  const recipe=JSON.parse(readFileSync(new URL('../public/assets/node-styles/beret.json',import.meta.url)));
  assert.ok(!('doctoratePreset' in recipe));
  const manifest=JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json',import.meta.url)));
  assert.match(createAssetPreview({...data,nodes:manifest.entries}).render('asset:node-doctorate'),/value="mortarboard"/);
});

test('hat detail renders static model controls instead of motion controls',()=>{
  const preview=createAssetPreview(data);
  for(const node of modelNodes){
    const html=preview.render('asset:node-'+node.id);
    assert.match(html,new RegExp(`<h1>${node.label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}</h1>`));
    assert.match(html,/data-view-mode="model"/);
    assert.match(html,/data-expand-media="model"/);
    assert.match(html,/class="ap-expand ap-reset"[^>]*data-reset-view[^>]*aria-label="复位视角"/);
    assert.match(html,/class="ap-node-strip"/);
    assert.doesNotMatch(html,/拖动旋转 · 滚轮或双指缩放/);
    assert.doesNotMatch(html,/motion-mode/);
    assert.doesNotMatch(html,/pause-motion/);
  }
});

test('hat detail offers the model GLB and recipe JSON as downloads',()=>{
  const preview=createAssetPreview(data);
  for(const node of modelNodes){
    const html=preview.render('asset:node-'+node.id);
    assert.ok(html.includes(`href="/assets/models/${node.model}.glb" download`),node.model);
    assert.ok(html.includes(`href="${node.recipe}" download`),node.recipe);
    assert.match(html,/aria-label="下载模型"/);
    assert.match(html,/aria-label="下载配方"/);
  }
});

test('image-only node entries keep the existing image detail behavior',()=>{
  const preview=createAssetPreview(data);
  const html=preview.render('asset:node-legacy-image-only');
  assert.match(html,/data-view-mode="image"/);
  assert.doesNotMatch(html,/data-view-mode="model"/);
  assert.match(html,/data-expand-media="image"/);
  assert.doesNotMatch(html,/\/assets\/models\//);
  assert.ok(html.includes('href="/assets/node-styles/legacy-image-only.tres" download'));
});

test('hat manifest references existing recipes and standalone GLBs without character actions',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../public/assets/node-styles/manifest.json',import.meta.url)));
  for(const node of modelNodes){
    const entry=manifest.entries.find(row=>row.id===node.id);
    assert.ok(entry,`manifest contains ${node.id}`);
    assert.equal(entry.group,'hats');
    assert.equal(entry.model,node.model);
    const recipe=JSON.parse(readFileSync(new URL('../public'+entry.recipe,import.meta.url)));
    assert.equal(recipe.model,entry.model);
    const bytes=readFileSync(new URL('../public/assets/models/'+entry.model+'.glb',import.meta.url));
    const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
    assert.equal(doc.animations?.length||0,0);
    assert.ok(doc.meshes.length>0);
    if(entry.id!=='beret')assert.ok(doc.meshes.length>=4);
    if(entry.id==='yi-liberation-cap-plain'){
      assert.equal(recipe.parameters.red_decoration,false);
      assert.ok(!doc.nodes.some(node=>node.name==='CapHeadband'),'no extra headband');
      const visor=doc.nodes.find(node=>node.name==='CapVisor');
      assert.ok(visor);
      const position=doc.accessors[doc.meshes[visor.mesh].primitives[0].attributes.POSITION];
      const view=doc.bufferViews[position.bufferView];
      const binStart=20+bytes.readUInt32LE(12)+8;
      for(let i=0;i<position.count;i++){
        const offset=binStart+(view.byteOffset||0)+(position.byteOffset||0)+i*(view.byteStride||12);
        const x=bytes.readFloatLE(offset),y=bytes.readFloatLE(offset+4),z=bytes.readFloatLE(offset+8)/1.05;
        const angle=Math.atan2(z,x),base=-.026*(1-Math.sin(angle))*.5;
        const radius=.302*(1+.015*(y-base)/(.376-base));
        assert.ok(Math.hypot(x,z)>=radius-1e-6,'visor stays outside the barrel');
      }

      for(const mat of doc.materials){
        const [r,g,b]=mat.pbrMetallicRoughness.baseColorFactor;
        assert.ok(r<=g&&g<=b,'plain cap contains only neutral/navy materials');
      }
      const lid=doc.nodes.find(node=>node.name==='CapTopFlat');
      const primitive=doc.meshes[lid.mesh].primitives[0];
      const vertices=doc.accessors[primitive.attributes.POSITION];
      assert.equal(vertices.count,97,'flat lid has one centre and 96 rim vertices');
      assert.ok(Math.abs(vertices.max[1]-vertices.min[1])<1e-6);
    }
  }
});

test('彝族头帕详情页渲染合成节点页，模型模块导出齐备',async()=>{
  const preview=createAssetPreview(data);
  const html=preview.render('asset:node-yi-headwrap');
  assert.match(html,/<h1>彝族头帕<\/h1>/);
  assert.match(html,/data-yi-stage/);
  assert.match(html,/data-yi-node="tiles"/);
  assert.match(html,/data-yi-node="braid"/);
  for(const key of ['frontLength','backLength','layerThickness','layers','peakHeight','backLift','braidWidth']){
    assert.ok(html.includes(`data-yi-param="${key}"`),key);
  }
  // 页面 import 的三个符号必须真的存在，否则模块图在链接阶段就失败。
  const model=await import('../public/library/yi-headwrap-model.js');
  assert.equal(typeof model.buildYiHeadwrap,'function');
  assert.equal(typeof model.attachCrownBraid,'function');
  assert.equal(typeof model.WRAP_DEFAULTS,'object');
  for(const key of ['frontLength','backLength','layerThickness','layers','peakHeight','backLift','braidWidth','surfaceColor','liningColor','braidColor']){
    assert.ok(key in model.WRAP_DEFAULTS,key);
  }
  // 盘辫路径模块同样被头帕复用。
  const path=await import('../public/library/braid-crown-path.js');
  assert.equal(typeof path.loadKnots,'function');
  assert.equal(typeof path.centerPath,'function');
  assert.equal(typeof path.CROWN_BRAID_DEFAULTS,'object');
});
