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
  assert.deepEqual(matches('教科书').sort(),['染色工艺','明清近代服饰史','织物组织与设计','织物组织分析与设计'].sort());
  assert.deepEqual(records.filter(r=>bookIndexMatches(bookIndexEntry(r),{subject:'色彩',paper:false})).map(r=>r.title).sort(),['古色之美','中国色彩简史','日本傳統色美學配色事典【圖解案例版】','中国颜色名称','了不起的中国传统色','中华五色','日本传统色','旧时色','东方美学口袋书：中国颜色','中国颜色',
    ...[1,2,3,4,5,6].map(i=>'配色总鉴 · 第 '+i+' 帖'),'配色总鉴概说及其应用',
    ...['古代之色','平安时代之色（一）','平安时代之色（二）','平安时代之色（三）','江户之色','解说书'].map(title=>'日本色彩大鉴 · '+title)].sort());
});

test('英文书和待核旧书保留原语种、注译者及分册信息',()=>{
  const db={records:[]};
  includePrintBook(db);
  const find=title=>db.records.find(b=>b.title.startsWith(title));
  assert.equal(find('Everyday Folk').source.language,'en');
  assert.match(find('髹饰录').notes,/注译：北京国之学/);
  assert.match(find('中国纹样全集').notes,/全套共用/);
  assert.equal(find('蝴蝶图案资料').source.year,'1984');
  assert.match(find('蝴蝶图案资料').notes,/出版年：1984/);
  for(const row of titles.filter(b=>!b.year)){
    const pending=db.records.find(b=>b.id===row.id);
    assert.equal(pending.status,'待整理');
    assert.doesNotMatch(pending.notes,/出版年：/);
  }
  assert.notEqual(find('蝴蝶图案资料').id,find('蝴蝶图案').id);
});

test('英文新增书目以 ISBN 命中，区分单册封面、套书书影与题签',()=>{
  const db={records:[]};
  includePrintBook(db);
  for(const [isbn,author] of [['9780884210764','Millie Hines'],['9781612619187','Suzanne Henley']]){
    const matches=db.records.filter(b=>bookIndexMatches(bookIndexEntry(b),{isbn}));
    assert.equal(matches.length,1);
    assert.equal(matches[0].source.author,author);
    assert.equal(matches[0].source.language,'en');
    assert.match(matches[0].coverSource,/^https:\/\//);
    assert.equal(matches[0].coverNote,undefined);
  }
  for(const row of titles){
    const book=db.records.find(b=>b.id===row.id);
    if(row.setCover)assert.equal(book.coverNote,'套书书影');
    if(row.coverSource)assert.notEqual(book.coverNote,'本站题签');
  }
});

test('西南少数民族图案集以彩色封面为首图，扉页保留原图与出处',()=>{
  const db={records:[]};
  includePrintBook(db);
  const book=db.records.find(r=>r.id==='WW-BIB-XNSSMZTAJ-1954');
  assert.deepEqual(book.media.map(m=>m.path.split('/').pop()),[
    'WW-BIB-XNSSMZTAJ-1954-cover.jpg','WW-BIB-XNSSMZTAJ-1954.webp'
  ]);
  assert.equal(book.media[1].role,'title-page');
  assert.match(book.media[1].originalUrl,/kfzimg\.com/);
  for(const page of book.media)assert.ok(existsSync(new URL('../public'+page.path,import.meta.url)));
  const matches=db.records.filter(r=>bookIndexMatches(bookIndexEntry(r),{term:'世界装饰纹样图典'}));
  assert.deepEqual(matches.map(r=>r.id),['WW-BIB-SJZSWYTD-2021']);
});

test('人偶主题收录原刊、纸娃娃选本和珍妮两卷，排除普通服饰史',()=>{
  const db={records:[]};
  includePrintBook(db);
  const dolls=db.records.filter(r=>bookIndexMatches(bookIndexEntry(r),{subject:'人偶'}));
  assert.equal(dolls.filter(b=>b.journal?.key==='KNK').length,106);
  assert.equal(dolls.filter(b=>b.journal?.key!=='KNK').length,95);
  for(const id of ['LHJ-19101215','LHJ-19110315','PR-191303','PR-192807','LLPD-1981','MLLPD-1981'])
    assert.ok(dolls.some(b=>b.id==='WW-BIB-'+id),id);
  assert.deepEqual(dolls.filter(b=>b.title.includes('Dolly Dingle')).map(b=>b.id).sort(),
    ['WW-BIB-AODDPD-1985','WW-BIB-DDCS-1984','WW-BIB-DDPC-1985','WW-BIB-DDPD-1978','WW-BIB-FDDS-1985','WW-BIB-LDDPD-1985','WW-BIB-MDDPD-1979']);
  assert.deepEqual(dolls.filter(b=>b.source.language==='ja').map(b=>b.id).sort(),['WW-BIB-JENNY-03-1997','WW-BIB-JENNY-13-2002','WW-BIB-OTA-BONNET-2023']);
  assert.ok(!dolls.some(b=>b.title==='Costumes and Styles'));
});

test('外国花边纹样集按版权页记编绘、统一书号和初印日期',()=>{
  const db={records:[]};
  includePrintBook(db);
  includePrintBook(db);
  const books=db.records.filter(b=>b.title==='外国花边纹样集');
  assert.equal(books.length,1);
  const [b]=books;
  assert.match(b.notes,/编绘：倪连元；薛萍/);
  assert.match(b.notes,/统一书号：8028·1932/);
  assert.match(b.notes,/1984-03 第1次印刷/);
  assert.doesNotMatch(b.notes,/ISBN/);
  assert.match(b.catalogUrl,/23447$/);
  assert.ok(bookIndexMatches(bookIndexEntry(b),{term:'薛萍'}));
});
