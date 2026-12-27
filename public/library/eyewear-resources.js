import {textileSamplesHref} from './image-navigation.js';

const root='/assets/research/eyewear/';
const source=(author,title,url)=>({author,title,url,accessed:'2026-12-16'});
function museum(id,title,name,regionId,country,place,address,lat,lng,url,home,logo,facadeWidth,picture,summary,siteSummary,building,relatedLinks=[]){
  const common={names:[{lang:'en',text:name}],regionId,country,summaryOrigin:'original-edited',
    logo:root+logo,curated:true,nodeRefs:['#/region/'+regionId],sources:[source(name,'机构与馆藏',url),source(name,'馆舍参考',building)]};
  return [
    {...common,id,title,place,address,coordinates:{lat,lng,label:title},kind:'institutions',institutionType:'博物馆',url,buildingSticker:true,summary,
      cover:root+logo.split('.')[0]+'-skyline.webp',facadeWidth,buildingName:title+' · 馆舍示意（参考照片生成）',
      relatedLinks,relatedResources:[id+'-site']},
    {...common,id:id+'-site',title:title+'馆藏检索',kind:'websites',host:title,url:home,
      cover:root+picture,brandHeading:true,summary:siteSummary,relatedResources:[id]}
  ];
}
function shop(id,title,url,logo,picture,summary){
  return {id,title,names:[{lang:'en',text:title}],kind:'websites',country:'美国',regionId:'world-840',
    url,logo:root+logo,cover:root+picture,curated:true,brandHeading:true,summaryOrigin:'original-edited',summary,sources:[source(title,title,url)]};
}
export const eyewearResources=[
  ...museum('met-museum','大都会艺术博物馆','The Metropolitan Museum of Art','world-840','美国','纽约',
    '1000 Fifth Avenue, New York, NY 10028',40.77944,-73.96311,'https://www.metmuseum.org/about-the-met',
    'https://www.metmuseum.org/art/collection','met.svg',2191,'snow.jpg',
    '纽约大都会艺术博物馆的馆藏涵盖五千多年的艺术史。第五大道馆美国艺术部收藏了阿拉斯加的图勒文化雪镜。',
    '可用馆藏编号查找作品图像、尺寸、材质、来源及展厅。标注公共领域的图像可通过开放馆藏接口获取。',
    'https://commons.wikimedia.org/wiki/File:Metropolitan_Museum_of_Art_(The_Met)_-_Central_Park,_NYC.jpg',
    [{href:textileSamplesHref+'&kind=darning',label:'荷兰织补样布',category:'绣织样本',cover:'/assets/research/samplers/met/DP363099.jpg'}]),
  ...museum('kett-museum','西里尔·凯特验光博物馆与档案馆','The Cyril Kett Optometry Museum and Archive','world-036','澳大利亚','墨尔本 · 卡尔顿',
    '374 Cardigan Street, Carlton VIC 3053',-37.795558,144.966636,'https://museum.aco.org.au/',
    'https://museum.aco.org.au/archive/10-spectacles-and-lenses','kett.gif',2868,'monocle.jpg',
    '博物馆设于澳大利亚验光学院，保存眼镜、验光器械、早期眼科书籍与行业档案。馆舍图依据学院外墙及入口照片绘制。',
    '馆藏按类别、年代和编号编目。眼镜与镜片栏目区分镜架、带度数眼镜、太阳镜和单片眼镜等器类。',
    'https://profession.aco.org.au/sites/default/files/2026-02/Carlton%20building%20ext_0.png'),
  shop('moscot','MOSCOT','https://moscot.com/','mos.png','lemtosh.jpg','以品牌镜架实物图、尺码表及各年代的款式回顾为线索，可查阅 LEMTOSH 等镜架的结构和用料。'),
  shop('sunglass-hut','Sunglass Hut','https://www.sunglasshut.com/us','sghlogo.jpg','aviator.png','太阳镜零售网站。这里收录的商品图可按产品编码核对型号、配色和尺寸。')
];
