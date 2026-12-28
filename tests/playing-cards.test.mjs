import test from 'node:test';
import assert from 'node:assert/strict';
import {cardSets,cardView} from '../public/library/playing-cards.js';
import {galleryImages} from '../public/library/image-library.js';

test('Golly Misfitz 按服饰人物选录，同底图的牌面各有入口',()=>{
  const set=cardSets.find(s=>s.id==='golly-misfitz');
  assert.deepEqual(set.faces.map(p=>p.id),['1-3','1-5','1-6','2-3','2-4','2-5','2-6','3-5','3-6','4-2','4-4']);
  assert.equal(set.faces.find(p=>p.id==='3-5').title,'日本');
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

test('套牌与规则页采用条目标题、国家标签及来源元数据',()=>{
  for(const suffix of ['','&plate=rules','&plate=1-3']){
    const {html}=cardView(new URLSearchParams('set=golly-misfitz'+suffix));
    assert.match(html,/<h1>Golly Misfitz<\/h1>/);
    assert.match(html,/href="#\/region\/world-826">英国<\/a>/);
    assert.doesNotMatch(html,/英国 · 伦敦|deck-note|<footer>|image-heading|ich-page/);
    const facts=html.match(/<dl [^>]*aria-label="元数据"[^>]*>([\s\S]*?)<\/dl>/)[1];
    for(const value of ['伦敦','The World of Playing Cards',cardSets[0].source])assert.ok(facts.includes(value));
    assert.doesNotMatch(facts,/来源作者|来源更新|Rex Pitts|2022-11-17/);
    assert.match(facts,/<a [^>]*aria-label="打开来源网页"><img [^>]*><\/a>/);
  }
});
