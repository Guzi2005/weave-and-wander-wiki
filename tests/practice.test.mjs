import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {stamps} from '../public/library/stamps/catalog.js';
import {exercises,makeRound,grids,gridAnswer,gridVariant,sampleVariant} from '../public/library/practice-deck.js';
import {stampMasks} from '../public/library/stamp-masks.js';
import {maskRows} from '../public/library/practice-mask.js';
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

test('邮票预设覆盖每张题图，拒绝越界和损坏的管理员框选',()=>{
  const row=(id,boxes)=>({id:'practice-mask:'+id,changes:JSON.stringify([[0,'stamp-mask-v1',JSON.stringify(boxes)]])});
  const presets=maskRows(stamps.map(s=>row(s.id,stampMasks[s.id])));
  for(const s of stamps)assert.ok(presets.get(s.id)?.length,s.id);
  const saved=maskRows([row('a',[[90,0,20,22]]),row('b',[]),row('c',[[0,0,'1',20]]),{id:'practice-mask:d',changes:'broken'}]);
  assert.deepEqual([...saved],[['b',[]]]);
});

test('九宫格按单一题材选图，整组选项唯一且必须全部选对',()=>{
  const cards=grids(pool);
  assert.ok(cards.length);
  for(const card of cards){
    const [item]=makeRound([card]);
    assert.equal(new Set(item.options).size,9);
    const saved=JSON.parse(JSON.stringify(item));
    saved.options.forEach((id,i)=>assert.ok(gridVariant(pool.find(m=>m.id===id),saved.picks[i])));
    const correct=item.options.filter(id=>pool.find(m=>m.id===id).tags.includes(card.title));
    assert.ok(correct.length>=2&&correct.length<=4);
    assert.equal(correct.join(','),item.correct);
    assert.notEqual(gridAnswer(card,item.options.filter(id=>id!==correct[0])),item.correct);
  }
  assert.equal(new Set(makeRound([...pool,...cards],true).map(r=>r.id.split(':')[0])).size,4);
});

test('邮票按描绘地出题，跨国发行、并列地区、未确定题材分开处理',()=>{
  const rows=pool.filter(q=>q.kind==='stamp');
  const find=id=>rows.find(q=>q.id==='stamp:'+id);
  assert.equal(find('us-guitar').answer,'墨西哥');
  assert.equal(find('bydance-1542').answer,'亚美尼亚');
  assert.equal(find('wns-fj-009-2020').answer,'中国');
  assert.ok(!find('wns-my-064-2015'));
  assert.ok(!find('bydance-953-954'));
  assert.ok(rows.every(q=>!q.answer.includes('、')));
  assert.ok(!rows.find(q=>q.answer==='西藏自治区').answers.includes('中国'));
  for(const q of [...pool,...grids(pool)]){
    assert.equal(q.parts.join(''),q.prompt);
    assert.ok(q.parts[1]);
  }
  const unknown={id:'unknown',title:'服饰',cover:'unknown',href:'unknown',group:{country:'美国'}};
  assert.ok(!exercises({stamps:[...stamps,unknown]}).some(q=>q.id==='stamp:unknown'));
});

test('九宫格每个图版位置都能抽到，名称、行列和单幅链接一一对应',()=>{
  for(const motif of pool.filter(m=>m.kind==='motif'&&m.tags.length===1)){
    const family=families.find(f=>'motif:'+f.slug===motif.id);
    const plate=plates[family.slug];
    assert.ok(existsSync(new URL('../public'+plate.image,import.meta.url)));
    family.variants.forEach((variant,index)=>{
      const pick=sampleVariant(motif,()=>(index+.5)/family.variants.length);
      const cell=gridVariant(motif,pick);
      assert.equal(cell.image,plate.image);
      assert.equal(cell.row*plate.cols+cell.col,index);
      assert.ok(cell.row<plate.rows&&cell.col<plate.cols);
      assert.equal(cell.name,variant.name);
      assert.equal(cell.href,motif.href+'?no='+encodeURIComponent(variant.number)+'&slot='+(index+1));
      assert.equal(gridVariant(motif,{...pick,number:'invalid'}),null);
    });
    assert.equal(gridVariant(motif,{slot:family.variants.length+1}),null);
  }
});
