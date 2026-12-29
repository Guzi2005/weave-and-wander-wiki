import {readFileSync} from 'node:fs';
import {lemOrigin} from '../public/library/lem-origins.js';

const base='/assets/research/limis/lem-pad-1079-';
const prefix='WW-LIMIS-LEM-PAD-1079-';
const accessed='2026-12-30';
const descriptions=[
  '馆方将这件裙子记为依传统裙样改制的现代款，属于一套风格近似苏瓦尔基亚（Suvalkija）服饰的套装。LBM 修复工坊依据 Vitalija Lamauskaitė 的设计制作。',
  '馆方将这件围裙记为依传统围裙改制的现代款，属于一套风格近似苏瓦尔基亚（Suvalkija）服饰的套装。LBM 修复工坊依据 Vitalija Lamauskaitė 的设计制作。'
];
const records=[1,2].map(n=>{
  const apron=n===2,id=prefix+n,origin=lemOrigin(id);
  const metadataPath=base+n+'.json';
  const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
  const museum=v.museum.title,license=v.digitalObjectDataList[0].licence.abbreviation+' 4.0';
  const media=v.digitalObjectDataList.map((o,i)=>{
    const image=o.media.highestQualityImage;
    const [width,height]=image.resolution.split('x').map(Number);
    const title=apron?['正面，五排彩花','背面，布带打结'][i]:['平整前片与腰头接色','后腰密褶与裙摆'][i];
    return {role:'source',title,label:[title,museum,license].join('，'),width,height,path:base+n+'-'+(i+1)+'.jpg',
      originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
  });
  const details=apron?[[0,'腰头与收褶',.495,.108,3.2],[0,'蓝白渐变花',.42,.557,4.8],[0,'单色与渐变毛线',.57,.715,2.5],[1,'后腰白布结',.508,.085,4.2]]:
    [[0,'腰头换色',.55,.053,4.2],[0,'红绿窄条与金黄双边',.46,.53,2.5],[1,'后腰的褶根',.483,.121,2.5],[1,'下摆褶谷',.545,.908,2.4]];
  const date=v.inventoryInfo.publicationDateTime.slice(0,10),place=v.manufactureLocation.title;
  return {id,category:'服装',record_type:'object',collection_id:'limis',title:apron?'横带彩花毛围裙':'红绿地彩条毛裙',
    names:[{lang:'lt',text:v.title}],related_ids:[prefix+(3-n)],revision:1,status:'已整理',
    tagIds:[...origin.tagIds,'object-type-1-2','feature-wool-yarn','feature-gathers',
      ...(apron?['object-type-apron','feature-ties','feature-flower-motif','feature-horizontal-stripes','feature-machine-sewn','feature-flower-inlay']:['feature-vertical-stripes'])],
    place,date_text:'1979',media,observations:[descriptions[n-1]],
    museumObject:{type:apron?'围裙':'裙',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
      dimensions:apron?'长 67 cm，宽 108 cm':'长 94 cm，宽 298 cm',material:'羊毛线',
      technique:apron?'工匠织造、机缝、挑花织造（kaišytinis audimas）':'工匠织造',
      condition:'良好',heading:'馆藏说明',maker:'LBM 修复工坊',designer:'Vitalija Lamauskaitė',
      detailViews:details.map(([i,title,x,y,zoom])=>({objectId:v.digitalObjectDataList[i].id,title,x,y,zoom})),
      limis:v,metadataPath},
    source:{site_id:'lem-lithuania',website_id:'limis',author:museum,title:v.title,site:'Lietuvos muziejų kolekcijos · LIMIS',
      language:'lt',documentType:'DB/OL',section:v.inventoryNo,regionLabel:'立陶宛',regionHref:'#/region/world-440',
      country:'立陶宛',place,places:[{label:'立陶宛',href:'#/region/world-440'},{label:origin.county,href:origin.href}],
      date,modified:v.inventoryInfo.updateDateTime.slice(0,10),accessed,license,
      url:'https://www.limis.lt/valuables/e/805307/'+v.id+'?menuIndex=0&digitalObjectId='+v.digitalObjectDataList[apron?0:1].id},
    citations:[
      {author:'Lietuvos etnografijos muziejus',title:'Svarbi informacija',url:'https://lemu.lt/svarbi-informacija/',accessed},
      {author:'Lietuvos nacionalinis kultūros centras',title:'Suvalkija',language:'lt',url:'https://www.lnkc.lt/eknygos/lt_kostiumas/HTML/Suvalkija/s_ivadas.htm',accessed},
      {author:'Lietuvos nacionalinis kultūros centras',title:'The Clothing of Suvalkija',language:'en',url:'https://www.lnkc.lt/eknygos/eka/costume/cost_suvalkija.html',accessed},
      {author:'Creative Commons',title:license,url:v.digitalObjectDataList[0].licence.link,accessed}
    ]};
});

export function addLemCostume(db){
  for(const item of records){
    if(!db.records.some(r=>r.id===item.id||r.museumObject?.accession===item.museumObject.accession))db.records.push(structuredClone(item));
  }
}
