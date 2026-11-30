import {existsSync} from 'node:fs';
import path from 'node:path';
import plates from '../public/library/research/liangshan-plates.json' with {type:'json'};
import {bookTitle,liangshanBookId,liangshanId,localityEntries} from '../public/library/liangshan-regions.js';

const author = '凉山彝族自治州博物馆';
const contents = ['前言 · 1','大裤脚地区服装简介 · 9','中裤脚地区服装简介 · 32','小裤脚地区服装简介 · 40','统一服装 · 56','其它类 · 75','纹义 · 79'];
const chapters = [[1,'前言'],[9,'大裤脚地区服装简介'],[32,'中裤脚地区服装简介'],[40,'小裤脚地区服装简介'],[56,'统一服装'],[75,'其它类'],[79,'纹义']];
const notes = ['出版社：四川民族出版社','出版年：1985','版次：1985年4月第一版','语言：中文',
  '简介：本图谱按大裤脚、中裤脚、小裤脚地区介绍凉山彝族服饰，并收录跨地区使用的服装、配饰和纹样。图版中的地区与称谓依原书著录。',
  ...contents.map(line=>'目录：'+line)].join('\n');

export function addLiangshanRecords(db, mediaDir) {
  function media(filename, label, width, height) {
    if (!mediaDir || !filename || !existsSync(path.join(mediaDir,'liangshan-yi',filename))) return [];
    return [{path:'/media/liangshan-yi/'+filename,label,role:'source',width,height}];
  }
  const common = {record_type:'object', status:'已整理', revision:1};
  const book = {...common,id:liangshanBookId,title:bookTitle,collection_id:'costume_books',category:'其他',
    source:{author,year:'1985',regionHref:'#/ethnic/'+liangshanId,regionLabel:'凉山彝族'},notes,contents,tagIds:['book-format-illustrated'],media:media('cover.webp',bookTitle+'封面')};
  const known = new Set(db.records.map(r=>r.id));
  if (!known.has(book.id)) db.records.push(book);
  for (const plate of plates) {
    if (known.has(plate.id)) continue;
    const area = localityEntries.filter(p=>plate.regions.includes(p.id));
    const regionHref = area.length===1 ? '#/ethnic/'+area[0].id : '#/ethnic/'+liangshanId;
    db.records.push({...common,id:plate.id,title:plate.title,collection_id:'liangshan_yi_1985',category:plate.category,
      culture:{text:'凉山彝族',attribution:'source'},place:plate.region||null,
      source:{record_id:book.id,title:bookTitle,author,year:'1985',pages:String(plate.page),
        chapter:chapters.findLast(([first])=>first<=plate.page)[1],pdfPage:plate.pdfPage,places:area.map(p=>({label:p.name+'地区',href:'#/ethnic/'+p.id})),regionHref,regionLabel:area.length===1?area[0].name+'地区':'凉山彝族'},
      observations:plate.caption && plate.caption!==plate.title ? [plate.caption] : [],
      media:plate.images.flatMap(img=>media(img.file,img.label,img.width,img.height))});
  }
}
