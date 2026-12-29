import {recordCard} from './region-entry-cards.js';

// Keep plates and catalog links distinct from photographs licensed for reuse.
export function textileGallery(el,records){
  const gallery=el('section',{class:'tb-gallery'});
  const ext=(href,text)=>el('a',{href,text,target:'_blank',rel:'noopener noreferrer'});
  const photos=[],plates=[],catalog=[];
  for(const record of records){
    const object=record.museumObject||{},item=recordCard(record);
    const accession=object.accession||record.id;
    const image=record.media?.find(m=>m.path&&m.role==='source');
    const label=record.title.startsWith(accession+' · ')?record.title.slice(accession.length+3):record.title;
    const entry=el('a',{href:item.href},[el('code',{text:accession}),el('span',{text:label})]);
    if(image){
      entry.prepend(el('img',{src:image.path,alt:image.title||record.title,loading:'lazy'}));
      entry.append(el('small',{text:image.label}));
      photos.push(entry);
      continue;
    }
    const row=el('li',{},[entry]);
    if(object.photoReferences?.length){
      const refs=el('div');
      for(const r of object.photoReferences)refs.append(ext(r.url,r.title+' ↗'));
      if(object.nmkk?.url)refs.append(ext(object.nmkk.url,'馆藏记录 ↗'));
      row.append(refs);
      plates.push(row);
    }else{
      if(record.source?.url)row.append(ext(record.source.url,object.objectId+' ↗'));
      catalog.push(row);
    }
  }
  const heading=(name,items)=>el('h2',{},[name,el('small',{text:items.length+' 件'})]);
  if(photos.length)gallery.append(heading('馆藏照片',photos),el('div',{class:'tb-photos'},photos),
    el('small',{},['摄影　Ieva Pīgozne　',ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')]));
  if(plates.length)gallery.append(heading('馆方图版',plates),el('ul',{class:'tb-plates'},plates));
  if(catalog.length)gallery.append(heading('仅有著录',catalog),el('ul',{class:'tb-index'},catalog));
  return gallery;
}
