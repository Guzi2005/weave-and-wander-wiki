const portal='https://www.searchculture.gr/aggregator/portal/';
const assets='/assets/research/searchculture/';
const operator='希腊国家文献中心';
const provider='纳乌萨希腊妇女协会';
const source=(author,title,url)=>({author,title,url,accessed:'2026-12-16'});
const info=source('SearchCulture.gr','项目介绍',portal+'info?language=en');
const collection=source(provider,'Lyceum Club of Greek Women of Naoussa Collections',portal+'collections/DigLykEllNaousa?language=en');
const common={regionId:'world-300',country:'希腊',nodeRefs:['#/region/world-300'],placeParts:[{id:'world-300',name:'希腊'}],curated:true,summaryOrigin:'original-edited'};
const office={
  place:'希腊 · 帕莱奥法利罗',address:'56 Zefyrou, 17564 Palaio Faliro',
  coordinates:{lat:37.933,lng:23.7,label:'帕莱奥法利罗（市区）'}
};

export const searchCultureResources=[
  {
    ...common,...office,id:'searchculture',kind:'websites',title:'SearchCulture.gr',brandHeading:true,
    names:[{lang:'zh',text:'希腊数字文化遗产聚合平台'}],url:portal+'?language=en',host:operator,
    relatedResources:['ekt-gr','len-naoussa'],logo:assets+'sc_en_logo.jpg',cover:assets+'portal.png',
    siteImages:[{src:assets+'portal.png',alt:'SearchCulture.gr · 希腊数字文化遗产'}],
    summary:'SearchCulture.gr 汇集希腊博物馆、图书馆和地方文化团体的数字藏品。可按地点、年代和物件类型跨馆检索，从每件藏品的页面回到提供机构的原始记录。',
    sources:[info,collection]
  },
  {
    ...common,...office,id:'ekt-gr',kind:'institutions',institutionType:'研究机构',title:operator,
    names:[{lang:'el',text:'Εθνικό Κέντρο Τεκμηρίωσης και Ηλεκτρονικού Περιεχομένου'},{lang:'en',text:'National Documentation Centre'},{lang:'en',text:'EKT'}],
    url:'https://www.ekt.gr/en/',relatedResources:['searchculture'],
    logo:assets+'ekt_logo_vert_en.png',cover:assets+'EKT_fields_en.jpg',nonArchitectural:true,
    buildingName:'EKT 的文化遗产检索字段示意',facadeWidth:1890,logoBox:[739,0,552,207],
    summary:'希腊国家文献中心（EKT）负责采集、整理和保存科学与文化领域的数字资料。中心运营 SearchCulture.gr，将各家机构使用的地名、年代和主题词对应起来，方便读者跨馆查找同一类物件。',
    sources:[source(operator,'About us','https://www.ekt.gr/en/about/'),source(operator,'Contact','https://www.ekt.gr/en/contact/'),info]
  },
  {
    ...common,id:'len-naoussa',kind:'institutions',institutionType:'协会与学会',title:provider,
    names:[{lang:'el',text:'Λύκειο των Ελληνίδων Νάουσας'},{lang:'en',text:'Lykeion ton Ellinidon of Naoussa'},{lang:'en',text:'Lykeion Hellinidon Naoussa'}],
    url:'https://www.len.gr/',relatedResources:['searchculture'],place:'希腊 · 纳乌萨',
    address:'Παύλου Μελά 8, 59200 Νάουσα',coordinates:{lat:40.633,lng:22.067,label:'纳乌萨（市区）'},
    logo:assets+'len.jpg',cover:assets+'len-house.jpg',buildingName:'纳乌萨希腊妇女协会会舍（建于 1929 年）',
    wallCover:assets+'naoussa.jpg',facadeWidth:1221,logoBox:[577,0,207,207],
    coverAspect:4/3,coverMask:[[18.4,13.6],[19.6,15],[80,14.8],[80.8,13.8],[80,22],[79.3,27],[78.3,27],
      [78.2,82],[20.3,82],[20.4,24],[19.1,19]],
    summary:'纳乌萨希腊妇女协会收集当地的传统服饰和民俗物件。2001 年，协会将藏品迁入新设的市立历史与民俗博物馆，成为馆内主要展品。协会在 SearchCulture.gr 发布的藏品中，有一顶 19 世纪末当地男子穿戴的红毡菲兹帽。',
    sources:[source(provider,'协会与传统服饰','https://www.len.gr/'),collection,source(provider,'协会会舍','https://www.len.gr/el/λεν/κτηρια/17/σπιτι-του-λεν'),
      source(provider,'纳乌萨历史与民俗博物馆','https://www.len.gr/el/λεν/κτηρια/16/το-ιστορικο-λαογραφικο-μουσειο-ναουσας')]
  }
];
