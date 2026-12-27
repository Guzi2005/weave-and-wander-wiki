import test from 'node:test';
import assert from 'node:assert/strict';
import {linkedEntries,routeMapping,authority,applyRevisions,authorityTerms,archiveRoute} from '../public/library/authority.js';
import {register} from '../public/library/authority-register.js';
import {systems,refPrefix,routeSystem,systemPath} from '../public/library/authority-systems.js';
import {validSection} from '../cloud/accounts.mjs';
const id=refPrefix+'culture-mosuo',row=authority('culture-mosuo'),ref=row.refs[0];
const revision=(refs,key=id)=>({id:key,changes:[[0,'references',JSON.stringify(refs)]],revision:1});
function load(input){return applyRevisions([{...input,changes:JSON.stringify(input.changes)}]);}
test('六套规范的站内路径、原始记录与多条反查',()=>{
  for(const key of Object.keys(systems)){
    assert.equal(routeSystem(systemPath(key)),key);
    assert.ok(register(key).length);
    for(const item of register(key))for(const {ref} of item.uses){
      assert.equal(ref.url,item.href);
      assert.match(ref.source,/^https:/);
      assert.ok(item.text.includes(ref.original));
    }
  }
  assert.match(register('Wikidata').find(i=>i.value==='Q5530285').text,/亻革家人/);
});
test('服务端校验类别、重复码、原名、关系、日期与未知条目',()=>{
  assert.ok(validSection(revision([ref])));
  assert.ok(!validSection(revision([ref,ref])));
  assert.ok(!validSection(revision([ref],refPrefix+'no')));
  for(const change of [{value:'Q0'},{system:'__proto__'},{system:'ISO',value:'bxu'},{original:''},{date:'2026-02-29'},{relation:'sample'}]){
    assert.ok(!validSection(revision([{...ref,...change}])));
  }
});
test('公开编号随已核对等同项修订，待核不公开，旧号可解析，国标不受影响',t=>{
  t.after(()=>applyRevisions([]));
  const old=row.code;
  assert.deepEqual(load(revision([{...ref,value:'Q999',status:'pending',original:'candidate'}])),[]);
  assert.doesNotMatch(authorityTerms(row),/Q999|candidate/);
  assert.ok(!register('Wikidata').some(i=>i.value==='Q999'));
  assert.equal(archiveRoute('#/id/'+old),row.href);
  load(revision([{...ref,value:'Q999',source:'javascript:bad'}]));
  assert.equal(row.code,'WW-GRP-MOSUO-WD-Q999');
  assert.equal(row.refs[0].source,'https://www.wikidata.org/wiki/Q999');
  assert.equal(authority(row.code),row);
  load(revision([],refPrefix+'ethnic-02'));
  assert.deepEqual(authority('ethnic-02').refs.map(r=>r.value),['02','MG']);
});

import {authorities,catalogTerms,mappedEntry} from '../public/library/authority.js';
import {catalogTargets} from '../public/library/catalog-targets.js';
import {catalogRoute,catalogEdges,validLink} from '../public/library/catalog-links.js';
import {catalogData,valueChoices} from '../public/library/catalog-options.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {institutionLinks,wikiNames} from '../public/library/authority-data.js';
test('国标、机构及术语对照可复核，相关族群不取代国标，排除消歧页',()=>{
  const national=authorities.filter(row=>row.refs.some(r=>r.system==='GB'));
  assert.equal(national.length,56);
  for(const row of national){
    assert.match(row.code,/GBT3304/);
    assert.ok(row.refs.some(r=>r.system==='Wikidata'&&r.value!=='Q226232'));
  }
  assert.equal(authority('ethnic-02').refs[2].relation,'related');
  assert.equal(authority('ethnic-13').refs[2].value,'Q370868');
  const institutions=withResearchPresets([]).filter(r=>r.kind==='institutions');
  for(const [id,[title,q]] of Object.entries(institutionLinks)){
    assert.equal(institutions.find(i=>i.id===id)?.title,title);
    assert.equal(mappedEntry('#/research/institutions/entries/'+id).refs[0].value,q);
  }
  assert.equal(register('Wikidata').length,Object.keys(wikiNames).length);
  assert.ok(register('AAT').length>=74);
  assert.ok(!register('AAT').some(i=>i.value==='300261537'));
  assert.equal(catalogTerms.find(t=>t.name==='缝纫').refs[0].value,'300053658');
});
test('著录按类别、代码和多语检索，两个概念的图谱和反查地址互不覆盖',()=>{
  catalogData([],[],catalogTargets([],[],{}));
  const [a]=valueChoices('技法','300053653'),[b]=valueChoices('技法','Q192296');
  assert.equal(a.text,'刺绣');
  assert.equal(b.text,'织造');
  assert.equal(valueChoices('服饰类别','한복')[0].text,'韩服');
  assert.equal(valueChoices('材质','Q37681')[0].text,'蚕丝');
  assert.ok(!valueChoices('民族','Q37681').some(x=>x.kind==='authority'));
  const links=[a,b].map(({text,href,kind},i)=>({key:'+'+i,field:'技法',text,href,kind}));
  assert.ok(links.every(validLink));
  assert.ok(!validLink({...links[0],href:a.href+'&foo=bar'}));
  const edges=catalogEdges('WW-BIB-A:catalog',{links,rows:links.map(l=>[l.field,l.text])});
  assert.deepEqual(edges.map(e=>e.to),[a.href,b.href]);
  assert.notEqual(catalogRoute(a.href),catalogRoute(b.href));
});

test('规范主题可双向检索，不把实例当作规范本身，也不串入并列主题的编号',()=>{
  const bySystem=new Map(['Wikidata','AAT'].map(k=>[k,new Map(register(k).map(item=>[item.value,item]))]));
  assert.equal(new Set(linkedEntries.map(r=>r.href)).size,linkedEntries.length);
  assert.equal(new Set(linkedEntries.map(r=>r.id)).size,linkedEntries.length);
  for(const row of linkedEntries){
    assert.equal(routeMapping(row.href),row);
    assert.ok(row.refs.length);
    for(const r of row.refs){
      assert.equal(r.relation,'related');
      const item=bySystem.get(r.system).get(r.value);
      assert.ok(item.uses.some(u=>u.row===row));
    }
  }
  const fez=routeMapping('#/asset/node-fez?preset=first');
  assert.ok(fez.refs.some(r=>r.value==='300210744'));
  assert.ok(fez.refs.some(r=>r.value==='Q189862'));
  assert.ok(!bySystem.get('Wikidata').get('Q80151').text.includes('Q189862'));
  assert.ok(!routeMapping('#/asset/node-knot-10sep03a').refs.some(r=>r.value==='Q1623463'));
  assert.ok(routeMapping('#/assets?dress=kebaya&topic=stamps&type=images').refs.some(r=>r.value==='Q1641029'));
  assert.equal(routeMapping('#/asset/WW-GEN-001').refs.find(r=>r.system==='Wikidata').value,'Q22676');
});

test('节点样式修订可保存，待核关联不进入公开索引，实例保留本身的档案号',()=>{
  const row=routeMapping('#/asset/node-fez'),pending={...row.refs[0],status:'pending'};
  const change=revision([pending],refPrefix+row.id);
  assert.ok(validSection(change));
  try{
    assert.deepEqual(load(change),[]);
    assert.equal(row.code,undefined);
    assert.ok(!register(pending.system).some(item=>item.uses.some(u=>u.row===row)));
  }finally{applyRevisions([]);}
});
