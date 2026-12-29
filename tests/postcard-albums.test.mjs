import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {cardPictures,cardSets} from '../public/library/card-catalog.js';
import {cardView} from '../public/library/playing-cards.js';
import {validSection} from '../cloud/accounts.mjs';

const view=query=>cardView(new URLSearchParams('category=postcards&'+query)).html;
const east=cardSets.find(s=>s.id==='postcard-pavlishin');
const national=cardSets.find(s=>s.id==='postcard-peoples-of-russia');

test('明信片总数只含正面，散张独立浏览，套系不混入卡牌',()=>{
  const shelf=view('');
  assert.match(shelf,/aria-label="收录 39 张"/);
  assert.equal(shelf.match(/data-cover-set=/g).length,2);
  assert.equal(shelf.match(/data-thumb=/g).length,5);
  assert.match(view('set=postcard-ukraine'),/放大身穿传统服饰的乌克兰女子/);
  for(const deck of [east,national]){
    assert.ok(shelf.includes(deck.href));
    assert.ok(!cardView(new URLSearchParams('category=playing')).html.includes(deck.href));
    const html=view('set='+deck.id);
    assert.ok(html.includes('data-ai-section="cards-'+deck.id+':context"'));
    assert.ok(html.includes(deck.source));
  }
  assert.equal(national.faces.length,11);
  assert.equal(national.faces.find(p=>p.id==='tatar').people.length,2);
  assert.ok(national.faces.every(p=>!p.backs.length));
  assert.match(view('set='+national.id),/全套 14 张/);
});

test('帕夫利申套系保留 23 对独立原件、16 个族名、封套内外及三语题记',async()=>{
  assert.equal(east.faces.length,23);
  assert.equal(new Set(east.faces.flatMap(p=>p.people)).size,16);
  assert.equal(east.images.length,48);
  const html=view('set='+east.id+'&plate=back-23');
  assert.match(html,/data-thumb="22"[^>]+aria-current="true"/);
  assert.equal(html.match(/data-thumb=/g).length,25);
  assert.match(html,/Негидальцы/);
  assert.match(html,/The Negidals/);
  assert.match(html,/ニギダリシ/);
  assert.ok(east.extras.some(p=>p.id==='wrapper')&&east.extras.some(p=>p.id==='imprint'));
  assert.deepEqual([4,13,9,15].map(n=>east.faces[n-1].inscriptions[0]),['Ороки','Орочи','Эвенки','Эвены']);
  for(const pic of east.faces){
    assert.equal(pic.backs.length,1);
    const [back]=pic.backs;
    assert.equal(back.pairedWith,pic.id);
    assert.equal(back.id,'back-'+pic.id);
    assert.equal(pic.inscriptions.length,3);
    assert.ok(!html.includes(back.original));
    assert.ok(html.includes(pic.thumbnail));
    const [a,b]=await Promise.all([pic,back].map(p=>sharp('public'+p.original).metadata()));
    assert.ok(a.height>3400&&b.width>3400&&Math.abs(a.width-b.height)<6);
  }
  for(const pic of [...national.images,...east.images]){
    assert.equal(cardPictures.get(pic.key),pic);
    assert.ok(validSection({id:pic.key,revision:0,changes:[[0,'cover','/media/test.png']]}));
    if(pic.thumbnail)assert.ok((await sharp('public'+pic.thumbnail).metadata()).width>600);
  }
});
