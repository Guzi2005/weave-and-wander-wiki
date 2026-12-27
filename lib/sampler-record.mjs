// Keep the catalogue title distinct from the object type, motif names and attribution.
// A figure reference identifies a published illustration, never an accession number.
export const accessed='2026-12-27';
export const region=(id,regionLabel)=>({regionHref:'#/region/'+id,regionLabel});
export const photo=(file,width,height,originalUrl,label='全貌')=>({
  role:'source',label,width,height,originalUrl,path:'/assets/research/samplers/'+file+'.jpg'
});
export function entry(id,title,object,source,description,{media=[],citations=[],...fields}={}){
  return {
    id:'WW-'+id,title,record_type:object.figure?'image':'object',category:'布艺',collection_id:'regional-samplers',
    revision:1,status:'已整理',...fields,
    // A catalogue "sampler" alone is insufficient evidence of a pattern model.
    museumObject:{topic:'textile-samples',original:title,heading:object.figure?'文献著录':'馆藏著录',...object},
    source:{title,author:source.site,language:'en',accessed,...source},citations,observations:[description],
    media:media.map(view=>({...view,title:title+' · '+view.label}))
  };
}
