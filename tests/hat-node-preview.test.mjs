import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAssetItems,createAssetPreview,assetHref} from '../public/library/asset-preview.js';

// Node-style hats are ordinary node gallery entries that additionally carry a
// model. Keep the data synthetic so this test does not depend on generated
// manifest entries or model files.
const nodes=[
  {
    id:'yi-adu-hat',
    label:'阿都女郎帽',
    image:'/assets/node-styles/yi-adu-hat.webp',
    model:'yi_adu_hat',
    recipe:'/assets/node-styles/yi-adu-hat.json',
    parameters:{base_color:'#3a2a24',crown_height:0.18},
  },
  {
    id:'yi-liberation-cap-plain',
    label:'彝族解放帽（无红色条饰）',
    image:'/assets/node-styles/yi-liberation-cap-plain.webp',
    model:'yi_liberation_cap_plain',
    recipe:'/assets/node-styles/yi-liberation-cap-plain.json',
    parameters:{base_color:'#24303d',crown_height:0.12},
  },
  {
    id:'legacy-image-only',
    label:'仅图像节点样式',
    image:'/assets/node-styles/legacy-image-only.webp',
    recipe:'/assets/node-styles/legacy-image-only.tres',
    parameters:{base_color:'#444444'},
  },
];
const data={records:[],assets:{},motifs:[],nodes};
const modelNodes=nodes.filter(node=>node.model);

test('node entries with a model stay in the node gallery and expose a static model asset',()=>{
  const items=createAssetItems(data).filter(row=>row.kind==='nodes');
  assert.deepEqual(items.map(row=>row.id),nodes.map(node=>'node-'+node.id));
  for(const node of modelNodes){
    const item=items.find(row=>row.id==='node-'+node.id);
    assert.equal(item.entry,node);
    assert.equal(item.cover,node.image);
    assert.deepEqual(item.asset,{model:node.model,cover:node.image,modelAvailable:true,staticPreview:true});
  }
  assert.equal(items.find(row=>row.id==='node-legacy-image-only').asset,undefined);
});

test('node gallery links to every hat detail page with its node-style cover',()=>{
  const preview=createAssetPreview(data);
  const gallery=preview.render('assets','nodes');
  for(const node of nodes){
    assert.ok(gallery.includes(`href="${assetHref('node-'+node.id)}"`),node.id);
    assert.ok(gallery.includes(`src="${node.image}"`),node.id);
  }
  assert.equal((gallery.match(/class="ap-card ap-kind-nodes/g)||[]).length,nodes.length);
});

test('hat detail renders static model controls instead of motion controls',()=>{
  const preview=createAssetPreview(data);
  for(const node of modelNodes){
    const html=preview.render('asset:node-'+node.id);
    assert.match(html,new RegExp(`<h1>${node.label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}</h1>`));
    assert.match(html,/data-view-mode="model"/);
    assert.match(html,/data-expand-media="model"/);
    assert.match(html,/id="reset-view"/);
    assert.match(html,/拖动旋转 · 滚轮或双指缩放/);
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
    assert.equal(entry.model,node.model);
    const recipe=JSON.parse(readFileSync(new URL('../public'+entry.recipe,import.meta.url)));
    assert.equal(recipe.model,entry.model);
    const bytes=readFileSync(new URL('../public/assets/models/'+entry.model+'.glb',import.meta.url));
    const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
    assert.equal(doc.animations?.length||0,0);
    assert.ok(doc.meshes.length>=4);
    if(entry.id==='yi-liberation-cap-plain'){
      assert.equal(recipe.parameters.red_decoration,false);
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
