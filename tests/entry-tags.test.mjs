import test from 'node:test';
import assert from 'node:assert/strict';
import {applyEntryTags,tagRows,tagKey} from '../public/library/entry-tags.js';
import {wordGloss} from '../public/library/word-gloss.js';
import {atlasRecords} from '../public/atlas.js';

test('整组词保留空格并作为同一个翻译单元',()=>{
  const html=wordGloss('Два слова','Two words');
  assert.match(html,/<span>Два слова<\/span><rt lang="en">Two words<\/rt>/);
  assert.equal(html.match(/<ruby /g).length,1);
});

test('标题标签补齐父级并保留已有分类，忽略其他编辑及损坏的行',()=>{
  const rows=tagRows([
    {id:tagKey('demo'),revision:3,changes:JSON.stringify([[0,'tags','["object-type-1-1","object-type-1-1"]']])},
    {id:tagKey('broken'),changes:'{}'},
    {id:'book-cover:demo',changes:'[]'}
  ]);
  assert.equal(rows.size,1);
  assert.equal(rows.get('demo').revision,3);
  const records=[{id:'demo',_tagIds:['feature-1']}];
  applyEntryTags(records,[{id:'object-type-1-1',parentId:'object-kind-1'}],rows);
  assert.deepEqual(records[0]._tagIds,['feature-1','object-type-1-1','object-kind-1']);
  assert.deepEqual(records[0]._baseTagIds,['feature-1']);
  const [record]=atlasRecords({data:{records:[{id:'demo',title:'档案'}]},state:{records:{demo:{tagIds:['feature-1']}}}},rows);
  assert.deepEqual(record._tagIds,records[0]._tagIds);
  assert.equal(record.atlasCategories[0].label,'上衣');
});
