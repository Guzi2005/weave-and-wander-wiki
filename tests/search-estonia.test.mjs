import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cardSets} from '../public/library/card-catalog.js';
import {cardPlaces} from '../public/library/card-places.js';
import {parishArticle} from '../public/library/estonian-article.js';
import {loadSiteIndex,readIndex} from '../public/library/global-search.js';

test('爱沙尼亚牌面按服饰区关联十个历史教区，保留跨区与宽泛地名',()=>{
  const areas=JSON.parse(readFileSync('public/library/estonia-parishes.geo.json')).features.map(f=>f.properties);
  const deck=cardSets.find(s=>s.id==='ethnographic');
  const routes=deck.faces.map(pic=>cardPlaces.find(tag=>tag.id===pic.depicted.at(-1)).href);
  const local=routes.filter(href=>href.startsWith('#/region/'));
  assert.equal(local.length,11);
  assert.equal(new Set(local).size,10);
  for(const [i,href] of routes.entries()){
    if(!local.includes(href))continue;
    const area=areas.find(a=>href==='#/region/world-233-parish-'+a.id);
    assert.ok(area.nativeName.startsWith(deck.faces[i].printed));
    const html=parishArticle(area,[],[]);
    assert.ok(html.includes(deck.faces[i].href.replaceAll('&','&amp;')));
    assert.ok(html.includes('data-card-image="'+deck.faces[i].key+'"'));
    assert.equal(html.match(/data-card-image=/g).length,area.id==='juri'?2:1);
  }
  assert.match(routes[9],/region=laane-eesti/);
  assert.match(routes[14],/region=louna-eesti/);
  assert.equal(routes.filter(h=>h.endsWith('/setomaa')).length,3);
});

test('档案源异常时保留卡牌，恢复后重建索引并缓存完整结果',async t=>{
  let reads=0;
  t.mock.method(globalThis,'fetch',async url=>{
    if(url instanceof URL)return new Response(readFileSync(url));
    if(url==='/api/library/bootstrap')return Response.json(++reads===1?{}:{data:{records:[{id:'test-search',title:'恢复测试',names:{}}]}});
    if(url.startsWith('/api/'))return Response.json([]);
    return new Response(readFileSync('public'+url.split('?')[0]));
  });

  const warning=t.mock.method(console,'warn',()=>{});
  const {rows:partial,archiveError}=await readIndex();
  assert.match(archiveError.message,/档案数据格式异常/);
  assert.equal(warning.mock.callCount(),1);
  assert.equal(partial.filter(r=>r.href.includes('set=ethnographic&plate=')&&r.search.includes('juri')).length,2);
  const full=await loadSiteIndex();
  assert.ok(full.some(r=>r.title==='恢复测试'));
  const pictures=id=>full.filter(r=>r.href.includes('set='+id+'&plate='));
  assert.equal(pictures('african-renaissance').filter(r=>r.search.includes('xhosa')).length,5);
  assert.ok(pictures('mongolian-playing-cards').some(r=>r.title==='牌背'&&r.href.endsWith('plate=back')));
  assert.ok(pictures('mask-dancing').some(r=>r.search.includes('white tara')&&r.search.includes('乌兰巴托')));
  assert.ok(await loadSiteIndex()===full);
  assert.equal(reads,2);
});
