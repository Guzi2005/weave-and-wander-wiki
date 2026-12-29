import test from 'node:test';
import assert from 'node:assert/strict';
import {cardSets,cardView} from '../public/library/playing-cards.js';
import {wopcSite} from '../public/library/wopc-site.js';
import {wopcAlbums} from '../public/library/wopc-albums.js';
import {validSection} from '../cloud/accounts.mjs';

const deck=id=>cardSets.find(s=>s.id===id);
const view=query=>cardView(new URLSearchParams(query)).html;
const backIds=pic=>pic.backs.map(back=>back.id);

test('WOPC 入口和图录侧栏同时指向站内网站档案与各自的原始页面',()=>{
  const marker='<template data-source-site>';
  assert.ok(view('category=playing').includes(marker));
  assert.ok(!view('category=postcards').includes(marker));
  for(const set of cardSets){
    const html=view('set='+set.id);
    const sidebar=html.split(marker)[1]?.split('</template>')[0];
    if(set.category?.id!=='playing'){
      assert.equal(sidebar,undefined);
      continue;
    }
    assert.ok(set.source.startsWith(wopcSite.url));
    assert.ok(sidebar?.includes('#/research/websites/entries/wopc'),set.id);
    assert.ok(sidebar.includes('href="'+set.source+'"'));
  }
  assert.equal(new Set(wopcAlbums.map(s=>s.source)).size,13);
  assert.equal(deck('eastern').source,wopcSite.url+'russia/eastern');
  assert.equal(deck('cossack').source,wopcSite.url+'russia/cossack');
  for(const {id} of wopcAlbums){
    const set=deck(id);
    assert.ok(view('set='+id).includes('data-ai-section="cards-'+id+':context"'));
    for(const pic of set.images){
      assert.ok(pic.originalUrl.startsWith(wopcSite.url),pic.key);
      assert.ok(validSection({id:pic.key,revision:0,changes:[[0,'cover','/media/test.png']]}),pic.key);
    }
  }
});

test('牌背从同一副牌的附图取用，按版本隔离，不将倒转或牌盒当成翻面',()=>{
  for(const set of cardSets)for(const pic of set.faces){
    for(const back of pic.backs)assert.ok(set.extras.includes(back)&&/^back(-|$)/.test(back.id),pic.key);
  }
  assert.ok(deck('korchma').faces.every(p=>!p.backs.length));
  const ge=deck('georgia');
  assert.ok(ge.faces.every(p=>p.backs[0]?.sheet===7));
  assert.deepEqual(ge.faces.filter(p=>p.turnable).map(p=>p.title.slice(0,2)),['♠A','♥A','♣A','♦A']);
  const folk=deck('folk-cards');
  assert.ok(['case','case-open'].every(id=>folk.extras.some(p=>p.id===id)));
  for(const pic of folk.faces)assert.deepEqual(backIds(pic),['back-red','back-blue']);
  for(const pic of deck('folklore-169').faces){
    assert.deepEqual(backIds(pic),pic.group.startsWith('No.169　')?['back-169']:['back-red','back-flowers']);
  }
  const swiss=deck('schweizer-trachten');
  const backs=[[],['back-189'],['back-190a'],['back-pink','back-green'],['back-190c']];
  for(const pic of swiss.faces){
    assert.deepEqual(backIds(pic),backs[pic.sheet]);
    if(pic.sheet===0)assert.ok(pic.turnable&&pic.title.includes(' ↕ '));
  }
  assert.match(swiss.faces[0].title,/Glarus \/ Glaris ↕ Uri/);
});

test('家庭牌按原图每行分组，四位成员的次序稳定',()=>{
  const faces=deck('happy-families').faces;
  assert.equal(new Set(faces.map(pic=>pic.group)).size,11);
  for(let i=0;i<11;i++){
    const row=faces.slice(i*4,i*4+4);
    assert.ok(row.every(p=>p.group===row[0].group&&p.sheet===Math.floor(i/2)));
    assert.deepEqual(row.map(p=>p.title.split(' ')[0]),['Mr.','Mrs.','Master','Miss']);
  }
});
