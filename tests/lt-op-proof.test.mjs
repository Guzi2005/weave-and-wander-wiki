import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ltOpRecords,ltSheet,opSheet,op08Sheet,op08Layout,plateDir} from '../public/library/lt-op-sources.js';
import {proofId} from '../public/library/lt-op-proof.js';
import samples from '../public/library/lt-op-grid.json' with {type:'json'};
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {patternBrowser,patternTree} from '../public/library/pattern-tree.js';

test('两份原文和五份原页可反查，审核图不混入正式目录',()=>{
  const db={records:[]};
  includePrintBook(db);includePrintBook(db);
  for(const record of ltOpRecords){
    assert.equal(db.records.filter(r=>r.id===record.id).length,1);
    if(record.category==='图像')assert.ok(ltOpRecords.some(b=>b.id===record.source.record_id));
    const media=record.media[0],png=readFileSync('public'+media.path);
    assert.equal(png.readUInt32BE(16),media.width);
    assert.equal(png.readUInt32BE(20),media.height);
  }
  assert.equal(samples.length,14);
  const browser=patternBrowser({settReference:s=>s.record_id},()=>''),tree=patternTree([]);
  for(const [key,[x,y,w,h],units,marks,box] of samples){
    const id=proofId(key),html=browser.render(id,[]),sheet=key.startsWith('lt')?ltSheet:key.startsWith('op-08-')?op08Sheet:opSheet;
    assert.ok(!tree.nodes.has(id));
    assert.ok(html.includes(sheet.id)&&html.includes(sheet.source.record_id));
    assert.ok(x>=0&&y>=0&&x+w<=sheet.media[0].width&&y+h<=sheet.media[0].height);
    const svg=readFileSync('public'+plateDir+key+'.svg','utf8');
    assert.doesNotMatch(svg,/<image|href=|<script/);
    assert.ok(!html.includes('PDF 第'));
    const node=[...tree.nodes.values()].find(n=>n.plateKey===key);
    const approved=['lt-10-17','lt-10-19','lt-10-25','op-06-a','op-06-b','op-06-c','op-06-d'].includes(key);
    assert.equal(Boolean(node),approved,key);
    assert.equal(html.includes(proofId('op-08-a')),!approved);
    assert.equal(html.match(/class="lop-thumb"/g).length,7);
    if(sheet===op08Sheet)assert.ok(html.includes(op08Layout.id)&&!html.includes(opSheet.id));
    if(node){
      const detail=browser.render(node.id,[]);
      assert.ok(detail.includes('preset='+key)&&detail.includes(sheet.id));
      assert.ok(!detail.includes('叠合审核'));
    }
    if(units.lines){
      assert.equal(units.lines.filter(line=>line.endsWith('Z')).length,{'lt-10-25':3,'lt-10-07':1,'lt-10-24':5,'lt-10-32':0}[key]);
      assert.ok(svg.includes('fill="none"')&&svg.includes(units.lines.join(' ')));
      assert.ok(svg.includes('stroke-width="'+units.stroke+'"'));
    }else if(Array.isArray(units)){
      assert.deepEqual(units,units.slice().reverse());
      for(const r of units)assert.equal(r,[...r].reverse().join(''));
      assert.equal(svg.match(/h1v1/g).length,units.join('').match(/1/g).length);
      assert.equal(html.match(/<rect /g)?.length||0,marks.length);
      assert.ok(box[0]+box[2]<w&&box[1]+box[3]<h);
    }else{
      assert.equal(svg.match(/<path /g).length,({'op-08-a':7,'op-08-b':14,'op-08-c':10,'op-08-d':4}[key]??units*2+(key.endsWith('c')?-1:0)));
      assert.ok(svg.includes('viewBox="'+[x,y,w,h].map(v=>v/4).join(' ')+'"'));
    }
  }
});
