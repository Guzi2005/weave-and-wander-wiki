const home='https://www.getty.edu/';
const villa=home+'visit/villa/';
const experience='https://persepolis.getty.edu/';
const exhibition=home+'art/exhibitions/persia/index.html';
const museum='盖蒂别墅博物馆';
const base='/assets/research/getty/';
const logo=base+'getty.svg';
const src=(title,url)=>({author:'Getty',title,url,accessed:'2026-12-14'});
const english=text=>[{lang:'en',text}];
const translated=(summary,text,url)=>({
  curated:true,summary,summaryOrigin:'original',summaryTranslation:'original',
  sections:[{key:'original',title:'原文',text,lang:'en',origin:'original',sourceUrl:url}]
});
const sites=['getty','persepolis'];
const show='getty-persia';
const org='getty-villa';
const place={country:'美国',regionId:'world-840',place:'美国 · 洛杉矶',nodeRefs:['#/region/world-840']};

export const gettyResources=[
  {
    ...place,id:org,kind:'institutions',institutionType:'博物馆',title:museum,names:english('Getty Villa Museum'),
    url:villa,address:'17985 Pacific Coast Highway, Pacific Palisades, CA 90272, USA',
    coordinates:{lat:34.0458857,lng:-118.5648608,label:museum},
    logo,cover:base+'villa.jpg',buildingName:museum,relatedResources:[...sites,show],
    ...translated('盖蒂别墅博物馆位于太平洋帕利塞兹，在一座复建的古罗马海滨宅邸中展示希腊与罗马艺术。',
      'Visit the Getty Villa Museum in Pacific Palisades to enjoy Greek and Roman art housed in a re-created Roman seaside home.',villa),
    sources:[src('Getty Villa Museum',villa)]
  },
  {
    id:'getty',kind:'websites',title:'盖蒂官网',names:english('Getty'),url:home,
    logo,cover:base+'web.jpg',relatedResources:[org,show,'persepolis'],
    ...translated('参观我们在洛杉矶的博物馆和图书馆，与艺术互动，并使用免费的研究工具。',
      'Visit our Los Angeles museums and library, interact with art, and access free research tools.',home),
    sources:[src('Getty',home)]
  },
  {
    id:'persepolis',kind:'websites',title:'重现波斯波利斯',names:english('Persepolis Reimagined'),
    url:experience,logo,cover:base+'perse.jpg',curated:true,summaryOrigin:'original',summaryHeading:'项目简介',
    summary:'“重现波斯波利斯”是史学家、创意人士和技术专家精诚合作的成果，在盖蒂别墅博物馆举办《波斯：古代伊朗与古典世界》展览无疑是水到渠成。\n\n本次展览隶属“盖蒂情境探索古典世界”系列展览，旨在探索古希腊、古罗马等古代地中海和近东文化和文明之间盘根错节的关系。展览中展出的物品贯穿此次虚拟体验。',
    relatedResources:[org,show,'getty'],sources:[src('重现波斯波利斯 · 项目简介',experience)]
  },
  {
    id:show,kind:'exhibitions',title:'波斯：古代伊朗与古典世界',names:english('Persia: Ancient Iran and the Classical World'),
    online:true,posterCover:true,url:exhibition,cover:base+'persia.jpg',host:museum,place:museum,
    startDate:'2022-04-06',endDate:'2022-08-08',nodeRefs:['#/region/world-364'],relatedResources:[org,...sites],
    ...translated('本展是盖蒂博物馆“情境探索古典世界”系列的一部分，探讨伊朗、希腊和罗马之间的艺术与文化联系。',
      'This exhibition, part of the Getty Museum’s program The Classical World in Context, explores the artistic and cultural connections between the rival powers of Iran, Greece, and Rome.',exhibition),
    sources:[src('Persia: Ancient Iran and the Classical World',exhibition),src('Persepolis Reimagined',experience)]
  }
];
