import {catalogueEntry} from './latgale-catalogue.mjs';
import rows from './latgale.json' with {type:'json'};
import {garmentMuseum} from '../public/library/latgale-museums.js';
import {garmentPlace} from '../public/library/latgale-places.js';
import {garmentTags,groups,latgaleTitle,latgaleSource} from '../public/library/latgale-tags.js';

// Q141 → Q232, Q233, Q234. Membership follows the three "has part(s)" lists.
// Individual "part of" statements sometimes point to Q141 instead of the subset.
const accessed='2026-12-29';
const photographer='Ieva Pīgozne';
const terms={
  '1st half of the 19th century':'19世纪上半叶','2nd half of the 19th century':'19世纪下半叶',
  'end of the 19th century':'19世纪末','festive wear':'节庆服','daily wear':'日常服',
  'Latvian women':'拉脱维亚女性','Latvian men':'拉脱维亚男性','peasant man':'男农民','peasant woman':'女农民',
  'plain weave':'平纹','pattern weave':'花纹织','twill weave':'斜纹','hand sewing':'手缝','machine sewing':'机缝',
  'tunic cut':'通身式剪裁','place of collection':'采集地','place of use':'使用地',
  linen:'亚麻',cotton:'棉',wool:'羊毛',red:'红色',black:'黑色',white:'白色',green:'绿色',blue:'蓝色'
};
const zh=key=>terms[key];
const ref=(title,url,author='Textilebase')=>({title,url,author,accessed,language:'en'});

// The printed page numbers in the captions differ from the PDF page numbers.
const series='https://emuzejs.lnvm.lv/admin/media/pages/resursi/petijumi-un-izdevumi/izdevumi/latviesu-tautasterpi/';
const volumes={
  I:series+'latviesu-tautasterpi-i-vidzeme/68b3aeb00b-1615418865/vidzeme-tautasterpi.pdf',
  III:series+'latviesu-tautasterpi-iii-zemgale/9f43356563-1615419836/zemgale-tautasterpi.pdf'
};
function plate(volume,page,figures,pdfPage){
  return {bookId:'WW-BIB-LTT-'+volume,title:`Latviešu tautas tērpi ${volume} · 第 ${page} 页 · 图 ${figures}`,url:volumes[volume]+'#page='+pdfPage};
}
const museumPhotos={
  'CVVM 12665':[plate('I',188,'464',191),plate('I',189,'465–466',192)],
  'CVVM 12667':[plate('I',164,'416',167)],
  'CVVM 177640':[plate('I',176,'439–440',179)],
  'CVVM 12765':[plate('III',274,'171–173',275)],
  'CVVM 172286':[plate('III',275,'174–176',276)],
  'CVVM 10765':[{title:'国家馆藏目录 · Brunči（馆方缩略图）',url:catalogueEntry('CVVM 10765').thumbnail}]
};

function garment(row){
  const {qid,group,accession,img,original,revision}=row;
  const nmkk=catalogueEntry(accession);
  const places=[...new Set([...row.places,...(nmkk?.map?[nmkk.map]:[])])];
  const skirt=group==='Q234',male=group==='Q233';
  const type=skirt?'裙装':'衬衫';
  const use=zh(row.use)||(skirt?'节庆服':'');
  const title=accession+' · '+(male?'男子':'女子')+use.replace(/服$/,'')+type;
  const museum=garmentMuseum(row.owner);
  const locations=places.map(garmentPlace);
  const merge=key=>[...new Set([...row[key].map(zh),...(nmkk?.[key]||[])])];
  const materials=merge('materials'),techniques=merge('techniques'),colors=merge('colors');
  const wearers=row.wearers.map(zh);
  // Six descriptions give only a lower bound. Keep the separate time statement, even when it differs.
  const textileDate=row.lower?row.lower+'年或以后':zh(row.date);
  const date_text=nmkk?.id===1098626?textileDate+'（Textilebase）／1950年（NMKK）':textileDate;
  const museumObject={
    objectId:qid,accession,group,type,original,nmkk,textileDate,maker:nmkk?.maker,dimensions:nmkk?.dimensions,
    originalPlaces:row.places,repository:museum.title,nativeRepository:row.owner,
    places,placeRole:zh(row.role)||'著录地点',use,wearers,materials,techniques,colors,cut:zh(row.cut),
    material:materials.join('、'),technique:techniques.join('、'),photoReferences:museumPhotos[accession],
    timeStatement:row.lower?row.date:undefined,associated:row.associated,partOf:row.partOf,
    sourceRevision:revision,doi:img?.doi
  };
  const source={...ref(original,latgaleSource+qid),site_id:museum.id,website_id:'textilebase',site:'Textilebase',
    country:'拉脱维亚',regionLabel:'拉脱维亚',regionHref:'#/region/world-428',
    places:[{label:'拉脱维亚',href:'#/region/world-428'},...locations.map(({label,href})=>({label,href}))]};
  const citations=[
    ref(groups[group]+' · '+group,latgaleSource+group),
    ref(latgaleTitle+' · Q141',latgaleSource+'Q141'),
    ref('著录版本 '+revision,'https://reprexbase.eu/textilebase/index.php?title=Item:'+qid+'&oldid='+revision)
  ];
  const media=[];
  if(nmkk)citations.push({...ref(nmkk.name+' · '+accession+' · '+nmkk.id,nmkk.url,'NMKK'),language:'lv',section:'Apraksts'});
  if(img){
    const [width,height]=img.pixels;
    media.push({role:'source',label:'全貌',title,width,height,path:'/assets/research/latgale/'+img.file,originalUrl:img.originalUrl});
    citations.push(ref('Wikimedia Commons · '+img.file,'https://commons.wikimedia.org/wiki/File:'+img.file,photographer),
      ref('Zenodo · '+img.doi,'https://doi.org/'+img.doi,photographer));
    // Textilebase cites the concept DOI. Commons links to the specific deposited file.
    if(!img.doi.endsWith('.'+img.zenodo))citations.push(ref('Zenodo · 照片版本 '+img.zenodo,'https://zenodo.org/records/'+img.zenodo,photographer));
  }else if(accession==='CVVM 12753'){
    // Original JPEG embedded in the authors' CC BY preprint, printed p. 12.
    const authors='Daniel Antal, Ieva Pīgozne';
    media.push({role:'source',label:'领口与肩部局部',title:title+' · 领口与肩部局部',width:1147,height:718,
      path:'/assets/research/latgale/CVVM_12753.jpg',originalUrl:'https://zenodo.org/records/16914850/files/txb-preprint.pdf#page=13'});
    citations.push(ref('Zenodo · 预印本第 12 页图 1 · 摄影 Ieva Pīgozne','https://zenodo.org/records/16914850',authors),
      ref('Linking Garments to Knowledge · Culture Crossroads 31 (2025), p. 131, fig. 1','https://doi.org/10.55877/cc.vol31.571',authors));
  }
  if(media.length){
    museumObject.photographer=photographer;
    source.license='CC BY 4.0';
    citations.push(ref('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','Creative Commons'));
  }
  const record={id:'WW-TB-'+qid,title,record_type:'object',category:'服装',collection_id:'latgale',
    revision:1,status:'已整理',date_text,place:row.places.join(' · '),museumObject,media,source,citations,
    names:[...(nmkk?[{lang:'lv',text:nmkk.name}]:[]),{lang:'en',text:original}]};
  const books=new Set((museumObject.photoReferences||[]).map(r=>r.bookId).filter(Boolean));
  if(accession==='CVVM 12753')books.add('WW-BIB-TXB-2025');
  if(books.size)record.related_ids=[...books];
  record.tagIds=['world-428','lv-latgale',skirt?'object-type-1-2':'object-type-1-1',
    ...(media.length?['representation-2']:[]),...garmentTags(record).map(tag=>tag.id)];
  return record;
}

export function addLatgale(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const row of rows){
    if(!ids.has('WW-TB-'+row.qid))db.records.push(garment(row));
  }
}
