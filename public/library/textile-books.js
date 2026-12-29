import {bookLinkTitle} from './book-link-title.js';
import titles from './research/textile-books.json' with {type:'json'};

const tags={'色彩':'book-subject-color','人偶':'book-subject-dolls','图鉴画册':'book-format-illustrated','工艺教程':'book-format-craft','教科书':'book-format-textbook'};
const aliases={
  'WW-BIB-QCYL-1999':['青出于蓝：台湾蓝染技术系谱与蓝染工艺之美'],
  'WW-BIB-LSBF-2006':['蓝色缤纷：中国西南少数民族蓝染图录','蓝色缤纷 中国西南少数民族染图录'],
  'WW-BIB-RBCTSMX-2025':['日本传统色美学配色事典']
};
const translators={'WW-BIB-RSZW-2018':'林苑','WW-BIB-RBCTSMX-2025':'邱香凝','WW-BIB-RBCTS-2019':'陶然'};
const roles={'WW-BIB-JP-TSURUSHI-2011':'监修','WW-BIB-JP-CHIRIMEN-2002':'监修','WW-BIB-ZGYSMC-1997':'主编','WW-BIB-LSBF-2006':'主编','WW-BIB-GZCXZF-1959':'编著','WW-BIB-CZXYY-1988':'编著'};

function makeRecord({id,title,author,publisher,year,isbn,tag,url,coverSource,coverPath,additionalCatalog,titlePage,setISBN,setCover,language,translator,annotation,editionNote,regionHref,regionLabel}) {
  const original=id==='WW-BIB-GSZM';
  const set=setISBN||/^WW-BIB-(ZGWYTD|FSZH|ZGLYHB)-/.test(id);
  const role=id.startsWith('WW-BIB-HJK-')?'编绘':roles[id];
  const lang=language||(id==='WW-BIB-JP-SHIBORI-2013'?'ja':'zh');
  const translatedBy=translator||translators[id];
  const notes=[
    role&&role+'：'+author,
    id==='WW-BIB-CZXYY-1988'&&'编绘：陈跃生等',
    translatedBy&&'译者：'+translatedBy,
    annotation&&'注译：'+annotation,
    publisher&&'出版社：'+publisher,year&&'出版年：'+year,
    isbn&&'ISBN：'+isbn,set&&'书号说明：全套共用 ISBN',
    editionNote,
    '语言：'+({ja:'日语',en:'英语',zh:'中文'})[lang]
  ].filter(Boolean).join('\n');
  const path=coverPath||(coverSource?.startsWith('/')?coverSource:original?'/assets/zotero-c2vl4pnk.webp':'/library/book-covers/textiles/'+id+'.webp');
  const coverNote=!coverSource&&!original?'本站题签':setCover?'套书书影':'';
  return {
    id,title,collection_id:'costume_books',record_type:'object',category:'其他',revision:1,
    ...(aliases[id]&&{names:aliases[id].map(text=>({lang:'zh-Hans',text}))}),
    status:url&&year&&publisher?'已整理':'待整理',date_text:year,notes,tagIds:tag?[tags[tag]]:[],
    source:{title,author,year,language:lang,...(url?.startsWith('https://www2.cs.arizona.edu/patterns/weaving/')&&{site_id:'arizona-weaving',url}),...(regionHref&&{regionHref,regionLabel})},catalogUrl:url,coverSource:id==='WW-BIB-JP-TSURUSHI-2011'?'https://japan-toy-museum.org/archives/5989':coverSource,
    ...(additionalCatalog&&{readingLinks:[['书目',url],['补充来源',additionalCatalog]]}),
    media:[{role:'source',path,label:bookLinkTitle(title)+(coverNote||'封面')},
      ...(titlePage?[{role:'title-page',path:titlePage.path,originalUrl:titlePage.source,label:bookLinkTitle(title)+'扉页'}]:[])],
    ...(coverNote&&{coverNote})
  };
}

const books=titles.map(makeRecord);
export function includeTextileBooks(db){
  const records=new Map(db.records.map(row=>[row.id,row]));
  for(const book of books){
    const existing=records.get(book.id);
    if(!existing)db.records.push(structuredClone(book));
    else if(book.id==='WW-BIB-GSZM'){
      existing.date_text ||= book.date_text;
      existing.source ||= {};
      existing.source.author ||= book.source.author;
      existing.source.year ||= book.source.year;
      existing.catalogUrl ||= book.catalogUrl;
      if(!existing.notes||existing.notes.trim()==='ISBN：9787556122721')existing.notes=book.notes;
    }
  }
}
