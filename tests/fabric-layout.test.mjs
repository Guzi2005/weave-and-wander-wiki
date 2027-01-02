import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newLayout,readLayout,styles,targets,arrange,groupOf} from '../public/experience/fabric-layout/model.js';
import {recipe} from '../public/experience/atles/fabric.js';
import {fromPreset} from '../public/experience/plaid/weave.js';
import {assemble} from '../public/experience/flat-cut/assembly.js';
import {bounds} from '../public/experience/flat-cut/graph.js';
import {packRecipe,unpackRecipe,recipeEditor} from '../public/experience/recipe-node.js';

test('纸样配布在抽屉往返保留原版、单片花位与三种布料',()=>{
  for(const key of Object.keys(styles)){
    const d=newLayout(key);
    Object.assign(d.parts[0],{x:18,y:-5,angle:90,scale:135,mirror:true,cloth:recipe('micro')});
    d.parts[1].cloth={schema:'plain',color:'#345678'};
    d.parts[2].cloth={schema:'ww-plaid',version:1,project:fromPreset(0)};
    const saved=unpackRecipe(JSON.parse(JSON.stringify(packRecipe({name:'配布',payload:d}))));
    assert.equal(recipeEditor(saved.payload),'fabric-layout');
    assert.deepEqual(saved.payload,readLayout(d));
    assert.deepEqual(saved.payload.parts[3],newLayout(key).parts[3]);
  }
});
test('袷袢前身联动不误改里布或缘饰',()=>{
  const {paper:g}=newLayout('chapan');
  assert.deepEqual(targets(g,0,'solo'),[0]);
  assert.deepEqual(targets(g,0,'pair').map(i=>g.pieces[i].name),['左前身','右前身']);
  assert.equal(targets(g,0,'layer').length,10);
  for(const i of targets(g,0,'layer'))assert.equal(groupOf(g.pieces[i]),'面布');
  const prints=g.pieces.map(()=>({width:128,height:256}));
  const meshes=assemble(g,undefined,prints).children;
  assert.equal(meshes.length,prints.length);
  meshes.forEach((mesh,i)=>{
    assert.equal(mesh.material.map.image,prints[i]);
    for(const uv of mesh.geometry.attributes.uv.array)assert.ok(uv>=-1e-6&&uv<=1.000001);
  });
});
test('配布方案拒绝错片、越界及无效布样',()=>{
  for(const change of [d=>d.parts.pop(),d=>d.parts[0].angle=181,d=>d.parts[0].x=Infinity,d=>d.parts[0].cloth={schema:'plain',color:'url(x)'}]){
    const d=newLayout('short');change(d);assert.throws(()=>readLayout(d));
  }
});
test('纸样工作台桌面和手机同层等比例排列，裁片互不重叠',()=>{
  for(const key of Object.keys(styles)){
    const pieces=newLayout(key).paper.pieces;
    for(const [w,h] of [[624,635],[380,292],[1060,640]]){
      const boxes=pieces.filter(p=>groupOf(p)==='面布').map(p=>({...bounds(p.points),side:p.name[0],kind:p.name.slice(1)}));
      const result=arrange(boxes,w,h);
      assert.equal(result.length,boxes.length);
      for(const [i,b] of result.entries()){
        const r=b.left+b.w*b.scale,t=b.top+b.h*b.scale;
        assert.equal(b.scale,result[0].scale);
        assert.ok(b.left>=0&&b.top>=0&&r<=w&&t+16<=h,key);
        for(const a of result.slice(i+1))assert.ok(r<=a.left||a.left+a.w*a.scale<=b.left||t<=a.top||a.top+a.h*a.scale<=b.top);
      }
    }
  }
});
