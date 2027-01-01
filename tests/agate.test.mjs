import {test} from 'node:test';
import assert from 'node:assert/strict';
import {regionalDolls} from '../lib/regional-dolls.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {dollValues} from '../public/library/doll-tags.js';

test('Agate 品牌与官网互链，两组合影分别著录底座地名',()=>{
  const entries=withResearchPresets();
  const brand=entries.find(r=>r.id==='agate');
  const site=entries.find(r=>r.id==='agate-lv');
  assert.equal(brand.institutionType,'文创品牌');
  assert.equal(site.kind,'websites');
  assert.ok(brand.relatedResources.includes(site.id)&&site.relatedResources.includes(brand.id));
  const dolls=regionalDolls().filter(r=>r.source.institution_id===brand.id);
  assert.equal(dolls.length,2);
  assert.ok(dolls.every(r=>r.source.website_id===site.id&&r.source.url===site.url));
  const group=dolls.find(r=>r.title==='Baiba un Jānis');
  assert.deepEqual(dollValues(group).culture,['Vidzeme','Trikāta','Nīca','Abrene']);
  assert.match(group.museumObject.cultureBasis,/疑为尼察/);
  assert.ok(group.citations.some(c=>c.url.includes('nicaskulturtelpa.lv')));
  assert.ok(!dolls.find(r=>r.title==='Spīdola').museumObject.cultures);
});
