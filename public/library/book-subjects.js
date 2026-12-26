import {authority} from './authority.js';

// 目录中的鼓藏节、萨玛节、端节与踩亲节，分别见印刷页 6、48、60、64。
const cataloguedSubjects = new Map([
  // 民族色只收以具体文化的色名、用色或配色为主题的专著与研究。
  ...['ZGSSMZ-TAPS','GSZM','PSZD-TS','ZGSCJS-2021','RBCTSMX-2025','ZGYSMC-1997',
    'LBQD-ZGCTS-2025','ZHWS-2008','RBCTS-2019','JSS-2021','DFMXKDS-2024','ZGYS-2013']
    .map(key=>['WW-BIB-'+key,['book-subject-ethnic-color']]),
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
  const tags=[...(record.tagIds||[]),...(record._tagIds||[])].filter(id=>['民族','支系','族群'].includes(authority(id)?.kind)||['book-subject-color','book-subject-ethnic-color','book-subject-dolls'].includes(id));
  const ids=[...(cataloguedSubjects.get(record.id)||[]),...(record.ethnicities||[]),...tags,...(record.culturalGroups||[])];
  return [...new Set(ids.flatMap(id=>id==='book-subject-ethnic-color'?['book-subject-color',id]:[id]))];
}

export function bookSubjects(record){
  return bookSubjectIds(record).flatMap(id=>{
    if(id==='book-subject-color')return [{id,kind:'主题词',name:'色彩'}];
    if(id==='book-subject-ethnic-color')return [{id,kind:'主题词',name:'民族色',href:'#/assets?type=colors'}];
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
