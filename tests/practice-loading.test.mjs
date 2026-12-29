import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {practiceCatalogs} from '../lib/practice-catalogs.mjs';
import {practiceSources,mixedSlots,fillSlots} from '../public/library/practice-data.js';
import {exercises,grids,gridAnswer,gridVariant} from '../public/library/practice-deck.js';
import {siteQuestions} from '../lib/site-questions.mjs';
import {stamps} from '../public/library/stamps/catalog.js';

const json=name=>JSON.parse(readFileSync(new URL('../public/library/'+name+'.json',import.meta.url)));
const families=json('black-silk-catalog'),plates=json('black-silk-plates'),{entries}=json('ich/china-catalog');
const approved=siteQuestions({records:[],questions:[]});
const slim=practiceCatalogs(families,plates,entries,approved);
const data=path=>slim[path.match(/practice-(\w+)\.json$/)[1]];

test('题型资料按需读取，家纹和九宫格复用请求，失败后能单独重试',async()=>{
  const paths=[];
  let fail=true;
  const src=practiceSources(async path=>{
    paths.push(path);
    if(fail){fail=false;throw Error('offline')}
    return data(path);
  },true);
  assert.deepEqual(paths,[]);
  await assert.rejects(src.ensure('approved'),/offline/);
  await src.ensure('approved');
  assert.ok([...src.byId.values()].every(q=>q.kind==='approved'));
  await Promise.all([src.ensure('motif'),src.ensure('grid')]);
  await src.ensure('grid');
  assert.deepEqual(paths,['/library/practice-approved.json','/library/practice-approved.json','/library/practice-motif.json']);
});

test('综合练习只在遇到新题型时填充，十题不重复，精简资料保持原答案及图版位置',async()=>{
  const calls=[];
  const src=practiceSources(async path=>{calls.push(path);return data(path)},true,async()=>{calls.push('stamp');return {stamps}});
  const all=exercises({stamps,families,plates,entries});
  const original=new Map([...all,...grids(all)].map(q=>[q.id,q]));
  let round=mixedSlots();
  for(let i=0;i<round.length;i++){
    const kind=round[i].pending;
    if(kind){
      await src.ensure(kind);
      round=fillSlots(round,kind,[...src.byId.values()]);
    }
    if(i===0)assert.deepEqual(calls,['/library/practice-motif.json']);
    const item=round[i],q=original.get(item.id);
    if(q.kind==='grid'){
      assert.equal(item.correct,gridAnswer(q,item.options));
      item.options.forEach((id,j)=>assert.deepEqual(gridVariant(original.get(id),item.picks[j]),gridVariant(src.byId.get(id),item.picks[j])));
    }else assert.equal(item.correct,q.answer);
  }
  assert.equal(new Set(round.map(r=>r.id)).size,10);
  assert.deepEqual(calls,['/library/practice-motif.json','stamp','/library/practice-heritage.json']);
  assert.deepEqual([...src.byId.keys()].sort(),[...original.keys()].sort());
  for(const [id,q] of src.byId){
    const other=original.get(id);
    for(const field of ['answer','explanation','href','image','detail','title'])assert.equal(q[field],other[field],id);
  }
});
