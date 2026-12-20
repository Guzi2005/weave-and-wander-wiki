import {researchCode} from '../public/library/research-routes.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {authorities,authority,authorityTerms,archiveRoute,relatedAuthorities} from '../public/library/authority.js';
import {bookSubjects} from '../public/library/book-subjects.js';

test('规范编号与旧地址双向解析，保留查询参数且不猜测冲突编号',()=>{
  for(const row of authorities){
    assert.equal(authority(row.href),row);
    assert.match(row.code,/^WW-(ETH|BR|GRP|LNG|TEC)-[A-Z0-9]+(?:-[A-Z0-9]+)*$/);
    assert.notEqual(row.code,row.legacy);
    assert.equal(archiveRoute('#/id/'+row.legacy+'?review=1'),row.href+'?review=1');
    assert.ok(authorityTerms(row).includes(row.legacy));
    assert.ok(authorityTerms(row).includes(row.code));
    assert.equal(archiveRoute('#/id/'+row.code.toLowerCase()+'?review=1'),row.href+'?review=1');
    assert.equal(archiveRoute(row.href),row.href);
  }
  const hash='#/id/WW-PAT-000001',entry={code:'WW-PAT-000001',href:'#/asset/WW-PAT-001'};
  assert.equal(archiveRoute(hash,[entry]),entry.href);
  assert.equal(archiveRoute(hash,[entry,{...entry,href:'#/asset/WW-PAT-002'}]),hash);
});
test('国标与地方支系、族群、语言、工艺、样本独立著录',()=>{
  const national=authorities.filter(r=>r.refs.some(v=>v.system==='GB'));
  assert.equal(national.length,56);
  for(const row of national)for(const ref of row.refs.slice(0,2))
    assert.equal(ref.url,'#/research/standards/gbt3304-1991?code='+ref.value);
  assert.equal(new Set(national.map(r=>r.refs[1].value)).size,56);
  assert.equal(authority('WW-ETH-000002').name,'蒙古族');
  assert.deepEqual(authority('ethnic-02').refs.map(r=>r.value),['02','MG','Q41975']);
  const branch=authority('ethnic-buryat');
  assert.deepEqual(branch.refs.map(r=>r.value),['Q207050','Eb6']);
  assert.match(authorityTerms(relatedAuthorities(branch)[0]),/chin1476.*bxu/);
  assert.match(authorityTerms(authority('knotting')), /300053635.*283/);
  assert.equal(authority('culture-mosuo').code,'WW-GRP-MOSUO-WD-Q1929582');
  assert.equal(authority('ethnic-02').code,'WW-ETH-GBT3304-02-MG');
  assert.equal(branch.code,'WW-BR-MG-BURYAT-WD-Q207050');
  assert.equal(authority('ethnic-07-liangshan-branch-yinuo').code,'WW-BR-YI-LIANGSHAN-YINUO');
  assert.equal(authority('lang-buriat-cn').code,'WW-LNG-ISO6393-BXU-GLOT-CHIN1476');
  assert.equal(authority('knotting').code,'WW-TEC-AAT-300053635');
});
test('图书主题词可同时关联地方支系、海外民族和独立族群',()=>{
  const tags=['ethnic-07-liangshan-branch-yinuo','ethnic-ainu','culture-chuanqing'];
  assert.deepEqual(bookSubjects({id:'WW-BIB-A',tagIds:tags}).map(x=>x.href),tags.map(id=>authority(id).href));
});

test('研究资料预置档案号唯一，改标题保留原号，云端旧键保持可寻址',()=>{
  const rows=withResearchPresets([]);
  assert.equal(new Set(rows.map(researchCode)).size,rows.length);
  for(const row of rows)assert.equal(researchCode({...row,title:'改名'}),researchCode(row));
  assert.equal(researchCode({kind:'institutions',id:'ptl'}),'WW-R-PTL');
  assert.equal(researchCode({kind:'exhibitions',id:'WW-R-a12-b34'}),'WW-R-A12-B34');
});
