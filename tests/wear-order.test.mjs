import test from 'node:test';
import assert from 'node:assert/strict';
import {wearPlan,moveTogether,combine,parseWear} from '../public/library/wear-order.js';
import {createLayerFit} from '../public/library/wear-fit.js';
import {Group,Mesh,BoxGeometry} from '../public/vendor/three/build/three.module.js';
import {normalizePreferences,validateProfile} from '../cloud/accounts.mjs';

test('从现有换装生成卡片，连身袍只显示一次',()=>{
  assert.deepEqual(wearPlan({heroBand:'yi-hero-band'}).order,['top','bottom','heroBand','shoes']);
  assert.deepEqual(wearPlan({}).order,['top','bottom','shoes']);
  assert.deepEqual(wearPlan({top:'chaobu',bottom:'chaobu',hat:'yuden',heroBand:'yi-hero-band',sockLength:'crew'}).order,
    ['hat','top','heroBand','sockLength','shoes']);
});
test('跨部位合并、整组排序、单层染色与保存恢复',()=>{
  const plan=wearPlan({hat:'beret'});
  plan.order.push('top:basic');
  plan.colors['top:basic']='#123abc';
  combine(plan,['top','top:basic']);
  moveTogether(plan,plan.groups[0],2);
  const wardrobe={hat:'beret',wearLayers:JSON.stringify(plan)};
  assert.equal(validateProfile({wardrobe}),'');
  const saved=JSON.parse(normalizePreferences({wardrobe})[2]);
  assert.deepEqual(wearPlan(saved),plan);
  assert.deepEqual(plan.order,['hat','bottom','top','top:basic','shoes']);
  const replaced=wearPlan({...saved,top:'basic'});
  assert.deepEqual(replaced.groups,[]);
  assert.deepEqual(replaced.colors,{});
});
test('拒绝伪造样式、重复卡片和跨组复用',()=>{
  for(const order of [['top:x'],['top','top'],['top','bottom','shoes']]){
    const wearLayers=JSON.stringify({order,colors:{},groups:order.length===3?[['top','bottom'],['shoes','top']]:[]});
    assert.equal(parseWear(wearLayers),null);
    assert.ok(validateProfile({wardrobe:{wearLayers}}));
  }
});
test('拖动会改变两件衣物的实际外廓，移除时还原初始顶点',()=>{
  const model=new Group(),fit=createLayerFit(model);
  const a=new Mesh(new BoxGeometry(.4,.2,.3)),b=new Mesh(a.geometry.clone());
  model.add(a,b);a.position.y=b.position.y=1.55;
  const parts={top:a,'top:basic':b},order=Object.keys(parts);
  const raw=a.geometry.attributes.position.array.slice();
  const depth=m=>m.geometry.attributes.position.getZ(0);
  fit.fit(parts,order,{});
  assert.ok(depth(a)<depth(b));
  fit.reset();
  fit.fit(parts,order.reverse(),{});
  assert.ok(depth(a)>depth(b));
  fit.reset();
  assert.deepEqual(a.geometry.attributes.position.array,raw);
});

test('短上衣换到裙外时不压窄条纹裙，转身前后裙腰一致',async()=>{
  const {buildEstonianSkirt}=await import('../public/library/estonian-model.js');
  for(const id of ['top','top:estonian']){
    const model=new Group(),fit=createLayerFit(model);
    const skirt=buildEstonianSkirt({withBelt:false}),blouse=new Mesh(new BoxGeometry(.43,.24,.32));
    blouse.position.y=1.70;
    model.add(skirt,blouse);
    const a=skirt.getObjectByName('EstonianSkirt').geometry.attributes.position;
    const raw=a.array.slice();
    const parts={bottom:skirt,[id]:blouse};
    const order=id==='top'?['bottom',id]:['top','bottom',id];
    fit.fit(parts,order,{top:id==='top'?'estonian':'basic'});
    fit.resolve();
    for(let j=0;j<a.count;j++)if(a.getY(j)>1.03){
      assert.ok(Math.abs(a.getX(j)-raw[3*j])<1e-6);
      assert.ok(Math.abs(a.getZ(j)-raw[3*j+2])<1e-6);
    }
    fit.release();
    skirt.userData.advance(.016,.04);
    skirt.userData.advance(.016,0,true);
    fit.resolve();
    assert.deepEqual(a.array,raw);
  }
});
