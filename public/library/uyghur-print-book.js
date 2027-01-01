import {ellisBooks} from './ellis-books.js';
import {supplyTitleSlip} from './book-title-slips.js';
import {latgaleBooks} from './latgale-books.js';
import {skirtBook} from './lem-book.js';
import {lithuanianCostume} from './lem-vest-sources.js';
import {ltOpRecords} from './lt-op-sources.js';
import {kashubianSheet} from './kashubian.js';
import {heritageBooks,enrichOldBooks} from './heritage-books.js';
import {paperDollBooks} from './paper-doll-books.js';
import {citedWorks} from './cited-works.js';
import {knkBooks} from './knk.js';
import {russianCostumeBooks} from './russian-costume-books.js';
import {kizhiBook} from './kizhi-book.js';
import {symbolSheet} from './by-symbols.js';
import {weavingRecords} from './by1953-sources.js';
import {buryatBook} from './buryat-book.js';
import {ashleyBook} from './ashley-book.js';
import {knotBooks} from './knot-books.js';
import {includeTextileBooks} from './textile-books.js';
import {beadAndLacquerBooks} from './bead-and-lacquer-books.js';
import {japaneseDesignBooks,costumeMotifBooks} from './japanese-design-books.js';
import {japanesePatternBooks} from './japanese-pattern-books.js';
import {homespunBooks} from './homespun-books.js';
import {researchPapers} from './research-papers.js';
import {includeBookSeries} from './book-series.js';
import {stickerBooks} from './stickers/books.js';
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
const diaguitaPdf='https://scha.cl/wp-content/uploads/2025/03/libro2_ARTE_Y_CULTURA_DIAGUITA.pdf';
const diaguitaTitle='Arte y cultura diaguita chilena: Simetría, simbolismo e identidad';
export const diaguitaBook={
  id:'WW-BIB-AYCDC-2013',title:diaguitaTitle,category:'其他',collection_id:'costume_books',
  record_type:'object',revision:1,status:'已整理',place:'智利',
  bookTitles:{foreign:diaguitaTitle,chinese:'智利迪亚吉塔艺术与文化：对称、象征与认同',language:'es'},
  source:{title:diaguitaTitle,author:'Paola González Carvajal',year:'2013',place:'Santiago, Chile',language:'es',url:diaguitaPdf,documentType:'M/OL'},
  catalogUrl:'https://scha.cl/monografica/arte-y-cultura-diaguita-chilena-simetria-simbolismo-e-identidad/',
  notes:[
    '出版社：Ucayali Editores','出版年：2013','版次：第 1 版','印数：1,600 册',
    '丛书：Serie Monográfica de la Sociedad Chilena de Arqueología','册次：2','页数：349','语言：西班牙语',
    'ISBN：978-956-9380-00-6；978-956-9380-01-3','装帧：普通本（978-956-9380-00-6）、精装本（978-956-9380-01-3）',
    '简介：本书研究公元 900 至 1536 年智利迪亚吉塔陶器上的彩绘纹样。作者以印加人与迪亚吉塔人接触为分界，比较两个时期的图案，按文化来源和对称方式梳理纹样。'
  ].join('\n'),
  aiSections:['intro','catalog'],media:[{path:'/library/book-covers/aycdc-2013.webp',role:'source',label:'封面'}],
  coverSource:diaguitaPdf+'#page=1'
};
export function includePrintBook(db){
  for(const item of ltOpRecords)if(!db.records.some(r=>r.id===item.id))db.records.push(structuredClone(item));
  includeBookSeries(db);
  for(const book of [...latgaleBooks,lithuanianCostume])if(!db.records.some(row=>row.id===book.id))db.records.push(structuredClone(book));
  includeTextileBooks(db);
  for(const book of knotBooks){
    if(!db.records.some(row=>row.id===book.id))db.records.push(structuredClone(book));
  }
  for(const book of [skirtBook,kizhiBook,...russianCostumeBooks,...knkBooks,symbolSheet,kashubianSheet,...weavingRecords,diaguitaBook,uyghurPrintBook,ashleyBook,buryatBook,...beadAndLacquerBooks,...homespunBooks,...researchPapers,...citedWorks,...japanesePatternBooks,...japaneseDesignBooks,...costumeMotifBooks,...stickerBooks,...paperDollBooks,...heritageBooks,...ellisBooks]){
    const existing=db.records.find(row=>row.id===book.id);
    if(!existing)db.records.push(structuredClone(book));
    else if(existing.paper&&book.paper?.firstPage)existing.paper.firstPage??=book.paper.firstPage;
    else if(book.readingLinks){
      existing.readingLinks??=book.readingLinks;
      existing.catalogUrl??=book.catalogUrl;
      existing.aiSections??=book.aiSections;
    }
  }
  enrichOldBooks(db.records);
  for(const row of db.records)supplyTitleSlip(row);
}
