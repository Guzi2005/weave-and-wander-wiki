import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {websiteCardSources} from '../public/library/website-card.js';

test('非遗网站点唯一，保留首页和标志并关联国内名录',()=>{
  const sites=withResearchPresets([]).filter(s=>s.kind==='websites'&&s.url?.includes('ihchina.cn'));
  assert.equal(sites.length,1);
  const [site]=sites;
  assert.equal(site.id,'ihchina');
  assert.ok(site.names.some(n=>n.text==='非遗网'));
  assert.ok(site.relatedLinks.some(l=>l.href==='#/research/techniques/catalog/china'));
  const items=websiteCardSources(site,{});
  assert.deepEqual(items.map(i=>i.kind),['home','logo']);
  for(const item of items)assert.ok(existsSync(new URL('../public'+item.src,import.meta.url)));
});
