import {syliankaResources} from '../public/library/sylianka-resources.js';

export function addSyliankaRecords(db){
  const id='WW-UA-137538';
  if(db.records.some(row=>row.id===id))return;
  const portal=syliankaResources.find(row=>row.id==='ukraine-museum-fund');
  const museum=syliankaResources.find(row=>row.id==='prykarpattia-art');
  const title='西良卡珠织颈饰';
  const citation={author:'Музейний фонд України',title:'Силянка',accessed:'2026-12-18',
    url:'https://museum.mincult.gov.ua/collections/sylyanka-137538'};
  db.records.push({id,title,category:'图像',record_type:'object',collection_id:'sylianka',status:'已整理',revision:1,
    names:[{lang:'uk',text:'Силянка'}],date_text:'1970',culture:{text:'乌克兰'},
    observations:['中央黄菱形两侧对称排列紫、红、黄、樱桃红和蓝色菱形，间隔以 X 纹。','馆方著录的内缘由蓝珠和红色三角组成，绿珠齿边下接自由悬垂的珠环。两端的经线编成绳，绳尾留散。'],
    museumObject:{heading:'影像与形制',type:'珠织颈饰',material:'米珠',dimensions:'3.5 × 30 cm',accession:'Кн - 1282 ІФХМ - Б - 17',
      maker:'Зеленська Парасковія Юріївна',objectId:'137538'},
    source:{...citation,site_id:museum.id,website_id:portal.id,site:portal.title,language:'uk',
      country:'乌克兰',regionLabel:'乌克兰',regionHref:'#/region/world-804',coordinates:museum.coordinates,license:'影像权利归原权利人所有'},
    citations:[{...citation,language:'uk'}],media:[{role:'source',title,label:title,width:800,height:536,path:'/assets/research/sylianka/137538.jpg',
      originalUrl:'https://s3.museum.mcsc.gov.ua/museum-prod/images/800x800/2026/06/05/lGxyVwd7wq7SGpML82Ch1oCkU4t6YUzx7LE8Gm63.jpg'}]});
}
