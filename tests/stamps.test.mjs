import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {imageLibrary} from '../public/library/image-library.js';
import {clothing,regionalStamps,series,stamps,topic} from '../public/library/stamps/catalog.js';

const render=href=>imageLibrary({},new URLSearchParams(href.split('?')[1])).html;
test('邮票专题按发行地和版别分组，保留票图、来源和地区双向链接',async()=>{
  const album=render(topic);
  for(const group of series){
    assert.ok(album.includes(group.href));
    assert.ok(regionalStamps(group.region).some(r=>r.href===group.href));
    const page=render(group.href);
    for(const s of stamps.filter(s=>s.group===group)){
      assert.ok(page.includes(s.href));
      const html=render(s.href);
      assert.match(s.source,/^https:\/\//);
      for(const field of [s.source,s.date,s.title,s.value,group.issuer,s.cover])assert.ok(html.includes(field),field);
      const image=await sharp('public'+s.cover).metadata();
      assert.equal(image.format,'webp');
      for(const area of s.area||[]){
        const country=area.startsWith('by')?'112':'643';
        assert.ok(html.includes('#/region/world-'+country+'/adm1/'+area));
        assert.ok(regionalStamps('world-'+country+'-'+area).some(r=>r.href===s.href));
      }
    }
  }
});
test('服饰部件逐层可达并回链单票，所有页面的一级小节具有唯一标识',()=>{
  const sections=new Set(),pages=[topic,...[...series,...stamps,...clothing].map(r=>r.href)];
  assert.equal(new Set(pages).size,pages.length);
  for(const d of clothing){
    if(d.parent){
      const parent=clothing.find(p=>p.id===d.parent);
      assert.ok(render(parent.href).includes(d.href));
      assert.ok(render(d.href).includes(parent.href));
      assert.ok(d.examples.every(s=>parent.examples.includes(s)));
    }
    for(const s of d.examples)assert.ok(render(s.href).includes(d.href));
  }
  for(const href of pages){
    const html=render(href);
    const keys=[...html.matchAll(/<section data-ai-section="([^"]+)"><h2>/g)];
    assert.ok(keys.length);
    for(const [,key] of keys){
      assert.ok(!sections.has(key),key);
      sections.add(key);
    }
  }
});
