import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dictionary,dictionaryGroups} from '../public/library/admin-standards.js';
import {systems,systemHref} from '../public/library/authority-systems.js';
import {register} from '../public/library/authority-register.js';
import {managed} from '../public/library/catalog-options.js';

test('标准词典按方案及编码归并，保留名称、双码和有效站内引用',()=>{
  const entries=dictionary();
  assert.equal(new Set(entries.map(r=>r.system+' '+r.value)).size,entries.length);
  for(const [key,scheme] of Object.entries(systems)){
    const rows=entries.filter(r=>r.system===scheme.label);
    assert.equal(rows.length,register(key,true).length);
    assert.ok(rows.length&&rows.every(r=>r.href.startsWith(systemHref(key))));
  }
  assert.equal(entries.filter(r=>r.system==='GB/T 3304-1991').length,56);
  assert.equal(entries.find(r=>r.value==='02 MG').name,'蒙古族');
  assert.ok(entries.some(r=>r.value==='BY033.2011'&&r.system==='WNS'));
  assert.ok(entries.every(r=>r.uses.length&&r.uses.every(u=>u.href.startsWith('#/'))));
});

test('条目不加载标准编辑器，著录编号受保护',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
  for(const f of ['app.js','library/authority-view.js','library/admin-standards.js']){
    assert.doesNotMatch(read(f),/mappingEditor|authority-editor|编辑外部标识/);
  }
  for(const term of ['GB/T 3304-1991','名录编号','档案编号','区划代码','ISO 639-3'])assert.ok(managed(term));
  for(const term of ['作者','题名','年代','出版社'])assert.ok(!managed(term));
});

test('列表和导图共用标准、编码、关联条目三层，筛选保留原始关联',()=>{
  const entries=dictionary(),all=dictionaryGroups(entries,'','');
  assert.equal(all.size,8);
  assert.deepEqual([...all.values()].flat(),entries);
  const gb='GB/T 3304-1991';
  const found=dictionaryGroups(entries,gb,'ＭＧ 02');
  assert.equal(found.size,1);
  assert.deepEqual(found.get(gb).map(r=>r.value),['02 MG']);
  assert.equal(found.get(gb)[0].uses[0].name,'蒙古族');
  assert.equal(dictionaryGroups(entries,'WNS','蒙古族 02 MG').size,0);
  const many=entries.find(r=>r.uses.length>100);
  assert.ok(dictionaryGroups(entries,many.system,many.value).get(many.system).includes(many));
});
