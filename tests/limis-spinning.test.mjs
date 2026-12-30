import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {spinningShow,spinningTools} from '../public/library/lnm-spinning.js';
import {limisEntry,topicDirectory} from '../public/library/limis-image-pages.js';
import {limisImages} from '../public/library/limis-images.js';
import {bands356,tile356} from '../public/library/lem-356.js';
import {textileEntries} from '../lib/limis-textiles.mjs';
import {limisDetails} from '../public/library/limis.js';
import {buildRelations} from '../public/library/relations.js';

test('展览 51 页分成 47 件工具、两张操作照片及两段示范',()=>{
  const tools=spinningShow.sections.flatMap(s=>s.tools);
  assert.deepEqual(tools.map(t=>t.slide),Array.from({length:51},(_,i)=>i+1).filter(i=>![1,9,25,31].includes(i)));
  assert.equal(new Set(tools.map(t=>t.href)).size,47);
  assert.equal(new Set(tools.map(t=>t.accession).filter(Boolean)).size,46);
  assert.deepEqual(spinningTools.filter(t=>t.record.attachment).map(t=>t.slide),[8,13,14,16,18,20,21,26,30,32]);
  assert.equal(spinningTools.flatMap(t=>t.views).length,56);
  const graph=buildRelations({data:{records:[],collections:[]}});
  const listing=topicDirectory(spinningTools[0].topic,spinningTools,'textile-tools').html;
  for(const t of spinningTools){
    const html=limisEntry(t).html;
    assert.ok(html.includes('data-section-cite')&&html.includes('第 '+t.slide+' 页'));
    assert.ok(listing.includes(t.href));
    if(t.record.attachment)assert.doesNotMatch(html,/valuables\/e\//);
    for(const key of ['limis','limis-spinning',t.institution]){
      assert.ok(graph.get('#/research/item/'+key)?.edges.some(e=>e.href===t.href),key);
    }
  }
  assert.deepEqual(limisImages.find(t=>t.record.id===363432024).views.map(v=>v.obj.id),[473013082]);
});

test('单循环图和可交互试作一致，重复链接不增件，其余织物无复刻',async()=>{
  const tile=tile356();
  assert.equal(bands356.reduce((n,[w])=>n+w,0),907);
  assert.equal(bands356[0][1],bands356.at(-1)[1]);
  const png=await sharp('public/assets/research/limis/lem-356-trial.png').raw().toBuffer();
  assert.ok(png.equals(Buffer.from(tile)));
  for(const id of [937,1232,933,4768,938,940,3042,356]){
    const found=textileEntries.filter(t=>t.museumObject.accession==='LEM AD '+id);
    assert.equal(found.length,1);
    assert.equal(limisDetails(found[0],String).includes('repeat356'),id===356);
  }
});
