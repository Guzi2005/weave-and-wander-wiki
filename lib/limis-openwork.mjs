import {readFileSync} from 'node:fs';
import {lemOrigin} from '../public/library/lem-origins.js';

const accessed='2026-12-30';
function exhibit(key,{title,category,date,images,views,tagIds,description,...object}){
  const id='WW-LIMIS-'+key.toUpperCase(),origin=lemOrigin(id);
  const base='/assets/research/limis/'+key,metadataPath=base+'.json';
  const v=JSON.parse(readFileSync(new URL('../public'+metadataPath,import.meta.url),'utf8'));
  const place=(v.manufactureLocation??v.creationLocation).title;
  const files=v.digitalObjectDataList,license=files[0].licence.abbreviation+' 4.0';
  const media=files.map((file,i)=>{
    const image=file.media.highestQualityImage,[width,height]=image.resolution.split('x').map(Number);
    return {role:'source',title:images[i],label:[images[i],v.inventoryNo,v.museum.title,license].join('，'),
      width,height,path:base+'-'+(i+1)+'.jpg',originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
  });
  const places=[{label:'立陶宛',href:'#/region/world-440'},{label:origin.place,href:origin.href}];
  if(origin.ethnic)places.push({label:origin.ethnic.place,href:origin.ethnic.href});
  return {id,title,category,record_type:'object',collection_id:'limis',revision:1,status:'已整理',
    names:[{lang:'lt',text:v.title}],place,date_text:date,media,tagIds:[...origin.tagIds,...tagIds],
    observations:[description],
    museumObject:{...object,original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
      heading:'馆藏说明译文',limis:v,metadataPath,
      detailViews:views.map(([i,title,x,y,zoom])=>({objectId:files[i].id,title,x,y,zoom}))},
    source:{site_id:v.museum.id===805191?'national-museum-of-lithuania':'lem-lithuania',website_id:'limis',
      author:v.museum.title,title:v.title,site:'Lietuvos muziejų kolekcijos · LIMIS',language:'lt',documentType:'DB/OL',
      section:v.inventoryNo,regionLabel:'立陶宛',regionHref:places[0].href,country:'立陶宛',place,places,
      date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),accessed,license,
      url:'https://www.limis.lt/valuables/e/'+v.museum.id+'/'+v.id+'?menuIndex=0&digitalObjectId='+files[0].id},
    citations:[{author:'Creative Commons',title:license,url:files[0].licence.link,accessed}]};
}

export const shirt7241=exhibit('lem-ad-7241-4',{
  title:'苏瓦尔基亚镂空绣亚麻女衬衫',category:'服装',type:'衬衫',date:'约 1930–1932 年',
  dimensions:'衣长 53 cm，袖长 64 cm（2026-09-29 测量），肩宽 38.5 cm，下摆宽 53 cm',
  material:'亚麻织物',technique:'手工镂空绣（kiauroji adinukė），家庭织造存疑',
  condition:'良好。套装穿用过，保管仔细。衬衫有一小处污渍和一个小孔。',
  maker:'佚名专业裁缝，织者不详',modelStatus:'三维试作，待审',
  description:'苏瓦尔基亚女式民族服装中的衬衫。全套由衬衫、裙子、马甲和围裙四部分组成。家庭织造（？），亚麻，手工刺绣。衣袖和小领饰以镂空绣。约 1930–1932 年织成并缝制。套装曾属小学教师 Antanina Jonkaitytė-Banionienė（1915–1986）。',
  tagIds:['object-type-1-1','object-type-shirt','feature-linen-cloth','feature-hand-embroidery','feature-openwork','feature-adinuke'],
  images:['正面，衣领与袖口','背面，后领与袖身镂空绣'],
  views:[[0,'小领与前襟开口',.5,.21,3.05],[0,'领角镂空绣',.424,.185,6.6],[0,'肩袖接缝',.303,.19,5],
    [0,'袖口与扣眼',.91,.882,4.9],[0,'侧边与下摆',.265,.818,4.6],[1,'后领波边',.485,.105,3.4],
    [1,'袖身镂空绣',.137,.595,3.65],[1,'袖口收褶',.117,.861,4.2],[1,'背面下摆',.628,.842,3.1]]
});
const towel=exhibit('lem-ad-7217',{
  title:'钩针蕾丝边装饰巾',category:'布艺',type:'装饰巾',date:'约 1920 年',
  dimensions:'长 185.5 cm，宽 43.5 cm（含花边，2026-03-18 测量）',
  material:'亚麻线、棉线',technique:'家庭织造、钩针编织、十字绣',condition:'良好',
  maker:'Stefanija Andrikonytė-Bartulienė',makerRole:'织造者',
  description:'以细亚麻线织成，馆方称这种织法为 servetinis audimas。两端饰钩针蕾丝。织造者 Stefanija Andrikonytė-Bartulienė 居住在奥克施泰蒂亚阿尼克什奇艾区的 Mitošiūnai 村。巾上以十字绣绣出组合字母。',
  tagIds:['object-type-towel','feature-linen-yarn','feature-cotton-yarn','feature-home-weaving','feature-lace',
    'feature-crochet-lace','feature-cross-stitch','feature-2','feature-monogram'],
  images:['卷起的巾身、组合字母与一端花边'],
  views:[[0,'巾身织纹',.523,.342,6],[0,'十字绣组合字母',.515,.571,2.9],[0,'字母针脚',.568,.57,5.8],
    [0,'巾身与花边接合处',.502,.759,4.2],[0,'钩针网格与孔眼',.51,.836,4.6],[0,'花边尖端',.502,.913,4.35],
    [0,'花边连续单元',.571,.867,1.95]]
});
const curtain=exhibit('lnm-emd-1826-2',{
  title:'五排星纹菱格剪纸窗帘',category:'其他',type:'剪纸窗帘',date:'1969 年',
  dimensions:'高 71 cm，宽 62 cm',material:'白纸',technique:'剪纸',condition:'良好，纸张局部泛黄。',
  maker:'M. Raulinavičienė',makerRole:'作者',placeRole:'创作地',
  description:'小窗帘由白纸剪成。对称纹样分隔成菱格，格内排着五行形状各异的星纹。',
  tagIds:['object-type-papercut','object-type-paper-curtain','feature-paper','feature-paper-cutting',
    'feature-2','feature-checks','feature-diamond-grid','feature-star-motif'],
  images:['剪纸窗帘全貌，五排菱格星纹'],
  views:[[0,'上沿与中央孔',.483,.095,3.9],...[.318,.433,.55,.666,.774].map((y,i)=>
    [0,'第'+(i+1)+'排星纹',i%2?.481:.574,y,3.14]),[0,'菱格交界',.528,.487,5.2],[0,'下缘波边',.571,.903,3.45]]
});

export function includeLimisObject(db,item){
  const obj=item.museumObject;
  const existing=db.records.find(r=>r.id===item.id||r.museumObject?.accession===obj.accession||
    String(r.museumObject?.limis?.id)===obj.objectId||
    (r.collection_id==='limis'&&String(r.museumObject?.objectId)===obj.objectId));
  if(existing)return existing;
  const copy=structuredClone(item);
  db.records.push(copy);
  return copy;
}
export function addLimisOpenwork(db){
  for(const item of [towel,curtain])includeLimisObject(db,item);
}
