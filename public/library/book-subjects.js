import {ethnicHeading} from './catalog-headings.js';

// 目录中的鼓藏节、萨玛节、端节与踩亲节，分别见印刷页 6、48、60、64。
const cataloguedSubjects = new Map([
  ['WW-BIB-ZOT-FIY5LXY8', ['ethnic-06','ethnic-12','ethnic-25','culture-gejia']]
]);
const culturalGroups = new Map([
  ['culture-gejia',{name:'革家人',href:'#/culture/gejia'}],
  ['culture-mosuo',{name:'摩梭人',href:'#/culture/mosuo'}]
]);

export function bookSubjectIds(record){
  if(!record || !(record.collection_id==='costume_books'||record.id?.startsWith('WW-BIB-')||record._bookFormatIds?.length||record.tagIds?.some(id=>id.startsWith('book-format-'))))return [];
  return [...new Set([...(cataloguedSubjects.get(record.id)||[]),...(record.ethnicities||[]),...(record.culturalGroups||[])])];
}

export function bookSubjects(record){
  return bookSubjectIds(record).flatMap(id=>{
    const group=culturalGroups.get(id);
    if(group)return [{id,kind:'族群',...group}];
    if(/^ethnic-\d{2}$/.test(id))return [{id,kind:'民族',name:ethnicHeading(id),href:'#/ethnic/'+id}];
    return [];
  });
}
