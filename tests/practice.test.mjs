import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {stamps} from '../public/library/stamps/catalog.js';
import {exercises,makeRound} from '../public/library/practice-deck.js';
const json=name=>JSON.parse(readFileSync(new URL('../public/library/'+name+'.json',import.meta.url)));
const families=json('black-silk-catalog'),plates=json('black-silk-plates');
const {entries}=json('ich/china-catalog');
const pool=exercises({stamps,families,plates,entries});

test('图文练习有唯一编号、可用题图、可回查的条目和唯一正解',()=>{
  assert.equal(new Set(pool.map(q=>q.id)).size,pool.length);
  for(const q of pool){
    assert.match(q.href,/^#\/(assets\?|asset\/images-|research\/techniques\/china\/)/);
    assert.ok(q.answer&&q.detail&&!/undefined|null|「」/.test(q.explanation),q.id);
    if(q.image)assert.ok(existsSync(new URL('../public'+q.image,import.meta.url)),q.image);
    if(q.kind==='heritage'){
      const matches=entries.filter(e=>e.title===q.title);
      assert.equal(matches.length,1);
      assert.equal(matches[0].area,q.answer);
    }
    const [r]=makeRound([q]);
    assert.equal(new Set(r.options).size,4);
    assert.equal(r.options.filter(a=>a===q.answer).length,1);
  }
});

test('综合练习覆盖三类，单组不重复，不把待审核内容混入游戏题',()=>{
  const round=makeRound(pool,true);
  assert.equal(round.length,10);
  assert.equal(new Set(round.map(q=>q.id)).size,10);
  assert.equal(new Set(round.map(q=>q.id.split(':')[0])).size,3);
  const options=['甲','乙','丙'];
  const approved={id:'a',status:'approved',game_versions:['dev'],record_id:'x',options,correct_index:0};
  const questions=exercises({approved:[approved,{...approved,id:'b',needs_review:true},{...approved,id:'c',status:'draft'}]});
  assert.equal(questions.length,1);
  assert.ok(questions[0].adopted);
  assert.deepEqual(makeRound(questions)[0].options,options);
  assert.deepEqual(makeRound([],true),[]);
});
