import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ltOpRecords,ltSheet,opSheet,plateDir} from '../public/library/lt-op-sources.js';
import {proofId} from '../public/library/lt-op-proof.js';
import samples from '../public/library/lt-op-grid.json' with {type:'json'};
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {patternBrowser,patternTree} from '../public/library/pattern-tree.js';

test('两份原文和三份原页可反查，审核图不混入正式目录',()=>{
  const db={records:[]};
  includePrintBook(db);includePrintBook(db);
  for(const record of ltOpRecords){
    assert.equal(db.records.filter(r=>r.id===record.id).length,1);
    if(record.category==='图像')assert.ok(ltOpRecords.some(b=>b.id===record.source.record_id));
    const media=record.media[0],png=readFileSync('public'+media.path);
    assert.equal(png.readUInt32BE(16),media.width);
    assert.equal(png.readUInt32BE(20),media.height);
  }
  assert.equal(samples.length,7);
  const browser=patternBrowser({settReference:s=>s.record_id},()=>''),tree=patternTree([]);
  for(const [key,[x,y,w,h],units,marks,box] of samples){
    const id=proofId(key),html=browser.render(id,[]),sheet=Array.isArray(units)?ltSheet:opSheet;
    assert.ok(!tree.nodes.has(id));
    assert.ok(html.includes(sheet.id)&&html.includes(sheet.source.record_id));
    assert.ok(x>=0&&y>=0&&x+w<=sheet.media[0].width&&y+h<=sheet.media[0].height);
    const svg=readFileSync('public'+plateDir+key+'.svg','utf8');
    assert.doesNotMatch(svg,/<image|href=|<script/);
    if(Array.isArray(units)){
      assert.deepEqual(units,units.slice().reverse());
      for(const r of units)assert.equal(r,[...r].reverse().join(''));
      assert.equal(svg.match(/h1v1/g).length,units.join('').match(/1/g).length);
      assert.equal(html.match(/<rect /g)?.length||0,marks.length);
      assert.ok(box[0]+box[2]<w&&box[1]+box[3]<h);
    }else{
      assert.equal(svg.match(/<path /g).length,units*2+(key.endsWith('c')?-1:0));
      assert.ok(svg.includes('viewBox="'+[x,y,w,h].map(v=>v/4).join(' ')+'"'));
    }
  }
});
