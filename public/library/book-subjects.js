import {ethnicHeading} from './catalog-headings.js';

// 目录中的鼓藏节、萨玛节、端节与踩亲节，分别见印刷页 6、48、60、64。
const cataloguedSubjects = new Map([
  ['WW-BIB-GSZM',['book-subject-color']],
  ['WW-BIB-PSZD-TS',['book-subject-color']],
  ['WW-BIB-ZGSSMZ-TAPS',['book-subject-color']],
  ['WW-BIB-QDNSSMZ-JQFS', ['ethnic-06','ethnic-12','ethnic-25','culture-gejia']],
  ['WW-BIB-GZSSMZ-BYZ-1983', ['ethnic-09']]
]);
const culturalGroups = new Map([
  ['culture-chuanqing',{name:'穿青人',href:'#/culture/chuanqing'}],
  ['culture-gejia',{name:'革家人',href:'#/culture/gejia'}],
  ['culture-mosuo',{name:'摩梭人',href:'#/culture/mosuo'}]
]);

// 图书条目的判定：服饰文献合集、WW-BIB- 编号、图书形式标签三者之一即可。
// 图书形式只是归类；图书录入新增的书在标注形式之前同样入书目，书架、检索卡与详情页共用这一口径。
export function isBookRecord(record){
  if(!record)return false;
  const hasFormat=ids=>ids?.some(id=>id.startsWith('book-format-'));
  return record.collection_id==='costume_books'||record.id?.startsWith('WW-BIB-')||Boolean(record._bookFormatIds?.length)||[record._tagIds,record.tagIds].some(hasFormat);
}

export function bookSubjectIds(record){
  if(!isBookRecord(record))return [];
  const tags=[...(record.tagIds||[]),...(record._tagIds||[])].filter(id=>/^ethnic-\d{2}$/.test(id)||id==='book-subject-color'||id==='book-subject-dolls');
  return [...new Set([...(cataloguedSubjects.get(record.id)||[]),...(record.ethnicities||[]),...tags,...(record.culturalGroups||[])])];
}

export function bookSubjects(record){
  return bookSubjectIds(record).flatMap(id=>{
    if(id==='book-subject-color')return [{id,kind:'主题词',name:'色彩'}];
    if(id==='book-subject-dolls')return [{id,kind:'主题词',name:'人偶'}];
    if(id==='ethnic-buryat')return [{id,kind:'民族',name:'布里亚特蒙古族',href:'#/ethnic/ethnic-buryat'}];
    const group=culturalGroups.get(id);
    if(group)return [{id,kind:'族群',...group}];
    if(/^ethnic-\d{2}$/.test(id))return [{id,kind:'民族',name:ethnicHeading(id),href:'#/ethnic/'+id}];
    return [];
  });
}

export function bookKeywords(record){
  const terms=bookSubjects(record).filter(s=>s.kind==='主题词').map(s=>s.name);
  if([record._bookFormatIds,record._tagIds,record.tagIds].some(ids=>ids?.includes('book-format-textbook')))terms.push('教科书');
  return terms;
}
