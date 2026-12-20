import test from 'node:test';
import assert from 'node:assert/strict';
import {distributionInfo} from '../public/library/map-information.js';
import {ethnicBranches} from '../public/library/ethnic-branches.js';
import a from '../public/library/research/ethnic-a.json' with {type:'json'};
import b from '../public/library/research/ethnic-b.json' with {type:'json'};

test('主要分布图按分布字段署名，区分来源发布日期和访问日期',()=>{
  for(const row of [...a,...b]){
    const {title,sources}=distributionInfo(row);
    assert.equal(title,row.name==='达斡尔族'?'主要分布（黑龙江省民宗委）':'主要分布（国家民委）');
    const source=row.sources.find(s=>s.id===row.fieldSources.distribution[0]);
    assert.deepEqual(sources[0],[source.title,source.url,source.published]);
  }
  const branch=distributionInfo(null,ethnicBranches.find(r=>r.id==='ethnic-huayao'));
  assert.equal(branch.title,'市级非遗记录（国家级非遗名录）');
  assert.equal(branch.sources.length,2);
});
