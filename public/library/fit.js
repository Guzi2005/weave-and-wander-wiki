const school='纽约时装技术学院';
const home='https://www.fitnyc.edu/';
const timeline='https://fashionhistory.fitnyc.edu/';
const assets='/assets/research/fit/';
const source=(title,url)=>({author:'Fashion Institute of Technology',title,url,accessed:'2026-12-15'});
const intro=(summary,text,url)=>({
  curated:true,summary,summaryOrigin:'original',summaryTranslation:'original',
  sections:[{key:'original',title:'原文',lang:'en',origin:'original',text,sourceUrl:url}]
});

export const fitResources=[
  {
    id:'fitnyc',kind:'institutions',institutionType:'大学',title:school,
    names:[{lang:'en',text:'Fashion Institute of Technology'},{lang:'en',text:'FIT'},{lang:'zh',text:'纽约时装学院'}],
    url:home,place:'美国 · 纽约',regionId:'world-840',country:'美国',nodeRefs:['#/region/world-840'],
    address:'227 West 27th Street, New York, NY 10001',coordinates:{lat:40.74721,lng:-73.99498,label:school},
    logo:assets+'fit.svg',cover:assets+'feldman-skyline.webp',buildingName:'费尔德曼中心入口（据实景重绘）',
    buildingSticker:true,facadeWidth:3061,wallCover:assets+'feldman.jpg',
    relatedResources:['fashion-history-timeline'],
    ...intro('纽约时装技术学院是纽约州立大学系统的公立学院，开设设计、时尚、艺术、传播和商业等领域的课程。',
      'FIT is an internationally recognized college for design, fashion, art, communications, and business.',home+'about/index.php'),
    sources:[source('The College',home+'about/index.php'),source('Visit FIT',home+'admissions/visit/index.php')]
  },
  {
    id:'fashion-history-timeline',kind:'websites',title:'时尚史年表',names:[{lang:'en',text:'Fashion History Timeline'},{lang:'zh',text:'服装史时间线'}],
    regionId:'world-840',country:'美国',place:'美国 · 纽约',brandHeading:true,
    address:'227 West 27th Street, New York, NY 10001',coordinates:{lat:40.74721,lng:-73.99498,label:school},
    url:timeline,host:school,relatedResources:['fitnyc'],logo:assets+'timeline.png',cover:assets+'alexander.jpg',
    siteImages:[{src:assets+'timeline.png',background:'#242831',alt:'Fashion History Timeline'},{src:assets+'alexander.jpg',alt:'约翰·怀特·亚历山大，1906 年，站点首页选图'}],
    ...intro('「时尚史年表」是纽约时装技术学院艺术史系的项目，旨在通过学术研究增进公众对时尚史与设计史的了解。',
      'The Fashion History Timeline is a project by FIT’s History of Art Department. The Timeline offers scholarly contributions to the public knowledge of the history of fashion and design.',timeline),
    sources:[source('Fashion History Timeline',timeline),source('About the Timeline',timeline+'about-timeline/')]
  }
];
