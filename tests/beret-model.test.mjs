import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildBeret,beretGLB,beretDefaults,replaceBeret} from '../public/library/beret-model.js';
import {downloadIcons} from '../public/library/asset-detail-ui.js';
test('download menu offers model and recipe under one standard download trigger',()=>{
 const html=downloadIcons({entry:{recipe:'/recipe.json'},asset:{modelAvailable:true,model:'beret'}});
 assert.equal((html.match(/<summary/g)||[]).length,1);assert.match(html,/aria-label="下载"/);assert.match(html,/aria-label="下载模型"/);assert.match(html,/aria-label="下载配方"/);
});
test('beret opening remains hollow and lining is independently colored',()=>{
 const model=buildBeret({lining:'#abcdef'}),lining=model.getObjectByName('BeretLining');assert.equal(lining.material.color.getHexString(),'abcdef');
 const opening=model.getObjectByName('BeretOpening').geometry.attributes.position;
 for(let i=0;i<opening.count;i++)assert.ok(Math.hypot(opening.getX(i),opening.getZ(i))>.29);
 for(const name of ['BeretCrown','BeretBand','BeretLining']){
  const mesh=model.getObjectByName(name),positions=mesh.geometry.attributes.position,index=mesh.geometry.index;
  for(let i=0;i<index.count;i++){
   const v=index.getX(i);if(Math.abs(positions.getY(v)-.44)<1e-5)assert.ok(Math.hypot(positions.getX(v),positions.getZ(v))>.29);
  }
 }
});
test('hardness changes geometry and each accessory is replaceable without accumulating meshes',()=>{
 const soft=buildBeret({hardness:0}),hard=buildBeret({hardness:1});assert.notDeepEqual(soft.getObjectByName('BeretCrown').geometry.attributes.position.array,hard.getObjectByName('BeretCrown').geometry.attributes.position.array);
 for(const [decoration,name] of [['pompom','BeretPompom'],['tassel','TasselCord'],['stem','BeretStem']]){replaceBeret(soft,{decoration});assert.ok(soft.getObjectByName(name));}
 replaceBeret(soft,{decoration:'none'});assert.deepEqual(soft.children.map(c=>c.name).sort(),['BeretBand','BeretCrown','BeretLining','BeretOpening']);
});
test('GLB downloads include selected accessories and current lining color',()=>{
 const bytes=Buffer.from(beretGLB({...beretDefaults,decoration:'tassel',lining:'#ff0000'}));assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));assert.ok(doc.nodes.some(n=>n.name==='TasselCord'));assert.ok(!doc.nodes.some(n=>n.name==='BeretStem'));
 assert.deepEqual(doc.materials.find(m=>m.name==='BeretLining').pbrMetallicRoughness.baseColorFactor,[1,0,0,1]);
});

test('lining stays within the outer profile and the lower ring has its own color',()=>{
 for(const hardness of [0,.55,1]){
  const model=buildBeret({hardness,band:'#ff6600'});
  for(const name of ['BeretBand','BeretOpening'])assert.equal(model.getObjectByName(name).material.color.getHexString(),'ff6600');
  const outer=model.getObjectByName('BeretCrown').geometry.attributes.position,inner=model.getObjectByName('BeretLining').geometry.attributes.position;
  for(let r=0;r<=80;r++){
   const y=inner.getY(r*97);let row=0;
   while(row<79&&outer.getY((row+1)*97)<y)row++;
   const low=outer.getY(row*97),high=outer.getY((row+1)*97),t=(y-low)/(high-low);
   const radius=outer.getX(row*97)*(1-t)+outer.getX((row+1)*97)*t;
   assert.ok(inner.getX(r*97)<=radius+1e-6,'lining must not protrude through the crown');
  }
  const stem=model.getObjectByName('BeretStem');stem.geometry.computeBoundingBox();
  assert.ok(stem.position.y+stem.geometry.boundingBox.min.y*stem.scale.y>=.715-1e-6);
 }
});
