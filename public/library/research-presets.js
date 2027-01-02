import {ochaResources} from './ocha.js';
import {ellisSite} from './ellis-books.js';
import {stomffResources} from './stomff.js';
import {heritageBySite} from './heritage-by-site.js';
import {vdkm,vdkmStamp} from './vdkm.js';
import {spinningShow} from './lnm-spinning.js';
import {galleryMuseums,galleryShows} from './limis-exhibitions.js';
import {photoMuseums,photoLinks} from './limis-photo-museums.js';
import {fuResources} from './fu-resources.js';
import {additions as limisInstitutions,imagesAt,limisIssues,laceShow,weddingShow} from './limis-collections.js';
import {lemExhibition} from './lem-exhibition.js';
import {latgaleMuseums,latgaleSites} from './latgale-museums.js';
import {catalogMuseums,withCatalogHost} from './catalog-museums.js';
import {swedishMuseums} from './swedish-museums.js';
import {rattvikResources} from './rattvik.js';
import {toyByToy} from './doll-source-sites.js';
import {agateResources} from './agate.js';
import {beskidResources} from './beskid.js';
import {tuckSite} from './tuck-site.js';
import {ihchinaSite} from './ihchina-site.js';
import {wopcSite} from './wopc-site.js';
import {tartanSites} from './tartan-sources.js';
import {textileSources} from './japan-textiles.js';
import {textileSamplesHref,patternModelsHref} from './image-navigation.js';
import {mek,mekSite} from './mek-berlin.js';
import {searchCultureResources} from './searchculture.js';
import {eyewearResources} from './eyewear-resources.js';
import {syliankaResources} from './sylianka-resources.js';
import {sarafanResources} from './sarafan-resources.js';
import {fitResources} from './fit.js';
import {withResearchImages} from './research-images.js';
import {gettyResources} from './getty.js';
import {mapInstitutions} from './map-sources.js';
import {polishInstitutions} from './polish-institutions.js';
import {palaceMuseumResources} from './minghuaji.js';

export const chinaIchMuseum = {
    id: 'china-ich-museum',
    title: '中国工艺美术馆 中国非物质文化遗产馆',
    kind: 'institutions',
    buildingSticker: true,
    institutionType: '博物馆',
    logo: '/assets/research/china-ich-museum-wordmark.png',
    cover: '/assets/research/china-ich-museum-cutout.png',
    wallCover: '/assets/research/china-ich-museum-wall.webp',
    place: '北京市朝阳区湖景东路16号',
    regionId: '110000',
    url: 'https://www.gmfyg.org.cn/service',
    nodeRefs: ['#/atlas/region/110000'],
    curated: true,
    summary: "中国工艺美术馆成立于1990年，原址在北京复兴门内大街。2022-02-05，新馆对公众开放，同时加挂“中国非物质文化遗产馆”馆名。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "中国工艺美术馆 中国非物质文化遗产馆",
        title: "本馆概况",
        url: "https://www.gmfyg.org.cn/overview/info",
        accessed: "2026-12-11"
      }
    ],
    sections: [
      {
        key: "collections",
        title: "馆藏",
        text: "馆藏以1949年以后创作的工艺美术作品为主，共分十一个门类，包括织染绣、陶瓷、漆器漆艺、金属工艺、唐卡和民族民间工艺等。",
        origin: "original-edited"
      }
    ]
  };

const ltsName='Lietuvos tautodailininkų sąjunga';
const ltsHome='https://www.lietuvostautodaile.lt/';
const ltsLogo='/assets/research/lts/association.jpg';
const ltsMasthead='/assets/research/lts/site.png';
const ltsSource=(title,path)=>({author:ltsName,title,url:ltsHome+path,accessed:'2026-12-13'});

const etnoName='Vilniaus etninės kultūros centras';
const etnoHome='https://www.etno.lt/';
const etnoLogo='/assets/research/etno/logo.png';
const etnoSource=(title,path)=>({author:etnoName,title,url:etnoHome+path,accessed:'2026-12-13'});

const zhongboHome='https://mus.museum.cn/';
const zhongboLogo='/assets/research/zhongbo-logo.png';
const zhongboSource=(title,path)=>({author:'中博网',title,url:zhongboHome+path,accessed:'2026-12-13'});
const rahvaroivadHome='https://rahvaroivad.ee/';
const rahvaroivadLogo='/assets/research/rahvaroivas/logo.svg';
// 场馆页的“建馆时间”有时指新馆开馆。逐馆核对事件，仅摘录稳定属性。
const museumProfiles=new Map([
  ['palace-museum',{uuid:'e9295e84-9e19-4f51-8cec-15396220182d',tags:['历史文化类','国有博物馆','国家一级'],dateLabel:'建馆时间',date:'1925-10-10',organizer:'文化和旅游部'}],
  ['china-ich-museum',{uuid:'e1781b27-09fe-4dda-acc0-b430201af396',tags:['艺术类','国有博物馆'],dateLabel:'新馆开放',date:'2022-02-05',organizer:'文化和旅游部'}],
  ['shanghai-textile-costume-museum',{uuid:'bc71a2d9-28d7-4228-b1c5-9eb4304ffc1c',tags:['历史文化类','国有博物馆'],dateLabel:'开馆时间',date:'2009-01-05'}],
  ['guizhou-provincial-museum',{uuid:'b151aa31-aded-4464-b318-e8294b8368fd',tags:['综合地志类','国有博物馆','国家一级'],dateLabel:'开馆时间',date:'1958-05-04',organizer:'贵州省文化和旅游厅'}],
  ['shanghai-history-museum',{uuid:'e426c572-fa6e-4b65-891f-58e90f3a8def',tags:['历史文化类','国有博物馆','国家一级'],dateLabel:'新馆开放',date:'2018-03-26',organizer:'上海市文化和旅游局、上海市文物局'}]
]);
function withMuseumProfile(entry){
  const profile=museumProfiles.get(entry.id);
  if(!profile)return entry;
  return {...entry,museumProfile:profile,sources:[...entry.sources,zhongboSource(entry.title,'museum/'+profile.uuid)]};
}

const lnmHome='https://lnm.lt/';
const lnmName='Lietuvos nacionalinis muziejus';
const lnmLogo='/assets/research/lnm/logo.png';
const lnmSource=(title,path)=>({author:lnmName,title,url:lnmHome+path,accessed:'2026-12-13'});
const lnmWorkshop=()=>lnmSource('Tekstilės atkūrimo dirbtuvės','tekstiles-atkurimo-dirbtuves/');

const presets=[
  toyByToy,
  ...photoMuseums,...latgaleMuseums,...latgaleSites,...fuResources,
  ...stomffResources,...tartanSites,heritageBySite,ihchinaSite,wopcSite,tuckSite,
  {
    id:'nmp-collections',kind:'websites',title:'国立台湾史前文化博物馆藏品查询系统',
    url:'https://collections.culture.tw/nmp_collectionsweb/Index',
    logo:'/assets/research/samplers/nmp.png',cover:'/assets/research/nmp-oceania/home.webp',siteSplit:30,
    siteImages:[{src:'/assets/research/samplers/nmp.png',alt:'史前馆标志'},{src:'/assets/research/nmp-oceania/home.webp',alt:'藏品查询系统首页',homepage:true}],
    relatedResources:['nmp-taiwan'],curated:true,summaryOrigin:'original-edited',
    summary:'史前馆的线上典藏目录可按分类浏览或检索藏品。藏品页列出登录号、标本说明和图像，并分别标示图档与描述文字的授权。',
    sources:[{url:'https://collections.culture.tw/nmp_collectionsweb/Index',author:'國立臺灣史前文化博物館',title:'藏品查詢系統',accessed:'2026-12-27'}]
  },
  {
    id:'boras-museums',kind:'institutions',institutionType:'博物馆',title:'布罗斯博物馆与纺织博物馆',
    names:[{lang:'sv',text:'Borås Museum och Textilmuseet'}],country:'瑞典',regionId:'world-752',place:'布罗斯',
    address:'Textile Fashion Center, Skaraborgsvägen 3A, Borås',
    coordinates:{lat:57.725351,lng:12.935049,label:'纺织博物馆官网交通图中心'},
    url:'https://digitaltmuseum.se/s-bmt',nodeRefs:['#/region/world-752'],relatedResources:['digitaltmuseum'],
    logo:'/assets/research/digitaltmuseum/boras.webp',cover:'/assets/research/digitaltmuseum/boras-textile.jpg',
    buildingName:'纺织博物馆所在的 Textile Fashion Center',coverAspect:900/518,curated:true,summaryOrigin:'original-edited',
    summary:'布罗斯市的两家博物馆在 DigitaltMuseum 共用馆藏目录 S-BMT。布罗斯博物馆位于 Ramnaparken，地址为 Parkgatan 29。纺织博物馆设在 Simonsland 的 Textile Fashion Center，侧栏按该馆交通图定位。',
    sources:[
      {author:'Borås Museum och Textilmuseet',title:'S-BMT',url:'https://digitaltmuseum.se/s-bmt',accessed:'2026-12-30'},
      {author:'Textilmuseet',title:'Hitta hit',url:'https://textilmuseet.se/besok/hitta-hit',accessed:'2026-12-30'}
    ]
  },
  {
    id:'digitaltmuseum',kind:'websites',title:'DigitaltMuseum',url:'https://digitaltmuseum.se/',
    country:'瑞典',regionId:'world-752',place:'瑞典站',nodeRefs:['#/region/world-752'],relatedResources:['boras-museums'],
    logo:'/assets/research/digitaltmuseum/digitaltmuseum.svg',cover:'/assets/research/digitaltmuseum/s-bmt.webp',
    siteImages:[{src:'/assets/research/digitaltmuseum/digitaltmuseum.svg',alt:'DigitaltMuseum 标志'},
      {src:'/assets/research/digitaltmuseum/s-bmt.webp',alt:'DigitaltMuseum 布罗斯两馆联合目录题图'}],
    curated:true,summaryOrigin:'original-edited',
    summary:'DigitaltMuseum 汇集多家博物馆的数字馆藏。瑞典站保留各馆的馆藏号，同时为每件藏品提供 DiMu 编号，可按机构查阅著录和馆图。',
    sources:[{author:'DigitaltMuseum',title:'DigitaltMuseum',url:'https://digitaltmuseum.se/',accessed:'2026-12-30'},
      {author:'DigitaltMuseum',title:'Documentation',url:'https://dok.digitaltmuseum.org/en',accessed:'2026-12-30'},
      {author:'Borås Museum och Textilmuseet',title:'S-BMT',url:'https://digitaltmuseum.se/s-bmt',accessed:'2026-12-30'}]
  },
  {
    id:'birzai-sela',kind:'institutions',institutionType:'博物馆',title:'比尔扎伊地方博物馆「Sėla」',
    names:[{lang:'lt',text:'Biržų krašto muziejus „Sėla“'}],
    country:'立陶宛',regionId:'world-440',place:'比尔扎伊',address:'Radvilos g. 3, LT-41175, Biržai',
    coordinates:{lat:56.205033,lng:24.753207,label:'比尔扎伊城堡主楼'},
    url:'https://www.birzumuziejus.lt/',nodeRefs:['#/region/world-440'],relatedResources:['fourdculture','limis'],
    logo:'/assets/research/birzai/logo.png',backdropLogo:'/assets/research/birzai/mark.svg',
    cover:'/assets/research/birzai/skyline.webp',wallCover:'/assets/research/birzai/castle.webp',
    buildingSticker:true,facadeWidth:2793,logoBox:[18,10,312,312],coverBox:[134,79,2793,1021],
    buildingName:'比尔扎伊城堡主楼，依据 Qwarc 的实景照片补绘（CC BY-SA 2.5）',
    curated:true,summaryOrigin:'original-edited',
    summary:'博物馆创立于 1928 年，1989 年迁入比尔扎伊城堡主楼。[1] 常设展览包括当地考古、城堡历史和民族文化。[2]',
    sections:[{key:'facade',origin:'original-edited',title:'馆舍图像',text:'馆徽取自博物馆官网页眉，白色图形加深色衬底展示。[3] 主楼立面由 AI 依据 Qwarc 于 2007-03-06 拍摄的照片补绘，移除了树木和车辆。右侧窗列与门廊受遮挡，细部为推定。原图及补绘均采用 CC BY-SA 2.5 许可。[4][5]'}],
    sources:[
      {author:'Biržų turizmo informacijos centras',title:'Biržų pilis / Biržų krašto muziejus „Sėla“',url:'https://www.visitbirzai.lt/lankytinos-vietos-birzu-pilis/',accessed:'2026-12-30'},
      {author:'Biržų krašto muziejus „Sėla“',title:'Apsilankyk',url:'https://www.birzumuziejus.lt/apsilankyk/',accessed:'2026-12-30'},
      {author:'Biržų krašto muziejus „Sėla“',title:'馆徽与地址',url:'https://www.birzumuziejus.lt/',accessed:'2026-12-30'},
      {author:'Qwarc',title:'Birzai castle.JPG',url:'https://commons.wikimedia.org/wiki/File:Birzai_castle.JPG',date:'2007-03-06',accessed:'2026-12-30'},
      {author:'Creative Commons',title:'CC BY-SA 2.5',url:'https://creativecommons.org/licenses/by-sa/2.5/',accessed:'2026-12-30'}]
  },
  {
    id:'lem-lithuania',kind:'institutions',institutionType:'博物馆',
    title:'立陶宛民族志博物馆',
    names:[{lang:'lt',text:'Lietuvos etnografijos muziejus'},{lang:'lt',text:'Lietuvos liaudies buities muziejus'}],
    country:'立陶宛',regionId:'world-440',place:'立陶宛',
    address:'J. Aisčio g. 2, Rumšiškės, Kaišiadorių r., Lietuva',
    coordinates:{lat:54.866417,lng:24.201076,label:'立陶宛民族志博物馆 · 参观入口'},
    url:'https://lemu.lt/',nodeRefs:['#/region/world-440'],relatedResources:['limis',lemExhibition.id,weddingShow.id,'limis-harvest'],relatedLinks:imagesAt('lem-lithuania'),
    logo:'/assets/research/limis/lem-logo.png',cover:'/assets/research/limis/lem-miestelis.webp',
    buildingName:'馆区鸟瞰 · Lietuvos etnografijos muziejus',coverAspect:4/3,
    curated:true,summaryOrigin:'original-edited',
    summary:'立陶宛民族志博物馆的立陶宛语名为 Lietuvos etnografijos muziejus，旧名 Lietuvos liaudies buities muziejus，馆址在 Rumšiškės。',
    sources:[
      {author:'Lietuvos etnografijos muziejus',title:'Kaip mus rasti',url:'https://lemu.lt/lankytojams/kaip-mus-rasti/',accessed:'2026-12-29'},
      {author:'Lietuvos etnografijos muziejus',title:'Logotipas',url:'https://lemu.lt/kita-informacija/logotipas/',accessed:'2026-12-29'},
      {author:'Lietuvos etnografijos muziejus',title:'SVARBI INFORMACIJA',url:'https://lemu.lt/svarbi-informacija/',accessed:'2026-12-29'},
      {author:'Lietuvos etnografijos muziejus',title:'Struktūra ir kontaktai',url:'https://lemu.lt/kita-informacija/struktura-ir-kontaktai/',accessed:'2026-12-29'}
    ]
  },
  {
    id:'limis',kind:'websites',title:'立陶宛博物馆综合信息系统（LIMIS）',
    names:[{lang:'lt',text:'Lietuvos integrali muziejų informacinė sistema'},{lang:'lt',text:'Lietuvos muziejų kolekcijos'}],
    country:'立陶宛',regionId:'world-440',place:'立陶宛',nodeRefs:['#/region/world-440'],
    url:'https://www.limis.lt/',logo:'/assets/research/limis/limis-logo.svg',
    cover:'/assets/research/limis/limis-home.webp',siteSplit:30,
    siteImages:[{src:'/assets/research/limis/limis-logo.svg',alt:'LIMIS 标志'},{src:'/assets/research/limis/limis-home.webp',alt:'LIMIS 首页',homepage:true}],
    relatedResources:['lem-lithuania','national-museum-of-lithuania','vdkm',lemExhibition.id,laceShow.id,weddingShow.id,spinningShow.id,...galleryShows.map(s=>s.id),...galleryMuseums.map(m=>m.id),...limisInstitutions.map(m=>m.id),...photoMuseums.map(m=>m.id)],relatedLinks:[vdkmStamp,...photoLinks,...limisIssues],curated:true,summaryOrigin:'original-edited',
    summary:'LIMIS 的公共门户 Lietuvos muziejų kolekcijos 汇集立陶宛各馆藏品。在裙子《Sijonas》的条目里，可以核对馆藏号、制作地点、尺寸和图像使用许可。',
    sources:[
      {author:'LIMIS',title:'Lietuvos muziejų kolekcijos',url:'https://www.limis.lt/',accessed:'2026-12-29'},
      {author:'Lietuvos etnografijos muziejus',title:'Sijonas',url:'https://www.limis.lt/valuables/e/805307/766649481?menuIndex=0&digitalObjectId=1267431486',accessed:'2026-12-29'}
    ]
  },
  ...galleryMuseums,...galleryShows,...limisInstitutions,laceShow,weddingShow,spinningShow,vdkm,lemExhibition,mek,mekSite,...textileSources,
  {
    id:'nmp-taiwan',relatedResources:['nmp-collections'],kind:'institutions',institutionType:'博物馆',title:'国立台湾史前文化博物馆',
    names:[{lang:'zh-Hant',text:'國立臺灣史前文化博物館'},{lang:'en',text:'National Museum of Prehistory'}],
    regionId:'710000',place:'中国台湾 · 台东市',address:'台东市丰田里博物馆路 1 号',nodeRefs:['#/atlas/region/710000'],
    url:'https://www.nmp.gov.tw/',logo:'/assets/research/samplers/nmp.png',
    coordinates:{lat:22.76069,lng:121.09136,label:'国立台湾史前文化博物馆 · 康乐本馆'},
    cover:'/assets/research/samplers/nmp-kangle.jpg',buildingSticker:true,
    buildingName:'台东康乐本馆 · 台东县政府交通及观光发展处',coverAspect:1024/683,facadeWidth:1531,
    logoBox:[425,0,1050,193],coverBox:[0,192,1671,1115],
    coverMask:[[0,2.5],[25.8,16.6],[29.3,8.6],[55.2,26.3],[55.2,33.1],[59.5,35.6],[78.5,25.4],[84.8,32.7],
      [91.8,30.6],[93.5,34],[93.5,47.3],[94.6,50],[94.6,67.2],[96.5,67.2],[96.5,96],[0,96]],
    curated:true,summaryOrigin:'original-edited',
    summary:'博物馆的筹建缘起于台东卑南遗址的抢救发掘，2002-08-17 正式开馆。民族学藏品中有一批贵州苗族刺绣样本，馆方分别拍下布面、背面和部分纹样的细节。',
    relatedLinks:[{href:textileSamplesHref+'&group=miao',label:'苗族刺绣样本',category:'绣织样本',cover:'/assets/research/samplers/nmp/20070800030-1.jpg'}],
    sources:[
      ['关于我们','https://collections.culture.tw/nmp_collectionsweb/Index'],
      ['典藏介绍','https://collections.culture.tw/nmp_collectionsweb/Introduce'],
      ['官网标志','https://www.nmp.gov.tw/Images/major_logo.png?1675135379'],
      ['康乐本馆 · 馆舍及位置','https://tour.taitung.gov.tw/zh-tw/attraction/details/309','臺東縣政府交通及觀光發展處'],
      ['康乐本馆 · 馆舍外观原照','https://tour.taitung.gov.tw/image/33941/1024x768','臺東縣政府交通及觀光發展處'],
      ['康乐本馆 · 建筑轮廓','https://www.openstreetmap.org/way/755282211','OpenStreetMap contributors']
    ].map(([title,url,author='國立臺灣史前文化博物館'])=>({title,url,author,accessed:'2026-12-27'}))
  },
  {
    id:'national-museum-of-lithuania',kind:'institutions',institutionType:'博物馆',
    title:'立陶宛国家博物馆',names:[{lang:'lt',text:lnmName},{lang:'lt',text:'LNM'},{lang:'en',text:'National Museum of Lithuania'}],
    country:'立陶宛',regionId:'world-440',place:'维尔纽斯',address:'Arsenalo g. 1, LT-01143 Vilnius',
    coordinates:{lat:54.687222,lng:25.289167,label:'立陶宛国家博物馆'},
    url:lnmHome+'en/about-the-museum/',nodeRefs:['#/region/world-440'],relatedResources:['lnm-lt','limis',laceShow.id,spinningShow.id],relatedLinks:[limisIssues[1],...imagesAt('national-museum-of-lithuania')],
    logo:lnmLogo,cover:'/assets/research/lnm/new-arsenal.jpg',buildingName:'新军械库（Naujasis arsenalas）',
    buildingSticker:true,facadeWidth:1326,logoBox:[100,85,820,219],coverBox:[-50,12,1466,1100],
    coverAspect:4/3,coverMask:[
      [342,1656],[386,1583],[390,1509],[397,1498],[403,1348],[391,1332],[388,1316],[427,1301],[547,1217],[649,1138],[740,1074],[805,1052],
      [806,1020],[801,1016],[808,1008],[869,1011],[868,1026],[929,1003],[929,967],[926,963],[934,956],[976,959],[976,940],[983,933],[1033,936],[1033,920],[1018,908],
      [1101,872],[1198,822],[1210,821],[1211,808],[1222,803],[1303,810],[1302,824],[1347,806],[1347,759],[1339,755],[1347,750],[1346,745],[1361,738],[1445,745],[1441,750],[1448,755],[1442,759],[1442,768],
      [1580,709],[1786,612],[1945,522],[2100,437],[2099,364],[2088,353],[2094,346],[2089,339],[2124,320],[2250,331],[2246,345],[2364,277],[2488,202],[2560,155],
      [2560,1813],[2176,1777],[1696,1738],[1643,1736],[1640,1729],[1434,1734],[1434,1741],[1010,1740],[650,1693],[650,1687],[671,1684],[674,1677],[696,1672],[446,1663],[341,1659]
    ].map(([x,y])=>[x/2560*100,y/1920*100]),
    curated:true,summaryOrigin:'original-edited',
    summary:'立陶宛国家博物馆的馆史可追溯至 1855 年创办的维尔纽斯古物博物馆。馆方在维尔纽斯及其他城市设有多处展馆，收藏和研究立陶宛的考古遗物、历史文献与民间生活用品。',
    sections:[{key:'festive-dress',sourceUrl:lnmWorkshop().url,title:'节庆服饰',origin:'original-edited',text:'馆藏中有一批 19 世纪至 20 世纪初的农民节庆服饰。2007 年，博物馆设立纺织品复原工作坊。研究人员从馆藏中挑选服装和面料样本，参照图像、文字记录和研究文献核对细节，再由织工、裁缝、刺绣师等制作复制品和复原件，配成整套服装展出。'}],
    sources:[lnmSource('About the museum','en/about-the-museum/'),lnmSource('Collections','en/collections/'),lnmWorkshop(),
      {author:'Wikidata',title:'National Museum of Lithuania',section:'Q1790447, P625',url:'https://www.wikidata.org/wiki/Q1790447#P625',accessed:'2026-12-31'},
      lnmSource('Contacts','en/contacts/'),lnmSource('New Arsenal','en/museums/new-arsenal/'),
      lnmSource('新军械库外景','wp-content/uploads/2021/04/naujasis-arsenalas-2-scaled.jpg'),
      lnmSource('馆标','wp-content/uploads/2021/04/LNM-logotipas-baltas-RGB.png')]
  },
  {
    id:'lnm-lt',kind:'websites',title:'立陶宛国家博物馆官网',url:lnmHome+'en/',
    names:[{lang:'lt',text:lnmName},{lang:'en',text:'National Museum of Lithuania'}],
    logo:lnmLogo,cover:lnmLogo,coverFit:'contain',siteSplit:30,
    siteImages:[{src:lnmLogo,alt:'立陶宛国家博物馆标志'},{src:'/assets/research/lnm/home.png',alt:'立陶宛国家博物馆英文首页',homepage:true}],
    relatedResources:['national-museum-of-lithuania','lnm-textile-workshop'],curated:true,summaryOrigin:'original-edited',
    summary:'立陶宛国家博物馆官网提供立陶宛语和英语页面。首页按展馆列出展览和活动，也可从虚拟博物馆（Virtual museum）进入线上展览。',
    sections:[{key:'textile-workshop',sourceUrl:lnmWorkshop().url,title:'纺织品复原工作坊',origin:'original-edited',text:'英文首页底部的研究（Research）栏目中，馆藏（Collections）介绍各类收藏。纺织品复原工作坊（Textile reconstruction workshop）链接通往立陶宛语页面 Tekstilės atkūrimo dirbtuvės，介绍如何根据历史样本复原 18 世纪至 20 世纪初的农民节庆服装。'}],
    sources:[lnmSource('National Museum of Lithuania','en/'),lnmSource('Collections','en/collections/'),lnmWorkshop()]
  },
  {
    id:'lnm-textile-workshop',kind:'institutions',institutionType:'复原工作室',
    title:'纺织品复原工作坊',names:[{lang:'lt',text:'Tekstilės atkūrimo dirbtuvės'},{lang:'en',text:'Textile reconstruction workshop'}],
    parentInstitutionId:'national-museum-of-lithuania',parentDepartment:'民族文化与人类学藏品部',
    country:'立陶宛',place:'维尔纽斯',regionId:'world-440',nodeRefs:['#/region/world-440'],
    url:lnmWorkshop().url,relatedResources:['lnm-lt'],logo:lnmLogo,cover:'/assets/research/lnm/workshop-loom.jpg',
    nonArchitectural:true,buildingName:'工作坊的手工织机',logoBox:[435,12,810,217],curated:true,summaryOrigin:'original-edited',
    summary:'纺织品复原工作坊于 2007 年在立陶宛国家博物馆民族文化与人类学藏品部成立，复制和复原 18 世纪至 20 世纪初的农民节庆服饰。',
    sections:[
      {key:'reconstruction',title:'从样本到成衣',origin:'original-edited',text:'馆员从藏品中选取服装和面料样本，再对照图像、文字记录和研究文献核实细节。织工在手织机上织出麻布、毛织物和半毛织物，裁缝按旧衣的裁片和缝法制作成衣。刺绣、编结、制鞋和首饰工匠也参与复原，最后由馆员搭配成套。'},
      {key:'materials',title:'用料与染色',origin:'original-edited',text:'今天能取得的纤维原料与 19 世纪已有差异。工作坊沿用传统织机，用植物染料和市售染料染色。部分衣片和装饰采用与当年用料相近的机制面料及辅料。'}
    ],
    sources:[lnmWorkshop(),lnmSource('工作坊织机','wp-content/uploads/2021/06/tekstiles-atkurimo-dirbtuves4-scaled.jpg'),lnmSource('National Museum of Lithuania','en/')]
  },
  {
    id:'zhongbo',kind:'websites',title:'中博网',url:zhongboHome,
    logo:zhongboLogo,cover:zhongboLogo,coverFit:'contain',siteSplit:30,
    siteImages:[{src:zhongboLogo,alt:'中博网标志'},{src:'/assets/research/zhongbo-home.webp',alt:'中博网首页',homepage:true}],
    curated:true,summaryOrigin:'original-edited',
    summary:'中博网汇集博物馆、展览、藏品与公共教育资源。博物馆栏目可按地区查找场馆，也可直接检索馆名。',
    sections:[{key:'venues',title:'场馆档案',origin:'original-edited',text:'场馆概况列出博物馆的类别、性质、建馆时间和举办部门。场馆简介介绍馆史和收藏特色，展览与藏品栏目可继续查阅相关资料。'}],
    relatedResources:[...museumProfiles.keys()],
    sources:[zhongboSource('中博网',''),zhongboSource('博物馆','museum')]
  },
  {
    id:'donghua-university',kind:'institutions',institutionType:'大学',title:'东华大学',
    logo:'/assets/research/dhu-emblem.png',cover:'/assets/research/dhu-library.jpg',
    legacyCssMask:true,coverAspect:1210/619,coverMask:[[6.6,85.6],[5.3,28],[6,23],[7.5,19.7],[18,26],[18,30],[21,35],[25,39],[32,43],[32,45],[38,47],[43,46],[48,42],[48,39],[53,39],[54,45],[54,53],[60,55],[61,55],[61,50],[63,47],[63,49],[65.5,44],[66,37.5],[75.6,34.6],[75.6,42],[90.5,39.5],[94,47],[97,56],[99,68],[100,76],[100,85.6]],
    buildingSticker:true,facadeWidth:1506,logoBox:[690,110,266,266],buildingName:'松江校区图书馆',
    names:[{lang:'en',text:'Donghua University'},{lang:'en',text:'DHU'}],
    place:'上海市',regionId:'310000',nodeRefs:['#/atlas/region/310000'],url:'https://www.dhu.edu.cn/',
    curated:true,summaryOrigin:'original-edited',
    summary:'东华大学是教育部直属高校，设有松江、延安路和新华路三个校区。纺织科学与工程、材料科学与工程入选国家“双一流”建设学科。',
    sections:[{key:'history',title:'沿革',origin:'original-edited',timeline:true,text:'1912 年，张謇创办纺织染传习所，东华大学的办学源流可追溯至此。1951 年，交通大学纺织系等院系合并组建华东纺织工学院。1985 年，学校更名为中国纺织大学。1999 年，学校更名为东华大学。'}],
    sources:[{author:'东华大学',title:'学校介绍',url:'https://www.dhu.edu.cn/xxjs_18902/list.htm',accessed:'2026-12-13'},
      {author:'东华大学',title:'学校章程',url:'https://www.dhu.edu.cn/xxzc/list.psp',accessed:'2026-12-13'},
      {author:'东华大学',title:'校徽',url:'https://www.dhu.edu.cn/_upload/tpl/0b/3f/2879/template2879/image/logo.png',accessed:'2026-12-13'},
      {author:'东华大学',title:'2025 年本科新生报到手册 · 图书馆介绍',url:'https://zs.dhu.edu.cn/_upload/article/files/4e/4e/a603a73a4cb98975c903b200161d/21df7fa6-0237-4b1d-b266-34e226c9f091.pdf#page=7',accessed:'2026-12-13'}]
  },
  ...ochaResources,...mapInstitutions,
  ...polishInstitutions,
  ...swedishMuseums,
  ...catalogMuseums,
  ...rattvikResources,
  ...beskidResources,
  ...agateResources,
  {
    id:'vilnius-ethnic-culture-centre',kind:'institutions',institutionType:'文化中心',
    title:'维尔纽斯民族文化中心',names:[{lang:'lt',text:etnoName},{lang:'en',text:'Vilnius Ethnic Culture Centre'}],
    logo:etnoLogo,cover:etnoLogo,logoOnly:true,
    country:'立陶宛',regionId:'world-440',place:'立陶宛 · 维尔纽斯',
    address:'Ankštoji g. 3-1, LT-01110 Vilnius',legalEntityCode:'188208831',
    url:etnoHome+'apie-mus/',nodeRefs:['#/region/world-440'],relatedResources:['etno-lt'],
    curated:true,summaryOrigin:'original-edited',
    summary:'维尔纽斯民族文化中心由维尔纽斯市政府于 1992 年设立，主要从事民族文化教育、城市节庆组织和出版工作。',
    sections:[{key:'festivals',title:'城市节庆',origin:'original-edited',text:'中心举办春分和秋分庆典、谢肉节（Užgavėnės）及国际民俗节「Skamba skamba kankliai」。2007 年，中心恢复了维尔纽斯战前的草木集市（Žolynų turgus）传统。'}],
    sources:[etnoSource('Apie mus','apie-mus/'),etnoSource('Kontaktai','kontaktai/'),etnoSource('Vilnius Ethnic Culture Centre','en/')]
  },
  {
    id:'etno-lt',kind:'websites',title:'维尔纽斯民族文化中心官网',
    names:[{lang:'lt',text:etnoName}],url:etnoHome,relatedResources:['vilnius-ethnic-culture-centre'],
    logo:etnoLogo,cover:etnoLogo,coverFit:'contain',siteSplit:30,
    siteImages:[{src:etnoLogo,alt:'维尔纽斯民族文化中心标志'},{src:'/assets/research/etno/home.webp',alt:'维尔纽斯民族文化中心官网首页',homepage:true}],
    curated:true,summaryOrigin:'original-edited',
    summary:'网站发布维尔纽斯的传统节庆、工艺工作坊和民俗讲座信息。出版物（Leidiniai）栏目收录图书、音像资料和手工材料包。',
    sections:[{key:'weaving',title:'织带与编绳',origin:'original-edited',text:'在教育活动（Edukacija）栏目中，可以查找卡片织带（Juostų vijimas kaladėlėmis）、用织带筘织素带（Beraščių juostų audimas skieteliu）和圆绳编结（Apvalių juostelių pynimas）三种课程。'}],
    sources:[etnoSource('Titulinis',''),etnoSource('Visi edukaciniai užsiėmimai','edukacijos/edukacija/visi-edukaciniai-uzsiemimai/'),etnoSource('Leidiniai','edukacijos/leidiniai/'),etnoSource('Logotipas','images/logo.svg')]
  },
  {
    id:'lt-lts', kind:'institutions', institutionType:'协会与学会',
    title:'立陶宛民间艺术家协会', names:[{lang:'lt',text:ltsName},{lang:'lt',text:'LTS'}],
    logo:ltsLogo, cover:ltsLogo, logoOnly:true,
    country:'立陶宛', regionId:'world-440', place:'立陶宛 · 维尔纽斯',
    address:'Stiklių g. 16, LT-01131 Vilnius', legalEntityCode:'190766761',
    url:ltsHome+'apie-lts/', nodeRefs:['#/region/world-440'], relatedResources:['lietuvos-tautodaile'],
    curated:true, summaryOrigin:'original-edited',
    summary:'立陶宛民间艺术家协会（LTS）是由民间艺术创作者自愿组成的非营利团体。协会设有织造、针织、首饰制作和编结等专业组，举办展览、市集和创作研讨会，并维护会员的著作权。',
    sections:[
      {key:'history',title:'沿革',origin:'original-edited',text:'1966-03-01，立陶宛民间艺术社（Lietuvos liaudies meno draugija）成立，起初涵盖合唱、戏剧、音乐、民间美术和舞蹈。1968 年，活动范围收束到民间美术。1989 年，团体改用现名。'},
      {key:'exhibitions',title:'展藏与出版',origin:'original-edited',text:'协会从会员作品中选藏展品，曾在日本、印度、墨西哥等国展出。《民间艺术年鉴》（Tautodailės metraštis）以图文记录艺术家的作品和展事。'}
    ],
    sources:[ltsSource('Apie LTS','apie-lts/'),ltsSource('Kontaktai','kontaktai/'),
      {author:'Visuotinė lietuvių enciklopedija',title:ltsName,url:'https://www.vle.lt/straipsnis/lietuvos-tautodailininku-sajunga/',accessed:'2026-12-13'}]
  },
  {
    id:'lietuvos-tautodaile', kind:'websites', title:'立陶宛民间艺术',
    names:[{lang:'lt',text:'Lietuvos Tautodailė'}],url:ltsHome,
    cover:ltsMasthead, logo:ltsMasthead, coverFit:'contain', siteSplit:30,
    siteImages:[{src:ltsMasthead,alt:'LTS 与 LTKA 网站联合标识'},{src:'/assets/research/lts/home.webp',alt:'立陶宛民间艺术网站首页',homepage:true}],
    relatedResources:['lt-lts'], curated:true, summaryOrigin:'original-edited',
    summary:'立陶宛民间艺术家协会（LTS）与立陶宛民间艺术创作者协会（LTKA）在此共同发布展览、出版物和艺术家资料。网站按地区分会刊载活动消息，也可按创作门类浏览作品。',
    sections:[{key:'collections',title:'织造与首饰',origin:'original-edited',text:'创作门类（Kūrybos žanrai）下的织造（Audimas）与首饰（Juvelyrika）各有专栏。协会藏品（LTS Fondai）另设首饰类目。历年出版的《民间艺术年鉴》收在出版（Leidyba）栏目下。'}],
    sources:[ltsSource('Lietuvos Tautodailė',''),ltsSource('Audimas','kurybos-zanrai/audimas/'),ltsSource('LTS Fondai · Juvelyrika','lts-fondai/juvelyrika/'),ltsSource('Metraščiai','leidyba/metrasciai/')]
  },
  {
    id:'rahvaroivas',kind:'institutions',institutionType:'协会与学会',
    title:'MTÜ Rahvarõivas',names:[{lang:'et',text:'Rahvarõivas'}],
    logo:rahvaroivadLogo,cover:'/assets/research/rahvaroivas/logo.png',logoOnly:true,
    country:'爱沙尼亚',regionId:'world-233',place:'爱沙尼亚 · 塔林',
    coordinates:{lat:59.438691,lng:24.746261,label:'MTÜ Rahvarõivas · Pikk 22'},address:'Pikk 22, Tallinn',url:rahvaroivadHome,
    nodeRefs:['#/region/world-233'],relatedResources:['rahvaroivad'],
    curated:true,summaryOrigin:'original-edited',
    summary:'MTÜ Rahvarõivas 是爱沙尼亚的民俗服饰协会，会址在塔林老城 Pikk 22。',
    sections:[{key:'organization',sourceUrl:rahvaroivadHome,title:'协会与联盟',origin:'original-edited',text:'MTÜ 是爱沙尼亚语 mittetulundusühing 的缩写，指非营利协会。协会隶属于爱沙尼亚民间艺术与手工艺联盟（Eesti Rahvakunsti ja Käsitöö Liit）。'}],
    sources:[{author:'Eesti Rahvarõivad',title:'MTÜ Rahvarõivas',url:rahvaroivadHome,accessed:'2026-12-14'}]
  },
  {
    id:'rahvaroivad',kind:'websites',title:'爱沙尼亚民俗服饰',
    names:[{lang:'et',text:'Eesti Rahvarõivad'}],
    url:rahvaroivadHome,host:'MTÜ Rahvarõivas',
    logo:rahvaroivadLogo,cover:'/assets/research/rahvaroivas/logo.png',coverFit:'contain',logoOnly:true,siteSplit:36,siteUpper:36,
    siteImages:[
      {src:rahvaroivadLogo,alt:'Eesti Rahvarõivad 标志',view:{scale:.88}},
      {src:'/assets/research/rahvaroivas/dancers.jpg',alt:'爱沙尼亚民俗服饰舞蹈演出'},
      {src:'/assets/research/rahvaroivas/home.png',alt:'Eesti Rahvarõivad 首页与教区地图',homepage:true}
    ],
    brandHeading:true,country:'爱沙尼亚',regionId:'world-233',place:'爱沙尼亚 · 塔林',
    coordinates:{lat:59.438691,lng:24.746261,label:'MTÜ Rahvarõivas · Pikk 22'},address:'Pikk 22, Tallinn',
    nodeRefs:['#/region/world-233'],relatedResources:['rahvaroivas'],
    curated:true,summaryOrigin:'original-edited',
    summary:'爱沙尼亚民俗服饰资料站按历史教区（kihelkond）整理各地的传统服饰资料。',
    sections:[
      {key:'parishes',sourceUrl:rahvaroivadHome,title:'服饰地图与教区索引',origin:'original-edited',text:'首页交互地图分北部、西部、南部和群岛四个服饰区。各区目录收录历史教区、岛屿和地方文化区，可按地名查找当地服饰。'},
      {key:'kihelkonna',sourceUrl:rahvaroivadHome+'regioonid/saared/kihelkonna/kihelkonna-naine',title:'Kihelkonna 女装搭配',origin:'original-edited',text:'Kiutkuub 的前片在围裙（põll）下留平，两侧与后身排密褶。还可对照短背心（liistik）、胸巾（rinnarätt）与独立系挂的口袋（lahttasku）研究穿戴层次。'}
    ],
    sources:[{author:'Eesti Rahvarõivad',title:'Eesti Rahvarõivad',url:rahvaroivadHome,accessed:'2026-12-14'}]
  },
  ...palaceMuseumResources,
  ...gettyResources,
  ...fitResources,
  ...sarafanResources,
  {
    id:'preciosa-ornela',kind:'websites',title:'PRECIOSA ORNELA',url:'https://www.preciosa-ornela.com/',
    country:'捷克',regionId:'world-203',place:'Zásada',coordinates:{lat:50.696284,lng:15.2643149,label:'Zásada 317'},
    names:[{lang:'cs',text:'Preciosa Ornela, a.s.'},{lang:'zh',text:'宝仕奥莎捷克玻璃珠'}],
    logo:'/assets/research/preciosa-ornela.svg',cover:'/assets/research/preciosa-rocailles.jpg',
    siteImages:[
      {src:'/assets/research/preciosa-ornela.svg',alt:'PRECIOSA',background:'#253345'},
      {src:'/library/paint-charts/rocailles-product.jpg',alt:'Rocailles 米珠'},
      {src:'/library/paint-charts/pressed-product.jpg',alt:'Pressed Beads 压制珠'}
    ],siteSplit:35,siteUpper:58,
    curated:true,summaryOrigin:'original-edited',summarySourceUrl:'https://www.preciosa-ornela.com/company',
    summary:'PRECIOSA ORNELA 在捷克生产玻璃珠、玻璃棒和工艺玻璃。其米珠用于珠织、刺绣和服装贴饰。Rocailles 图录按珠孔、切面和表面处理列出珠样，另附尺寸与孔径表。',
    relatedLinks:[
      {label:'Rocailles',category:'民族色',href:'#/assets?type=colors&paint=rocailles-2',cover:'/library/paint-charts/rocailles-product.jpg'},
      {label:'方孔米珠',category:'材质实验室',href:'#/experience/material-lab?preset=preciosa-rocailleSH',cover:'/experience/icons/folk-strand.webp'}
    ],
    sources:[
      {title:'Rocailles',url:'https://www.preciosa-ornela.com/rocailles',author:'Preciosa Ornela',accessed:'2026-12-26'},
      {title:'About Company',url:'https://www.preciosa-ornela.com/company',author:'Preciosa Ornela',accessed:'2026-12-26'},
      {title:'Contact',url:'https://www.preciosa-ornela.com/contact',author:'Preciosa Ornela',accessed:'2026-12-26'}
    ]
  },
  {
    id:'wenzang',kind:'websites',title:'纹藏',url:'https://www.wenzang.cn/',country:'中国',regionId:'world-156',
    names:[{lang:'zh',text:'纹藏纹样数据库'}],logo:'/assets/research/wenzang.png',cover:'/assets/research/wenzang.webp',
    siteImages:[{src:'/assets/research/wenzang.png',alt:'纹藏'},{src:'/assets/research/wenzang.webp',alt:'纹藏首页纹样'}],
    curated:true,summaryOrigin:'original',summary:'纹藏纹样数据库，是以历史、地域、民族、载体、篆刻五大脉络建立的中国纹样数据库体系。',
    sources:[{title:'纹藏纹样数据库与纹藏素材库的区别',author:'纹藏',url:'https://www.wenzang.cn/',accessed:'2026-12-23'}]
  },
  {
    id:'ornament-name',kind:'websites',title:'Ornament Name',url:'https://www.ornament.name/public',country:'乌克兰',regionId:'world-804',
    names:[{lang:'uk',text:'Галерея українських орнаментів'},{lang:'zh',text:'乌克兰纹样画廊'}],
    logo:'/assets/research/ornament-name.svg',cover:'/assets/research/ornament-name.jpg',
    siteImages:[{src:'/assets/research/ornament-name.svg',alt:'Ornament Name'},{src:'/assets/research/ornament-name.jpg',alt:'乌克兰刺绣字母纹样'}],
    curated:true,summaryOrigin:'original',summaryTranslation:'original',
    summary:'Ornament Name 是乌克兰纹样在线工坊。在这里，姓名、祝福和日期可以按布罗迪文字的规则编成刺绣纹样，也可以从纹样中读出来。',
    sections:[{key:'original',title:'原文',lang:'uk',origin:'original',sourceUrl:'https://www.ornament.name/about',
      text:'Ornament Name — онлайн-майстерня українського орнаменту\nТут імена, побажання й дати перетворюються на вишитий візерунок за правилами бродівського письма — і його можна прочитати.'}],
    sources:[{title:'Про сервіс',author:'Ornament Name',url:'https://www.ornament.name/about',accessed:'2026-12-23'},
      {title:'Галерея українських орнаментів',author:'Ornament Name',url:'https://www.ornament.name/public?page=2',accessed:'2026-12-23'}]
  },
  {
    id:'khirin',kind:'websites',title:'khirin',url:'https://khirin.rekihaku.ac.jp/',
    country:'日本',place:'日本千叶县佐仓市',regionId:'world-392',nodeRefs:['#/region/world-392'],host:'日本国立历史民俗博物馆',
    names:[{lang:'en',text:'Knowledgebase of Historical Resources in Institutes'},{lang:'ja',text:'国立歴史民俗博物館 歴史情報基盤システム'}],
    logo:'/assets/research/khirin.png',cover:'/assets/research/khirin.png',coverFit:'contain',curated:true,
    siteImages:[{src:'/assets/research/khirin.png',alt:'khirin 标志'},{src:'/assets/research/khirin-home.webp',alt:'khirin 首页与馆藏检索框',homepage:true}],summaryOrigin:'original-edited',
    summarySourceUrl:'https://khirin.rekihaku.ac.jp/about',
    summary:'日本国立历史民俗博物馆建设的历史资料平台，汇集馆藏记录和合作机构的资料。可按日文题名、资料编号搜索，再从单件记录追查年代、材料、著录说明和权利标示。部分记录另有图像或文本。平台整合关联数据、IIIF 影像和 TEI 文本，各条记录可用的资源不同。',
    sections:[
      {key:'kosode',origin:'original-edited',title:'从小袖图案到实物残片',sourceUrl:'https://khirin.rekihaku.ac.jp/pid/nmjh_collection/H-936.html',
       text:'小袖雏形本 H-514 收录三册江户时期的衣装图案。馆藏说明提到，雏形本可供设计者参照，也用作吴服店的订货样本。小袖残片贴装屏风 H-936 保留了十九种织物残片，馆方辨认出其中十三种与野村收藏的小袖屏风有对应关系。查阅时可按屏风左右扇的记录，追到具体残片与藏号。'},
      {key:'yagasuri',origin:'original-edited',title:'用「矢絣」查找振袖',sourceUrl:'https://khirin.rekihaku.ac.jp/pid/nmjh_collection/H-35-1095.html',
       text:'H-35-1098、H-35-1095 和 H-35-1089 分别见《野村收藏·服饰（二）》图 247、248、249。第二件在矢絣上还有细格，图录简称为格子絣。把「矢絣」和「格子絣」分别检索，再核对藏号、部位和图号，能找到只查一种题名时容易遗漏的组合。'}
    ],
    sources:[
      ['站点首页',''],['关于 khirin','about'],['检索帮助','help'],['小袖雛形本 · H-514','pid/nmjh_collection/H-514.html'],
      ['小袖裂貼装屏風 · H-936','pid/nmjh_collection/H-936.html'],
      ...[1098,1095,1089].map((id,i)=>['振袖 · H-35-'+id+' · 图 '+(247+i),'pid/nmjh_collection/H-35-'+id+'.html']),
      ['站点标志','img/logo/khirin.svg']
    ].map(([title,path])=>({author:'国立歴史民俗博物館',title,url:'https://khirin.rekihaku.ac.jp/'+path,accessed:'2026-12-27'}))
  },
  {
    id:'histovear',kind:'websites',studioCategory:'复原工作室',title:'HistoVeaR',url:'https://histovear.de/en/',
    country:'德国',place:'德国',regionId:'world-276',nodeRefs:['#/region/world-276'],
    logo:'/assets/research/histovear/logo.png',cover:'/assets/research/histovear/logo.png',coverFit:'contain',
    siteImages:[
      {src:'/assets/research/histovear/logo.png',alt:'HistoVeaR'},
      {src:'/assets/research/histovear/key.jpg',alt:'HistoVeaR 项目主视觉'}
    ],
    curated:true,summaryOrigin:'original-edited',
    summary:'HistoVeaR 是德国的历史服饰复原研究项目。World of VR 负责协调，科隆应用技术大学与帕德博恩大学共同参与。团队研究 LVR 工业博物馆的服装藏品，制作实物复原件与数字模型，并在虚拟现实中演示衣物随身体运动的形态。',
    sections:[{
      key:'silhouette',title:'晚礼服的裙形',origin:'original-edited',sourceUrl:'https://histovear.de/en/category/fortschrittsbericht/',
      text:'馆藏的一件十九世纪中叶乳白色棉质晚礼服，连同衬裙和钢圈裙撑一起保存下来。这几件衣物当年是否搭配穿着，仍有疑问。团队发现，约 1850 年的绘画和时装版画中，同类裙装在臀部更宽。为考察这种差异，研究者复原了几种臀垫，逐一搭配礼服试穿。'
    }],
    sources:[
      ['HistoVeaR','https://histovear.de/en/'],['The Team','https://histovear.de/en/the-team/'],
      ['复原进展','https://histovear.de/en/category/fortschrittsbericht/'],
      ['项目标志','https://histovear.de/wp-content/uploads/2025/11/HistoVear_png.png'],['项目主视觉','https://histovear.de/wp-content/uploads/2026/02/KeyVis_Web_03-1024x384.jpg']
    ].map(([title,url])=>({author:'HistoVeaR',title,url,accessed:'2026-12-21'}))
  },
  ...eyewearResources,
  ...syliankaResources,
  {
    id:'warpandweft',kind:'websites',title:'Warped and Wefted',
    names:[{lang:'en',text:'The Warp and The Weft'}],
    url:'https://warpandweft.club/',host:'The Warp and The Weft',
    logo:'/assets/research/warpandweft.png',cover:'/assets/node-styles/bangdian.webp',
    brandHeading:true,curated:true,summaryOrigin:'original-edited',
    summary:'以青藏高原地毯、织物和亚洲艺术品为主的私人收藏与销售网站。站内还收录宁夏、包头与绥远、中亚和斯堪的纳维亚等地的织物。',
    sections:[
      {key:'weaving',title:'织造工艺与实物检索',origin:'original-edited',sourceUrl:'https://warpandweft.club/about/',
       text:'网站按地区和用途编排实物。查找藏毯时，可以从寝毯、马鞍毯等类别入手，再对照结法比较、织造过程照片和织物局部特写，观察经纬线与绒结的关系。'},
      {key:'pangden',title:'五幅拼接的邦典',origin:'original-edited',sourceUrl:'https://warpandweft.club/portfolio-item/other-tibetan-item-27/',
       text:'原站将第 27 号围裙标为藏族或夏尔巴人使用的邦典，年代约为 1900 至 1930 年。围裙宽 109 厘米、高 85 厘米，经纬均为羊毛。五幅窄条织物并排缝合，横向色条在拼缝处错开。'}
    ],
    relatedLinks:[{href:'#/asset/node-bangdian',label:'邦典 · 五幅拼接',category:'节点样式'}],
    sources:[
      ['网站介绍','about/'],['地毯结法比较','knotting-comparisons/'],['藏毯织造过程','tibetan-carpet-weaving-photos/'],
      ['织物局部特写','ultra-close-up-weaving-photos/'],['藏族或夏尔巴邦典 · 第 27 号','portfolio-item/other-tibetan-item-27/']
    ].map(([title,path])=>({author:'Warped and Wefted',title,url:'https://warpandweft.club/'+path,accessed:'2026-12-16'}))
  },
  ...searchCultureResources,
  {
    id:'china-folklore',
    title:'中国民俗学网',
    kind:'websites',
    url:'https://www.chinafolklore.org/',
    cover:'/assets/china-folklore-logo.gif',
    curated: true,
    summary: "中国民俗学网由中国民俗学会主办，面向民俗学研究者和爱好者。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "中国民俗学会",
        title: "学会简介",
        url: "https://www.chinesefolklore.org.cn/web/index.php?ChannelID=11",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'black-silk',
    title:'京の黒染屋',
    titleLang:'ja',
    kind:'websites',
    coverFit:'contain',
    brandHeading:true,
    url:'https://www.black-silk.com/',
    cover:'/assets/research/black-silk/wordmark.png',
    host:'馬場染工業株式会社',
    country:'日本',
    place:'日本 · 京都府 · 京都市',
    regionId:'world-392',
    cityRegionId:'world-392-26100',
    address:'〒604-8242 京都府京都市中京区西洞院通三条下ル柳水町75番地',
    coordinates:{lat:35.0088,lng:135.7544,label:'京都中京区 · 柳水町'},
    placeParts:[{name:'日本',id:'world-392'},{name:'京都府',id:'world-392-26'},{name:'京都市',id:'world-392-26100'}],
    nodeRefs:['#/region/world-392','#/region/world-392-26','#/region/world-392-26100'],
    directoryUrl:'https://www.black-silk.com/crest-list/',
    curated: true,
    summary: "馬場染工業创办于明治三年（1870年），从事京黑纹付染。网站介绍这门染色工艺的历史和工序，也收录了衣物改染为黑色的实例。",
    summaryOrigin: "original-edited",
    sections: [{key: "history",title: "創業",text: "明治3（1870）年創業。",lang: "ja",origin: "original"}],
    sources: [
      {
        author: "馬場染工業株式会社",
        title: "京の黒染め屋",
        url: "https://www.black-silk.com/",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'shadow-digital-museum',
    title:'皮影数字博物馆',
    kind:'websites',
    coverFit:'contain',
    url:'https://shadow.caa.edu.cn/',
    cover:'/assets/research/shadow-digital-museum-logo.png',
    curated: true,
    summary: "皮影数字博物馆以中国美术学院皮影艺术博物馆为依托，通过图文、影音和动画介绍皮影与皮影戏。馆内设有皮影机构与人物、文献等数据库和皮影地理信息系统。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "中国美术学院图书馆",
        title: "皮影数字博物馆",
        url: "https://lib.caa.edu.cn/info/1014/1105.htm",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'chinese-traditional-music-archive',
    title:'中国传统音乐录音档案',
    kind:'websites',
    url:'https://www.ctmsa-cnaa.com/#/',
    cover:'/assets/research/chinese-traditional-music-archive-home.png',
    curated: true,
    summary: "2022-04-23，中国传统音乐录音档案数字平台上线试运行。中国艺术研究院艺术与文献馆主持平台的设计和建设，音乐研究所专家负责审核发布的学术资源。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "文化和旅游部",
        title: "“世界的记忆——中国传统音乐录音档案”数字平台上线发布",
        url: "https://www.mct.gov.cn/preview/whzx/zsdw/zgysyjy/202204/t20220424_932630.html",
        accessed: "2026-12-11"
      }
    ]
  },

  {
    id:'fourdculture',
    title:'4DCulture',
    kind:'websites',
    coverFit:'contain',
    siteSplit:30.28,
    siteUpper:81.3,
    siteImages:[{src:'/assets/research/4dculture-brand.png',alt:'4DCulture 标志'},{src:'/assets/research/4dculture-erasmus.png',alt:'欧盟 Erasmus+ 计划共同资助'},{src:'/assets/research/4dculture-platform.webp',alt:'4DCulture 平台首页',homepage:true}],
    cover:'/assets/research/4dculture-brand.png',
    url:'https://platform.4dculture.eu/',
    relatedResources:['kaunas-university-of-technology','birzai-sela'],
    curated: true,
    summary: "4D CULTURE 将民间舞蹈与相应的传统服饰放在一起研究。项目成果包括开放获取的电子书、民俗资料库和在线课程，课程采用视听材料和互动练习。",
    summaryOrigin: "original-edited",
    sections: [{key: "course",title: "课程原文",text: "MOOC: “Traditional costumes and dancing as part of cultural heritage”. MOOCs will include interactive elements and audiovisual materials.",lang: "en",origin: "original"}],
    sources: [
      {
        author: "Kaunas University of Technology",
        title: "Dress up, Dance and Digitally Dive into Culture",
        url: "https://en.ktu.edu/projects/dress-up-dance-and-digitally-dive-into-culture-4d-culture/",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'moroccan-caftan-2026', kind:'exhibitions', title:'天方织绣：摩洛哥传统服饰展',
    posterCover:true, cover:'/assets/research/moroccan-caftan-2026.png',
    host:'中国丝绸博物馆', place:'中国丝绸博物馆 · 纺织品文物修复展示馆、锦绣廊二楼',
    placeParts:[{name:'摩洛哥',id:'world-504'}], nodeRefs:['#/region/world-504'],
    startDate:'2026-06-24', endDate:'2026-09-23',
    url:'https://www.chinasilkmuseum.com/yz/info_18.aspx?itemid=31764',
    gallery:['gallery-1.jpg','gallery-2.jpg','gallery-3.jpg','gallery-4.jpg','gallery-5.jpg','gallery-6.png']
      .map(file=>'/assets/research/moroccan-caftan/'+file),
    articleBlocks:[
      {text:'中国丝绸博物馆主办此次展览，摩洛哥王国文化部及其驻华大使馆提供支持。'},
      {image:'/assets/research/moroccan-caftan/figure-1.jpg'},
      {text:'卡夫坦在摩洛哥的礼仪生活中占有重要地位。其制作结合织造、刺绣与珠饰工艺，相关传统于2025年列入联合国教科文组织人类非物质文化遗产代表作名录。'},
      {image:'/assets/research/moroccan-caftan/figure-2.jpg'},
      {text:'五个展览单元从礼仪、地域风格、配饰、设计传承和婚庆习俗切入。展出的卡夫坦和配饰来自菲斯、拉巴特、得土安、乌季达等地。'},
      {image:'/assets/research/moroccan-caftan/figure-3.jpg'},
      {text:'展品可见盘扣、编带、钉珠及兰达刺绣饰带，也包括特克希塔礼服和各地的新娘婚服。'},
      {image:'/assets/research/moroccan-caftan/figure-4.jpg'},
      {text:'中摩双方共同策划传统服饰部分，摩洛哥设计团队则带来了当代婚礼与庆典服装。'}
    ]
  },
  {
    id:'cnarts',regionId:'110000',place:'北京市',
    facadeWidth:1820,
    buildingSticker:true,
    backdropLogo:'/assets/institution-cnarts.png',
    institutionType:'研究机构',
    title:'中国艺术研究院',
    kind:'institutions',
    url:'https://www.zgysyjy.org.cn/index.html',
    cover:'/assets/research/cnarts-building.webp',
    curated: true,
    summary: "中国艺术研究院由中国戏曲研究院、中国音乐研究所和中国美术研究所发展而来。1980年10月，中国艺术研究院经国务院批准定名。2006年8月，研究院加挂“中国非物质文化遗产保护中心”牌子。",
    summaryOrigin: "original-edited",
    sources: [
      {author:'中国艺术研究院',title:'联系我们',url:'https://www.zgysyjy.org.cn/contact_us.html',accessed:'2026-12-30'},
      {
        author: "中国艺术研究院",
        title: "我院简介",
        url: "https://www.zgysyjy.org.cn/introduction.html",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'cnarts-library',regionId:'110000',place:'北京市',
    backdropLogo:'/assets/institution-cnarts-library.png',
    buildingSticker:true,
    title:'中国艺术研究院艺术与文献馆',
    kind:'institutions',
    institutionType:'专题图书馆',
    url:'https://lib.zgysyjy.org.cn/',
    wallCover:'/assets/research/cnarts-library-building-wall.webp',
    cover:'/assets/research/cnarts-library-building-cutout.png',
    curated: true,
    summary: "艺术与文献馆原为中国艺术研究院图书馆。2002年12月，研究院从恭王府迁至现址，院资料馆与戏曲、音乐、美术等研究所的资料室合并组建了图书馆。",
    summaryOrigin: "original-edited",
    sections: [{key: "collections",title: "馆藏",text: "馆藏大量珍贵书画作品、金石拓片、名家手稿等。",lang: "zh",origin: "original"}],
    sources: [
      {author:'中国艺术研究院',title:'办公地址变更公告',url:'https://lib.zgysyjy.org.cn/notice_detail/649183.html',accessed:'2026-12-30'},
      {
        author: "中国艺术研究院",
        title: "艺术与文献馆",
        url: "https://www.zgysyjy.org.cn/ysywxg.html",
        accessed: "2026-12-11"
      },
      {author: "中国艺术研究院", title: "我院简介", url: "https://www.zgysyjy.org.cn/introduction.html", accessed: "2026-12-11"}
    ]
  },
  {
    id:'kaunas-university-of-technology',regionId:'world-440',
    kind:'institutions',
    institutionType:'大学',
    title:'考纳斯理工大学',
    names:[
      {lang:'lt',text:'Kauno technologijos universitetas'},
      {lang:'en',text:'Kaunas University of Technology'}
    ],
    place:'立陶宛 · 考纳斯',
    url:'https://en.ktu.edu/',
    logo:'/assets/research/ktu-en.svg',
    cover:'/assets/research/ktu-santaka-cover.webp',coverIncludesLogo:true,
    // Keep the baked-in wordmark on the card only. Follow the roofline in the detail viewer.
    coverMask:[[0,36],[21,36],[30.5,25.8],[33,22.3],[33,0],[100,0],[100,100],[0,100]],
    buildingSticker:true,
    relatedResources:['fourdculture'],
    curated: true,
    summary: "考纳斯理工大学的历史可追溯到1922-02-16成立的立陶宛大学及其技术学科院系。学校是传统服饰与民间舞蹈研究项目 4D CULTURE 的合作伙伴。",
    summaryOrigin: "original-edited",
    sections: [{key: "history",title: "校史原文",text: "Kaunas University of Technology had its beginning on 16 February 1922, when the University of Lithuania and its technical faculties were established.",lang: "en",origin: "original"}],
    sources: [
      {
        author: "Kaunas University of Technology",
        title: "About KTU",
        url: "https://en.ktu.edu/university/",
        accessed: "2026-12-11"
      },
      {
        author: "Kaunas University of Technology",
        title: "Dress up, Dance and Digitally Dive into Culture",
        url: "https://en.ktu.edu/projects/dress-up-dance-and-digitally-dive-into-culture-4d-culture/",
        accessed: "2026-12-11"
      }
    ]
  },
  chinaIchMuseum,
  {
    id:'brooklyn-museum',
    kind:'institutions',
    institutionType:'博物馆',
    buildingSticker:true,
    title:'布鲁克林博物馆',
    names:[{lang:'en',text:'Brooklyn Museum'}],
    backdropLogo:'/assets/research/brooklyn-museum/brooklyn-museum-wordmark.png',
    facadeWidth:2836,
    cover:'/assets/research/brooklyn-museum/brooklyn-museum-skyline.webp',
    place:'美国 · 纽约州纽约市布鲁克林区',
    regionId:'world-840',
    country:'美国',
    nodeRefs:['#/region/world-840'],
    address:'200 Eastern Parkway, Brooklyn, NY 11238',
    coordinates:{lat:40.6712,lng:-73.9636,label:'纽约布鲁克林 · 东公园路 200 号'},
    url:'https://www.brooklynmuseum.org/zh-CN',
    curated: true,
    summary: "布鲁克林博物馆希望通过艺术改变个人的生活，推动社会变革。",
    summaryTranslation: 'mission',
    summaryOrigin: "original-edited",
    sections: [{key: "mission",title: "馆方原文",text: "The Brooklyn Museum strives to be a place where art is a powerful force for personal transformation and social change.",lang: "en",origin: "original"}],
    sources: [
      {
        author: "Brooklyn Museum",
        title: "About Us",
        url: "https://shop.brooklynmuseum.org/pages/about-us",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'australian-museum-site',
    kind:'websites',
    coverFit:'contain',
    brandHeading:true,
    title:'澳大利亚博物馆官网',
    names:[{lang:'en',text:'The Australian Museum'}],
    cover:'/assets/research/australian-museum/am-logo.png',
    url:'https://australian.museum/',
    host:'The Australian Museum',
    country:'澳大利亚',
    regionId:'world-036',
    place:'澳大利亚 · 新南威尔士州 · 悉尼',
    address:'1 William Street, Sydney NSW 2010, Australia',
    coordinates:{lat:-33.8744,lng:151.2133,label:'悉尼 · 威廉街 1 号'},
    nodeRefs:['#/region/world-036','#/region/world-036/adm1/au-nsw'],
    placeParts:[{id:'world-036',name:'澳大利亚'},{id:'world-036/adm1/au-nsw',name:'新南威尔士州'},{name:'悉尼'}],
    relatedResources:['australian-museum'],
    curated: true,
    summary: "澳大利亚博物馆网站按原住民文化、太平洋岛屿文化、生命与地球科学等类别介绍馆藏，另设档案与研究图书馆入口。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "Australian Museum",
        title: "Australian Museum Collections",
        url: "https://australian.museum/learn/collections/",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id:'australian-museum',
    kind:'institutions',
    institutionType:'博物馆',
    buildingSticker:true,
    title:'澳大利亚博物馆',
    names:[{lang:'en',text:'Australian Museum'}],
    logo:'/assets/research/australian-museum/am-logo.png',
    facadeWidth:2289,
    cover:'/assets/research/australian-museum/australian-museum-skyline.webp',
    country:'澳大利亚',
    regionId:'world-036',
    place:'澳大利亚 · 新南威尔士州 · 悉尼',
    address:'1 William Street, Sydney NSW 2010, Australia',
    coordinates:{lat:-33.8744,lng:151.2133,label:'悉尼 · 威廉街 1 号'},
    url:'https://australian.museum/',
    nodeRefs:['#/region/world-036','#/region/world-036/adm1/au-nsw'],
    placeParts:[{id:'world-036',name:'澳大利亚'},{id:'world-036/adm1/au-nsw',name:'新南威尔士州'},{name:'悉尼'}],
    relatedResources:['australian-museum-site'],
    curated: true,
    summary: "澳大利亚博物馆创立于1827年，是澳大利亚第一座博物馆。馆方将原住民文化列为重点，并通过研究、收藏、展览和教育工作关注气候变化、环境与野生动物保护。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "Australian Museum",
        title: "About the Museum",
        url: "https://australian.museum/about/",
        accessed: "2026-12-11"
      },
      {
        author: "Australian Museum",
        title: "History of the Australian Museum",
        url: "https://australian.museum/about/history/",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id: 'peking-university',
    kind: 'institutions',
    institutionType: '大学',
    title: '北京大学',
    place: '北京市海淀区颐和园路 5 号',
    regionId: '110000',
    nodeRefs: [
      '#/atlas/region/110000'
    ],
    url: 'https://www.pku.edu.cn/',
    relatedResources: [
      'peking-university-digital-humanities'
    ],
    curated: true,
    summary: "北京大学创办于1898年，初名京师大学堂，1912年改为北京大学。1917年，蔡元培出任校长，推行以思想自由、兼容并包为原则的改革。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "北京大学",
        title: "北大简介",
        url: "https://www.pku.edu.cn/about.html",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id: 'peking-university-digital-humanities',
    kind: 'institutions',
    institutionType: '研究机构',
    title: '北京大学数字人文研究中心',
    place: '北京市海淀区颐和园路 5 号',
    regionId: '110000',
    nodeRefs: [
      '#/atlas/region/110000'
    ],
    relatedResources: [
      'peking-university'
    ],
    curated: true,
    summary: "北京大学数字人文研究中心汇集人文社会科学与理工科研究人员，共同建设人文研究所需的数字基础设施，探索如何用数据和智能技术开展人文研究。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "北京大学人工智能研究院",
        title: "数字人文研究中心",
        url: "https://www.ai.pku.edu.cn/kxyj1/yjzx/szrwyjzx.htm",
        accessed: "2026-12-11"
      }
    ],
    url: "https://www.ai.pku.edu.cn/kxyj1/yjzx/szrwyjzx.htm"
  },
  {
    id: 'fu-jen-catholic-university',
    kind: 'institutions',
    institutionType: '大学',
    title: '辅仁大学',
    logo: '/assets/research/fju-emblem.png',
    cover: '/assets/research/fju-emblem.png',
    logoOnly: true,
    names: [
      {
        lang: 'en',
        text: 'Fu Jen Catholic University'
      }
    ],
    place: '中国台湾 · 新北市新庄区中正路 510 号',
    regionId: '710000',
    nodeRefs: [
      '#/atlas/region/710000'
    ],
    url: 'https://www.fju.edu.tw/',
    curated: true,
    summary: "辅仁大学于1925年创校。1961年在台湾复校，哲学研究所开始招生。1963年设立三个学院、十个学系。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "天主教輔仁大學",
        title: "學校沿革",
        url: "https://www.fju.edu.tw/m/history.html",
        accessed: "2026-12-11"
      },
      {author:'天主教輔仁大學',title:'校徽與校旗',url:'https://www.fju.edu.tw/flag.jsp',accessed:'2026-12-13'},
      {author:'PeoPo 公民新聞',title:'輔仁大學校徽',url:'https://www.peopo.org/events/Schools_2019/assets/images/C_12.png',accessed:'2026-12-13'}
    ]
  },
  {
    id: 'fju-chinese-costume-culture-center',
    relatedLinks:[{href:patternModelsHref+'&group=miao',label:'施洞刺绣花样本',category:'绣织样本'}],
    kind: 'institutions',
    institutionType: '研究机构',
    title: '辅仁大学织品服装学系中华服饰文化中心',
    place: '中国台湾 · 新北市新庄区中正路 510 号朝橒楼六楼',
    regionId: '710000',
    nodeRefs: [
      '#/atlas/region/710000'
    ],
    url: 'https://ctccc.tc.fju.edu.tw/',
    parentInstitutionId: 'fu-jen-catholic-university',
    parentDepartment: '织品服装学系',
    curated: true,
    summary: "1993年，辅仁大学在织品服装研究所下设立中华服饰文化中心。中心收藏、研究和展示传统服饰，并通过服饰推动东西方文化交流。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "輔仁大學織品服裝學系中華服飾文化中心",
        title: "關於我們",
        url: "https://ctccc.tc.fju.edu.tw/index.php?fm=info09&pro_id=aboutus&t=關於我們",
        accessed: "2026-12-11"
      },
      {
        author: "辅仁大学织品服装学系中华服饰文化中心",
        title: "苗族紋飾",
        language: "zh",
        url: "https://ctccc.tc.fju.edu.tw/index.php?ch=view&auto_seq=23&pro_id=res01&t=&fm=info01",
        passage: "出版社:輔仁大學織品服裝研究所中華服飾文化中心、輔大出版社 出版日:1993/01/01",
        accessed: "2026-12-09"
      }
    ],
    sections: [
      {
        key: "publication",
        title: "图案采集",
        text: "中心出版的苗族图案集收录442个图案，主要来自贵州的苗族服装、织品和配件。取样时多选取衣袖、肩部和前襟等局部，以保留完整的纹饰主题。",
        origin: "original-edited"
      }
    ]
  },
  {
    id: 'university-of-leeds',
    kind: 'institutions',
    institutionType: '大学',
    title: '利兹大学',
    names: [
      {
        lang: 'en',
        text: 'University of Leeds'
      }
    ],
    place: '英国 · 英格兰 · 利兹',
    regionId: 'world-826',
    nodeRefs: [
      '#/region/world-826'
    ],
    url: 'https://www.leeds.ac.uk/',
    curated: true,
    summary: "利兹大学创办于1904年，是英国规模最大的大学之一，也是罗素大学集团成员。",
    summaryOrigin: "original-edited",
    sections: [{key: "about",title: "校方原文",text: "Established in 1904, the University of Leeds is one of the largest universities in the UK.",lang: "en",origin: "original"}],
    sources: [
      {
        author: "University of Leeds",
        title: "About the University of Leeds",
        url: "https://www.leeds.ac.uk/about",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id: 'shanghai-textile-costume-museum',
    kind: 'institutions',
    institutionType: '博物馆',
    title: '上海纺织服饰博物馆',
    parentInstitutionId:'donghua-university',
    names:[{lang:'en',text:'Shanghai Museum of Textile and Costume'}],
    logo:'/assets/research/smtc-logo.png',
    place:'上海市长宁区东华大学延安路校区',
    address:'延安西路 1882 号或中山西路 849 号（近中山西路校门）',
    regionId: '310000',
    nodeRefs: [
      '#/atlas/region/310000'
    ],
    coordinates: {
      lat: 31.206218,
      lng: 121.410545,
      label: '东华大学延安路校区'
    },
    url: 'https://web.dhu.edu.cn/mtc/',
    curated: true,
    summary: "东华大学在原纺织史博物馆和服饰博物馆的基础上建成上海纺织服饰博物馆。展览以中国纺织服饰的发展历史和纺织服饰科技为主线。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author:"上海纺织服饰博物馆",title:"交通指南",url:"https://web.dhu.edu.cn/mtc/4090/list.htm",accessed:"2026-12-13"
      },
      {
        author: "东华大学",
        title: "上海纺织服饰博物馆概况",
        url: "https://web.dhu.edu.cn/mtc/4057/list.htm",
        accessed: "2026-12-11"
      }
    ],
    sections: [
      {
        key: "halls",
        title: "展厅",
        text: "一楼科普馆设有电脑刺绣、针织、机织与喷墨印花等互动项目。二楼古代馆展出历代织机和蜀锦、宋锦、壮锦、云锦。三楼为近代馆和少数民族馆。",
        origin: "original-edited"
      }
    ]
  },
  {
    id: 'guizhou-provincial-museum',
    kind: 'institutions',
    institutionType: '博物馆',
    title: '贵州省博物馆',
    place: '贵州省贵阳市观山湖区林城东路 107 号',
    regionId: '520000',
    nodeRefs: [
      '#/atlas/region/520000'
    ],
    coordinates: {
      lat: 26.651213,
      lng: 106.639051,
      label: '贵阳观山湖区 · 林城东路'
    },
    logo:'/assets/research/guizhou-museum-logo.png',
    names:[{lang:'en',text:'Guizhou Provincial Museum'}],
    url: 'https://www.gzmuseum.com/',
    curated: true,
    summary: "贵州省博物馆是一座省级综合性博物馆，1953年开始筹建，1958年开馆。2016年10月，博物馆由贵阳市云岩区北京路迁至观山湖区林城东路，新馆于2017-09-30正式对外开放。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "贵州省博物馆",
        title: "单位概况（第4页）",
        url: "https://www.gzmuseum.com/public/uploads/file/20250304/1741063182795092.pdf#page=4",
        accessed: "2026-12-11"
      }
    ]
  },
  {
    id: 'shanghai-history-museum',
    kind: 'institutions',
    institutionType: '博物馆',
    title: '上海市历史博物馆（上海革命历史博物馆）',
    place: '上海市黄浦区南京西路 325 号',
    regionId: '310000',
    nodeRefs: [
      '#/atlas/region/310000'
    ],
    coordinates: {
      lat: 31.232619,
      lng: 121.466619,
      label: '南京西路 325 号'
    },
    url: 'https://www.shh-shrhmuseum.org.cn/',
    curated: true,
    summary: "上海市历史博物馆下辖上海元代水闸遗址博物馆和上海崧泽遗址博物馆，馆藏文物、文献约十万件。",
    summaryOrigin: "original-edited",
    sources: [
      {
        author: "上海市文化和旅游局",
        title: "上海市历史博物馆（上海革命历史博物馆）",
        url: "https://whlyj.sh.gov.cn/zsdw/20151007/0022-30547.html",
        accessed: "2026-12-11"
      }
    ]
  }

].map(withCatalogHost).map(withMuseumProfile).map(withResearchImages);

// The costume archive and book catalogue share one website.
const ellis=presets.find(row=>row.id===ellisSite.id);
if(ellis){
  const sources=[...ellisSite.sources,...ellis.sources.filter(s=>!ellisSite.sources.some(t=>new URL(t.url).pathname===new URL(s.url).pathname))];
  const assets=(ellis.nodeRefs||[]).filter(href=>href.startsWith('#/asset/'));
  if(assets.length){
    ellis.relatedLinks=[...(ellis.relatedLinks||[]),...assets.map(href=>({href,label:href.slice(8),category:'服饰图鉴'}))];
    ellis.nodeRefs=ellis.nodeRefs.filter(href=>!assets.includes(href));
  }
  Object.assign(ellis,ellisSite,{sources});
}else presets.push(ellisSite);

export function withResearchPresets(resources = []) {
  if (!Array.isArray(resources)) throw new TypeError('resources 必须是数组');
  const ids = new Set(resources.map(row => row?.id));
  return [...resources, ...presets.filter(row => !ids.has(row.id))];
}
