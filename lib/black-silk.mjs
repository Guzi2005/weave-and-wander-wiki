const site = 'black-silk';
const cherry = 'WW-PAT-JP-SAKURA-00';

export function blackSilkRecords(groups, plates, patterns) {
  const records = new Map(patterns.map(row=>[row.id,row]));
  for (const group of groups) {
    const plate = plates[group.slug];
    if (!plate?.cover || plate.cols*plate.rows < group.variants.length) throw Error('图版缺失：'+group.slug);
    const isCherry = group.slug === 'crest-cherry-blossom';
    const id = isCherry ? cherry : 'WW-KAMON-'+group.slug.toUpperCase();
    const old = records.get(id);
    const source = {title:group.title,site:'京の黒染屋',site_id:site,url:group.url,language:'ja',
      country:'日本',regionLabel:'日本',regionHref:'#/region/world-392'};
    const families = group.tags;
    const japanese = group.title.split('（')[0];
    const record = old || {id,title:japanese,names:[{lang:'ja',text:japanese}],category:'纹样',record_type:'object',
      collection_id:site,place:'日本',culture:'日本',revision:1,media:[{role:'source',path:plate.cover,label:japanese}]};
    const variants = group.variants.map(({number,name,image})=>{
      if(image !== 'https://www.black-silk.com/kamon/'+number+'.jpg')return [number,name,image];
      return [number,name];
    });
    records.set(id,{...record,source,tagIds:[...new Set([...(record.tagIds||[]),...families])],
      blackSilk:{slug:group.slug,title:group.title,tags:families,variants,sheet:plate.image,cols:plate.cols,rows:plate.rows},
      ...(old?{citations:[...(old.citations||[]),{title:old.source.title,author:old.source.author}]}:{})});
    if (!isCherry) continue;
    for (const pattern of patterns.filter(row=>row.collection_id==='jp_sakura' && row.id!==cherry)) {
      const matches=group.variants.filter(v=>pattern.names?.some(n=>n.lang==='ja' && n.text===v.name));
      records.set(pattern.id,{...pattern,source:{...source},tagIds:[...new Set([...(pattern.tagIds||[]),...families])],
        citations:[...(pattern.citations||[]),{title:pattern.source.title,author:pattern.source.author}],
        ...(matches.length===1?{blackSilkNumber:matches[0].number}:{})});
    }
  }
  return [...records.values()];
}
