import test from 'node:test';
import assert from 'node:assert/strict';
import {glosses,glossMatches} from '../public/library/glossary.js';
import {weaveTitleHTML,verifiedName} from '../public/library/word-gloss.js';
import {additionalNames} from '../public/library/web-reference.js';

test('词组先于内嵌国名，按词界和原文语言触发',()=>{
  const names=(text,lang)=>[...glossMatches(text,lang)].map(m=>m.english);
  assert.deepEqual(names('介绍Mažoji Lietuva，Lietuva。'),['Lithuania Minor','Lithuania']);
  assert.deepEqual(names('XŽemaitija / München_1 / Силянками'),[]);
  assert.deepEqual(names('Žemaitija','en'),[]);
  assert.deepEqual(names('Kauno technologijos universitetas','lt'),['Kaunas University of Technology']);
  assert.deepEqual(names('Alytaus apskritis'),['Alytus County']);
});

test('英名可追溯且保留文化专名，不将形制解释当作名称',()=>{
  for(const [name,entry] of glosses){
    assert.equal(new URL(entry.source).protocol,'https:');
    assert.notEqual(name,entry.english);
    assert.ok(verifiedName(name,entry.lang));
  }
  assert.match(weaveTitleHTML(),/>Sylianka<.*>Gerdan</);
  assert.equal(verifiedName('Силянка','ru'),null);
  assert.equal(verifiedName('Käised','et'),null);
  assert.equal(verifiedName('pastlad','et'),null);
});

test('已配对英名只显示一次，保留其余著录别名',()=>{
  const html=additionalNames('小立陶宛',[
    {lang:'lt',text:'Mažoji Lietuva'},{lang:'en',text:'Lithuania Minor'},{lang:'de',text:'Preußisch Litauen'}
  ]);
  assert.equal(html.match(/Lithuania Minor/g).length,1);
  assert.match(html,/Preußisch Litauen/);
});

test('立陶宛历史地名 Sūduva 对应 Sudovia，保留民族志名称 Suvalkija',()=>{
  assert.deepEqual([...glossMatches('Suvalkija (Sūduva)','lt')].map(m=>[m.name,m.english]),[['Sūduva','Sudovia']]);
});
