import test from 'node:test';
import assert from 'node:assert/strict';
import {bookShelfRows, defaultBookShelves} from '../public/library/book-index.js';
import {renderBookshelf} from '../public/library/asset-preview.js';

const books=[
  {id:'a',title:'刺绣图谱',record:{notes:'出版社：甲社\n出版年：2016',source:{readerPath:'/a.pdf'}}},
  {id:'b',title:'日本刺绣',record:{bookTitles:{language:'ja'},notes:'出版年：2018'}},
  {id:'c',title:'Textiles',record:{source:{language:'zh'}}}
];
test('两排默认书架互补，显式语种优先于书名文字',()=>{
  const rows=bookShelfRows(books);
  assert.deepEqual(rows.map(row=>row.items.map(b=>b.id)),[['a','c'],['b']]);
});
test('附加排可交叉检索，多条件取交集，空排隐藏且不改动原书目',()=>{
  const shelves=[...defaultBookShelves,
    {id:'theme',title:'刺绣',filter:{subject:'刺绣',decade:'2010'}},
    {id:'online',title:'可读',filter:{publisher:'甲社',readable:true}},
    {id:'empty',title:'空排',filter:{term:'未收录'}}];
  assert.deepEqual(bookShelfRows(books,shelves).map(r=>r.items.map(b=>b.id)),[['a','c'],['b'],['a','b'],['a']]);
  const html=renderBookshelf(books,shelves);
  assert.equal(html.match(/data-shelf-id=/g).length,4);
  assert.equal(html.match(/href="#\/asset\/a"/g).length,3);
  assert.deepEqual(books.map(b=>b.id),['a','b','c']);
});

test('中外文合刊跨字段识别汉语，译名不算正文语言',()=>{
  const items=[
    {id:'a',title:'Folk',source:{language:'en'},notes:'语言：汉文、蒙古文'},
    {id:'b',title:'Folk',language:['mon','zho']},
    {id:'c',title:'日文书',bookTitles:{language:'ja',chinese:'译名'}},
    {id:'d',title:'Patterns',notes:'语种：俄文、中文'}
  ];
  assert.deepEqual(bookShelfRows(items).map(r=>r.items.map(b=>b.id)),[['a','b','d'],['c']]);
});
