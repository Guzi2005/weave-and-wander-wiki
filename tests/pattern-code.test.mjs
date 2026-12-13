import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveCode} from '../public/library/geography.js';
import {patternCode} from '../public/library/pattern-code.js';

test('家纹、樱纹子项和图书纹样的档案编号保持来源可辨',()=>{
  const cases=[
    ['WW-KAMON-CREST-MORNING-GLORY','WW-PAT-JP-KAMON-MORNING-GLORY'],
    ['WW-PAT-JP-SAKURA-00','WW-PAT-JP-KAMON-SAKURA'],
    ['WW-PAT-JP-SAKURA-14','WW-PAT-JP-KAMON-SAKURA-14'],
    ['WW-PAT-001','WW-PAT-HQS-2021-001'],
    ['WW-PAT-080','WW-PAT-HQS-2021-080'],
    ['WW-LSYI-P018-03','WW-PAT-LSYI-P018-03']
  ];
  for(const [id,code] of cases){
    assert.equal(archiveCode(id,'纹样'),code);
    assert.equal(patternCode(code,'纹样'),code);
  }
  assert.equal(archiveCode('WW-LSYI-P018-03','服饰'),'WW-LSYI-P018-03');
  assert.equal(archiveCode('WW-PAT-081'),'WW-PAT-081');
});
