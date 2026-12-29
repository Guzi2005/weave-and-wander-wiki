import {readFileSync} from 'node:fs';
import {lemOrigin} from '../public/library/lem-origins.js';
import {lithuanianCostume,vestPatterns} from '../public/library/lem-vest-sources.js';

const id='WW-LIMIS-LEM-AD-7241-2',origin=lemOrigin(id);
const base='/assets/research/limis/lem-ad-7241-2';
const metadataPath=base+'.json',accessed='2026-12-30';
const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
const museum=v.museum.title,license=v.digitalObjectDataList[0].licence.abbreviation+' 4.0';
const place=v.manufactureLocation.title;
const media=v.digitalObjectDataList.map((o,i)=>{
  const image=o.media.highestQualityImage;
  const [width,height]=image.resolution.split('x').map(Number);
  const title=i?'背面，弧形拼缝与六道压褶':'正面，领襟与浅色内衬';
  return {role:'source',title,label:[title,v.inventoryNo,museum,license].join('，'),width,height,
    path:base+'-'+(i+1)+'.jpg',originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
});
const details=[
  [0,'领口与内衬中缝',.475,.17,3.8],[0,'襟边与钩扣',.495,.48,6],
  [0,'腰省与前摆接缝',.312,.721,3.7],[1,'蓝色方格花与黄线',.488,.34,5.6],
  [1,'弧形侧背缝',.308,.405,3.7],[1,'袖窿包边与里布',.85,.338,4],
  [1,'后腰六道压褶',.498,.692,2.45],[1,'褶脚与折返',.574,.743,5.3]
];
const record={
  id,title:'苏瓦尔基亚蓝地横纹女马甲',category:'服装',record_type:'object',collection_id:'limis',
  revision:1,status:'已整理',names:[{lang:'lt',text:v.title}],place,date_text:'约 1930–1932 年',media,
  tagIds:[...origin.tagIds,'object-type-1-1','object-type-vest','feature-2','feature-checks',
    'feature-stripes','feature-horizontal-stripes','feature-3','feature-pressed-pleats',
    'feature-lining','feature-stiffening','feature-home-weaving'],
  related_ids:[lithuanianCostume.id,'WW-BIB-KUMPIKAITE-KOT-2014'],
  observations:['这件马甲属于小学教师 Antanina Jonkaitytė-Banionienė（1915–1986）的苏瓦尔基亚女装，与衬衫、裙子、围裙合为一套。棉、毛织物由家中织成，前襟与两侧加硬。馆方说明织造与缝制约在 1930–1932 年，制作年代栏另记约 1930 年。'],
  museumObject:{type:'马甲',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
    dimensions:'衣长 52 cm，肩宽 37.5 cm，腰宽 40 cm，下摆宽 44 cm',
    material:'棉织物、毛织物',technique:'家庭织造',heading:'馆藏说明',
    condition:'良好，穿用过，保存仔细',maker:'佚名专业裁缝，织者不详',
    detailViews:details.map(([i,title,x,y,zoom])=>({objectId:v.digitalObjectDataList[i].id,title,x,y,zoom})),
    limis:v,metadataPath},
  source:{site_id:'lem-lithuania',website_id:'limis',author:museum,title:v.title,site:'Lietuvos muziejų kolekcijos · LIMIS',
    language:'lt',documentType:'DB/OL',section:v.inventoryNo,regionLabel:'立陶宛',regionHref:'#/region/world-440',
    country:'立陶宛',place,places:[{label:'立陶宛',href:'#/region/world-440'},{label:origin.place,href:origin.href}],
    date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),accessed,license,
    url:'https://www.limis.lt/valuables/e/805307/1266187360?menuIndex=0&digitalObjectId=1313848354'},
  citations:[
    {author:'Creative Commons',title:license,url:v.digitalObjectDataList[0].licence.link,accessed},
    ...vestPatterns.flatMap(({n,pdf,description})=>[pdf,description].map((url,i)=>({
      author:'Danutė Keturakienė',title:'Lietuvių tautinis kostiumas',section:'Suvalkija, Sm '+n+', '+(i?'Liemenės aprašymas':'Liemenė, p. 1'),
      language:'lt',year:'2006',url,accessed}))),
    {author:'Eglė Kumpikaitė、Liucina Kot',title:'Patterned Woven Fabrics in Lithuanian Folk Skirts',year:'2014',language:'en',
      section:'Materials Science 20(2), 206–207',url:'https://matsc.ktu.lt/index.php/MatSc/article/download/1950/3731#page=2',accessed}
  ]
};
export function addLemVest(db){
  if(!db.records.some(r=>r.id===id||r.museumObject?.accession===v.inventoryNo||r.museumObject?.limis?.id===v.id))
    db.records.push(structuredClone(record));
}
