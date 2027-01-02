import {museumImages} from './fu-museum-images.mjs';
import objects from './fu-objects.json' with {type:'json'};
import {fuCurators,fuMuseums,fuOrigin,fuTags,roomNames} from '../public/library/fu-index.js';
import {fuRooms} from '../public/library/fu-rooms.js';
import {fuPlaces} from '../public/library/fu-places.js';

const accessed='2026-12-30';
const dataset='WW-BIB-FU-15668562', gazetteer='WW-BIB-FU-15668712';
function paper(id,title,foreign,author,file,cover){
  const number=id.split('-').pop();
  const doi='10.5281/zenodo.'+number;
  const pdf='https://zenodo.org/records/'+number+'/files/'+file;
  const source={title:foreign,author,year:'2025',language:'en',documentType:'DS',publisher:'Finno-Ugric Data Sharing Space',
    url:'https://doi.org/'+doi,accessed,license:'CC BY 4.0'};
  return {id,title,category:'其他',status:'已整理',revision:1,record_type:'object',collection_id:'costume_books',
    bookTitles:{chinese:title,foreign,language:'en'},source,place:'拉脱维亚',notes:'出版年：2025\nDOI：'+doi+'\n语言：英语',
    citations:[source,{...source,url:pdf,section:'PDF 全文'}],readingLinks:[['公开全文',pdf]],
    media:[{role:'source',label:'封面',path:'/assets/research/fu/'+cover+'.pdf.webp',originalUrl:pdf+'#page=1'}],
    coverSource:pdf+'#page=1',coverNote:'原版 PDF 第 1 页 · CC BY 4.0'};
}
const study=paper(dataset,'利沃尼亚传统服饰关联开放数据集','Linked Open Datasets on Traditional Livonian Clothing',
  'Ieva Pīgozne、Daniel Antal、Anna Márta Mester、Asmah Federico','lod_traditional_livonian_clothing.pdf','guide');
const places=paper(gazetteer,'重绘利沃尼亚海岸','Remapping the Livonian Coast: A Multilingual Gazetteer of the Settlements of Northern Kurzeme',
  'Daniel Antal、Anna Márta Mester、Ieva Pīgozne','Remapping_the_Livonian_Coast.pdf','15668712');
study.related_ids=[gazetteer];
const cite=(title,url,section,author)=>({title,url,section,author,accessed});
function build({id,title,media,owner,code,alt,en,lang,...o}){
  if(!media.length)media=museumImages(id);
  const repository=fuMuseums[owner];
  const museumObject={...o,accession:code,repository,placeRole:o.role,type:o.kind,material:o.materials.join('、'),technique:o.techniques.join('、')};
  const citations=o.links.map(([k,n])=>cite(roomNames[k],fuRooms[k].url,'图廊第 '+n+' 幅',fuCurators));
  const catalogue=o.catalogue&&cite(alt||code||title,o.catalogue,code,repository);
  if(catalogue)citations.push(catalogue);
  const related_ids=[];
  if(o.page){
    citations.push({...study.source,url:study.readingLinks[0][1]+'#page='+o.page,section:'第 '+o.page+' 页 · '+code});
    related_ids.push(dataset);
  }
  if(o.group==='利沃尼亚'&&o.places.some(n=>fuPlaces.some(p=>p.name===n)))related_ids.push(gazetteer);
  for(const q of new Set([o.fu,...media.map(m=>m.qid)].filter(Boolean)))
    citations.push(cite('Finno-Ugric Dataspace · '+q,fuOrigin+'Item:'+q,code||title,'Reprex'));
  if(o.tb)citations.push(cite('TextileBase · '+o.tb,'https://reprexbase.eu/textilebase/Item:'+o.tb,code,'TextileBase'));
  for(const m of media){
    if(m.commons)citations.push(cite('Wikimedia Commons · '+m.label,m.commons,m.license,m.credit));
    m.role='source';
    m.title=(code?code+' · ':'')+title+(media.length>1?' · '+m.label:'');
  }
  const origin=catalogue||citations[0];
  const source={...origin,site:catalogue?repository:'Finno-Ugric Dataspace',site_id:owner||undefined,website_id:o.catalogue?.startsWith('https://gyujtemeny.neprajz.hu/')?'neprajz-collection':'fu-dataspace',
    license:[...new Set(media.map(m=>m.license))].join('、'),
    places:o.places.flatMap(label=>{
      const p=fuPlaces.find(p=>p.name===label);
      return p?[{label,href:p.href}]:[];
    })};
  const record={id,title:code?code+' · '+title:title,record_type:'object',category:o.kind==='摄影'?'图像':'服装',
    collection_id:'fu-clothing',status:'已整理',revision:1,source,museumObject,media,citations,related_ids,
    place:o.places.join(' · '),date_text:o.date?o.era+' · '+o.date:'',names:[...(alt?[{text:alt,lang}]:[]),...(en?[{text:en,lang:'en'}]:[])]};
  record.tagIds=[...(media.length?['representation-2']:[]),...fuTags(record).map(x=>x.id)];
  return record;
}
export function addFuClothing(db){
  const used=new Set(db.records.map(r=>r.id));
  for(const paper of [study,places])if(!used.has(paper.id))db.records.push(structuredClone(paper));
  for(const row of objects)if(!used.has(row.id))db.records.push(build(structuredClone(row)));
}
