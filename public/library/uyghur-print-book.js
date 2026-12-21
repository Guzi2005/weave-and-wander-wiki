import {weavingRecords} from './by1953-sources.js';
import {buryatBook} from './buryat-book.js';
import {ashleyBook} from './ashley-book.js';
import {includeTextileBooks} from './textile-books.js';
import {beadAndLacquerBooks} from './bead-and-lacquer-books.js';
import {researchPapers} from './research-papers.js';
export const uyghurPrintBook = {
  id:'WW-BIB-UY-PRINT-1981', title:'维吾尔民间印花布图案集', category:'其他',
  record_type:'object', collection_id:'costume_books', status:'已整理', revision:1,
  tagIds:['book-format-illustrated','ethnic-05'], ethnicities:['ethnic-05'],
  culture:{text:'维吾尔族',attribution:'source'},
  bookTitles:{chinese:'维吾尔民间印花布图案集',foreign:'UYƢURLARNING BASMA RƏH GÜL NUS’HILIRI',language:'zh'},
  source:{author:'韩莲芬、刘定陵、谢凯（搜集整理）',year:'1981'},
  notes:'出版社：新疆人民出版社\n出版年：1981年1月\n版次：第1版，第1次印刷\n语言：中文，附维吾尔文扉页\n页数：187页（PDF 199页）\n简介：本书搜集整理新疆维吾尔民间印花布图案。前言介绍木模多色印花和镂版单色印花两种工艺，说明单枚模戳如何通过拼接、二方连续与四方连续构成布面，并举出墙围、壁挂、桌单、包单和礼拜用布等用途。',
  media:[{role:'source',path:'/assets/research/uyghur-print/cover.png',label:'封面'}]
};
export function includePrintBook(db){
  includeTextileBooks(db);
  for(const book of [...weavingRecords,uyghurPrintBook,ashleyBook,buryatBook,...beadAndLacquerBooks,...researchPapers]){
    const existing=db.records.find(row=>row.id===book.id);
    if(!existing)db.records.push(structuredClone(book));
    else if(existing.paper&&book.paper?.firstPage)existing.paper.firstPage??=book.paper.firstPage;
  }
}
