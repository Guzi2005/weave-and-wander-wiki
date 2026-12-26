import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defineNode,createNodeRegistry} from '../public/library/node-contract.js';
import {nodeEditors,createAssetPreview} from '../public/library/asset-preview.js';
import {beadNodes} from '../public/experience/beads/editor.js';
import {makePreset} from '../public/experience/beads/model.js';

test('节点定义拒绝重名及无版本的配方，实例之间独立取消',()=>{
  const calls=[];
  const definition=defineNode({id:'example',render:ctx=>ctx.name,mount:({name,signal,root})=>{
    root.addEventListener('change',()=>calls.push(name),{signal});
  }});
  assert.throws(()=>createNodeRegistry([definition,definition]),/重复/);
  assert.throws(()=>defineNode({id:'bad',mount(){},recipe:{write(){}}}),/配方/);
  const a=definition.create({name:'A'}),b=definition.create({name:'B'});
  const root=new EventTarget(),first=new AbortController(),second=new AbortController();
  assert.equal(a.render(),'A');
  a.mount({root,signal:first.signal});
  b.mount({root,signal:second.signal});
  first.abort();
  a.mount({root,signal:first.signal});
  root.dispatchEvent(new Event('change'));
  assert.deepEqual(calls,['B']);
});

test('发辫按变体编号导出独立快照，保留旧版参数和无 model 的外形',()=>{
  const recipe=nodeEditors.get('braid').recipe;
  assert.equal(recipe.read,undefined);
  const variant={id:'single-classic',label:'发辫',parameters:{strands:[{color:'#ff0011'}]}};
  const file=recipe.write(variant);
  assert.deepEqual(file,{schema:'ww-node-recipe-v1',...variant});
  variant.parameters.strands[0].color='#000000';
  assert.equal(file.parameters.strands[0].color,'#ff0011');
});

test('邦典旧配方往返，禁止混载，保留图鉴入口',()=>{
  const recipe=nodeEditors.get('bangdian').recipe;
  const parameters={colors:['#110011','#ffee99','#ee8899','#ffeedd'],seam:2,count:5,offset:12,texture:40,
    inserts:{2:{stripes:[{color:'#123456',width:12}]}}};
  const file=recipe.write(recipe.read({schema:'ww-node-recipe-v1',id:'bangdian',model:'woven-textile',parameters}));
  assert.deepEqual(file.parameters,parameters);
  assert.throws(()=>nodeEditors.get('brocade').recipe.read(file));
  assert.throws(()=>recipe.write({...parameters,count:999}));
  const preview=createAssetPreview({records:[],assets:{},motifs:[],nodes:[]});
  assert.match(preview.render('asset:node-bangdian'),/邦典/);
  assert.doesNotMatch(preview.render('asset:node-braids'),/data-fabric-use/);
});

test('珠链保存沿用图纸格式，不接受串珠织片或未来版本',()=>{
  const recipe=beadNodes.get('bead-strand').recipe;
  const original=makePreset(0);
  const file=recipe.write(recipe.read(original));
  assert.deepEqual(file,recipe.read(original));
  assert.equal(file.schema,'ww-bead-strand');
  assert.equal(file.version,1);
  assert.throws(()=>recipe.read({...file,version:2}));
  assert.throws(()=>recipe.read({...file,schema:'ww-bead-weave'}));
});
