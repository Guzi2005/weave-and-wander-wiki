const root='/assets/research/sylianka/';
// Pixel coordinates in the official 1040 × 585 photograph. Clip the
// composition in the browser so the belfry retains the original perspective.
const facade=[
  [246,445],[247,321],[250,317],[248,313],[232,306],[232,291],[230,289],[232,285],
  [234,285],[234,231],[231,228],[231,219],[223,213],[223,211],[232,210],[241,205],
  [252,190],[257,184],[261,182],[278,181],[278,148],[275,142],[272,139],[280,138],
  [287,123],[288,117],[287,113],[289,106],[290,91],[288,86],[290,86],[290,76],
  [291,76],[291,86],[293,89],[292,90],[291,104],[294,114],[292,121],[299,137],
  [305,145],[306,149],[299,149],[299,178],[313,197],[327,223],[344,238],[340,243],
  [336,244],[335,282],[374,257],[374,199],[370,194],[370,191],[381,188],[382,183],
  [387,176],[385,170],[386,166],[392,162],[394,143],[397,162],[401,166],[403,171],
  [400,176],[405,182],[406,189],[411,192],[408,200],[408,243],[420,243],[426,235],
  [438,224],[454,218],[454,196],[451,189],[454,186],[455,178],[462,173],[462,143],
  [460,140],[463,134],[469,131],[471,123],[469,118],[472,107],[472,84],[473,84],
  [473,108],[476,119],[474,125],[476,131],[483,135],[484,141],[482,145],[482,171],
  [489,176],[490,184],[493,189],[490,197],[490,224],[510,242],[510,199],[507,193],
  [508,190],[518,188],[518,183],[524,174],[520,171],[522,165],[527,161],[529,140],
  [531,161],[537,166],[538,171],[535,174],[540,183],[540,188],[550,190],[547,200],
  [547,244],[549,247],[562,247],[620,285],[615,294],[615,299],[634,314],[634,343],
  [639,347],[639,368],[630,370],[642,382],[642,400],[649,404],[649,425],[653,445]
].map(([x,y])=>[x/10.4,y/5.85]);
const museum='Музей мистецтв Прикарпаття';
const site='https://museum.mincult.gov.ua/';
const home='https://artmuseum.org.ua/';
const source=(author,title,url)=>({author,title,url,accessed:'2026-12-18'});
const common={country:'乌克兰',regionId:'world-804',curated:true,summaryOrigin:'original-edited',nodeRefs:['#/region/world-804'],
  coordinates:{lat:48.923756,lng:24.70905,label:'西良卡藏地 · 普里卡尔帕季亚艺术博物馆'}};
export const syliankaResources=[
  {...common,id:'ukraine-museum-fund',kind:'websites',title:'乌克兰博物馆基金',brandHeading:true,
    names:[{lang:'uk',text:'Музейний фонд України'}],logo:root+'fund.svg',cover:root+'137538.jpg',host:'museum.mincult.gov.ua',url:site,
    summary:'乌克兰博物馆藏品检索平台。西良卡条目提供了作者、年代、尺寸、馆藏编号和珠织细节，地图标注这件实物的收藏机构。',
    relatedResources:['prykarpattia-art'],sources:[source('Музейний фонд України','Силянка',site+'collections/sylyanka-137538')]},
  {...common,id:'prykarpattia-art',kind:'institutions',institutionType:'博物馆',title:'普里卡尔帕季亚艺术博物馆',
    names:[{lang:'uk',text:museum}],place:'伊万诺-弗兰科夫斯克',address:'76018, м. Івано-Франківськ, майдан Андрея Шептицького, 8',
    url:home,logo:root+'museum.jpg',cover:root+'building.jpg',buildingSticker:true,
    facadeWidth:1195,coverAspect:1040/585,coverBox:[-503,83,2371.2,1333.8],coverMask:facade,
    buildingName:'普里卡尔帕季亚艺术博物馆 · 官网实景',
    summary:'博物馆位于伊万诺-弗兰科夫斯克的舍普季茨基广场。馆藏的这件西良卡以彩色米珠编出十一枚菱形，记年为 1970 年。',
    relatedResources:['ukraine-museum-fund'],sources:[source(museum,'馆址与机构信息',home),source(museum,'馆舍照片',home+'wp-content/uploads/2026/11/musei.jpg'),
      source('Discover Ivano-Frankivsk','馆址坐标','https://discover.if.ua/en/trips/pdf/progulka-po-ivano-frankovsku#page=2'),
      source('Музейний фонд України','Силянка',site+'collections/sylyanka-137538')]}
];
