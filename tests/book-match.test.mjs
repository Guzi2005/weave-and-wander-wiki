import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {bookSeries,matchBooks,coverSignature,coverSimilarity} from '../public/library/book-match.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {materialSections} from '../public/library/navigation-sections.js';
import fixture from './fixtures/library-data.mjs';

const record={id:'WW-BIB-A',titles:['再见传统·贰','传统工艺美术图典'],authors:['吕胜中'],
  series:'再见传统',volume:'2',isbn:['9787108017390'],covers:[]};

test('同系列共用书号时区分册次，兼容大写、数字及异体字',()=>{
  const run=(title,extra)=>matchBooks([record],{titles:[title],...bookSeries(title),...extra});
  assert.equal(run('再见传统（２）').matches.length,1);
  assert.equal(run('再见传统·貳').matches.length,1);
  const other=run('再见传统·叁',{isbn:'7108017393'});
  assert.equal(other.matches.length,0);
  assert.equal(other.related[0].id,record.id);
  assert.equal(run('再见传统').related.length,1);
  assert.equal(run('传统工艺美术图鉴').matches.length,0);
  assert.equal(run('传统工艺美术图鉴',{authors:['吕胜中']}).matches.length,1);
  assert.equal(run('传统工艺美术图鉴',{authors:['吕胜中'],isbn:'9787108020826'}).matches.length,0);
  assert.deepEqual(bookSeries('再见传统（第十二卷）'),{series:'再见传统',volume:'12'});
});

test('无细节的单色封面不报告相似，相同色块不同空间布局不误报',()=>{
  const flat=coverSignature(new Uint8Array(768).fill(240));
  assert.equal(coverSimilarity(flat,flat),0);
  const stripe=fn=>coverSignature(Array.from({length:768},(_,i)=>fn(Math.floor(i/3))?30:120));
  const a=stripe(i=>i%16>7),b=stripe(i=>i>127);
  assert.equal(coverSimilarity(a,b),0);
  assert.ok(coverSimilarity(a,a)>.999);
});

test('再见传统合印目录按册归属，四册互联，书号和题名归一检索',()=>{
  const db={...fixture,records:[]};
  includePrintBook(db);
  includePrintBook(db);
  const books=db.records.filter(b=>b.title.startsWith('再见传统'));
  assert.equal(books.length,4);
  const preview=createAssetPreview(db);
  for(const book of books){
    const html=preview.render('asset:'+book.id);
    assert.match(html,/已收录 4 册/);
    for(const other of books)if(other!==book)assert.ok(html.includes('#/asset/'+other.id));
    for(const key of ['catalog','intro'])assert.ok(html.includes('data-ai-section="'+book.id+':'+key+'"'));
    assert.equal(html.includes('关于广西的娃崽背带'),book.title.endsWith('贰'));
    assert.ok(existsSync(new URL('../public'+book.media[0].path,import.meta.url)));
  }
  assert.ok(bookIndexMatches(bookIndexEntry(books[0]),{term:'再见传统 壹',isbn:'9787108015648',decade:'2000'}));
  assert.ok(bookIndexMatches(bookIndexEntry(books[1]),{isbn:'7-108-01739-3'}));
  assert.ok(!bookIndexMatches(bookIndexEntry(books[1]),{isbn:'9787108015648'}));
});

test('民族色保留光谱入口，专题图书和论文各一排，排除泛色彩书和正文偶然提及',()=>{
  const db={...fixture,records:[
    {id:'WW-BIB-GENERAL',title:'普通色彩课',tagIds:['book-subject-color']},
    {id:'WW-BIB-OTHER',title:'其他',notes:'简介：民族色'},
    {id:'WW-BIB-ZGSSMZ-TAPS',title:'中国少数民族图案与配色'}
  ]};
  includePrintBook(db);
  const html=createAssetPreview(db).render('assets','colors');
  assert.equal(materialSections.find(s=>s.key==='colors').label,'民族色');
  assert.match(html,/#\/asset\/color-spectrum/);
  assert.equal(html.match(/class="ap-shelf-group"/g).length,2);
  const [first,second]=html.split('data-shelf-id="papers"');
  assert.match(first,/ZGSSMZ-TAPS/);
  assert.doesNotMatch(first,/ap-paper/);
  assert.equal(second.match(/class="ap-book ap-paper"/g).length,4);
  assert.match(second,/WW-BIB-IMAZU-1976/);
  assert.doesNotMatch(html,/WW-BIB-WADA-SOKAN/);
  assert.doesNotMatch(html,/WW-BIB-(GENERAL|OTHER)/);
  for(const record of db.records.filter(r=>r.dc?.subject.includes('民族色'))){
    assert.ok(existsSync(new URL('../public'+record.paper.firstPage,import.meta.url)));
    assert.ok(bookIndexMatches(bookIndexEntry(record),{subject:'民族色 论文',readable:true}));
  }
});
