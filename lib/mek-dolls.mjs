import {neprajzDolls} from './neprajz-dolls.mjs';
import {swedishDolls} from './swedish-dolls.mjs';
import {rattvikDoll} from './rattvik-doll.mjs';
import {paperSheets} from './paper-sheets.mjs';
import {travelDolls} from './travel-dolls.mjs';
import {catalogDolls} from './doll-catalogs.mjs';
import {prepareDoll} from './doll-geography.mjs';
import {dollTags} from '../public/library/doll-tags.js';

// Use a catalogue title when there is one. Otherwise display a translation of Objekttyp.
// Cultural attribution follows the subject, never just the factory, buyer or holding museum.
const museum='Museum Europäischer Kulturen';
const paper={
  dollKind:'paper',type:'换装纸偶',nativeType:'Anziehpuppe',place:'德国柏林',department:'玩具',
  date:'20 世纪二三十年代',material:'四色胶印、线绳、纸、纸板'
};
const sami={
  dollKind:'souvenir',department:'1999 年以前的欧洲藏品',type:'服饰人偶',
  culture:'萨米地区（Sápmi，北欧）',country:'瑞典',acquisitionPlace:'瑞典卡雷苏安多（Karesuando）一带',
  date:'20 世纪 70 年代',dimensions:'站高 68 cm，坐高 × 宽 53 × 32 cm',brand:'未详'
};
const toys={dollKind:'costume',type:'地方服饰人偶',department:'玩具'};
const art={dollKind:'souvenir',type:'纪念人偶',department:'绘画、版画与雕塑'};
const objects=[
  {
    ...paper,id:549322,accession:'N (35 D) 233/2001,3',original:'Inge Maria.',
    date:'约 1910 年',material:'彩色石印、压凸硬纸板',dimensions:'最大 24.4 × 9.5 cm',
    mark:'头背面印号 59206',accessories:'连衣裙 3 件、帽子 3 顶、提包 1 个',
    photo:['743/004/4743225.N; 35 D; 233-2001,3.jpg',1200,984]
  },
  {
    ...paper,id:549323,accession:'N (35 D) 233/2001,4',original:'Elfchen',
    dimensions:'纸偶 20.8 × 7 cm，信封 16 × 24 cm',accessories:'衣物 4 件、帽子 1 顶、信封 1 个',
    mark:'信封邮戳 Berlin-Charlottenburg，1929-07-06',
    photo:['743/004/4743226.N; 35 D; 233-2001,4.jpg',1200,1172]
  },
  {
    ...paper,id:549324,accession:'N (35 D) 233/2001,5',original:'Hans-Lutz.',
    dimensions:'最大 23.5 × 6.5 cm',accessories:'衣物 5 件，背面附系绳',
    photo:['743/004/4743227.N; 35 D; 233-2001,5.jpg',1120,1200]
  },
  {
    ...paper,id:549325,accession:'N (35 D) 233/2001,6',original:'Hildegard.',
    date:'1912—1920 年',material:'四色胶印、纸、纸板',dimensions:'最大 23.5 × 11 cm',
    mark:'头部背面以铅笔手写名字。背面另贴纸片，红字为“Syndetikon, seit 1880 anerkannt bestes Klebemittel”。',
    accessories:'连衣裙 3 件、衬衫 1 件，另有婴儿车、狗、花束等，部分非原配',
    photo:['743/004/4743229.N; 35 D; 233-2001,6.jpg',1200,873]
  },
  {
    ...sami,id:516627,accession:'II C 2676',typeZh:'冬装人偶',nativeType:'Puppe in Wintertracht / Costume doll',
    related:['WW-MEK-516628'],material:'毛皮、皮革、毛织物、黄铜铆钉、乙烯基塑料',
    photo:['314/003/3314628.II C 2676.JPG',584,1200]
  },
  {
    ...sami,id:516628,accession:'II C 2677',typeZh:'夏装人偶',nativeType:'Puppe in Sommertracht / Costume doll',
    related:['WW-MEK-516627'],material:'毛织物、毛皮、皮革、毡、黄铜铆钉、乙烯基塑料',
    photo:['314/003/3314629.II C 2677.JPG',530,1200]
  },
  {
    ...art,id:2004161,accession:'N (31 O) 143/2015',original:'Souvenir Belgique',
    nativeType:'Souvenirpuppe aus Belgien',culture:'比利时',madeIn:'比利时',date:'约 1990 年',
    dimensions:'长 × 宽 × 深 19 × 10 × 13 cm',material:'浇铸塑料、混纺布、蕾丝、塑料包装',
    mark:'蕾丝上的文字 Souvenir Belgique',accessories:'伞、圆筒形透明塑料盒',
    photo:['879/004/4879096.N; 31 O; 143-2015.JPG',819,1200]
  },
  {
    ...art,id:1512117,accession:'N (31 O) 141/2010',typeZh:'HB 啤酒厂纪念人偶',
    nativeType:'Souvenirpuppe der Brauerei HB',place:'慕尼黑',date:'20 世纪 50 年代',mark:'啤酒杯上的 HB 字样',
    dimensions:'高 17.5 cm',material:'彩绘塑料、印花布、羽毛、彩绘木材',
    photo:['946/002/2946850.N; 31 O; 141-2010.JPG',645,933]
  },
  {
    ...toys,id:3247455,accession:'N (31 O) 1/2023,168',typeZh:'套娃',type:'套娃',dollKind:'souvenir',
    nativeType:'Matroschka/Matrjoschka-Puppe',madeIn:'苏联',acquisitionPlace:'俄罗斯',date:'1993 年以前',
    dimensions:'长 × 宽 × 高 7 × 7 × 16 cm',material:'木材、彩绘、罩漆',mark:'底部 Made in USSR',quantity:'7 层',
    photographer:'Staatliche Museen zu Berlin, Museum Europäischer Kulturen / Matthias Thaden',license:'Public Domain Mark 1.0',
    related:['WW-MEK-572073','WW-AM-2001-25-960'],
    photo:['621/006/6621950.N; 31 O; 1-2023,168.JPG',1200,801]
  },
  {
    ...toys,id:1515933,accession:'N (35 A) 166/2010',typeZh:'波兰服饰人偶',nativeType:'Trachtenpuppe mit polnischer Tracht',
    culture:'波兰',place:'波兰（馆方推测可能来自克拉科夫一带）',date:'20 世纪 70 年代',
    dimensions:'高 20 cm',material:'木底板、塑料、织物、玻璃珠、皱纸、人造发',
    related:['WW-MEK-549062'],
    photo:['951/002/2951326.N; 35 A; 166-2010.JPG',638,1007]
  },
  {
    ...toys,id:549062,accession:'N (35 J) 1/1994,11957,1-5',typeZh:'原袋装服饰小人偶（5 件）',nativeType:'Trachtenpüppchen (5) in Originaltüten',
    madeIn:'波兰',dimensions:'每件连袋 10 × 10 × 5 cm',material:'彩绘赛璐珞、棉、羊毛',mark:'Made in Poland, Podimex',
    photo:['441/441268.17N01046.jpg',640,480]
  },
  {
    ...toys,id:538517,accession:'D (35 A 56) 647/1982',typeZh:'施普雷森林女装人偶',nativeType:'Puppe in "Spreewälderin Tracht"',
    culture:'施普雷森林（Spreewald）',madeIn:'下卢萨蒂亚科尔克维茨（Kolkwitz）',usePlace:'柏林',date:'约 1979 年',maker:'VEB Spreewaldpuppe',
    dimensions:'人偶 34 × 18 × 5 cm，原盒 37 × 21 × 10 cm',material:'塑料、合成纤维织物、蕾丝、纸板',
    photo:['438/438099.05N06357.jpg',376,623]
  },
  {
    ...toys,id:548756,accession:'N (35 A) 1/1994,11649',typeZh:'穿巴伐利亚服装的女孩人偶',nativeType:'Puppenmädchen in bayerischer Kleidung',
    culture:'巴伐利亚',madeIn:'德国图林根州克佩尔斯多夫（Köppelsdorf）',costume:'巴伐利亚男童服装',
    dimensions:'高 × 宽 50 × 18 cm',material:'彩绘复合模塑料、人造发、织物、人造革',mark:'后颈 A M，下方 2966',
    photo:['440/440960.N; 35 A; 1-1994,11649.JPG',620,1200]
  },
  {
    ...toys,id:1611581,accession:'N (35 A) 128/2011',typeZh:'诺曼底人偶',nativeType:'Puppe aus der Normandie',
    culture:'诺曼底',madeIn:'法国诺曼底',date:'20 世纪后半叶',dimensions:'高 × 宽 27 × 16 cm',material:'纸浆模塑、木材、织物',
    photo:['280/003/3280202.N; 35 A; 128-2011.JPG',765,1200]
  },
  {
    ...toys,id:1578689,accession:'N (35 A) 558/2010',typeZh:'「KUKLA」俄罗斯服饰人偶茶壶保温罩',type:'保温罩',dollKind:'gifts',
    nativeType:'"KUKLA" russische Trachtenpuppe als Teekannenwärmer/Samowarwärmer',culture:'俄罗斯',madeIn:'俄罗斯莫斯科',date:'约 1980 年',
    dimensions:'高 × 宽 × 深 40 × 33 × 30 cm',material:'织物、塑料、纸',mark:'Beriozka 价签，7 卢布 50 戈比',
    photo:['171/003/3171950.N; 35 A; 558-2010.jpg',810,1200]
  },
  {
    ...toys,id:572073,accession:'I (35 A) 784/1986,1-6',typeZh:'纪念盒装套娃',type:'套娃',dollKind:'gifts',
    nativeType:'Matroschka im Souvenirkasten',place:'苏联',giftDate:'1986-04-18',donor:'赖莎·戈尔巴乔娃（Raissa Gorbatschowa）',
    material:'彩绘木材',quantity:'6 件',dimensions:'由大到小高 13.5、10、8.5、6.2、4.3、3 cm',
    photo:['177/003/3177872.I; 35 A; 784-1986.JPG',696,1200]
  }
];

function record(row){
  const {id,photo,date,culture,place,madeIn,related,license,typeZh,photographer,...object}=row;
  const title=object.original||typeZh;
  const [file,width,height]=photo;
  const imageId=file.split('/').pop().split('.')[0];
  return {
    id:'WW-MEK-'+id,title,record_type:'object',category:'图像',tagIds:['representation-2'],collection_id:'mek-dolls',
    revision:1,status:'已整理',date_text:date,place:madeIn||place,culture:culture?{text:culture}:undefined,
    museumObject:{
      topic:'dolls',objectId:String(id),...object,placeRole:madeIn?'制作地':'来源地',
      photographer:photographer||'Staatliche Museen zu Berlin, '+museum
    },
    observations:[],related_ids:related,
    source:{
      site_id:'mek-berlin',site:museum,author:museum,language:'de',title:object.original||object.nativeType,
      url:'https://search.smb.museum/object/obj-'+id,accessed:object.dollKind==='paper'?'2026-12-26':'2026-12-27',license
    },
    media:[{
      role:'source',title,width,height,path:'/assets/research/mek-berlin/dolls/'+imageId+'.jpg',
      originalUrl:'https://search.smb.museum/media/images/originals/'+encodeURI(file)
    }]
  };
}

// Use the museum type or the photographer's description, not the purchase location.
const themes={
  'WW-MEK-516627':['萨米服饰','冬装'],'WW-MEK-516628':['萨米服饰','夏装'],
  'WW-MEK-2004161':['蕾丝'],'WW-MEK-1512117':['旅行纪念品'],
  'WW-MEK-3247455':['套娃'],'WW-MEK-572073':['套娃'],'WW-AM-2001-25-960':['套娃'],
  'WW-MEK-1515933':['民族服饰'],'WW-MEK-549062':['地方服饰'],
  'WW-MEK-538517':['地方服饰','女装'],'WW-MEK-548756':['地方服饰','童装'],
  'WW-MEK-1611581':['地方服饰'],'WW-MEK-1578689':['民族服饰','茶壶保温罩'],
  'WW-DOLL-JP-FURISODE':['和服','振袖'],'WW-DOLL-JP-HAORI':['和服','羽织'],
  'WW-DOLL-PH-SIQUIJOR':['旅行纪念品','手工人偶']
};
export function addDollRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const doll of [rattvikDoll(),...swedishDolls(),...objects.map(record),...travelDolls(),...neprajzDolls(),...catalogDolls(),...paperSheets()]){
    if(ids.has(doll.id))continue;
    if(themes[doll.id]){
      doll.museumObject.dressTags=themes[doll.id];
      doll.tagIds.push(...dollTags(doll).map(tag=>tag.id));
    }
    db.records.push(doll.museumObject?.catalog?doll:prepareDoll(doll));
  }
}
