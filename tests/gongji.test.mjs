import {test} from 'node:test';
import assert from 'node:assert/strict';
import {siteQuestions} from '../lib/site-questions.mjs';
import {exercises,makeRound} from '../public/library/practice-deck.js';

const answers={
  LIU:'壮族',OPEN:'开门节',FISH:'赫哲族',CUFF:'覆盖手背御寒',WHITE:'朝鲜族',
  YOGURT:'酸奶',NAADAM:'游戏娱乐',NEWYEAR:'傣历新年',GER:'蒙古包',YI:'挑花',
  DUTAR:'弹拨乐器',LONG:'蒙古族长调',DANCE:'农乐舞',MESHREP:'有歌舞和游戏的聚会',
  GESAR:'《格萨尔》',FAN:'乳扇',SOUP:'微生物发酵',FLUTE:'羌笛',
  HOMES:'那达慕、泼水节',STRINGS:'哈萨克族、蒙古族',HIDE:'有厚度、有韧性、耐磨',VOICES:'侗族大歌',
};
test('公基改编题逐题核对答案、选项、资料和原页，不混用无关题图',()=>{
  const approved=siteQuestions({records:[],questions:[]});
  const deck=exercises({approved}).filter(q=>q.category==='公基民族文化');
  assert.equal(deck.length,Object.keys(answers).length);
  for(const [id,answer] of Object.entries(answers)){
    const q=deck.find(q=>q.id==='approved:WW-Q-GJ-'+id);
    const [item]=makeRound([q]);
    assert.equal(item.correct,answer,id);
    assert.equal(item.options.filter(v=>v===answer).length,1);
    assert.equal(new Set(item.options).size,4);
    assert.ok(!q.image&&!q.adopted&&q.explanation&&q.aiChecked);
    assert.match(q.original,/^https:\/\/[\w.]+\.(huatu|offcn|sydw8)\.com\//);
    for(const url of [q.href,q.comparison].filter(Boolean))assert.equal(new URL(url).protocol,'https:');
  }
});
