import {readFileSync} from 'node:fs';
import {lemOrigin} from '../public/library/lem-origins.js';

const id='WW-LIMIS-LEM-AD-631',origin=lemOrigin(id);
const base='/assets/research/limis/lem-ad-631',metadataPath=base+'.json';
const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
const [file]=v.digitalObjectDataList,image=file.media.highestQualityImage;
const [width,height]=image.resolution.split('x').map(Number);
const license='CC BY-NC-SA 4.0',museum=v.museum.title,place=v.manufactureLocation.title;
const accessed='2026-12-30',url='https://www.limis.lt/valuables/e/805307/'+v.id;
const item={
  id,category:'布艺',record_type:'object',collection_id:'limis',title:'红白菱格小玫瑰纹挑织带',
  names:[{lang:'lt',text:v.title}],revision:1,status:'已整理',place,date_text:'1920',
  related_ids:['WW-BIB-LT-TUMENAS-2003','WW-IMG-LT-TUMENAS-10'],
  patternReferences:[
    {id:'WW-PAT-LT-10',title:'立陶宛挑织带',part:'纹样索引'},
    {id:'WW-PAT-LT-10-01',title:'01 菱形',part:'外框形态对照'},
    {id:'WW-PAT-PROOF-LT-10-03',title:'03 小玫瑰（试作）',part:'花心形态对照'}
  ],
  tagIds:[...origin.tagIds,'object-type-pickup-band','feature-wool-yarn','feature-linen-yarn','feature-pickup-weaving',
    'feature-warp-fringe','feature-diamond-grid','feature-rozele','feature-horizontal-stripes'],
  media:[{role:'source',path:base+'-1.jpg',title:'折回处与两端穗束',label:'Juosta，'+museum+'，'+license,width,height,
    originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'}],
  observations:['染纱后，用亚麻线和羊毛线整经，织成带子。两端的穗子由未织入的经线和靠近带端织入的彩色线束组成。'],
  museumObject:{type:'挑织带',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
    dimensions:'全长 282 cm，宽 7 cm（1967 年测量）',material:'亚麻线、家制羊毛线、工厂羊毛线',
    technique:'挑织（rinktinis audimas）',condition:'良好，织物无明显变化',heading:'馆录制作过程（译文）',
    maker:'不详',limis:v,metadataPath,detailViews:[
      ['浅地红花',1350,735,7],['红地浅花',1064,997,7],['双色换面与折返',1146,317,4.4],
      ['彩色织边',1161,916,8],['带端横档与穗根',1564,722,6],['彩色线束与散经',1750,602,3.8]
    ].map(([title,x,y,zoom])=>({objectId:file.id,title,x:x/width,y:y/height,zoom}))},
  source:{site_id:'lem-lithuania',website_id:'limis',author:museum,title:v.title,site:'Lietuvos muziejų kolekcijos (LIMIS)',
    language:'lt',documentType:'DB/OL',section:v.inventoryNo,regionLabel:'立陶宛',regionHref:'#/region/world-440',
    country:'立陶宛',place,places:[{label:'立陶宛',href:'#/region/world-440'},{label:origin.county,href:origin.href},
      {label:origin.ethnic.place,href:origin.ethnic.href}],
    date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),accessed,license,url},
  citations:[{author:'Creative Commons',title:license,url:file.licence.link,accessed},
    {author:'Vytautas Tumėnas',title:'Baltiškų juostų simbolių sistemos paieškos',language:'lt',year:'2003',section:'第 29 页，表 10',
      url:'https://etalpykla.lituanistika.lt/object/LT-LDB-0001%3AJ.04~2003~1367161664617/J.04~2003~1367161664617.pdf#page=9',accessed}]
};

export function addLemBand(db){
  if(!db.records.some(r=>r.id===id||r.museumObject?.accession===v.inventoryNo||r.museumObject?.objectId===String(v.id)))
    db.records.push(structuredClone(item));
}
