import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ltThumb,bookId,types,pdf,tableXIX} from '../public/library/lt-xix.js';
import {ltOpRecords,regionalTypes} from '../public/library/lt-op-sources.js';
import {patternBrowser} from '../public/library/pattern-tree.js';
import {tumenasNotes,tumenasReference} from '../public/library/tumenas-notes.js';

test('挑织带专著的脚注定位唯一的文末书目，保留印页与扫描页对应关系',()=>{
  assert.equal(tumenasNotes('WW-BIB-LT-TUMENAS-2003'),'');
  const html=tumenasNotes(bookId);
  assert.ok(html.includes(`data-ai-section="${bookId}:reading-notes"`));
  assert.ok(html.includes('href="#/asset/WW-PAT-LT-10"'));
  for(const [,path] of html.matchAll(/<img src="([^"]+)"/g))assert.ok(existsSync('public'+path));
  const paragraphs=[...html.matchAll(/<p>(.*?)<\/p>/g)];
  assert.ok(paragraphs.length>=10);
  const body=html;
  const footer=tumenasReference(ltOpRecords.find(r=>r.id===bookId));
  assert.ok(footer.includes('id="lt-note-book"'));
  assert.ok(footer.includes('data-lt-scan href="'+pdf+'"'));
  assert.ok(footer.includes('data-lt-return'));
  assert.doesNotMatch(body,/<sup>[^<]*<a [^>]*target="_blank"/);
  for(const [,text] of paragraphs)assert.match(text,/href="#lt-note-book"/);
  const refs=[...body.matchAll(/<sup><a href="#lt-note-book" id="([^"]+)" data-lt-note="book" data-lt-pages="([^"]+)" data-lt-pdf="(\d+)"[^>]*>〔([^〕]+)〕/g)];
  assert.equal(refs.length,body.match(/<sup>/g).length);
  assert.equal(new Set(refs.map(m=>m[1])).size,refs.length);
  for(const [,id,label,file,print] of refs){
    assert.equal(label,print,id);
    assert.equal(Number(file)+1,Number(print.split('–')[0]),id);
  }
  assert.ok(refs.some(m=>m[2]==='203'&&m[3]==='202'));
  assert.equal(tumenasNotes(bookId),html);
});

test('表 XIX 分页、缺值与原书定位',()=>{
  assert.equal(types.length,37);
  assert.deepEqual([81,82,83].map(n=>types.filter(t=>t.page===n).length),[13,12,12]);
  for(const [i,t] of types.entries()){
    assert.equal(t.no,i+1);
    assert.equal(t.values.length,5);
    if(t.folk)assert.equal(t.folkZh.length,t.folk.split(', ').length);
    assert.ok(t.values.every(v=>v===null||v==='—'||v>0&&v<=16));
  }
  assert.deepEqual(types[32].values,[1.25,3,5,null,16]);
  assert.deepEqual(types[33].values,[1,3,4,3,5.2]);
  const b=ltOpRecords.find(b=>b.id===bookId);
  assert.ok(b.readingLinks.some(([,url])=>url===pdf+'#page=81'));
  assert.match(b.notes,/9986-23-102-7/);
  assert.ok(tableXIX().includes('data-ai-section="WW-PAT-LT-10:regional-xix"'));
  const html=patternBrowser({settReference:s=>s.record_id},()=> '').render('WW-PAT-LT-10',[]);
  assert.ok(html.includes(bookId)&&html.includes('WW-BIB-LT-TUMENAS-2003'));
});

test('表 XIX 图例、文末脚注与风格图版逐一对应',()=>{
  const html=tableXIX();
  assert.doesNotMatch(html,/<details|<select|type="search"/);
  assert.match(html,/class="lt-atlas"/);
  const notes=[...html.matchAll(/data-lt-note="(\d+)"/g)];
  assert.ok(notes.length>=10);
  for(const [,n] of notes)assert.ok(html.includes('id="lt-note-'+n+'"'));
  for(const {no} of types)assert.ok(existsSync('public/assets/patterns/lt-op/xix-'+no+'.webp'));
  for(let i=10;i<=18;i++)assert.ok(html.includes('lt-style-'+i+'.webp'));
});

test('挑织带管理入口跟在已收录卡片后，样式不会影响章节标记',()=>{
  const html=patternBrowser({canEditTags:true},p=>'<i>'+p.id+'</i>').render('WW-PAT-LT-10',[]);
  assert.ok(html.includes('href="#/asset/WW-PAT-LT-10-25"'));
  assert.ok(html.indexOf('data-create-folder')>html.indexOf('href="#/asset/WW-PAT-LT-10-25"'));
  assert.doesNotMatch(html,/class="ap-pattern-directories"/);
  assert.ok(html.includes('Lietuvių rinktinės juostos'));
});

test('专著章次、异名与跨版表号分别核验',async()=>{
  const {bandNote,names}=await import('../public/library/tumenas-motifs.js');
  const html=tumenasNotes(bookId);
  assert.equal((html.match(/class="tm-motif"/g)||[]).length,9);
  assert.match(html,/491 条[\s\S]+444 条/);
  assert.match(html,/231 组[\s\S]+99 种[\s\S]+116 种/);
  const keys=[...html.matchAll(/data-ai-section="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(keys).size,keys.length);
  assert.doesNotMatch(html,/undefined|\[object Object\]/);
  assert.equal(names(types[23]),'');
  assert.match(bandNote('lt-10-25','test'),/第 24 类/);
  assert.equal(bandNote('op-10-25','test'),'');
  assert.ok(ltOpRecords.find(r=>r.id===bookId).readingSources.some(s=>s.record_id==='WW-BIB-LT-TUMENAS-2003'&&s.url.endsWith('#page=9')));
});

test('五地表 37 类各有配对的折线和方格缩略图',()=>{
  assert.equal(Object.keys(regionalTypes).length,37);
  for(const {no,zh} of types){
    const number=Object.keys(regionalTypes).find(n=>regionalTypes[n]===no);
    const html=ltThumb('lt-10-'+number,zh);
    assert.match(html,/class="lt-line".*class="lt-grid"/);
    const urls=[...html.matchAll(/src="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(urls).size,2);
    for(const url of urls)assert.ok(existsSync('public'+url));
  }
});
