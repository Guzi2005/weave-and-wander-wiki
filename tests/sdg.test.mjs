import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SDGS,sdgNumber,sdgEntries} from '../public/library/ich/sdg.js';
const catalog=JSON.parse(readFileSync(new URL('../public/library/ich/catalog.json',import.meta.url),'utf8'));

test('all 17 official square icons exist, including goals without a current UNESCO association',()=>{
  assert.deepEqual(SDGS.map(g=>g.number),Array.from({length:17},(_,i)=>i+1));
  for(const goal of SDGS){
    const bytes=readFileSync(new URL('../public'+goal.icon,import.meta.url));
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    assert.equal(bytes.readUInt32BE(16),bytes.readUInt32BE(20));
    assert.ok(goal.name);
  }
  assert.equal(SDGS[8].name,'产业、创新和基础设施');
});
test('UNESCO goal association uses the goal label rather than assuming vocabulary ID order',()=>{
  const marine=catalog.concepts.find(c=>c.id==='vocabulary_ich_1393');
  const terrestrial=catalog.concepts.find(c=>c.id==='vocabulary_ich_1392');
  assert.equal(sdgNumber(marine),14);
  assert.equal(sdgNumber(terrestrial),15);
  for(const goal of SDGS){
    const selected=sdgEntries(catalog.entries,catalog.concepts,goal.number);
    assert.equal(new Set(selected.map(e=>e.id)).size,selected.length);
    for(const entry of selected)assert.ok(entry.conceptIds.some(id=>sdgNumber(catalog.concepts.find(c=>c.id===id))===goal.number));
  }
  assert.equal(sdgNumber({type:'main',label:'SDG 2: not an SDG concept'}),null);
});
