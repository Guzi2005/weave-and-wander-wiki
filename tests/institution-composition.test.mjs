import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compositionValues,compositionChanges,compositionKey,layerOrder} from '../public/library/institution-composition.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {validSection} from '../cloud/accounts.mjs';

const orgs=withResearchPresets();
const museum=orgs.find(r=>r.id==='national-museum-of-lithuania');
test('复原工作室保留独立分类和所属机构，馆舍轮廓随排版保存',()=>{
  const studio=orgs.find(r=>r.id==='lnm-textile-workshop');
  assert.equal(studio.institutionType,'复原工作室');
  assert.equal(studio.parentInstitutionId,museum.id);
  const state=compositionValues(null,museum);
  assert.ok(state.masks[1].length>50);
  state.front=true;
  state.layers[1]=[-6,30,125];
  state.masks[0]=[[0,0],[100,0],[100,100]];
  state.ratios[0]=3;
  const changes=compositionChanges(state,museum);
  assert.ok(validSection({id:compositionKey(museum.id),revision:0,changes}));
  const row={changes:JSON.stringify(changes)};
  assert.deepEqual(compositionValues(row,museum),state);
  assert.equal(compositionValues(row,{...museum,logo:'other'}).masks[0],null);
});
test('旧版排版兼容预设轮廓，原图模式可保存，非法节点不能提交',()=>{
  const state=compositionValues({changes:'[[0,"x","40"],[5,"scale","120"]]'},museum);
  assert.deepEqual(state.layers,[[40,0,100],[0,0,120]]);
  assert.deepEqual(state.masks[1],museum.coverMask);
  state.masks[1]=null;
  const row={changes:JSON.stringify(compositionChanges(state,museum))};
  assert.equal(compositionValues(row,museum).masks[1],null);
  state.masks[1]=[[0,0],[1,2],[120,50]];
  assert.throws(()=>compositionChanges(state,museum));
});

import {contentBox} from '../public/library/institution-bounds.js';
test('机构取景扣除透明边和等比留白，允许图层移出旧画布',()=>{
  const metrics={ratio:2,box:[.1,0,.9,1]};
  assert.deepEqual(contentBox([0,0,100,100],metrics,null,[-250,5,200]),[-230,55,-70,155]);
  assert.deepEqual(contentBox([0,0,100,100],metrics,[[20,0],[80,0],[50,50]],[0,0,100]),[20,25,80,50]);
});
test('东华大学旧排版沿用建筑剪影，新保存可明确选择原照',()=>{
  const org=orgs.find(r=>r.id==='donghua-university');
  const legacy={changes:JSON.stringify([[7,'outline',JSON.stringify([org.cover,null,2])]])};
  const state=compositionValues(legacy,org);
  assert.ok(state.masks[1].length>10);
  state.masks[1]=null;
  const row={changes:JSON.stringify(compositionChanges(state,org))};
  assert.equal(compositionValues(row,org).masks[1],null);
});

test('图层按前后顺序展示，换位与保存都不调换素材、坐标和轮廓',()=>{
  const org=orgs.find(r=>r.id==='nmp-taiwan');
  const state=compositionValues({changes:'[[0,"x","71"],[4,"y","-24"]]'},org);
  assert.deepEqual(layerOrder(state),[1,0]);
  state.processed=['/media/mark.png','/media/facade.webp'];
  state.masks[0]=[[0,0],[100,0],[60,80]];
  state.ratios[0]=4;
  const original=compositionChanges(state,org);
  state.front=true;
  const changes=compositionChanges(state,org);
  assert.deepEqual(changes.slice(0,8),original.slice(0,8));
  assert.ok(validSection({id:compositionKey(org.id),revision:2,changes}));
  const loaded=compositionValues({changes:JSON.stringify(changes)},org);
  assert.deepEqual(layerOrder(loaded),[0,1]);
  assert.deepEqual(loaded,state);
  loaded.front=false;
  assert.deepEqual(compositionChanges(loaded,org),original);
});

test('图层编辑不会改写默认的馆舍轮廓，恢复预设时建筑在上',()=>{
  const org=orgs.find(r=>r.id==='nmp-taiwan');
  const preset=structuredClone(org.coverMask);
  const draft=compositionValues(null,org);
  draft.front=true;
  draft.masks[1][0][1]+=1;
  draft.masks[1].splice(1,1);
  const restored=compositionValues(null,org);
  assert.deepEqual(restored.masks[1],preset);
  assert.deepEqual(layerOrder(restored),[1,0]);
});

test('标志剪影依附原标志，与遮罩和抠图一起往返，原色不改变旧格式',()=>{
  const state=compositionValues(null,museum);
  const original=compositionChanges(state,museum);
  assert.equal(state.logoColor,null);
  assert.equal(JSON.parse(original[6][2]).length,5);
  state.processed[0]='/media/alpha.webp';
  state.masks[0]=[[0,0],[100,0],[100,100]];
  for(const color of ['#000000','#ffffff','#12a9e0']){
    state.logoColor=color;
    const changes=compositionChanges(state,museum);
    assert.ok(validSection({id:compositionKey(museum.id),revision:3,changes}));
    assert.deepEqual(changes[7],original[7]);
    const row={changes:JSON.stringify(changes)};
    assert.deepEqual(compositionValues(row,museum),state);
    assert.equal(compositionValues(row,{...museum,backdropLogo:'new.svg'}).logoColor,null);
  }
  state.logoColor='url(#filter)';
  assert.throws(()=>compositionChanges(state,museum),/剪影颜色/);
  const malformed=[museum.backdropLogo||museum.logo,null,1,true,null,'red'];
  assert.equal(compositionValues({changes:JSON.stringify([[6,'outline',JSON.stringify(malformed)]])},museum).logoColor,null);
});
