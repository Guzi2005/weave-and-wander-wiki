// 总目拥有独立的纹样档案号。书目仅作为来源，子项按来源归集。
export const patternDirectories = [
  {id:'WW-PAT-CN-CLASSIC-ATLAS',coverRecordId:'WW-PAT-062',legacyId:'WW-PAT-GROUP-000001',title:'中国经典纹样图鉴',bookId:'WW-BIB-HQS-2021',bookTitle:'中国经典纹样图鉴'},
  {id:'WW-PAT-CN-LIANGSHAN-YI',legacyId:'WW-PAT-GROUP-000002',title:'凉山彝族服饰纹样',bookId:'WW-BIB-LSYZWWTP-2026',bookTitle:'凉山彝族文物图谱·服装'}
];
export function patternDirectory(record){
  if(record?.category==='纹样')return patternDirectories.find(d=>d.bookId===record.source?.record_id);
}

export function directoryCover(directory,items,recordOf,coverOf){
  let fallback='';
  for(const item of items){
    const record=recordOf(item);
    if(patternDirectory(record)!==directory)continue;
    const cover=coverOf(item);
    if(!cover)continue;
    if(!directory.coverRecordId||record.id===directory.coverRecordId)return cover;
    fallback||=cover;
  }
  return fallback;
}
