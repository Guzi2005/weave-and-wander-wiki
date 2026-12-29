// 题签是本站书架的替代图。不要写回原书图版或覆盖管理员书影。
const slips=new Set([
  'XU-JIANGNAN-2018','MAE-58','ADV-DE','PDTA-1975'
].map(key=>'WW-BIB-'+key));

export function supplyTitleSlip(record){
  if(record.media?.length||record.editedCover||!slips.has(record.id))return;
  const path='/library/book-covers/slips/'+record.id.slice(7).toLowerCase()+'.webp';
  record.coverNote='本站题签';
  record.media=[{path,role:'source',label:record.coverNote}];
}
