import test from 'node:test';
import assert from 'node:assert/strict';
import {locatedPDF,pdfLocation} from '../public/library/book-pagination.js';
import {settSources,accessibleTartans} from '../public/library/tartan-sources.js';
import {plaids} from '../public/experience/plaid/hickman.js';

test('引用保留 PDF 实际页码及缩放，印刷页码不推断为文件序号',()=>{
  const url='https://example.org/book.pdf';
  assert.equal(locatedPDF({url,pages:'PDF 第 11 页'}),url+'#page=11');
  assert.equal(locatedPDF({url:url+'#page=2&zoom=100'},'11'),url+'#page=11&zoom=100');
  assert.equal(locatedPDF({url:url+'#page=12',pages:'PDF 第 11 页'}),url+'#page=12');
  assert.equal(locatedPDF({url,pages:'p11'}),'');
  assert.equal(locatedPDF({url,pages:'PDF 第 0 页'}),'');
  assert.equal(locatedPDF({url:'https://example.org/landing',page:5},'11'),'');
  assert.equal(locatedPDF({url},'2&zoom=0'),'');
});
test('格纹及织样引用的页码可传到书目再打开原文',()=>{
  const refs=accessibleTartans.flatMap(settSources).filter(r=>r.record_id);
  assert.ok(refs.length>10);
  for(const r of [...refs,...plaids]){
    const page=pdfLocation(r);
    assert.ok(page);
    assert.equal(locatedPDF({url:r.url.split('#')[0]},page),r.url);
  }
});
