const root='/assets/research/sylianka/';
const museum='Музей мистецтв Прикарпаття';
const site='https://museum.mincult.gov.ua/';
const home='https://artmuseum.org.ua/';
const source=(author,title,url)=>({author,title,url,accessed:'2026-12-18'});
const common={country:'乌克兰',regionId:'world-804',curated:true,summaryOrigin:'original-edited',nodeRefs:['#/region/world-804']};
const registry='Реєстр Музейного фонду України';
const dykankaUrl=site+'museums/komunalnyy-zaklad-dykanskyy-istoryko-krayeznavchyy-muzey-im-d-m-harmasha';
export const syliankaResources=[
  {...common,id:'ukraine-museum-fund',kind:'websites',title:'乌克兰博物馆基金登记系统',brandHeading:true,
    names:[{lang:'uk',text:registry},{lang:'uk',text:'Музейний реєстр України'},{lang:'zh',text:'乌克兰博物馆基金'}],
    logo:root+'fund.svg',cover:root+'home.webp',url:site,summarySourceUrl:site+'about',
    siteSplit:40,siteImages:[{src:root+'fund.svg',alt:'乌克兰文化部标志',background:'#ffffff'},
      {src:root+'home.webp',alt:'乌克兰博物馆基金登记系统首页',homepage:true}],
    summary:'乌克兰博物馆基金登记系统汇集国家所有的博物馆藏品和收藏系列的登记资料。博物馆通过系统开展清点，跟踪藏品的保存状况和流转记录。公众可按博物馆、作者和藏品检索，也可查阅失窃藏品及归还乌克兰的文化财产信息。',
    relatedResources:['prykarpattia-art','dykanka'],sources:[source(registry,'关于项目',site+'about'),source(registry,'登记系统首页',site)]},
  {...common,id:'prykarpattia-art',kind:'institutions',institutionType:'博物馆',title:'普里卡尔帕季亚艺术博物馆',
    names:[{lang:'uk',text:museum}],place:'伊万诺-弗兰科夫斯克',address:'76018, м. Івано-Франківськ, майдан Андрея Шептицького, 8',
    coordinates:{lat:48.923756,lng:24.70905,label:'普里卡尔帕季亚艺术博物馆'},
    url:home,logo:root+'museum.jpg',cover:root+'prykarpattia-skyline.webp',buildingSticker:true,
    facadeSource:home+'wp-content/uploads/2026/11/musei.jpg',facadeWidth:1365,buildingName:'馆舍示意图（AI 依据实景重建，塔楼间距为展示调整）',
    summary:'普里卡尔帕季亚艺术博物馆主馆坐落在伊万诺-弗兰科夫斯克的舍普季茨基广场，馆舍原为一座建于 17 世纪的天主教堂。自 1980 年起，这里收藏和展示加利西亚的宗教艺术，包括 15 至 19 世纪的圣像画和约翰·格奥尔格·平泽尔的巴洛克雕塑。馆藏还涵盖乌克兰近现代艺术。位于罗哈廷的圣灵降临教堂是该馆展示木结构建筑与绘画的分馆。',
    relatedResources:['ukraine-museum-fund'],sources:[source(museum,'主馆、常设展览与分馆',home),source(museum,'馆舍实景照片',home+'wp-content/uploads/2026/11/musei.jpg'),
      source('Galvm','从市政厅看独立塔楼（2025）','https://commons.wikimedia.org/wiki/File:Ivano-Frankivsk-Bell_tower_of_the_Church_of_Virgin_Mary-view_from_Town_hall_in_2025.jpg'),
      source('Discover Ivano-Frankivsk','馆址坐标','https://discover.if.ua/en/trips/pdf/progulka-po-ivano-frankovsku#page=2')]},
  {...common,id:'dykanka',kind:'institutions',institutionType:'博物馆',title:'迪坎卡地方史博物馆',
    names:[{lang:'uk',text:'Диканський історико-краєзнавчий музей ім. Д. М. Гармаша'}],
    place:'波尔塔瓦州迪坎卡',address:'38500, селище Диканька, вул. Незалежності, 68',
    coordinates:{lat:49.8253737,lng:34.5231653,label:'迪坎卡地方史博物馆'},
    url:'https://dikankamuseum.wixsite.com/museum',cover:root+'dykanka.jpg',
    logo:root+'dykanka-logo.png',logoLabel:'迪坎卡地方史博物馆馆徽',logoBox:[720,0,240,240],buildingName:'馆舍实景',
    facadeSource:'https://static.wixstatic.com/media/723c1d_a63be4836afb46e4bce09c4a5965aa27~mv2.jpg',
    summary:'博物馆以迪坎卡及周边地区为主题。九个展厅中，前两厅介绍当地地理、行政沿革、矿产、气候和动植物。馆藏还包括日常衣物与美术作品。',
    relatedResources:['ukraine-museum-fund'],sources:[{author:registry,title:'馆址与馆藏目录',url:dykankaUrl,accessed:'2026-12-27'},
      {author:'迪坎卡地方史博物馆',title:'馆徽（馆方 YouTube 频道头像）',url:'https://www.youtube.com/channel/UCp5NuYE6OZ9mCE0leB91HHA',accessed:'2026-12-27'},
      {author:'迪坎卡地方史博物馆',title:'常设展览',url:'https://dikankamuseum.wixsite.com/museum/muzej-1',accessed:'2026-12-27'}]},

];
