export const latgaleHref='#/assets?type=images&topic=latgale';
export const latgalePhotos='#/assets?type=images&source=textilebase&kind=photo';
export const latgaleMap='#/atlas?country=latvia&layer=culture&region=LVL&focus=1';
export const latgaleTitle='拉特加莱服饰藏品';
export const latgaleSource='https://reprexbase.eu/textilebase/Item:';
export const isLatgale=r=>r?.collection_id==='latgale';
export const groups={Q232:'女衬衫',Q233:'男衬衫',Q234:'裙装'};
export const facets={
  group:'分集',use:'用途',materials:'材质',techniques:'技法',colors:'颜色',cut:'剪裁',
  place:'地点',repository:'收藏机构',wearers:'穿着者',period:'年代',photo:'照片'
};
const filterLink=(key,value)=>latgaleHref+'&'+new URLSearchParams({[key]:value});

// Use the same vocabulary for the upload tree, the catalogue and the search index.
export function garmentTags(record){
  const {museumObject:o}=record;
  const values={
    group:[groups[o.group]],use:[o.use],materials:o.materials,techniques:o.techniques,
    colors:o.colors,cut:[o.cut],place:o.places,repository:[o.repository],
    wearers:o.wearers,period:[...new Set(['19世纪',o.textileDate||record.date_text,...(o.nmkk?.years||[])])],
    photo:[...(record.media.length?['彩色照片']:[]),...(o.photoReferences?.length?['馆方图版']:[])]
  };
  return Object.entries(values).flatMap(([key,list])=>list.filter(Boolean).map(label=>({
    key,label,id:'garment-'+key+'-'+Array.from(label,c=>c.codePointAt(0).toString(36)).join('-'),
    href:filterLink(key,label)
  })));
}

export function seedGarmentTags(records){
  const tags=new Map();
  for(const record of records.filter(isLatgale)){
    for(const {key,label,id,href} of garmentTags(record)){
      const parentId='garment-'+key;
      if(!tags.has(parentId))tags.set(parentId,{id:parentId,label:facets[key],dimension:'group',parentId:'garment-root',recordIds:[]});
      if(!tags.has(id))tags.set(id,{id,label,href,dimension:'garment',parentId,recordIds:[]});
      tags.get(id).recordIds.push(record.id);
    }
  }
  if(!tags.size)return [];
  return [{id:'garment-root',label:'馆藏服饰',dimension:'group',parentId:null,recordIds:[]},...tags.values()];
}
