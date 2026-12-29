// Read-only. Include the same supplements and administrator edits as the entry form.
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {normalizeImportedBookIds} from '../lib/book-identifiers.mjs';
import {addLiangshanRecords} from '../lib/liangshan-book.mjs';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {includeMapBooks} from '../public/library/map-sources.js';
import {duplicateIndex,fingerprint} from '../lib/book-duplicates.mjs';
import {isPaper} from '../public/library/book-subjects.js';
import {matchBooks,bookSeries} from '../public/library/book-match.js';

import {addFuClothing} from '../lib/fu-clothing.mjs';
import {addTaquileRecords} from "../lib/taquile.mjs";
const db=JSON.parse(await readFile('data/records.json','utf8'));
normalizeImportedBookIds(db);
addLiangshanRecords(db);
includePrintBook(db);
includeMapBooks(db); addTaquileRecords(db); addFuClothing(db);
let sectionEdits=[];
if(existsSync('data/accounts.sqlite')){
  const accounts=new DatabaseSync('data/accounts.sqlite',{readOnly:true});
  try{
    sectionEdits=accounts.prepare("SELECT id,changes FROM section_edits WHERE id LIKE 'book-cover:%' OR id LIKE '%:catalog'").all();
  }finally{accounts.close();}
}
const books=await duplicateIndex({db,publicDir:'public',sectionEdits,bibliographyPath:'public/library/research/book-bibliography.json'});
console.log('书目',books.length,' · 可比对封面',books.filter(b=>b.covers.length).length);
for(const b of books)if(b.cover&&!b.covers.length)console.warn('未读取封面',b.id,b.title||b.titles[0]);
const papers=new Set(db.records.filter(b=>isPaper({...b,_tagIds:db.library?.records?.[b.id]?.tagIds})).map(b=>b.id));
const uncovered=books.filter(b=>!papers.has(b.id)&&!b.cover);
console.log('本站题签',books.filter(b=>b.placeholder).length,' · 缺封面（不含论文）',uncovered.length);
for(const b of uncovered)console.warn('待补封面',b.id,b.titles[0]);
const [title,isbn,file]=process.argv.slice(2);
const queries=title||isbn||file?[{titles:[title],isbn,covers:file?[await fingerprint(file)]:[],...bookSeries(title)}]:books;
for(const [i,query] of queries.entries()){
  const {matches,related}=matchBooks(queries===books?books.slice(i+1):books,query);
  for(const m of matches)console.log(query.id||'待入库',query.titles[0],'↔',m.id,m.title,m.reasons.join('、'),m.similarity?m.similarity.toFixed(3):'');
  if(queries!==books)for(const m of related)console.log('同系列或套号',m.id,m.title);
}
