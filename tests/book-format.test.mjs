import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atlasRecords} from '../public/atlas.js';
import {createAssetItems,createAssetPreview} from '../public/library/asset-preview.js';
import {isBookRecord,bookSubjects} from '../public/library/book-subjects.js';
import {isBookRecord as isShelfBook} from '../public/library/image-library.js';
import fixture from './fixtures/library-data.mjs';

test('珠饰及漆器书目只上架一次，古珠之美的两版共用条目',async()=>{
  const {includePrintBook}=await import('../public/library/uyghur-print-book.js');
  const data={...fixture,records:[...fixture.records]};
  includePrintBook(data);
  includePrintBook(data);
  const preview=createAssetPreview(data);
  for(const [title,isbn] of [['广州出土汉代珠饰研究','9787030638731'],['古珠之美','9787547748091'],['汉代漆器图案集','9787501013906']]){
    const books=data.records.filter(r=>r.title===title);
    assert.equal(books.length,1);
    const [book]=books;
    assert.ok(isShelfBook(book));
    const html=preview.render('asset:'+book.id);
    assert.ok(html.includes(isbn)&&html.includes(book.media[0].path),title);
    assert.ok(readFileSync(new URL('../public'+book.media[0].path,import.meta.url)).length);
    if(title==='古珠之美')assert.ok(html.includes('9787549593347'));
  }
});

test('seed includes the new books and their format assignments for fresh deployments',()=>{
  const seed=JSON.parse(readFileSync(new URL('../seed/records.json',import.meta.url),'utf8'));
  const added=seed.records.filter(record=>record.id.startsWith('WW-BIB-')&&record.id!=='WW-BIB-HQS-2021');
  assert.equal(added.length,12);
  assert.ok(added.every(record=>record.category==='其他'));
  assert.equal(Object.keys(seed.library.records).filter(id=>id.startsWith('WW-BIB-')).length,13);
  assert.ok(added.every(record=>seed.library.records[record.id]?.tagIds?.[0]?.startsWith('book-format-')));
});

test('first selected book format controls the displayed primary classification',()=>{
  const trees=[
    {id:'tree-book-format',dimension:'group',label:'图书形式'},
    {id:'book-format-craft',dimension:'book-format',label:'工艺教程',parentId:'tree-book-format'},
    {id:'book-format-illustrated',dimension:'book-format',label:'图鉴画册',parentId:'tree-book-format'}
  ];
  const record={id:'WW-BIB-TEST',title:'服饰工艺图解',category:'其他',media:[]};
  const [book]=atlasRecords({data:{records:[record]},state:{trees,records:{[record.id]:{tagIds:['book-format-craft','book-format-illustrated']}}}});
  assert.equal(book.bookFormat,'工艺教程');
  assert.deepEqual(book._bookFormatIds,['book-format-craft','book-format-illustrated']);
  assert.equal(book.category,'其他');
});

test('book formats resolve from the built-in vocabulary before user tree edits exist',()=>{
  const record={id:'WW-BIB-TEST',title:'民族服饰图册',category:'其他',media:[]};
  const [book]=atlasRecords({data:{records:[record]},state:{records:{[record.id]:{tagIds:['book-format-illustrated']}}}});
  assert.equal(book.bookFormat,'图鉴画册');
});

test('tagged book details render cover, contents, catalog fields, and introduction',()=>{
  const record={id:'WW-BIB-TEST',title:'服饰工艺图解',category:'其他',_bookFormatIds:['book-format-illustrated'],source:{author:'某作者'},notes:'出版社：某出版社\n出版年：2024\nISBN：9780000000000\n简介：以服饰形制为主题。\n目录：第一章 起源\n目录：第二章 形制',media:[{role:"source",path:"/library/book-covers/apsl-series.webp"}]};
  const preview=createAssetPreview({...fixture,records:[...fixture.records,record]});
  const html=preview.render('asset:'+record.id);
  const cover=html.indexOf('ap-detail-media');
  const contents=html.indexOf('<summary>目录</summary>');
  const catalog=html.indexOf('<dl class="ich-facts">');
  assert.doesNotMatch(html,/<h2>著录项<\/h2>/);
  const introduction=html.indexOf('<h2>内容简介</h2>');
  assert.ok(cover>=0&&catalog>cover&&contents>catalog&&introduction>contents);
  assert.match(html,/第一章 起源/);
  assert.match(html,/ISBN/);
  assert.match(html,/某作者/);
  assert.match(html,/以服饰形制为主题/);
  assert.equal(createAssetItems({...fixture,records:[...fixture.records,record]}).find(item=>item.id===record.id)?.kind,'books');
});

test('source books own their plates and text-only plates retain the citation and region',()=>{
  const book={id:'BOOK',title:'测试图谱',_bookFormatIds:['book-format-illustrated']};
  const source={record_id:'BOOK',pages:'9',regionHref:'#/ethnic/test',regionLabel:'测试地区'};
  const plate={id:'PLATE',title:'图注',source,media:[],observations:['来源图说']};
  const preview=createAssetPreview({...fixture,records:[book,plate]});
  assert.match(preview.render('asset:BOOK'),/href="#\/asset\/PLATE"/);
  const detail=preview.render('asset:PLATE');
  assert.match(detail,/<template data-source-book><a class="rm-toc-book" href="#\/asset\/BOOK"><small>p9<\/small><span>《测试图谱》<\/span>/);
  assert.equal(detail.match(/测试图谱/g)?.length,1);
  assert.match(detail,/<a href="#\/ethnic\/test">测试地区<\/a>/);
  assert.match(detail,/来源图说/);
  assert.doesNotMatch(detail,/data-expand-media/);
});

test('旧书号和现书号指向同一待验收目录，清理的简介不会被旧备注补回',()=>{
  const record={id:'WW-BIB-ZOT-9Z86FQAV',title:'世界民族服饰图典：欧洲卷',_bookFormatIds:['book-format-illustrated'],notes:'简介：图版呈现欧洲民族服饰。',media:[]};
  const preview=createAssetPreview({...fixture,records:[record]});
  const html=preview.render('asset:WW-BIB-SJMZFS-OZ-2006');
  assert.equal(html,preview.render('asset:'+record.id));
  assert.equal(html,preview.render('asset:WW-BIB-9Z86FQAV'));
  assert.match(html,/data-ai-section="WW-BIB-SJMZFS-OZ-2006:contents"/);
  assert.match(html,/<h2>序言摘录<\/h2>/);
  assert.doesNotMatch(html,/<h2>内容简介<\/h2>|PDF 第 \d+ 页/);
  record.notes='简介：管理员后来录入的简介。';
  assert.match(preview.render('asset:'+record.id),/管理员后来录入的简介/);
});

test('图书录入新增的书未标图书形式也入书目，上架并计入检索卡总数',()=>{
  // /api/admin/books 写入的记录只有服饰文献合集与 WW-BIB- 编号，没有任何标签。
  const entered={id:'WW-BIB-NEW-2026',title:'新录入的服饰图册',category:'其他',collection_id:'costume_books',status:'待整理',
    media:[{path:'/library/book-covers/new.webp',role:'source'}],notes:'出版社：某出版社\n出版年：2026'};
  assert.equal(isBookRecord(entered),true);
  assert.equal(isShelfBook(entered),true,'详情页与书架须用同一口径认书');
  assert.equal(isBookRecord({...entered,id:'WW-4DC-LT-SKIRT',collection_id:'ukrainian_photo_001'}),false);
  assert.equal(isBookRecord(null),false);
  const data={...fixture,records:[...fixture.records,entered]};
  const rows=createAssetItems(data).filter(row=>row.id===entered.id||row.id==='images-'+entered.id);
  assert.deepEqual(rows.map(row=>row.kind),['books'],'录入的书按图书打开，不再当作参考影像');
  const html=createAssetPreview(data).render('asset:'+entered.id);
  assert.match(html,/\/library\/book-covers\/new\.webp/);
  assert.match(html,/<dl class="ich-facts">/);
  // 研究资料页的书架与检索卡按同一口径取书，「检得 N 册」即书目当前总数。
  const research=readFileSync(new URL('../public/research.js',import.meta.url),'utf8');
  assert.match(research,/const books=records\.filter\(isBookRecord\)/);
});

test('系列书目采用学会题图，在著录和侧栏分别引用机构，缺图时省略预览',async()=>{
  const {includeMapBooks}=await import('../public/library/map-sources.js');
  const data={...fixture,records:[...fixture.records]};
  includeMapBooks(data);
  const preview=createAssetPreview(data);
  const html=preview.render('asset:WW-BIB-PL-APSL');
  assert.match(html,/apsl-series.webp/);
  assert.equal(html.match(/ptl-logo.png/g)?.length,2);
  assert.match(html,/data-source-site/);
  assert.match(preview.render('asset:WW-BIB-BY-BNA-1981'),/by-bna-1981.webp/);
  const books=data.records.filter(r=>r.mapCatalog);
  for(const book of books){
    const path=book.media[0]?.path;
    assert.match(path,/^\/library\/book-covers\//);
    assert.equal(readFileSync(new URL('../public'+path,import.meta.url)).toString('ascii',8,12),'WEBP');
  }
  for(const id of ['WW-BIB-JP-MINZOKU-1982','WW-BIB-BY-SUTD-2026']){
    assert.match(preview.render('asset:'+id),/本站书衣/);
  }
  const unillustrated=books.find(r=>r.id==='WW-BIB-BY-BNA-1981');
  unillustrated.media=[];
  const missing=createAssetPreview(data).render('asset:'+unillustrated.id);
  assert.doesNotMatch(missing,/资料文件|ap-detail-media/);
  assert.match(missing,/ap-book-catalog/);
});

test('管理员修整的封面在资料库刷新后保留，不沿用临时书衣标注',async()=>{
  const {createLibraryStore}=await import('../public/library/library-store.js');
  const {LIBRARY_TAGS}=await import('../public/library/tag-vocabulary.js');
  const id='WW-BIB-JP-MINZOKU-1982',saved={path:'/media/adjusted.webp',original:'/media/full.webp'};
  const coverRows=[{id:'book-cover:'+id,changes:JSON.stringify([[0,'cover',JSON.stringify(saved)]])}];
  const store=createLibraryStore({records:[],assets:{}},{tags:LIBRARY_TAGS,coverRows,
    readFiles:async()=>[],storage:{getItem(){return null;}},eventTarget:new EventTarget()});
  try{
    await store.ready();
    store.changed();
    const record=store.data.records.find(r=>r.id===id);
    assert.equal(record.media[0].path,saved.path);
    assert.equal(record.thumbnail,saved.path);
    const {recordCard}=await import('../public/library/region-entry-cards.js');
    assert.equal(recordCard(record).cover,saved.path);
    assert.equal(record._previewCover,saved.path);
    assert.equal(record.coverNote,'');
    assert.equal(record.media.length,1);
  }finally{store.cleanup();}
});

test('阿什利绳结大全按修订本著录并保留图版、目录和第 101 页出处',async()=>{
  const {includePrintBook}=await import('../public/library/uyghur-print-book.js');
  const data={...fixture,records:[...fixture.records]};
  includePrintBook(data);includePrintBook(data);
  const rows=data.records.filter(r=>r.id==='WW-BIB-GB-ABOK-1993');
  assert.equal(rows.length,1);
  assert.ok(isShelfBook(rows[0]));
  const html=createAssetPreview(data).render('asset:'+rows[0].id);
  for(const token of ['1993','0-571-09659-X','ashley-1993.webp','ashley-toc-634.webp','ashley-toc-635.webp','Ashley_Book_Knots.pdf#page=101','单股纽扣结','装饰结','data-ai-section="WW-BIB-GB-ABOK-1993:intro"'])assert.ok(html.includes(token),token);
});

test('布里亚特民族服装保留俄文原名、原书目录及民族和支系关联',async()=>{
  const {includePrintBook}=await import('../public/library/uyghur-print-book.js');
  const data={...fixture,records:[...fixture.records]};
  includePrintBook(data);
  const id='WW-BIB-SU-BNK-1987';
  assert.ok(isShelfBook(data.records.find(r=>r.id===id)));
  assert.deepEqual(bookSubjects(data.records.find(r=>r.id===id)).map(s=>s.href),['#/ethnic/ethnic-02','#/ethnic/ethnic-buryat']);
  const html=createAssetPreview(data).render('asset:'+id);
  for(const token of ['Бурятский народный костюм','1987','buryat-1987-001.webp','buryat-1987-168.webp','男子服装、头饰与佩饰'])assert.ok(html.includes(token),token);
});

test('引用缩略图优先采用校正书衣，保留原图与扉页',async()=>{
  const {applyBookCovers,bookCoverPath}=await import('../public/library/book-cover-edits.js');
  const {recordCard}=await import('../public/library/region-entry-cards.js');
  const name='book-20000-years-of-fashion.webp';
  const record={id:'WW-BIB-TEST',title:'测试',media:[{path:'/assets/'+name},{path:'/assets/page.webp'}]};
  applyBookCovers([record],[]);
  assert.equal(recordCard(record).cover,'/library/book-covers/'+name);
  assert.equal(record.thumbnail,bookCoverPath(record));
  assert.equal(record.media[0].path,'/assets/'+name);
  const value={original:'/media/base.webp',cutout:'/media/mask.webp',path:'/media/result.webp'};
  applyBookCovers([record],[{id:'book-cover:'+record.id,changes:JSON.stringify([[0,'cover',JSON.stringify(value)]])}]);
  assert.equal(recordCard(record).cover,value.path);
  assert.equal(bookCoverPath(record),value.path);
  assert.equal(record.media[1].path,'/assets/page.webp');
});
