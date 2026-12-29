import v from '../public/assets/research/limis/lem-ad-1138.json' with {type:'json'};

const id='WW-LIMIS-LEM-AD-1138';
const title='金色丝线绣边抽褶裙';
const url='https://www.limis.lt/valuables/e/805307/766649481?menuIndex=0&digitalObjectId=1267431486';
const accessed='2026-12-29';
const license='CC BY-NC-ND 4.0';
const regionLabel='立陶宛';
const museum=v.museum.title;

export function addLimisSkirt(db){
  if(db.records.some(r=>r.id===id))return;
  const media=v.digitalObjectDataList.map((photo,i)=>{
    const image=photo.media.highestQualityImage;
    const [width,height]=image.resolution.split('x').map(Number);
    const side=i?'正面 · 纵缝与丝线装饰':'背面 · 后腰抽褶';
    const author=photo.descriptionMetadata.descriptionInfo.authors?.[0].title;
    return {role:'source',title:side,label:[side,museum,author,license].filter(Boolean).join(' · '),
      path:'/assets/research/limis/lem-ad-1138-'+(i+1)+'.jpg',width,height,
      originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
  });
  db.records.push({
    id,title,names:[{lang:'lt',text:v.title}],category:'服装',record_type:'object',collection_id:'limis',
    revision:1,status:'已整理',place:v.manufactureLocation.title,date_text:'1922',media,
    museumObject:{
      type:'裙',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
      dimensions:'裙长 90 cm，裙幅总宽 250 cm，腰长 76 cm',material:'棉线、毛线（棉经毛纬）',
      maker:'Kananvičienė Kotryna',technique:'家庭织造',heading:'织造与穿着',
      limis:v
    },
    observations:['Kananvičienė Kotryna 在家用棉线作经、毛线作纬织成裙料。她去教堂时穿这条裙子。裙子沿用传统做法，褶量集中在后腰。裙摆里侧缝了一圈平纹布，外侧用黄色丝线缝出装饰线。'],
    source:{site_id:'lem-lithuania',website_id:'limis',author:museum,title:v.title,
      site:'Lietuvos muziejų kolekcijos · LIMIS',language:'lt',documentType:'DB/OL',section:v.inventoryNo,
      regionLabel,regionHref:'#/region/world-440',country:regionLabel,place:v.manufactureLocation.title,
      date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),
      accessed,url,license},
    citations:[{author:'Creative Commons',title:license,url:v.digitalObjectDataList[0].licence.link,accessed}]
  });
}
