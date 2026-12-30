import issues from './lt-covers.json' with {type:'json'};
import {fdcHref,stampsHref} from './image-navigation.js';

const front='https://www.limis.lt/api/media/image/190000006889891/190000007173278/false';
const title='2015年——民族志区域年';
export const cover2015={
  id:'postcard-lt-2015',category:'first-day-covers',coverId:'lt-2015',title:title+'首日封',postalCover:true,
  original:'Neženklinis pirmos dienos vokas „2015-ieji Etnografinių regionų metai“, 2015 m. liepos 18 d.',
  place:['立陶宛','#/region/world-440'],year:'2015-07-18',designer:'Roma Auškalnytė',
  keywords:'民族学地区 民族志地区 VDKM S 26337/2 VDKM GEK 25307/2 FDC 2015–11 维尔纽斯',
  credit:'维陶塔斯大帝战争博物馆 · LIMIS',
  source:'https://www.limis.lt/valuables/e/805446/190000006889891?digitalObjectId=190000007173276',
  scansByFace:[{id:'front',title:title+'首日封正面',original:front,cover:front,ratio:'1888/1336'}],plates:[]
};
export const coverHref=fdcHref+'&cover='+cover2015.coverId;
export const sheetHref=stampsHref+'&series=set-lt020-2015';
export function districtPath(district){
  return [cover2015.place,[district.name,district.href]];
}
// Transcribed from the lower margin of each WNS scan, in sheet order.
export const sheetRegions=[
  ['LT020.2015','MINOR','小立陶宛','Mažoji Lietuva'],
  ['LT021.2015','ZEMAITIJA','萨莫吉希亚','Žemaitija'],
  ['LT022.2015','AUKSTAITIJA','奥克施泰蒂亚','Aukštaitija'],
  ['LT023.2015','SUVALKIJA','苏瓦尔基亚','Suvalkija'],
  ['LT024.2015','DZUKIJA','祖基亚','Dzūkija']
].map(([code,key,name,lt])=>({
  code,name,lt,record:'WW-4DC-LT-'+key,href:'#/asset/WW-4DC-LT-'+key,
  stamp:stampsHref+'&stamp=wns-lt-'+code.slice(2).replace('.','-'),
  image:'/library/stamps/wns-'+code+'.webp'
}));

// Lietuvos paštas product catalogue, checked 2026-12-30. Link the publisher's front scans only.
export const postalIssues=issues.map(row=>{
  const {date,name,original,source,image,width,height,numbers}=row;
  const coverId='lt-'+date,title=name+'首日封';
  const districts=row.regions.map(key=>sheetRegions.find(r=>r.record==='WW-4DC-LT-'+key));
  return {
    id:'fdc-'+coverId,category:'first-day-covers',coverId,title,original,postalCover:true,
    href:fdcHref+'&cover='+coverId,place:cover2015.place,year:date,credit:'Lietuvos paštas',source,
    districts,numbers,keywords:[...numbers,...districts.map(r=>r.lt),'立陶宛邮政','PDV'].join(' '),
    scansByFace:[{id:'front',title:title+'正面',original:image,cover:image,ratio:width+'/'+height,width,height}],plates:[]
  };
});
export const coverForNumber=new Map(postalIssues.flatMap(c=>c.numbers.map(n=>[n,c])));
export function firstDayCoverSidebar(number){
  const issue=coverForNumber.get(number);
  if(issue)return postalSidebar('关联首日封',issue.href,issue.title,issue.scansByFace[0].original);
  if(!sheetRegions.some(r=>r.code===number))return '';
  const thumb='https://www.limis.lt/api/media/image/190000006889891/190000007173280/false';
  const strip=sheetRegions.map(r=>`<img src="${r.image}" alt="">`).join('');
  return `<template data-source-site><div class="rm-toc-site"><small>关联首日封</small>
    <a class="rm-site-brand fdc-reference" href="${coverHref}">
      <div class="fdc-preview">
        <div class="fdc-stamps">${strip}<small>封上贴票</small></div>
        <img width="800" height="566" src="${thumb}" data-cover-original="${front}" alt="">
      </div>
      <span>${cover2015.title}</span>
    </a></div></template>`;
}

export function postalSidebar(label,href,text,src){
  return `<template data-source-site><div class="rm-toc-site"><small>${label}</small>
    <a class="rm-site-brand" href="${href}"><img src="${src}" alt="${text}"><span>${text}</span></a></div></template>`;
}
