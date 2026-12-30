import {bandPlaces} from './shell-forehead-catalog.js';
import {latgaleMap} from './latgale-tags.js';
import {lemPlaceTags} from './lem-origins.js';
import {cardPlaces} from './card-places.js';
import world from './world-m49.json' with {type:'json'};
import names from './country-names.json' with {type:'json'};

const area=code=>code?'area-'+code:'places';
const branch=(id,label,parentId)=>({id,label,parentId,dimension:'group',recordIds:[]});
export const placeTags=[
  ...bandPlaces,
  branch('places','地域',null),
  ...cardPlaces,
  ...lemPlaceTags,
  {id:'se-vastergotland',label:'西约特兰历史省',aliases:['Västergötland'],dimension:'region',parentId:'world-752',recordIds:[]},
  {id:'se-marks-harad',label:'Marks härad',aliases:['Marks hd'],dimension:'region',parentId:'se-vastergotland',recordIds:[]},
  {id:'se-kungsater',label:'Kungsäter',dimension:'region',parentId:'se-marks-harad',recordIds:[]},
  {id:'city-nl-amsterdam',label:'阿姆斯特丹',aliases:['Amsterdam'],dimension:'city',parentId:'nl-nh',recordIds:[]},
  ...[
    ['fr-bordeaux','波尔多','Bordeaux','250'],['ru-st-petersburg','圣彼得堡','Санкт-Петербург','643'],
    ['pl-krakow','克拉科夫','Kraków','616'],['lt-kaunas','考纳斯','Kaunas','440'],
    ['de-frankfurt','美因河畔法兰克福','Frankfurt am Main','276'],['ru-moscow','莫斯科','Москва','643'],
    ['ge-tbilisi','第比利斯','Tbilisi','268']
  ].map(([key,label,alias,code])=>({id:'city-'+key,label,aliases:[alias],dimension:'city',parentId:'world-'+code,recordIds:[]})),
  {id:'lv-latgale',label:'拉特加莱',aliases:['Latgale'],dimension:'region',parentId:'world-428',href:latgaleMap,recordIds:[]},
  {id:'gb-sct',label:'苏格兰',aliases:['Scotland'],dimension:'region',parentId:'world-826',href:'#/region/world-826/adm1/gb-sct',recordIds:[]},
  {id:'fr-bretagne',label:'布列塔尼',aliases:['Brittany','Bretagne'],dimension:'region',parentId:'world-250',recordIds:[]},
  {id:'es-ga',label:'加利西亚',aliases:['Galicia','Galiza'],dimension:'region',parentId:'world-724',recordIds:[]},
  {id:'city-es-coruna',label:'拉科鲁尼亚',aliases:['A Coruña','La Coruña'],dimension:'city',parentId:'es-ga',recordIds:[]},
  {id:'city-jp-kyoto',label:'京都',aliases:['Kyoto','京都市'],dimension:'city',parentId:'world-392',recordIds:[]},
  {id:'city-mn-ulaanbaatar',label:'乌兰巴托',aliases:['Ulaanbaatar','Улаанбаатар'],dimension:'city',parentId:'world-496',recordIds:[]},
  {id:'city-be-turnhout',label:'蒂尔瑙特',aliases:['Turnhout'],dimension:'city',parentId:'world-056',recordIds:[]},
  {id:'city-fr-boulogne',label:'布洛涅',aliases:['Boulogne'],dimension:'city',parentId:'world-250',recordIds:[]},
  {id:'cn-zj',label:'浙江',aliases:['浙江省','Zhejiang'],dimension:'region',parentId:'world-156',href:'#/region/330000',recordIds:[]},
  {id:'city-ee-tallinn',label:'塔林',aliases:['Tallinn'],dimension:'city',parentId:'world-233',recordIds:[]},
  {id:'city-gb-london',label:'伦敦',aliases:['London'],dimension:'city',parentId:'world-826',recordIds:[]},
  ...world.regions.filter(r=>r.code).map(r=>branch(area(r.code),r.name,'places')),
  ...world.subRegions.filter(r=>r.code).map(r=>branch(area(r.code),r.name,area(r.regionCode))),
  ...world.countries.map(c=>{
    const id='world-'+c.m49Code,lang=names[c.isoAlpha2];
    return {id,label:c.isoAlpha2==='CN'?'中国':c.name,parentId:area(c.subRegionCode||c.regionCode),
      dimension:'country',recordIds:[],href:'#/region/'+id,
      aliases:[c.name,c.isoAlpha2,c.isoAlpha3,lang?.en,...Object.values(lang?.local||{})].filter(Boolean)};
  })
];

const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function findTags(nodes,term){
  const q=normalize(term.trim());
  const ranked=[];
  for(const node of nodes){
    const labels=[node.label,...(node.aliases||[])].map(normalize);
    const rank=labels.includes(q)?0:labels.some(s=>s.startsWith(q))?1:labels.some(s=>s.includes(q))?2:3;
    if(rank<3)ranked.push({node,rank});
  }
  return ranked.sort((a,b)=>a.rank-b.rank||Number(b.node.dimension==='country')-Number(a.node.dimension==='country')).map(r=>r.node);
}
