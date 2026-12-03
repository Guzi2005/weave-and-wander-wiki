import assert from 'node:assert/strict';
import test from 'node:test';
import {normalizeBookTitle,normalizeLibraryBookTitles} from '../public/library/book-titles.js';
import {regionHeading,ethnicHeading} from '../public/library/catalog-headings.js';

test('双语题名按版本语种选择，并保留独立的并列书名',()=>{
  const foreign=normalizeBookTitle({id:'WW-BIB-test',language:'en',title:'服装史（History of Costume）'});
  assert.equal(foreign.title,'History of Costume');
  assert.equal(foreign.bookTitles.chinese,'服装史');
  const title='中国彝族服饰：楚雄彝族自治州博物馆馆藏服饰（The Yi Nationality’s Costumes）';
  const db={records:[{id:'WW-BIB-yi',title}],library:{records:{'WW-BIB-yi':{title}}}};
  normalizeLibraryBookTitles(db);
  normalizeLibraryBookTitles(db);
  assert.equal(db.records[0].title,'中国彝族服饰');
  assert.equal(db.library.records['WW-BIB-yi'].title,db.records[0].title);
  assert.equal(db.records[0].bookTitles.foreign,'The Yi Nationality’s Costumes and Ornaments of China');
  assert.equal(normalizeBookTitle({id:'WW-BIB-test',language:'zh',title:'服饰（修订版）'}).title,'服饰（修订版）');
});

test('地区路径遵循行政区划，民族支系独立著录',()=>{
  assert.equal(regionHeading('ethnic-07-liangshan-butuo'),'中国-四川省-凉山彝族自治州-布拖县');
  assert.equal(regionHeading('ethnic-07-liangshan-mabian'),'中国-四川省-乐山市-马边彝族自治县');
  assert.equal(regionHeading('world-392'),'日本');
  assert.equal(regionHeading('610622'),'中国-陕西省-延安市-延川县');
  assert.equal(ethnicHeading('ethnic-07-liangshan-branch-adu'),'彝族-凉山彝族-阿都');
});
