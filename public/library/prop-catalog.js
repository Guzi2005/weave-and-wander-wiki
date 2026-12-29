import {geography} from './geography.js';

export const propsHref='#/model-assets';
export const propFilter=tag=>propsHref+'?tag='+encodeURIComponent(tag);
const folder='/assets/guide/props/';

export const props=[{
  id:'WW-LIMIS-LEM-B-1799',accession:'LEM B 1799',title:'收音机小桌',
  original:'Staliukas',lang:'lt',english:'Radio table',date:'约 1930 年',
  tagPaths:[['家具','桌子'],['木材'],['约 1930 年'],['立陶宛','考纳斯县','考纳斯']],
  keywords:['LEM LBM 41952','1282503999','Jonas Aleksejūnas','Kaunas','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',placeRole:'制作与使用地',
  model:folder+'lem-b-1799.glb',cover:folder+'lem-b-1799.webp',
  initial:1,views:[
    {label:'正面',photo:folder+'lem-b-1799-1.jpg',azimuth:-1.65,elevation:15.7,distance:3.16},
    {label:'左前方',photo:folder+'lem-b-1799-2.jpg',azimuth:-42.37,elevation:15.86,distance:3.24,roll:2.75}
  ]
},{
  id:'WW-LIMIS-LEM-B-968',accession:'LEM B 968',title:'三足圆凳',
  original:'Kėdė be atlošo',lang:'lt',english:'Three-legged stool',date:'约 19 世纪末',
  tagPaths:[['家具','凳子'],['木材'],['车木'],['约 19 世纪末'],['立陶宛']],
  keywords:['LEM LBM 36520','1281970955','无靠背椅','琴凳','钢琴','簧风琴','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',
  model:folder+'lem-b-968.glb',cover:folder+'lem-b-968.webp',
  initial:0,turned:true,views:[
    {label:'全貌',photo:folder+'lem-b-968-1.jpg',azimuth:12.83,elevation:16.28,distance:2.94,roll:.64},
    {label:'座面俯视',photo:folder+'lem-b-968-2.jpg',azimuth:12.83,elevation:70,distance:1.96,focusHeight:.38}
  ]
}].map(row=>({...row,tags:row.tagPaths.flat(),href:propsHref+'/'+row.id,category:'模型资产',
  areaHref:geography(row.area)?.href,countryHref:'#/region/'+row.country}));

export function relatedProps(id){
  return props.filter(p=>id&&[p.museum,p.site,p.country,p.area].includes(id))
    .map(p=>({...p,titlePrefix:p.accession,titlePath:p.tagPaths[0]}));
}
