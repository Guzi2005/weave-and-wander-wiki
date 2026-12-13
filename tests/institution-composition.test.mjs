import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compositionValues,compositionChanges,compositionKey} from '../public/library/institution-composition.js';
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
