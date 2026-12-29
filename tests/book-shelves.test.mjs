import test from 'node:test';
import assert from 'node:assert/strict';
import {bookShelfRows, defaultBookShelves, groupIssues, magazineMetadata} from '../public/library/book-index.js';
import {renderBookshelf} from '../public/library/asset-preview.js';
import {stickerBooks} from '../public/library/stickers/books.js';

const books=[
  {id:'a',title:'刺绣图谱',record:{notes:'出版社：甲社\n出版年：2016',source:{readerPath:'/a.pdf'}}},
  {id:'b',title:'日本刺绣',record:{bookTitles:{language:'ja'},notes:'出版年：2018'}},
  {id:'c',title:'Textiles',record:{source:{language:'zh'}}}
];
test('期刊元数据按各期书目合并，收录时间与期数随目录变化',()=>{
  const all=groupIssues(stickerBooks.map(record=>({id:record.id,title:record.title,record})));
  const pr=all.find(group=>group.key==='PR');
  const info=Object.fromEntries(magazineMetadata(pr));
  assert.equal(info.中文刊名,'图画评论');
  assert.equal(info.原刊名,'Pictorial Review');
  assert.equal(info.出版社,'The Pictorial Review Company');
  assert.equal(info.语言,'英语');
  assert.equal(info.收录期数,pr.issues.length+' 期');
  assert.equal(Object.fromEntries(magazineMetadata({issues:pr.issues.slice(0,1)})).收录范围,'1913-03');
  const home=Object.fromEntries(magazineMetadata(all.find(group=>group.key==='LHJ')));
  assert.equal(home.中文刊名,'妇女家庭杂志');
  assert.equal(home.出版地,'Philadelphia');
});
test('两排默认书架互补，显式语种优先于书名文字',()=>{
  const rows=bookShelfRows(books);
  assert.deepEqual(rows.map(row=>row.items.map(b=>b.id)),[['a','c'],['b']]);
});
test('贴纸书单排展示实书，普通人偶图书保留在语种架，文献仍排在末尾',()=>{
  const albums=stickerBooks.map(record=>({id:record.id,title:record.title,record,cover:record.media[0].path}));
  const doll={id:'WW-BIB-JENNY-03-1997',title:'ジェニー',tagIds:['book-subject-dolls']};
  const paper={id:'paper',title:'论文',tagIds:['book-format-paper']};
  const all=[...books,doll,...albums,paper];
  const rows=bookShelfRows(all);
  assert.deepEqual(rows.map(row=>row.id),['chinese','foreign','stickers','papers']);
  assert.deepEqual(rows[1].items.map(item=>item.id),['b',doll.id]);
  assert.deepEqual(rows[2].items,albums);
  const html=renderBookshelf(all);
  const row=html.split('data-shelf-id="stickers"')[1].split('data-shelf-id="papers"')[0];
  assert.doesNotMatch(row,/ap-decorative-spines|ap-book-placeholder|sb-shortcut|sb-shelf-label/);
  const stacks=groupIssues(albums).filter(s=>s.issues);
  assert.deepEqual(stacks.map(s=>s.key),['PR','LHJ']);
  assert.deepEqual([...row.matchAll(/data-cover="([^"]+)"/g)].map(m=>m[1]).sort(),albums.map(b=>b.cover).sort());
  for(const stack of stacks){
    assert.equal(row.split('href="'+stack.href+'"').length,2);
    let last=-1;
    for(const {item} of stack.issues){
      const pos=row.indexOf('data-book-key="'+item.id+'"');
      assert.ok(pos>last);
      last=pos;
      assert.ok(!row.includes('href="#/asset/'+item.id+'"'));
    }
  }
  assert.deepEqual(groupIssues([...albums].reverse()).find(s=>s.key==='LHJ').issues,stacks[1].issues);
  for(const {item} of groupIssues(albums))if(item)assert.ok(row.includes('href="#/asset/'+item.id+'"'));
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
