// 题签是本站书架的替代图。不要写回原书图版或覆盖管理员书影。
const slips=new Set([
  'JIANG-NANTONG-2012','XU-JIANGNAN-2018','MAE-58','MONGOL-IX-2019','EVM-GUIDE','ADV-DE','PDTA-1975','SVL-1909','NW-1968',
  ...[1,2,3,4,5].map(n=>'REKIHAKU-CATALOG-'+n),
  ...[1,2,3,4,5,6].map(n=>'SHIKISAI-TAIKAN-'+n)
].map(key=>'WW-BIB-'+key));

export function supplyTitleSlip(record){
  if(record.media?.length||record.editedCover||!slips.has(record.id))return;
  const path='/library/book-covers/slips/'+record.id.slice(7).toLowerCase()+'.webp';
  record.coverNote='本站题签';
  record.media=[{path,role:'source',label:record.coverNote}];
  if(record.id.startsWith('WW-BIB-SHIKISAI-TAIKAN-')){
    record.media.push({path:'/library/book-covers/shikisai-set.webp',role:'source',label:'河出書房新社 · 全套装帧（五卷及别卷合照）'});
  }
}
