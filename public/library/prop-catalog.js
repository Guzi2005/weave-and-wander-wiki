import {geography} from './geography.js';

export const propsHref='#/model-assets';
export const propFilter=tag=>propsHref+'?tag='+encodeURIComponent(tag);
const folder='/assets/guide/props/';

export const props=[{
  id:'WW-LIMIS-LEM-B-1799',accession:'LEM B 1799',title:'收音机小桌',
  original:'Staliukas',lang:'lt',english:'Radio table',date:'约 1930 年',
  tags:['家具','桌子','木材','约 1930 年','考纳斯'],
  keywords:['LEM LBM 41952','1282503999','Jonas Aleksejūnas','Kaunas','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',
  model:folder+'lem-b-1799.glb',cover:folder+'lem-b-1799.webp',
  initial:1,views:[
    {label:'正面',photo:folder+'lem-b-1799-1.jpg',azimuth:-1.65,elevation:15.7,distance:3.16},
    {label:'左前方',photo:folder+'lem-b-1799-2.jpg',azimuth:-42.37,elevation:15.86,distance:3.24,roll:2.75}
  ]
}].map(row=>({...row,href:propsHref+'/'+row.id,category:'模型资产',
  areaHref:geography(row.area)?.href,countryHref:'#/region/'+row.country}));

export function relatedProps(id){
  return props.filter(p=>[p.museum,p.site,p.country,p.area].includes(id))
    .map(p=>({...p,title:p.accession+' · '+p.title}));
}
