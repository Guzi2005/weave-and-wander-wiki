import {textiles,textileSources} from '../public/library/japan-textiles.js';

export function addTextileObjects(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const o of textiles){
    if(ids.has(o.id))continue;
    const owner=textileSources.find(s=>s.id===o.owner);
    const site=textileSources.find(s=>s.id===o.portal)||owner;
    db.records.push({
      id:o.id,title:o.title,record_type:'object',category:'布艺',collection_id:'japan-textiles',
      revision:1,status:'已整理',date_text:o.date,place:o.place,
      museumObject:{accession:o.accession,original:o.original,type:o.type,material:o.material,dimensions:o.dimensions,photographer:o.photographer,heading:'纹样与工艺',
        imageNumber:o.imageNumber,photographed:o.photographed,archiveUrl:o.archiveUrl,comparison:o.comparison},
      related_ids:o.related?.slice(),
      observations:[o.text],
      source:{site_id:owner.id,website_id:o.portal,site:site.title,author:owner.names[0].text,language:o.language||'ja',
        title:o.original,url:o.url,country:'日本',accessed:'2026-12-26',regionLabel:'日本',regionHref:'#/region/world-392',license:o.license},
      citations:[...(o.other?[{title:'文化遺産オンライン · '+o.accession,url:o.other,language:'ja'}]:[]),
        ...(o.references||[]),...(o.rights?[{title:o.license,url:o.rights,language:o.rightsLanguage||'en'}]:[])],
      media:structuredClone(o.media||[])
    });
  }
}
