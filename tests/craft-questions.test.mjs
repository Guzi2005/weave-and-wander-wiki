import {test} from 'node:test';
import assert from 'node:assert/strict';
import {siteQuestions} from '../lib/site-questions.mjs';
import {exercises,makeRound} from '../public/library/practice-deck.js';

const answers={
  LUTE:'一对倒八字音条',HU:'马尾、松香粉和丝线',TENSION:'用腰背的力量拉紧',NET:'落尾麻',
  VEST:'无袖无领短背心',BAMBOO:'团扇',HANDLE:'另做扇柄再插接',SUMMER:'熟客和常关照她们的店家',
  GIFT:'花帕和包头',PRINT:'在木板上刻出图样',FORMAL:'黑留袖',BINGATA:'琉球红型',
  KOSODE:'小袖',PILLOW:'带枕',SILK:'把丝绵纺成线再加捻',PASTE:'隔开相邻色块，防止串色',
  BEADS:'在皮革上做珠绣',TRADE:'玻璃珠、金属锥饰和丝带',PLUMES:'黄金',POWER:'这种羽毛与神圣力量有关',
};
test('服饰工艺专题逐题核对答案、选项、资料和原页，不混用无关题图',()=>{
  const approved=siteQuestions({records:[],questions:[]});
  const deck=exercises({approved}).filter(q=>q.category==='民族服饰与手工艺');
  assert.equal(deck.length,Object.keys(answers).length);
  for(const [id,answer] of Object.entries(answers)){
    const q=deck.find(q=>q.id==='approved:WW-Q-CRAFT-'+id);
    const [item]=makeRound([q]);
    assert.equal(item.correct,answer,id);
    assert.equal(item.options.filter(v=>v===answer).length,1);
    assert.equal(new Set(item.options).size,4);
    assert.ok(!q.image&&!q.adopted&&q.explanation&&q.aiChecked);
    assert.ok(q.original&&q.href);
    for(const url of [q.href,q.comparison,q.original].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
  }
  assert.equal(new Set(deck.map(q=>new URL(q.original).hostname)).size,6);
});
