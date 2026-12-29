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
  const deck=exercises({approved}).filter(q=>q.id.startsWith('approved:WW-Q-CRAFT-'));
  assert.equal(deck.length,Object.keys(answers).length);
  for(const [id,answer] of Object.entries(answers)){
    const q=deck.find(q=>q.id==='approved:WW-Q-CRAFT-'+id);
    assert.equal(q.category,'民族服饰与手工艺');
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
test('六组精选以外的160道服饰与工艺题均可作答、核对来源，馆图与馆号匹配',async()=>{
  const {existsSync}=await import('node:fs');
  const {default:photos}=await import('../lib/nmp-images.json',{with:{type:'json'}});
  const approved=siteQuestions({records:[],questions:[]});
  const rows=approved.filter(q=>q.id.startsWith('WW-Q-PLUS-'));
  const {addOceania}=await import('../lib/nmp-oceania.mjs');
  const db={records:[]};
  addOceania(db);
  // 正式站只发布题图路径确实属于所标档案的图片题。
  const illustrated=rows.filter(q=>q.image);
  assert.equal(illustrated.length,13);
  for(const q of illustrated){
    const record=db.records.find(r=>r.id===q.record_id);
    assert.ok(record?.media.some(m=>m.path===q.image),q.id);
    assert.equal(q.source_href,'#/record/'+q.record_id);
    assert.equal(q.record_revision,record.revision);
  }
  const deck=exercises({approved:rows});
  assert.equal(deck.length,160);
  assert.equal(new Set(approved.map(q=>q.prompt)).size,approved.length);
  assert.equal(new Set(approved.map(q=>q.id)).size,approved.length);
  const counts={};
  for(const q of deck){
    const group=q.id.split('-')[3];
    counts[group]=(counts[group]||0)+1;
    const [item]=makeRound([q]);
    assert.equal(new Set(item.options).size,4,q.id);
    assert.equal(item.options.length,4);
    assert.ok(q.explanation&&q.detail&&q.aiChecked);
    assert.match(q.href,/^(https:\/\/|#\/)/);
    if(q.ordering){
      assert.deepEqual(JSON.parse(item.correct),q.answers);
      assert.notDeepEqual(item.options,q.answers);
    }else assert.ok(item.options.includes(item.correct),q.id);
    if(group==='NMP'){
      const n=q.id.split('-')[4];
      assert.equal(q.href,'#/record/WW-NMP-'+n);
      assert.equal(new URL(q.original).searchParams.get('GID'),photos[n][0]);
      assert.ok(q.image.includes('/'+n+'-'));
      assert.ok(existsSync(new URL('../public'+q.image,import.meta.url)),q.image);
    }else assert.ok(!q.image);
  }
  assert.deepEqual(counts,{DRESS:40,LOOM:40,NMP:13,KY:17,AP:8,ORDER:12,SCENE:12,LOCAL:8,PAIR:10});
  for(const [key,answer] of Object.entries({
    'DRESS-15049':'田间交错的道路与农田','DRESS-15053':'龙和凤','LOOM-23562':'对太阳和星星的崇拜',
    'KY-NAIL':'把甲缘锉成细锯齿','SCENE-23562':'波形纹','AP-METALS':'太阳与月亮',
    'NMP-20110800408-1':'梳子','NMP-20110800408-1-FRUIT':'念珠藤的果实',
    'LOCAL-14335':'革东、南寨','ORDER-14335':JSON.stringify(['熔炼银料','铸造','捶打','制作银花']),
  }))assert.equal(deck.find(q=>q.id==='approved:WW-Q-PLUS-'+key).answer,answer);
});
