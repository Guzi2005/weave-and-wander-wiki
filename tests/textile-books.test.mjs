import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import {deriveLibrary} from '../public/library/library-store.js';
import titles from '../public/library/research/textile-books.json' with {type:'json'};

test('分册可按套书 ISBN 检索，古色之美沿用原编号与封面',()=>{
  const old={id:'WW-BIB-GSZM',title:'古色之美',source:{author:''},media:[{path:'/kept.webp'}]};
  const db={records:[old]};
  includePrintBook(db);
  includePrintBook(db);
  assert.equal(old.source.author,'青简');
  assert.equal(old.media[0].path,'/kept.webp');
  for(const term of ['青出于蓝','蓝色缤纷','日本传统色美学配色事典']){
    assert.equal(db.records.filter(r=>bookIndexMatches(bookIndexEntry(r),{term})).length,1);
  }
  for(const row of titles){
    const matches=db.records.filter(b=>b.id===row.id);
    assert.equal(matches.length,1);
    if(matches[0]!==old)assert.ok(existsSync(new URL('../public'+matches[0].media[0].path,import.meta.url)),row.title);
  }
  for(const [isbn,count] of [['9787302253280',4],['9787507741353',2]]){
    assert.equal(db.records.filter(r=>bookIndexMatches(bookIndexEntry(r),{isbn})).length,count);
  }
});

test('图书形式和主题词独立，题名或简介提到颜色不构成色彩主题',()=>{
  const db={records:[{id:'WW-BIB-EXAMPLE',title:'染色工艺',notes:'简介：色彩',tagIds:['book-format-textbook']}]};
  includePrintBook(db);
  const {records,nodes}=deriveLibrary(db,LIBRARY_TAGS,(_,fallback)=>fallback);
  assert.equal(nodes.filter(t=>t.label==='教科书').length,1);
  assert.equal(nodes.find(t=>t.label==='色彩').dimension,'book-subject');
  const matches=subject=>records.filter(r=>bookIndexMatches(bookIndexEntry(r),{subject})).map(r=>r.title);
  assert.deepEqual(matches('教科书').sort(),['染色工艺','明清近代服饰史'].sort());
  assert.deepEqual(matches('色彩').sort(),['古色之美','中国色彩简史','日本傳統色美學配色事典【圖解案例版】','中国颜色名称','了不起的中国传统色','中华五色','日本传统色','旧时色','东方美学口袋书：中国颜色','中国颜色'].sort());
});

test('英文书和待核旧书保留原语种、注译者及分册信息',()=>{
  const db={records:[]};
  includePrintBook(db);
  const find=title=>db.records.find(b=>b.title.startsWith(title));
  assert.equal(find('Everyday Folk').source.language,'en');
  assert.match(find('髹饰录').notes,/注译：北京国之学/);
  assert.match(find('中国纹样全集').notes,/全套共用/);
  assert.equal(find('蝴蝶图案资料').status,'待整理');
  assert.doesNotMatch(find('蝴蝶图案资料').notes,/出版年：/);
  assert.notEqual(find('蝴蝶图案资料').id,find('蝴蝶图案').id);
});
