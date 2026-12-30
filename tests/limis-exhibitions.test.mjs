import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {galleryShows,galleryMuseums} from '../public/library/limis-exhibitions.js';
import {limisImages} from '../public/library/limis-images.js';
import {limisEntry} from '../public/library/limis-image-pages.js';
import {buildRelations} from '../public/library/relations.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {museumImageSources} from '../lib/fu-museum-images.mjs';

const rows=limisImages.filter(r=>r.show);
test('逐图核对三个展览的站内页面、图版编号、许可和出处',()=>{
  const plates=galleryShows.map(s=>s.sections.at(-1).plates);
  assert.deepEqual(plates.map(ps=>ps.length),[2,1,25]);
  assert.deepEqual(galleryShows.slice(0,2).map(s=>s.sections.at(-1).objects.length),[10,30]);
  assert.equal(new Set(rows.map(r=>r.record.id)).size,28);
  assert.equal(new Set(plates.flat().map(p=>p.href)).size,28);
  assert.deepEqual(rows.slice(0,3).map(r=>r.views[0].obj.media.highestQualityImage.id),[90000004428993,90000004118533,284624353]);
  assert.equal(rows.filter(r=>r.cover.startsWith('https:')).length,26);
  assert.equal(rows.at(-1).accession,'');
  assert.equal(rows.at(-1).record.primaryAccountingNo,'ČDM GP 3621');
  assert.equal(rows.filter(r=>r.record.title==='Moteris su vestuviniais drabužiais').length,2);
  const graph=buildRelations({data:{records:[],collections:[]},state:{}},withResearchPresets([]),{provinces:[],ethnicities:[],provinceMap:new Map(),ethnicMap:new Map()});
  for(const r of rows){
    const {html}=limisEntry(r);
    assert.match(html,/data-section-cite/);
    assert.ok(html.includes('#/research/item/'+r.show));
    assert.equal(r.views.length,1);
    if(!r.views[0].obj.licence.abbreviation)assert.ok(museumImageSources.includes(r.cover));
    const p=plates.flat().find(t=>t.href===r.href);
    assert.equal(p.page,r.page);
    assert.equal(p.source,r.views[0].source);
    for(const id of [r.show,r.institution,'limis'])assert.ok(graph.get('#/research/item/'+id).edges.some(e=>e.href===r.href),id);
  }
});
test('馆舍透明版、官方标志、参考出处与馆藏回链',async()=>{
  for(const m of galleryMuseums){
    assert.ok((await sharp('public'+m.cover).metadata()).hasAlpha);
    assert.ok((await sharp('public'+m.logo).metadata()).width>150);
    assert.ok(m.coordinates&&m.facadeSource&&m.facadeLicense&&m.summaryReference);
    assert.deepEqual(m.relatedLinks.map(t=>t.href),rows.filter(r=>r.institution===m.id).map(t=>t.href));
  }
});
