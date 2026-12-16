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

// Plate IDs keep identically captioned details distinct. The two sections
// index the garment parts and the book's 纹义 plates independently.
const liangshan=patternDirectories.find(d=>d.id==='WW-PAT-CN-LIANGSHAN-YI');
const groups=[
  ['FRONT','胸襟纹饰','P021-02 P018-03 P020-01 P022-02 P024-01 P028-02 P029-01 P031-02 P032-01 P034-01'],
  ['SLEEVE','衣袖纹饰','P021-03 P020-02 P023-01 P024-02 P030-01 P032-02 P034-02 P055-02'],
  ['CAP','童帽纹饰','P061-03 P061-05'],
  ['NATURE','天象与水纹','P083-03 P083-01 P083-02 P083-04 P083-05'],
  ['ANIMAL','动物纹','P083-07 P083-06 P083-08 P083-09 P083-10'],
  ['PLANT','植物纹','P083-12 P083-11 P083-13 P083-14'],
  ['OBJECT','器物与建筑纹','P084-02 P083-15 P083-16 P084-01 P084-03'],
  ['BODY','人体与发辫纹','P084-06 P084-04 P084-05']
];
export const patternGroups=groups.map(([key,title,plates])=>{
  const ids=plates.split(' ').map(code=>'WW-LSYI-'+code);
  return {id:liangshan.id+'-'+key,title,parent:liangshan,ids,coverRecordId:ids[0],
    section:ids[0].startsWith('WW-LSYI-P08')?'纹义':'服饰部位'};
});
const byPlate=new Map(patternGroups.flatMap(group=>group.ids.map(id=>[id,group])));
export function patternGroup(record){
  if(patternDirectory(record)===liangshan)return byPlate.get(record.id);
}
export function groupPatterns(directory,items,recordOf){
  const groups=[],loose=[];
  const buckets=new Map();
  for(const item of items){
    const record=recordOf(item);
    if(patternDirectory(record)!==directory)continue;
    const group=patternGroup(record);
    if(!group){loose.push(item);continue}
    if(!buckets.has(group))buckets.set(group,[]);
    buckets.get(group).push(item);
  }
  for(const group of patternGroups){
    const members=buckets.get(group);
    if(!members)continue;
    const cover=members.find(item=>recordOf(item).id===group.coverRecordId)||members[0];
    groups.push({group,members,cover});
  }
  return {groups,loose};
}
