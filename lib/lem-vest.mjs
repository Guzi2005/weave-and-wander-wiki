import {flowers} from '../public/library/lem-7241-apron.js';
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
function companionSkirt(){
  const id='WW-LIMIS-LEM-AD-7241-3',origin=lemOrigin(id);
  const base='/assets/research/limis/lem-ad-7241-3',metadataPath=base+'.json';
  const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
  const place=v.manufactureLocation.title,museum=v.museum.title;
  const license=v.digitalObjectDataList[0].licence.abbreviation+' 4.0';
  const media=v.digitalObjectDataList.map((o,i)=>{
    const image=o.media.highestQualityImage;
    const [width,height]=image.resolution.split('x').map(Number);
    const title=i?'裙料局部，褐底与蓝底花带':'裙身全貌，腰褶与下摆';
    return {role:'source',title,label:[title,v.inventoryNo,museum,license].join('，'),width,height,
      path:base+'-'+(i+1)+'.jpg',originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
  });
  const details=[[0,'腰口收褶',.49,.1,3.9],[0,'裙摆与条带次序',.45,.893,2.1],
    [1,'褐底黄花',.655,.48,8],[1,'蓝底黄花',.38,.48,8],
    [1,'蓝白细线和红绿边条',.68,.64,10],[1,'褐边与黄绿细条',.356,.72,10],
    [1,'灰褐底布交织',.52,.52,9],[1,'下缘折线',.165,.91,4]];
  return {id,title:'苏瓦尔基亚双色花带竖纹裙',category:'服装',record_type:'object',collection_id:'limis',
    revision:1,status:'已整理',names:[{lang:'lt',text:v.title}],place,date_text:'约 1930–1932 年',media,
    tagIds:[...origin.tagIds,'object-type-1-2','feature-2','feature-stripes','feature-vertical-stripes',
      'feature-3','feature-gathers','feature-home-weaving','feature-wool-yarn'],
    related_ids:[record.id,'WW-BIB-KUMPIKAITE-KOT-2014'],
    observations:['馆方说明译文。苏瓦尔基亚女装套装中的裙子，套装由衬衫、裙子、马甲、围裙四部分组成。家庭织造，棉，以细羊毛作纬。约 1930–1932 年织成并缝制。套装曾属小学教师 Antanina Jonkaitytė-Banionienė（1915–1986）。'],
    museumObject:{type:'裙',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
      dimensions:'长 87.5 cm，腰宽 33 cm，下摆宽 101.5 cm',material:'棉、细羊毛纬线',technique:'家庭织造',
      heading:'馆藏说明',condition:'套装穿用过，照管仔细，裙子状况良好',maker:'佚名专业裁缝，织者不详',
      detailViews:details.map(([i,title,x,y,zoom])=>({objectId:v.digitalObjectDataList[i].id,title,x,y,zoom})),
      limis:v,metadataPath},
    source:{site_id:'lem-lithuania',website_id:'limis',author:museum,title:v.title,site:record.source.site,
      language:'lt',documentType:'DB/OL',section:v.inventoryNo,regionLabel:'立陶宛',regionHref:'#/region/world-440',
      country:'立陶宛',place,places:[{label:'立陶宛',href:'#/region/world-440'},{label:origin.place,href:origin.href}],
      date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),accessed,license,
      url:'https://www.limis.lt/valuables/e/805307/1266188172?menuIndex=0&digitalObjectId=1313849094'},
    citations:[{author:'Creative Commons',title:license,url:v.digitalObjectDataList[0].licence.link,accessed},record.citations.at(-1)]};
}
function companionApron(){
  const id='WW-LIMIS-LEM-AD-7241-1',origin=lemOrigin(id);
  const base='/assets/research/limis/lem-ad-7241-1',metadataPath=base+'.json';
  const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
  const place=v.manufactureLocation.title,file=v.digitalObjectDataList[0],image=file.media.highestQualityImage;
  const [width,height]=image.resolution.split('x').map(Number);
  const license=file.licence.abbreviation+' 4.0',title='围裙正面，四排挑花与灰色系带';
  const views=[...flowers.map(([x,y,,,,,label])=>[label+'花',x,y,3.87]),
    ['左侧系带接头',295,194,3.9],['右侧系带接头',1551,120,3.9],['腰头与上排花',930,232,2.2],
    ['格带与两侧细白线',1190,1051,4.4],['白色花心与挑线',1323,775,8],['下摆收边',1173,1996,4.8]];
  return {id,title:'苏瓦尔基亚蓝地十二花围裙',category:'服装',record_type:'object',collection_id:'limis',
    revision:1,status:'已整理',names:[{lang:'lt',text:v.title}],place,date_text:'约 1930–1932 年',
    media:[{role:'source',title,label:[title,v.inventoryNo,v.museum.title,license].join('，'),width,height,
      path:base+'-1.jpg',originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'}],
    tagIds:[...origin.tagIds,'object-type-1-2','object-type-apron','feature-2','feature-flower-motif',
      'feature-stripes','feature-horizontal-stripes','feature-checks','feature-ties','feature-home-weaving',
      'feature-flower-inlay','feature-wool-yarn','feature-skaistgijos'],
    observations:['苏瓦尔基亚女式民族服装中的围裙。全套由衬衫、裙子、马甲和围裙四部分组成。家庭织造，棉织物以羊毛作纬，用 skaistgijos 羊毛线挑花。约 1930–1932 年织成并缝制。这套服装曾属小学教师 Antanina Jonkaitytė-Banionienė（1915–1986）。'],
    museumObject:{type:'围裙',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
      dimensions:'长 77 cm（2026-09-29 测量），腰宽 51 cm，下摆宽 71 cm',material:'棉、羊毛纬线、skaistgijos 羊毛线',
      technique:'家庭织造、挑花织造（kaišytinis audimas）',heading:'馆藏说明译文',
      condition:'套装穿用过，保管仔细，围裙状况很好',maker:'佚名专业裁缝，织者不详',
      detailViews:views.map(([title,x,y,zoom])=>({objectId:file.id,title,x:x/width,y:y/height,zoom})),limis:v,metadataPath},
    source:{...record.source,author:v.museum.title,title:v.title,section:v.inventoryNo,place,license,
      date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),
      url:'https://www.limis.lt/valuables/e/805307/'+v.id+'?menuIndex=0&digitalObjectId='+file.id},
    citations:[{author:'Creative Commons',title:license,url:file.licence.link,accessed}]};
}
const skirt=companionSkirt(),apron=companionApron();
export function addLemVest(db){
  const members=[record,skirt,apron].map(item=>{
    const existing=db.records.find(r=>r.id===item.id||r.museumObject?.accession===item.museumObject.accession||
      String(r.museumObject?.objectId??r.museumObject?.limis?.id)===item.museumObject.objectId);
    if(existing)return existing;
    const copy=structuredClone(item);
    db.records.push(copy);
    return copy;
  });
  for(const item of members){
    const ids=item.related_ids??=[];
    for(const other of members)if(item!==other&&!ids.includes(other.id))ids.push(other.id);
  }
}
