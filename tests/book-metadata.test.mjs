import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bookMetadata,bookReadingNote,isPublicBookNote} from '../public/library/book-metadata.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {bookSubjects} from '../public/library/book-subjects.js';
import {includeMapBooks} from '../public/library/map-sources.js';
import fixture from './fixtures/library-data.mjs';

test('著者按原顺序合并，译者与主编独立，出版项排在附注之前',()=>{
  const record={notes:'内部备注：待校\n语种：中文\n页数：120\n出版年：2016\n出版社：某出版社\n版次：第2版\n出版地：上海'};
  const entry={contributors:[{role:'主编',name:'周一'},{role:'著',name:'李三'},{role:'作者',name:'黄二'},{role:'著者',name:'李三'}],
    facts:[['翻译','王七、钱八'],['电子文件','128 页','PDF'],['出版日期','2016-04-01']]};
  const {main,extra}=bookMetadata(record,entry);
  assert.deepEqual(main,[['著者',['李三','黄二']],['主编',['周一']],['译者',['王七','钱八']],['版次','第2版'],
    ['出版地','上海'],['出版社','某出版社'],['出版日期','2016-04-01'],['页数','120'],['语言','中文']]);
  assert.deepEqual(extra,[['内部备注','待校'],['电子文件','PDF（128 页）']]);
  assert.deepEqual(bookMetadata({notes:'出版年：2020-03'},{facts:[['出版日期','2020-03-01']]}).main,[['出版日期','2020-03-01']]);
  assert.deepEqual(record.notes.split('\n').filter(isPublicBookNote),record.notes.split('\n').slice(1));
});

test('兼容旧责任者与中外文署名，保留西文姓氏后的逗号',()=>{
  const record={source:{author:'乙；甲'},notes:'责任者：甲（主编）；乙（主编）'};
  assert.deepEqual(bookMetadata(record).main,[['主编',['甲','乙']]]);
  assert.deepEqual(bookMetadata({source:{author:'Doe, Jane; Smith, Peter；顾小思，杜田'}}).main,
    [['著者',['Doe, Jane','Smith, Peter','顾小思','杜田']]]);
  const db={records:[{id:'WW-BIB-GREG-2010',source:{author:'Nils B. Weidmann, Jan Ketil Rød, Lars-Erik Cederman'}}]};
  includeMapBooks(db);
  assert.deepEqual(bookMetadata(db.records[0]).main[0],['著者',['Nils B. Weidmann','Jan Ketil Rød','Lars-Erik Cederman']]);
  db.records[0].source.author='编辑核定署名';
  includeMapBooks(db);
  assert.equal(db.records[0].source.author,'编辑核定署名');
});

test('多个版本仅从主版本补缺，出版社地址、定价与统一书号分列',()=>{
  const editions=[{year:'1978',publisher:'甲出版社'},{year:'1999',publisher:'乙出版社',isbn:['7539813083','9787539813080']}];
  assert.deepEqual(bookMetadata({},{editions}).main,[]);
  editions[1].primary=true;
  assert.deepEqual(bookMetadata({},{editions}).main,[['出版社','乙出版社'],['出版年','1999'],['ISBN','7539813083']]);
  const {main,print}=bookMetadata({notes:'出版社：贵州人民出版社\n书号：8115·929'},
    {facts:[['出版社','贵州人民出版社（贵阳市延安中路 5 号）'],['统一书号','8115·929（定价 1.00 元）']]});
  assert.deepEqual(main,[['出版社','贵州人民出版社'],['统一书号','8115·929']]);
  assert.deepEqual(print,[['出版者地址','贵阳市延安中路 5 号'],['定价','1.00 元']]);
});

test('标题下保留民族关联，书目仅一栏多位著者，旧备注不再复述著录',()=>{
  const record={id:'WW-BIB-SZCX-2016',title:'水族刺绣',ethnicities:['ethnic-25'],media:[],
    notes:'出版社：东华大学出版社\n民族：水族\n出版年：2016\nISBN：9787566909961',note:'民族分类：水族\n出版社：东华大学出版社\n出版年：2016\n附折页'};
  const html=createAssetPreview({...fixture,records:[...fixture.records,record]}).render('asset:'+record.id);
  assert.equal(bookSubjects(record)[0].name,'水族');
  assert.equal(bookReadingNote(record),'附折页');
  assert.doesNotMatch(html,/<dt>民族(?:分类)?<\/dt>/);
  assert.equal(html.match(/<dt>著者<\/dt>/g)?.length,1);
  assert.match(html.replace(/<\/?span[^>]*>/g,''),/<dt>著者<\/dt><dd>潘淘洁；鲍诗度<\/dd><dt>出版社/);
  assert.match(html,/class="ap-edition-trigger"[^>]*>查看版本<\/button>/);
  assert.match(html,/id="book-edition-card"[^>]+popover="manual"/);
  assert.doesNotMatch(html,/<summary>版印信息<\/summary>/);
});
