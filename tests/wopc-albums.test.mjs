import test from 'node:test';
import assert from 'node:assert/strict';
import {cardSets,cardView} from '../public/library/playing-cards.js';
import {wopcSite} from '../public/library/wopc-site.js';
import {wopcAlbums} from '../public/library/wopc-albums.js';
import {placeTags} from '../public/library/place-tags.js';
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
    if(set.postalCover){
      if(!set.numbers?.length&&set.coverId!=='lt-2015'){assert.ok(html.includes('邮票图录'));continue;}
      assert.ok(sidebar?.includes('贴用邮票')&&!sidebar.includes(wopcSite.url));
      continue;
    }
    if(set.id.startsWith('postcard-tuck-')){
      assert.ok(sidebar?.includes('#/research/websites/entries/tuckdb-postcards'));
      assert.ok(sidebar.includes('href="'+set.source+'"'));
      assert.ok(!sidebar.includes(wopcSite.url));
      continue;
    }
    if(set.category?.id!=='playing'){
      assert.equal(sidebar,undefined);
      continue;
    }
    assert.ok(set.source.startsWith(wopcSite.url));
    assert.ok(sidebar?.includes('#/research/websites/entries/wopc'),set.id);
    assert.ok(sidebar.includes('href="'+set.source+'"'));
  }
  assert.equal(new Set(wopcAlbums.map(s=>s.source)).size,14);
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

test('荷兰和奥地利四联牌保留地域分组、牌盒合照与各自的背纹，说明可直达',async()=>{
  const sharp=(await import('sharp')).default;
  const places=new Map(placeTags.map(p=>[p.id,p]));
  for(const [id,count,doc] of [['kostuum-kwartet',8,'leaflet'],['trachten-quartett',9,'rules']]){
    const set=deck(id),html=view('set='+id);
    assert.equal(set.faces.length,count*4);
    assert.equal(set.columns,4);
    assert.deepEqual(set.topics.map(t=>t.name),['Fashion & Costume','Folklore','Card Games','Quartet']);
    assert.equal(new Set(set.faces.map(pic=>pic.group)).size,count);
    assert.equal(html.match(/class="deck-group"/g).length,count);
    for(const [i,p] of set.faces.entries()){
      assert.equal(p.group,set.faces[i-i%4].group);
      assert.deepEqual(backIds(p),['back']);
      for(const [j,key] of p.depicted.entries()){
        assert.ok(places.has(key));
        if(j)assert.equal(places.get(key).parentId,p.depicted[j-1]);
      }
    }
    const extras=new Map(set.extras.map(p=>[p.id,p]));
    const pair=extras.get('pair'),back=extras.get('back'),box=extras.get('box');
    assert.equal(pair.original,back.original);
    assert.equal(pair.original,box.original);
    const [left,right]=[box,back].sort((a,b)=>a.rect[0]-b.rect[0]);
    assert.ok(left.rect[0]+left.rect[2]<=right.rect[0]);
    const read=extras.get(doc);
    assert.ok(html.includes('href="'+read.href+'" data-open-document="'+set.images.indexOf(read)+'"'));
    assert.ok(html.includes('href="'+read.originalUrl+'"'));
    const sizes=new Map();
    for(const pic of set.images){
      if(!pic.rect)continue;
      if(!sizes.has(pic.original))sizes.set(pic.original,await sharp('public'+pic.original).metadata());
      const {width,height}=sizes.get(pic.original);
      assert.deepEqual([pic.width,pic.height],[width,height]);
      const [x,y,w,h]=pic.rect;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,pic.key);
    }
  }
});

test('荷兰服饰按牌面蓝字著录，说明书原图和荷德英法四栏共用原扫描',()=>{
  const set=deck('kostuum-kwartet');
  assert.deepEqual(set.faces.slice(0,4).map(pic=>pic.title),['Schortestrik','Vleugels','Overstoken kantje','Un tientje']);
  assert.deepEqual(set.faces.filter((_,i)=>i%4===0).map(pic=>pic.title),
    ['Schortestrik','Rijglijf','Turkse doek','Brunjak','De nette','Boezel','Kletje','Beuk']);
  const [whole,...panels]=set.extras.filter(pic=>pic.id.startsWith('leaflet'));
  assert.match(whole.originalUrl,/kostuum-kwartet-leaflet\.jpg$/);
  assert.deepEqual(whole.rect,[0,0,2474,957]);
  assert.deepEqual(panels.map(p=>p.id),['leaflet-nl','leaflet-de','leaflet-en','leaflet-fr']);
  for(const [i,p] of panels.entries()){
    assert.equal(p.original,whole.original);
    assert.ok(!i||p.rect[0]>panels[i-1].rect[0]);
  }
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
