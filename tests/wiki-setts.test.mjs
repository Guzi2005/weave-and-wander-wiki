import test from 'node:test';
import assert from 'node:assert/strict';
import {CLANS,fromClan} from '../public/experience/plaid/catalogue.js';
import {threadCount} from '../public/experience/plaid/weave.js';
import {patternTree} from '../public/library/pattern-tree.js';
import {settSources,tartanSites,patternCard} from '../public/library/tartan-sources.js';
import {websiteCode} from '../public/library/website-code.js';

test('维基图版号分语种，历史异名复用已有条目',()=>{
  const site=tartanSites.find(s=>s.id==='wikipedia');
  assert.equal(websiteCode(site.id),'WW-WEB-WIKIPEDIA');
  const lewis=CLANS.find(c=>c.id==='macleod-lewis-2640');
  assert.deepEqual([lewis.plate,lewis.jpPlate,lewis.oldName],[11,12,'Clann-Lewid']);
  assert.equal(CLANS.filter(t=>t.plate===11||t.plate===67).length,2);
  assert.equal(CLANS.filter(t=>t.variant==='plate').length,69);
  assert.equal(CLANS.filter(t=>t.variant==='text').length,5);
  for(const t of CLANS.filter(t=>t.plate||t.region)){
    assert.ok(site.relatedLinks.some(link=>link.href===patternCard(t).href));
    const sources=settSources(t);
    assert.ok(sources.some(s=>s.site_id==='wikipedia'));
    if(t.plate)assert.ok(sources.some(s=>s.language==='ja'));
    const p=fromClan(t.id);
    assert.ok(threadCount(p.warp,p.mirror)>0);
  }
});
test('地域格纹分州，配图与表列互不覆盖',()=>{
  const tree=patternTree([]);
  const entries=CLANS.filter(t=>t.region);
  assert.equal(entries.length,9);
  for(const t of entries){
    const node=tree.nodes.get(patternCard(t).id);
    assert.equal(tree.nodes.get(node.parent).settGroup,t.region);
    assert.equal(node.region,t.region);
    assert.ok(!node.id.includes('-SC-'));
  }
  const count=id=>{const p=fromClan(id);return threadCount(p.warp,p.mirror)};
  assert.equal(count('us-co-image'),256);
  assert.equal(count('us-wa-image'),262);
  assert.equal(count('us-wi-image'),414);
  assert.equal(count('us-ok-image'),196);
  assert.equal(count('us-ut'),98);
});
