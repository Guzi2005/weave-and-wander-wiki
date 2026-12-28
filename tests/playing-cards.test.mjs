import test from 'node:test';
import assert from 'node:assert/strict';
import {cardSets,cardView} from '../public/library/playing-cards.js';
import {galleryImages} from '../public/library/image-library.js';

test('Golly Misfitz 按服饰人物选录，同底图的牌面各有入口',()=>{
  const set=cardSets.find(s=>s.id==='golly-misfitz');
  assert.deepEqual(set.faces.map(p=>p.id),['1-3','1-5','1-6','2-3','2-4','2-5','2-6','3-5','3-6','4-2','4-4']);
  const rows=set.faces.map(card=>({card,href:card.href,cover:card.cover}));
  assert.equal(galleryImages(rows,rows).length,11);
  for(const pic of set.faces){
    const [x,y,w,h]=pic.rect;
    assert.ok(x>=0&&y>=0&&x+w<=1200&&y+h<=pic.height);
    const {html}=cardView(new URLSearchParams(pic.href.split('?')[1]));
    assert.ok(html.includes('放大'+pic.title));
    assert.doesNotMatch(html,/image-tabs|image-toolbar/);
  }
  const old=cardView(new URLSearchParams('set=golly-misfitz&plate=4'));
  assert.ok(old.html.includes('放大布洛涅女孩'));
  const {html}=cardView(new URLSearchParams());
  assert.match(html,/image-tabs/);
  assert.ok(html.includes('box.jpg')&&html.includes('<svg'));
});
