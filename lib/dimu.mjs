import {readFileSync} from 'node:fs';

const folder='/assets/research/digitaltmuseum/';
const metadataPath=folder+'bm78875.json';
const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
const place='瑞典西约特兰历史省 Marks härad 的 Kungsäter';
const accessed='2026-12-30';
const captions=['前中平幅','翻起的下摆与内贴边','腰头与褶组','裙面织纹','贴边的棕白花纱','背面褶量'];
const record={
  id:'WW-DIMU-BM78875',title:'Kungsäter 绿条纹褶裙',names:[{lang:'sv',text:v.title}],
  category:'服装',record_type:'object',collection_id:'digitaltmuseum',status:'已整理',revision:1,
  place,date_text:'约 1860—1900 年',
  tagIds:['world-752','se-vastergotland','se-marks-harad','se-kungsater','object-type-1-2',
    'feature-2','feature-stripes','feature-3','feature-flat-pleats','feature-plain-weave','feature-hem-facing','feature-hand-sewn','feature-hook-eye'],
  media:v.photos.map(({size:[width,height],original,credit},i)=>({
    role:'source',title:captions[i],label:[captions[i],credit,v.license].join(' / '),
    path:folder+'bm78875-'+(i+1)+'.webp',width,height,originalUrl:original
  })),
  museumObject:{type:'裙',original:v.title,accession:v.identifier,objectId:v.dimuCode,dimensions:'长 94 cm，宽 283 cm，腰头围长 80 cm、宽 2.5 cm，褶组 5 组，各宽 10 cm，内贴边宽 17.3 cm',
    material:'棕色棉经，黑、绿、白色毛纬，棉布贴边',technique:'平纹，手缝',heading:'腰褶与内贴边',dimu:v,metadataPath},
  observations:['裙子前中留出平整的一幅。其余褶量分五组收进腰头，每组宽 10 厘米，中间一个平褶，两旁各一个小褶。同料腰头长 80 厘米、宽 2.5 厘米，以钩扣和扣眼扣合。裙摆内侧沿底边缝了一圈宽 17.3 厘米的棉布。棕、橙、白三色条纹间，棕条里还织入了棕白相间的段染纬纱。'],
  source:{site_id:'boras-museums',website_id:'digitaltmuseum',author:v.institution,title:v.title,
    site:'DigitaltMuseum',language:'sv',documentType:'DB/OL',section:v.identifier,
    regionLabel:'瑞典',regionHref:'#/region/world-752',country:'瑞典',place,places:[{label:'瑞典',href:'#/region/world-752'}],
    coordinates:{lat:57.31667,lng:12.56667,label:'使用地 Kungsäter（聚落定位）'},
    date:v.datePublished,modified:v.dateUpdated,accessed,url:v.url,license:v.license},
  citations:[{author:'Creative Commons',title:v.license,url:v.licenseUrl,accessed},
    {author:'GeoNames',title:'Kungsäter (SE, PPL)',url:'https://download.geonames.org/export/dump/SE.zip',accessed}]
};
export function addDimuRecords(db){
  if(!db.records.some(r=>r.id===record.id))db.records.push(structuredClone(record));
}
