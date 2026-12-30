// 题签是本站书架的替代图。不要写回原书图版或覆盖管理员书影。
const slips=new Set([
  'XU-JIANGNAN-2018','ADV-DE','PDTA-1975'
].map(key=>'WW-BIB-'+key));

export function supplyTitleSlip(record){
  if(record.media?.length||record.editedCover)return;
  if(record.id==='WW-BIB-MAE-58'){
    record.coverSource='https://lib.kunstkamera.ru/files/lib/978-5-88431-228-9/978-5-88431-228-9_oblozhka.jpg';
    record.coverNote='俄罗斯科学院人类学与民族志博物馆';
    record.media=[{path:'/library/book-covers/mae-58.jpg',role:'source',label:'封面'}];
    record.readingLinks=[
      ['馆方目录','https://lib.kunstkamera.ru/rubrikator/08/08_03/978-5-88431-228-9'],
      ['全书','https://www.kunstkamera.ru/files/lib/978-5-88431-228-9/978-5-88431-228-9.pdf'],
      ['引用篇目',record.source.url]
    ];
    return;
  }
  if(!slips.has(record.id))return;
  const path='/library/book-covers/slips/'+record.id.slice(7).toLowerCase()+'.webp';
  record.coverNote='本站题签';
  record.media=[{path,role:'source',label:record.coverNote}];
  if(record.id==='WW-BIB-XU-JIANGNAN-2018'){
    record.media.push({path:'/library/book-covers/jiangnan-series.jpg',role:'source',label:'丛刊全套书影（左起第 4 册，书脊编号 46）'});
  }
}
