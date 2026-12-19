// Preserve partial dates, quoted prose and the calendar day recorded by the source.
export function archiveDate(value){
  const raw=String(value??'').trim();
  const parts=raw.match(/^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?(?:T\d\d:\d\d.*)?$/u);
  if(!parts)return raw;
  const [,y,m,d]=parts;
  const iso=[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-');
  const day=new Date(iso+'T00:00:00Z');
  return Number.isFinite(day.valueOf())&&day.toISOString().startsWith(iso)?iso:raw;
}

export function divisionCredit(group){
  if(String(group)==='710000')return '<figcaption><a href="https://data.gov.tw/dataset/7442">直辖市、县市界线</a> · <a href="https://github.com/dkaoster/taiwan-atlas">Taiwan Atlas（2021）</a></figcaption>';
  const date=/^5[12]/.test(group)?archiveDate('2021-06-04'):'';
  return `<figcaption><a href="https://geo.datav.aliyun.com/areas_v3/bound/${group}_full.json" target="_blank" rel="noreferrer">行政边界 · 阿里云 DataV areas_v3</a>${date?`，源文件更新于 <time datetime="${date}">${date}</time>`:''}。</figcaption>`;
}
