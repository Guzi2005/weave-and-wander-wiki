import test from 'node:test';
import assert from 'node:assert/strict';
import {tagRules,writeRule} from '../public/library/tag-rules.js';
import {validSection} from '../cloud/accounts.mjs';
import {leborkMuseum} from '../public/library/polish-institutions.js';
import {kashubianNodes,kashubianSheet} from '../public/library/kashubian.js';
import {symbolPage,symbols} from '../public/library/by-symbols.js';
import {tracePair} from '../public/library/trace-pair.js';

test('标签词表与条目分别保存版本，合并沿用原条目，删除可覆盖来源标签',async()=>{
  const db=new Map();
  const api=async(url,method,body)=>{
    assert.equal(url,'/api/admin/section-edits');
    assert.equal(method,'PUT');
    assert.ok(validSection(body));
    assert.equal(body.revision,db.get(body.id)?.revision||0);
    db.set(body.id,{id:body.id,changes:JSON.stringify(body.changes),revision:body.revision+1});
  };
  const read=()=>tagRules([...db.values()]);
  const tags=[{id:'pl',label:'波兰',category:'国家'},{id:'country',label:'波兰共和国',category:'国家'}];
  const id='#/asset/123';
  const save=a=>writeRule(read(),a,tags,[{id}],api);
  await save({type:'create',category:'手艺',label:'刺绣'});
  const custom=[...read().rules.keys()][0];
  tags.push({id:custom,label:'刺绣',category:'手艺'});
  await save({type:'assign',entryId:id,id:custom});
  await save({type:'edit',id:custom,label:'卡舒比刺绣',category:'技艺'});
  await save({type:'merge',id:'country',target:'pl'});
  const nodes=tags.slice(0,2),records=[{id:'123',_tagIds:['country','pl']}];
  read().update(nodes,records);
  assert.deepEqual(records[0]._tagIds,['pl',custom]);
  assert.equal(nodes.at(-1).label,'卡舒比刺绣');
  assert.equal(nodes.at(-1).tagCategory,'技艺');
  await save({type:'remove',entryId:id,id:'pl'});
  assert.deepEqual(read().assigned(id,['country']),[custom]);
  assert.throws(()=>save({type:'merge',id:'pl',target:'pl'}));
  await save({type:'delete',id:custom});
  assert.deepEqual(read().assigned(id,['country']),[]);
  assert.deepEqual(read().assigned('#/asset/456',['country']),['pl']);
});

test('图版出处、两组矢量局部与题名分类',()=>{
  assert.equal(kashubianSheet.source.site_id,leborkMuseum.id);
  assert.ok(leborkMuseum.relatedLinks.some(l=>l.href.endsWith(kashubianSheet.id)));
  assert.ok(!kashubianNodes.some(p=>['动物纹','自然与装饰纹'].includes(p.title)));
  const sheet=kashubianSheet.media[0];
  for(const p of kashubianNodes.filter(p=>p.kindPL==='variant')){
    assert.ok(tracePair(p,sheet).includes(sheet.path));
    const [x,y,w,h]=p.rect;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=sheet.width&&y+h<=sheet.height);
  }
  for(const p of symbols)assert.match(symbolPage(p),/class="trace-pair".*\n.*<image .*symbols.webp/);
});
