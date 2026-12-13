import test from 'node:test';
import assert from 'node:assert/strict';
import {websiteCode} from '../public/library/website-code.js';
import {withResearchPresets} from '../public/library/research-presets.js';

test('站点档案编号唯一、稳定，旧路由键继续可用',()=>{
  const sites=withResearchPresets([]).filter(x=>x.kind==='websites');
  const codes=sites.map(x=>websiteCode(x.id));
  assert.ok(codes.length);
  assert.equal(new Set(codes).size,codes.length);
  for(const code of codes){
    assert.match(code,/^WW-WEB-[A-Z0-9]+(-[A-Z0-9]+)*$/);
    assert.equal(websiteCode(code),code);
  }
  assert.equal(websiteCode('minghuaji'),'WW-WEB-DPM-MHJ');
  assert.equal(websiteCode('example_site'),'WW-WEB-EXAMPLE-SITE');
});
