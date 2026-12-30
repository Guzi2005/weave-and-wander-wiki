import {sameMedia} from './media-identity.js';

// Rectangles are [left, top, width, height] in percent of the uncropped image.
export function validRegions(boxes){
  return Array.isArray(boxes) && boxes.length>0 && boxes.every(box=>{
    if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite))return false;
    const [x,y,w,h]=box;
    return x>=0 && y>=0 && w>0 && h>0 && x+w<=100 && y+h<=100;
  });
}

export function referenceHref(id,key){
  return '#/asset/images-'+encodeURIComponent(id)+(key?'?ref='+encodeURIComponent(key):'');
}

// Only project legacy generated rows out of the catalogue. The editable store and
// its history stay intact, including in installations missing the original photo.
export function retiredRecipeIds(motifs,lookup){
  const retired=new Set();
  for(const recipe of motifs){
    const old=recipe.legacy_record_id && lookup(recipe.legacy_record_id);
    if(!old || old.parent_id!==recipe.record_id || !validRegions(recipe.regions))continue;
    const source=lookup(recipe.record_id);
    if(source?.media?.some(m=>sameMedia(m.path,recipe.source_image)))retired.add(old.id);
  }
  return retired;
}

export function catalogRecords(records,motifs=[]){
  const retired=retiredRecipeIds(motifs,id=>records.find(r=>r.id===id));
  return retired.size?records.filter(r=>!retired.has(r.id)):records;
}

export function referencePhotos({records,assets={},motifs=[],nodes=[]}){
  const byId=new Map(records.map(r=>[r.id,r]));
  const photos=[];
  for(const [id,{referencePhoto:photo}] of Object.entries(assets)){
    if(!photo)continue;
    const record=byId.get(id);
    const source=record?.media?.find(m=>sameMedia(m.path,photo.path));
    if(!source)continue;
    const entries=[];
    for(const [key,boxes] of Object.entries(photo.parts)){
      const node=nodes.find(n=>'node-'+n.id===key&&n.record_id===id);
      const component=byId.get(key)||(node&&{title:node.label});
      if(component && validRegions(boxes))entries.push({key,boxes,label:component.title,href:'#/asset/'+encodeURIComponent(key)});
    }
    for(const recipe of motifs){
      if(recipe.record_id!==id || !sameMedia(recipe.source_image,source.path) || !validRegions(recipe.regions))continue;
      entries.push({key:recipe.id,label:recipe.label,boxes:recipe.regions,recipe,
        href:'#/asset/'+encodeURIComponent(id)+'?preset=motif-'+encodeURIComponent(recipe.id)});
    }
    photos.push({id,title:record.title,...photo,path:source.path,entries});
  }
  return photos;
}
