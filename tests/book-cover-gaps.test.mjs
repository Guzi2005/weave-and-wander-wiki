import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {addTaquileRecords} from '../lib/taquile.mjs';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {bookCoverPath,applyBookCovers} from '../public/library/book-cover-edits.js';
import {isBookRecord,isPaper} from '../public/library/book-subjects.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {matchBooks} from '../public/library/book-match.js';
import fixture from './fixtures/library-data.mjs';

test('增补书目须有可读书影或本站题签，缺首页的论文保留题签与原有查阅级别',()=>{
  const db={records:[]};
  addTaquileRecords(db);
  includePrintBook(db);
  includePrintBook(db);
  for(const b of db.records.filter(isBookRecord)){
    const file=isPaper(b)?b.paper?.firstPage||bookCoverPath(b):bookCoverPath(b);
    if(!file&&isPaper(b))continue;
    assert.ok(file&&existsSync('public'+file),b.id+' 缺封面');
  }
  const issues=db.records.filter(r=>r.paper?.issueCover);
  assert.equal(issues.length,2);
  for(const issue of issues){
    assert.ok(!issue.paper.readable&&!issue.paper.firstPage);
    assert.ok(existsSync('public'+issue.paper.issueCover.path));
    const page=createAssetPreview({...fixture,records:[...fixture.records,issue]}).render('asset:'+issue.id);
    assert.ok(page.includes(issue.paper.issueCover.label));
    assert.doesNotMatch(page,/本站论文题签|阅读原文/);
  }
  const paper=db.records.find(r=>r.paper&&!r.paper.issueCover&&!r.paper.firstPage&&!r.paper.readable);
  const html=createAssetPreview({...fixture,records:[...fixture.records,paper]}).render('asset:'+paper.id);
  assert.match(html,/本站论文题签/);
  assert.doesNotMatch(html,/ap-paper-scan|阅读原文/);
  const book=db.records.find(r=>r.id==='WW-BIB-SHIKISAI-TAIKAN-3');
  assert.equal(book.media.length,2);
  for(let n=1;n<=6;n++){
    const volume=db.records.find(r=>r.id==='WW-BIB-SHIKISAI-TAIKAN-'+n);
    assert.equal(bookCoverPath(volume),'/library/book-covers/shikisai-'+n+'.svg');
    assert.match(volume.coverSource,/r1242123829$/);
    assert.ok(existsSync(new URL('../public'+bookCoverPath(volume),import.meta.url)));
  }
  assert.match(book.media[1].label,/全套装帧/);
  const path='/media/book-verified.webp';
  applyBookCovers([book],[{id:'book-cover:'+book.id,changes:JSON.stringify([[0,'cover',JSON.stringify({path,original:path})]])}]);
  assert.equal(bookCoverPath(book),path);
  assert.equal(book.media.length,2);
  assert.equal(book.coverNote,'');
});
test('原书影对应分册和版次，管理员上传仍优先',()=>{
  const db={records:[]};
  includePrintBook(db);
  includePrintBook(db);
  const find=key=>db.records.find(r=>r.id==='WW-BIB-'+key);
  const ids=['CZXYY-1988','HJK-XX-2002','HJK-YUE-2002','HJK-SHEN-2002','SYHFCXTA-2005',
    'ZGLDNW-1985','ZGYWTAJ-1996','DDNCF-1979','MONGOL-IX-2019','EVM-GUIDE','NW-1968','SVL-1909'];
  for(const key of ids){
    const book=find(key);
    assert.match(book.coverSource,/^https:\/\//,key);
    assert.equal(bookCoverPath(book),'/library/book-covers/'+key.toLowerCase()+'.jpg');
    assert.notEqual(book.coverNote,'本站题签');
  }
  for(const [id,view] of [['ZGWYTD-2014-3','tudian-3'],['FSZH-2011-2','fushi-2'],['FSZH-2011-4','fushi-4']]){
    assert.equal(bookCoverPath(find(id)),'/library/book-covers/'+view+'.svg');
    assert.match(find(id).coverSource,/^https:\/\/book\.kongfz\.com\//);
  }
  assert.equal(find('HJK-YUE-2002').source.author,'邵黎明');
  assert.equal(find('HJK-SHEN-2002').source.author,'张蕾');
  assert.match(find('MONGOL-IX-2019').notes,/第3版/);
  assert.equal(find('EVM-GUIDE').source.language,'et');
  const book=find('HJK-XX-2002'),path='/media/book-verified.webp';
  applyBookCovers([book],[{id:'book-cover:'+book.id,changes:JSON.stringify([[0,'cover',JSON.stringify({path,original:path})]])}]);
  includePrintBook(db);
  assert.equal(bookCoverPath(book),path);
});

test('同底色题签不产生封面误报，题名比对继续生效',()=>{
  const b={id:'A',titles:['甲'],authors:[],isbn:[],placeholder:true,covers:[{gray:[1,2],color:[0,1,2]}]};
  assert.equal(matchBooks([b],{...b,id:'B',titles:['乙']}).matches.length,0);
  assert.deepEqual(matchBooks([b],{...b,id:'B'}).matches[0].reasons,['书名相同']);
});
