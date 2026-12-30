import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {cardPictures,cardSets} from '../public/library/card-catalog.js';
import {cardView} from '../public/library/playing-cards.js';
import {wopcEditions} from '../public/library/wopc-editions.js';
import {wopcSite} from '../public/library/wopc-site.js';
import {renderJapanDivision} from '../public/library/japan-divisions.js';
import {validSection} from '../cloud/accounts.mjs';

const deck=id=>cardSets.find(s=>s.id===id);
const view=id=>cardView(new URLSearchParams('set='+id)).html;

test('二十套图录的牌面与附图均有原图、可复查的边界及独立编辑位置',async()=>{
  const counts={
    lithuanian:[19,1],kunigaiksciai:[14,2],bercs:[21,3],'czech-suits':[23,1],ibusz:[17,2],
    warriors:[19,7],gothic:[26,2],'korea-trump':[15,2],'four-seasons':[62,4],romania:[19,3],
    'piatnik-japan':[17,7],armenian:[25,5],meskwaki:[14,1],'san-felipe':[15,2],'northern-plains':[14,1],
    nationalities:[52,6],'san-manuel':[15,1],'dragon-robes':[24,2],'chinese-costumes':[12,7],okinawa:[16,2]
  };
  assert.equal(new Set(wopcEditions.map(s=>s.source)).size,20);
  const scans=new Map();
  for(const {id} of wopcEditions){
    const set=deck(id);
    assert.deepEqual([set.faces.length,set.extras.length],counts[id],id);
    assert.ok(view(id).includes('data-ai-section="cards-'+id+':context"'),id);
    for(const pic of set.images){
      assert.equal(cardPictures.get(pic.key),pic);
      assert.ok(validSection({id:pic.key,revision:0,changes:[[0,'cover','/media/test.png']]}),pic.key);
      if(pic.linked){
        assert.equal(id,'warriors');
        assert.ok(['https://artcol.ru','https://playingcarddecks.com'].includes(new URL(pic.originalUrl).origin));
        assert.equal(pic.cover,pic.originalUrl);
        continue;
      }
      assert.ok(pic.originalUrl.startsWith(wopcSite.url));
      if(!scans.has(pic.original))scans.set(pic.original,await sharp('public'+pic.original).metadata());
      const {width,height}=scans.get(pic.original);
      assert.deepEqual([pic.width,pic.height],[width,height],pic.key);
      const [x,y,w,h]=pic.rect;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,pic.key);
    }
  }
  assert.equal(scans.size,82);
});

test('北美原住民战士按花色补齐人物牌，按图录配背，牌盒只翻到盒背',()=>{
  const {faces,extras,images}=deck('warriors'),html=view('warriors');
  const byId=id=>images.find(p=>p.id===id);
  assert.equal(new Set(faces.map(p=>p.title)).size,19);
  for(const [i,suit] of [...'♠♣♥♦'].entries()){
    for(const [j,rank] of [...'KQJ'].entries()){
      const p=byId('3-'+(3*i+j+1));
      assert.equal(p.title,suit+rank);
      assert.ok(p.rect[3]>1.33*p.rect[2]);
      if(i<3)assert.equal(p.original,'https://artcol.ru/images/g01899/g01899'+'sch'[i]+rank.toLowerCase()+'.jpg');
      assert.equal(p.backs[0],byId(i===3?'back':'back-artcol'));
    }
  }
  assert.equal(byId('diamond-10').title,'♦10');
  assert.match(html,/rotate\(8\.75 142 200\.5\)/);
  assert.equal(byId('box').backs[0],byId('back-case'));
  assert.equal(byId('back-case').pairedWith,'box');
  assert.equal(byId('title-artcol').backs[0],byId('back-artcol'));
  for(const pic of [...faces.slice(12),byId('title')])assert.equal(pic.backs[0],byId('back'));
  assert.equal(extras.filter(p=>p.pairedWith).length,1);
  assert.equal(images.filter(p=>p.linked).length,14);
  assert.match(html,/artcol\.ru\/en\/cards\/classic\/g01899/);
  assert.match(html,/playingcarddecks\.com\/products\/wild-west-playing-cards-spcc/);
  assert.doesNotMatch(html,/上半部/);
});

test('同页的不同版本各用本版背纹，未指明的补图不套用其他牌背',()=>{
  const backs=(id,key)=>deck(id).faces.find(p=>p.id===key).backs.map(p=>p.id);
  assert.deepEqual(backs('four-seasons','1-1'),['back-check']);
  assert.deepEqual(backs('four-seasons','2-1'),['back-owl']);
  assert.deepEqual(backs('four-seasons','7-1'),[]);
  assert.deepEqual(backs('kunigaiksciai','1-13'),[]);
  assert.deepEqual(backs('armenian','0-1'),['back-red']);
  assert.deepEqual(backs('armenian','3-1'),['back-blue']);
  assert.deepEqual(backs('chinese-costumes','1-1'),['back-red','back-black']);
  assert.equal(deck('san-felipe').faces.find(p=>p.title==='♣J').id,'1-3');
});

test('地图牌随本洲编排，波罗的海建筑分三城，说明卡及附册按图版阅读',()=>{
  const cards=deck('nationalities').faces;
  for(const [i,g] of ['美洲','欧洲','亚洲','非洲'].entries()){
    const group=cards.filter(p=>p.group===g);
    assert.equal(group.length,13);
    assert.equal(group.at(-1).title,'ABCD'[i]+'13　'+g+'地图');
  }
  for(const g of ['塔林','里加','维尔纽斯'])assert.equal(deck('gothic').faces.filter(p=>p.group===g).length,3);
  assert.deepEqual(deck('piatnik-japan').extras.slice(-4).map(p=>p.id),['page-6','page-7','page-8','page-9']);
  const info=deck('chinese-costumes').extras.slice(-4);
  assert.deepEqual(info.map(p=>p.id),['info','info-1','info-2','info-3']);
  assert.ok(info.every(p=>p.original===info[0].original));
  assert.match(view('chinese-costumes'),/class="deck-reading" href="[^"]+&plate=info"/);
  assert.match(view('northern-plains'),/northern-plains-1-explanatory\.jpg/);
});

test('龙袍中文题名不重复计入拼图中的同张牌，冲绳与卡牌可双向访问',()=>{
  const names=deck('dragon-robes').faces.map(p=>p.title);
  assert.equal(new Set(names).size,24);
  assert.ok(names.includes('♠A　明万历皇帝十二章衮服复制件'));
  assert.ok(names.some(t=>t.startsWith('♥Q')&&t.endsWith('④式皇后朝褂')));
  assert.match(view('okinawa'),/href="#\/region\/world-392-47">冲绳/);
  assert.ok(renderJapanDivision('world-392-47').includes(deck('okinawa').href));
  assert.ok(!renderJapanDivision('world-392-26').includes(deck('okinawa').href));
});
