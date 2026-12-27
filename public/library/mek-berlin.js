import {bookHref,series} from './stickers/books.js';
import {imageLibraryHref,textileSamplesHref} from './image-navigation.js';

const name='Museum Europäischer Kulturen';
const home='https://www.smb.museum/en/museums-institutions/museum-europaeischer-kulturen/';
const profile=home+'about-us/profile/',history=home+'about-us/history/',visit=home+'plan-your-visit/';
const policy='https://www.smb.museum/fileadmin/website/Museen_und_Sammlungen/Museum_Europaeischer_Kulturen/02_Sammeln_und_Forschen/MEK_Sammlungskonzept_EN.pdf';
const logo='/assets/research/mek-berlin/smb.svg';
const homepage='/assets/research/mek-berlin/home.webp';
const source=(title,url,author=name)=>({title,url,author,accessed:'2026-12-26'});
const location={
  country:'德国',regionId:'world-276',place:'德国 · 柏林达勒姆',address:'Arnimallee 25, 14195 Berlin',
  coordinates:{lat:52.455604,lng:13.292651,label:'柏林欧洲文化博物馆'}
};
const address=source('Plan Your Visit',visit);
const mark=source('柏林国立博物馆官网标志',home+'home/','Staatliche Museen zu Berlin');
export const mek={
  ...location,id:'mek-berlin',kind:'institutions',institutionType:'博物馆',title:'柏林欧洲文化博物馆',
  names:[{lang:'de',text:name},{lang:'de',text:'MEK'},{lang:'en',text:'Museum of European Cultures'}],
  url:profile,relatedResources:['mek-berlin-site'],nodeRefs:['#/region/world-276'],
  logo,cover:'/assets/research/mek-berlin/bruno-paul.webp',buildingName:'布鲁诺·保罗楼正门（据馆方照片绘制的示意图）',
  buildingSticker:true,facadeWidth:1532,curated:true,summaryOrigin:'original-edited',
  summary:'柏林欧洲文化博物馆研究和收藏 18 世纪以来欧洲各地的日常用品。1999 年，柏林民俗博物馆与民族学博物馆的欧洲藏品部合并，组成今天的博物馆。馆内常设展「文化接触：生活在欧洲」于 2011 年开幕。',
  sections:[
    {key:'textiles',title:'服饰与首饰',origin:'original-edited',sourceUrl:policy+'#page=13',
      text:'馆藏纺织品与首饰大多来自 19、20 世纪。除了德语区及欧洲其他地区村镇的地方服饰，馆内还收藏了城市中下阶层的衣物，年代延续到 20 世纪 70 年代。'}
  ],
  sources:[source('Profile',profile),source('History',history),source('Collection Policy · 纺织品与首饰',policy+'#page=13'),
    address,mark,
    source('正门照片（本站天际线为 AI 辅助绘制的示意图）','https://www.smb.museum/fileadmin/_processed_/0/5/csm_Museum-Europaeischer-Kulturen-Aussenansicht_3e9b62cf5c.jpg','Staatliche Museen zu Berlin / Christian Krug'),
    source('Museum Europäischer Kulturen · 地图坐标','https://de.wikipedia.org/wiki/Museum_Europ%C3%A4ischer_Kulturen','Wikipedia')],
  relatedLinks:[{href:bookHref,label:series.book,category:'图书'},
    {href:imageLibraryHref+'&source=mek-berlin',label:'纸偶与人偶',category:'图像',cover:'/assets/research/mek-berlin/dolls/3314629.jpg'},
    {href:textileSamplesHref+'&kind=darning',label:'织补样布',category:'绣织样本',cover:'/assets/research/mek-berlin/samplers/7854298.jpg'}]
};
export const mekSite={
  ...location,id:'mek-berlin-site',kind:'websites',title:'柏林欧洲文化博物馆官网',url:home+'home/',
  names:[{lang:'de',text:name+' · Staatliche Museen zu Berlin'}],
  logo,cover:homepage,coverFit:'contain',brandHeading:true,relatedResources:[mek.id],curated:true,summaryOrigin:'original-edited',
  siteImages:[{src:logo,alt:mark.title},{src:homepage,alt:'欧洲文化博物馆英文首页',homepage:true}],
  summary:'柏林国立博物馆官网设有欧洲文化博物馆专页，提供德语和英语两种版本。读者可以浏览展览、馆史和收藏方针，也可以从线上馆藏目录按藏品题名或馆藏号检索。',
  sources:[mark,source('Collections Online · Dolly Dingle Paper Dolls',series.museum),address]
};
