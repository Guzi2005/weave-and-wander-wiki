import {eyewear} from '../public/library/eyewear.js';
import {eyewearResources} from '../public/library/eyewear-resources.js';

const decades=['MOSCOT','Frames Through the Decades','https://moscot.com/blogs/moscot-moments/frames-through-the-decades'];
const ray=['Ray-Ban','The History of Ray-Ban Glasses','https://www.ray-ban.com/canada/en/ray-ban-glasses-history'];
const materials={
  snow:{
    site:'met-museum',name:'Snow goggles',image:'https://images.metmuseum.org/CRDImages/ad/original/DP-15396-001.jpg',
    url:'https://www.metmuseum.org/art/collection/search/751542',pixels:[4000,3119],license:'Public Domain · The Met Open Access',
    culture:'图勒文化（Thule, Native American）',date:'约公元 800 至 1200 年',place:'美国阿拉斯加',type:'雪镜',material:'海象牙',
    dimensions:'高 2.9 × 宽 12.7 厘米（1⅛ × 5 英寸）',accession:'2019.456.13',department:'美国艺术部（The American Wing）',
    credit:'查尔斯与瓦莱丽·迪克美国原住民艺术收藏，夫妇二人于 2019 年捐赠',gallery:'第五大道馆 746 展厅（著录时）',
    note:'馆方以图勒文化著录，节点以因纽特雪镜为检索名称。照片下方是展架。馆方未著录镜体厚度、系带材料及眼缝宽度。',
    refs:[['The Met','开放馆藏数据 · 751542','https://collectionapi.metmuseum.org/public/collection/v1/objects/751542']]
  },
  monocle:{
    name:'Gold round monocle, cased, by Dixey',page:'2769-gold-round-monocle-cased-by-dixey',photo:2779,pixels:[363,273],
    accession:'2804',place:'英国伯明翰',date:'约 1930 年',type:'单片眼镜，附镜盒',material:'金色镜圈、透明镜片、黑色挂绳、皮盒',
    dimensions:'镜盒直径 4.5 厘米。镜片直径未著录',credit:'2016 年 2 月由博物馆通过 eBay 购入',
    note:'制造商为 Dixey。盒盖有伯明翰 Newhall Street 8 号地址及王室验光师烫金标记。馆方记载保存状况很好，存于档案室眼镜柜第 4 屉。',
    refs:[['Marius Hentea','Monocles on Modernity · Modernism/modernity 20(2), 2013, pp. 213–237','https://biblio.ugent.be/publication/2154561'],['Cultured Eye','Monocle','https://culturedeye.com/en/design/objects/monokel']]
  },
  cable:{
    name:'Gold metal spectacles with one-piece (A segment) bifocal lenses',page:'772-gold-metal-spectacles-with-one-piece-a-segment-bifocal-lenses',photo:1722,pixels:[354,280],
    accession:'1747',date:'约 1930 年',type:'双焦眼镜',material:'金色金属框、一体式 A 型双焦镜片',dimensions:'110 × 40 毫米',
    credit:'International Optical Co 于 1972 年 5 月捐赠',
    note:'近用区单独磨入基底向内的棱镜。馆方记载保存状况良好，存于档案室眼镜柜第 12 屉。模型表现卷耳结构，不模拟光学度数。',refs:[decades]
  },
  wayfarer:{
    name:'Ray-Ban Wayfarer II Sunglasses',page:'1204-ray-ban-wayfarer-ii-sunglasses',photo:1283,pixels:[369,343],
    accession:'1307',place:'美国',date:'约 1983 年',type:'太阳镜，附软套',material:'仿玳瑁塑料框、G31 着色玻璃、乙烯基镜套',dimensions:'145 × 52 毫米',
    credit:'Elizabeth Hatfield 于 2009 年 7 月捐赠',
    note:'制造商为 Bausch & Lomb。馆方将原型设计归于 Raymond Stegeman。镜片带 B&L 字样，镜腿内侧标示美国制造和 Wayfarer II 型号。馆方记载保存状况很好，档案室眼镜柜第 3 屉。',refs:[ray]
  },
  'cat-eye':{
    name:'Vintage upswept (cat-eye) spectacle frame',page:'4516-vintage-upswept-cat-eye-spectacle-frame',photo:4092,pixels:[1000,760],
    accession:'4117',date:'约 1950 年代',type:'女式镜架，未装镜片',material:'古铜与黑色塑料框、金属角饰',dimensions:'全框 140 × 44 毫米，镜圈宽 44 毫米，鼻梁宽 18 毫米',
    credit:'Peter Dwyer 于 2021 年 10 月 20 日捐赠',
    note:'马鞍桥，古铜色镜腿，右腿标有 HAND MADE。镜架状况良好，金属饰件、螺丝与铰链有锈蚀。存于文献室蓝色 Daytona 柜第 1 屉。',refs:[['Dana Hall School','Altina Schinasi 与 Harlequin 镜架','https://library.danahall.org/archives/danapedia/alumnae/altina-schinasi-1924-1907-1999/'],decades]
  },
  aviator:{
    site:'sunglass-hut',name:'Ray-Ban Aviator Classic RB3025',ean:'805289602057',model:'rb3025',pixels:[2000,1000],
    type:'太阳镜',material:'金色金属镜架，绿色镜片',dimensions:'镜圈宽 58 毫米，鼻梁宽 14 毫米',
    note:'图为现代在售款，商品编码 805289602057。1937 年指品牌推出飞行员镜的时间。',refs:[ray,['American Optical','Why Are Aviator Sunglasses Still Popular Today?','https://aoeyewear.com/blog/why-are-aviator-sunglasses-still-popular-today/']]
  },
  clubmaster:{
    site:'sunglass-hut',name:'Ray-Ban Clubmaster Classic RB3016',ean:'805289304449',model:'rb3016',pixels:[2000,1000],
    type:'太阳镜',material:'黑色上框、金色金属下框，绿色镜片',dimensions:'镜圈宽 51 毫米，鼻梁宽 21 毫米',
    note:'图为现代在售款，商品编码 805289304449。Clubmaster 在 1980 年代推出，沿用了早期眉线镜的分体构造。',refs:[['American Optical','History of Browline Glasses','https://aoeyewear.com/blog/history-of-browline-glasses/']]
  },
  lemtosh:{
    site:'moscot',name:'MOSCOT LEMTOSH · Black',image:'https://moscot.com/cdn/shop/files/lemtosh-color-black-pos-2_a6ba10df-25d2-40e4-86ac-b043bd3ddf71.jpg?v=1727206899',
    url:'https://moscot.com/products/lemtosh',pixels:[2295,1725],type:'光学镜架',material:'黑色醋酸纤维板材、金属铆钉',
    dimensions:'以 46 码为例，镜圈宽 46 毫米，鼻梁宽 24 毫米，镜腿长 145 毫米',
    note:'现代产品图。品牌提供多个尺码，图中镜架的具体尺码未标明。',refs:[decades,['MOSCOT','Vintage Eyeglass Frames for Women','https://moscot.com/en-gh/blogs/moscot-moments/vintage-eyeglass-frames-for-women']]
  }
};

export const eyewearRecords=eyewear.filter(e=>e.record).map(({shape,record:id,label,era,description})=>{
  const m=materials[shape], site=m.site||'kett-museum';
  const org=eyewearResources.find(r=>r.id===site);
  const author=org.names[0].text,accessed='2026-12-16';
  const url=m.url||(m.photo?'https://museum.aco.org.au/archive/'+m.page:'https://www.sunglasshut.com/us/ray-ban/'+m.model+'-'+m.ean);
  const originalUrl=m.image||(m.photo?'https://museum.aco.org.au/images/archive/'+m.photo+'.jpg':
    'https://assets.sunglasshut.com/is/image/LuxotticaRetail/'+m.ean+'__STD__shad__qt.png?impolicy=SGH_bgtransparent');
  const [width,height]=m.pixels;
  const title=label+(m.accession?' · '+m.accession:' · 产品图');
  return {id,title,category:'图像',record_type:'object',collection_id:'eyewear',status:'已整理',revision:1,
    names:[{lang:'en',text:m.name}],date_text:m.date||'当代产品图，拍摄年份未公布',place:m.place||'未著录',
    culture:m.culture?{text:m.culture}:undefined,
    museumObject:{heading:'影像与形制',type:m.type,material:m.material,dimensions:m.dimensions,department:m.department,
      accession:m.accession,credit:m.credit,gallery:m.gallery,popularity:shape==='snow'?undefined:era,
      model:m.ean,objectId:shape==='snow'?'751542':undefined},
    notes:description,observations:[m.note,...(shape==='snow'?[]:[era+'。'])],
    source:{site_id:site,website_id:m.accession?site+'-site':site,site:author,author,title:m.name,url,language:'en',accessed,
      country:org.country,regionLabel:org.country,regionHref:'#/region/'+org.regionId,coordinates:org.coordinates,
      license:m.license||'影像权利归原权利人所有'},
    citations:m.refs.map(([author,title,url])=>({author,title,url,language:'en',accessed})),
    media:[{role:'source',title,label:title,originalUrl,width,height,path:'/assets/research/eyewear/'+shape+(m.ean?'.png':'.jpg')}]};
});
export function addEyewearRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const record of eyewearRecords)if(!ids.has(record.id))db.records.push(structuredClone(record));
}
