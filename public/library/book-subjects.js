import {authority} from './authority.js';

// 目录中的鼓藏节、萨玛节、端节与踩亲节，分别见印刷页 6、48、60、64。
const cataloguedSubjects = new Map([
  ['WW-BIB-GSZM',['book-subject-color']],
  ['WW-BIB-PSZD-TS',['book-subject-color']],
  ['WW-BIB-ZGSSMZ-TAPS',['book-subject-color']],
  ['WW-BIB-QDNSSMZ-JQFS', ['ethnic-06','ethnic-12','ethnic-25','culture-gejia']],
  ['WW-BIB-GZSSMZ-BYZ-1983', ['ethnic-09']]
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
  const tags=[...(record.tagIds||[]),...(record._tagIds||[])].filter(id=>['民族','支系','族群'].includes(authority(id)?.kind)||id==='book-subject-color'||id==='book-subject-dolls');
  return [...new Set([...(cataloguedSubjects.get(record.id)||[]),...(record.ethnicities||[]),...tags,...(record.culturalGroups||[])])];
}

export function bookSubjects(record){
  return bookSubjectIds(record).flatMap(id=>{
    if(id==='book-subject-color')return [{id,kind:'主题词',name:'色彩'}];
    if(id==='book-subject-dolls')return [{id,kind:'主题词',name:'人偶'}];
    const row=authority(id);
    if(!row||!['民族','支系','族群'].includes(row.kind))return [];
    return [{id,kind:row.kind==='族群'?'族群':'民族',name:row.name,href:row.href}];
  });
}

export function isPaper(record){
  return record?.documentType==='journalArticle'||[record?._bookFormatIds,record?._tagIds,record?.tagIds].some(ids=>ids?.includes('book-format-paper'));
}

export function bookKeywords(record){
  const terms=bookSubjects(record).filter(s=>s.kind==='主题词').map(s=>s.name);
  if([record._bookFormatIds,record._tagIds,record.tagIds].some(ids=>ids?.includes('book-format-textbook')))terms.push('教科书');
  if(isPaper(record))terms.push('论文');
  return terms;
}
