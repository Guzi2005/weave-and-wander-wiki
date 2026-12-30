import {readFileSync} from 'node:fs';

const metadataPath='/assets/research/limis/sam-eo-23.json';
const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
const file=v.digitalObjectDataList[0],image=file.media.highestQualityImage;
const id='WW-LIMIS-SAM-EO-23',accessed='2026-12-31';
const source={site_id:'sam-lt',website_id:'limis',author:v.museum.title,title:v.title,site:'LIMIS',language:'lt',
  documentType:'DB/OL',section:v.inventoryNo,regionLabel:'立陶宛',regionHref:'#/region/world-440',country:'立陶宛',
  date:'2017-03-29',modified:'2025-06-03',accessed,license:'公有领域标记 1.0',
  url:'https://www.limis.lt/valuables/e/805391/'+v.id+'?digitalObjectId='+file.id};
const common={category:'服装',collection_id:'limis',revision:1,status:'试作',date_text:'20 世纪 20 年代',
  source,citations:[{author:'Creative Commons',title:source.license,url:file.licence.link,accessed}]};
const parts=[
  ['necklace','双圈琥珀项链',[]],
  ['vest','格纹褶摆马甲',['object-type-vest','feature-checks']],
  ['skirt','同料格纹半裙',['object-type-1-2','feature-checks']],
  ['belt','长垂织带与流苏',['object-type-pickup-band']],
  ['apron','五道花带围裙',['object-type-apron','feature-horizontal-stripes']]
].map(([key,title,tagIds])=>({...common,id:id+'-'+key.toUpperCase(),parent_id:id,record_type:'component',
  title,tagIds,related_ids:[id],media:[],names:[],observations:[]}));
const ensemble={...common,id,title:'沙特里娅·拉加娜的民族女装',record_type:'ensemble',names:[{lang:'lt',text:v.title}],
  related_ids:parts.map(p=>p.id),tagIds:['world-440','feature-wool-yarn','feature-pickup-weaving',...new Set(parts.flatMap(p=>p.tagIds))],
  media:[{role:'source',title:'正面全身',label:v.museum.title+' · '+v.inventoryNo+' · PD',width:781,height:2048,
    path:'/assets/research/limis/limis-'+file.id+'.jpg',originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'}],
  observations:['这套民族女装曾属于立陶宛作家沙特里娅·拉加娜（玛丽娅·佩奇考斯凯特）。',
    '馆方将整套服装的制作年代记为 20 世纪 20 年代，材料合列亚麻布、缎子、棉线、工厂生产的毛线和琥珀。'],
  museumObject:{original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),limis:v,metadataPath,
    material:'亚麻布、缎子、棉线、毛线、琥珀',technique:'织造、缝制、打磨、钻孔、穿串、挑织',
    passageRefs:['说明首段','制作年代及材料栏'],modelStatus:'五件合穿试作 · 待两轮审定'}};

export function addSamCostume(db){
  const existing=db.records.find(r=>r.id===id||r.museumObject?.accession===v.inventoryNo||r.source?.url===source.url);
  if(existing&&existing.id!==id)return;
  for(const r of [ensemble,...parts])if(!db.records.some(t=>t.id===r.id))db.records.push(structuredClone(r));
}
