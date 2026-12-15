import test from 'node:test';
import assert from 'node:assert/strict';
import {packRecipe,unpackRecipe,readRecipe,recipeEditor} from '../public/experience/recipe-node.js';
import {createShelf} from '../public/experience/shelf-store.js';
import {fromPreset} from '../public/experience/plaid/weave.js';
import {STUDIO_PRESETS} from '../public/experience/beads/materials.js';
import {defaultPalette} from '../public/experience/skirt-model.js';
import {textileFamily,textileEditors,parseTextileNode} from '../public/library/textile-nodes.js';

const samples=[
  ['swatches',{schema:'ww-color-set',version:1,colors:['#112233','#445566']}],
  ['palette',defaultPalette()],
  ['plaid',{schema:'ww-plaid',version:1,project:fromPreset(0)}],
  ['material-lab',{schema:'ww-bead-material',version:1,bead:STUDIO_PRESETS[0].bead}]
];
test('四种工坊配方从抽屉打包后可独立迁移，保留名称与可编辑参数',()=>{
  const storage=new Map();
  const drawer=createShelf({getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)});
  for(const [editor,payload] of samples){
    const row=drawer.put({name:editor,...readRecipe(payload)});
    const node=packRecipe(row);
    const restored=unpackRecipe(JSON.parse(JSON.stringify(node)));
    assert.equal(recipeEditor(restored.payload),editor);
    assert.deepEqual(restored,{name:row.name,kind:row.kind,payload:row.payload});
    assert.notEqual(restored.payload,row.payload);
    assert.ok(!JSON.stringify(node).includes(row.id));
  }
  assert.equal(drawer.list().length,4);
});
test('不允许导入错配、越界或未知的配方节点',()=>{
  const node=packRecipe({name:'格纹',payload:samples[2][1]});
  assert.throws(()=>unpackRecipe({...node,id:'workshop-palette'}));
  assert.throws(()=>unpackRecipe({...node,model:'other'}));
  node.parameters.project.warp[0].width=1e9;
  assert.throws(()=>unpackRecipe(node));
  assert.throws(()=>readRecipe({...samples[0][1],version:2}));
  assert.throws(()=>readRecipe({...samples[3][1],bead:{}}));
  assert.equal(recipeEditor({schema:'ww-layered-skirt'}),undefined);
});
test('织锦与邦典各有具体参考、独立编辑页和下载入口',()=>{
  const editors=new Map(textileEditors);
  assert.deepEqual(textileFamily.children.map(c=>c.entry.id),['brocade','bangdian']);
  for(const {entry} of textileFamily.children){
    const page=editors.get(entry.id).page();
    assert.match(page,/data-source-site/);
    assert.match(page,/data-fabric-param/);
    assert.match(page,/data-fabric-save="json"/);
    assert.match(page,entry.id==='brocade'?/WW-BIB-ZJWSYJ-2023/:/other-tibetan-item-27/);
  }
});

test('邦典配方保留独立裁片快照，拦截越界纱数和跨图样载入',()=>{
  const parameters={colors:['#110011','#ffee99','#ee8899','#ffeedd'],seam:2,count:5,offset:12,texture:40,
    inserts:{0:fromPreset(0),2:{stripes:[{color:'#123456',width:12}]}}};
  const node={schema:'ww-node-recipe-v1',id:'bangdian',model:'woven-textile',parameters};
  assert.deepEqual(parseTextileNode(node,'bangdian'),parameters);
  assert.throws(()=>parseTextileNode(node,'brocade'));
  parameters.inserts[2].stripes[0].width=-2;
  assert.throws(()=>parseTextileNode(node,'bangdian'));
});
