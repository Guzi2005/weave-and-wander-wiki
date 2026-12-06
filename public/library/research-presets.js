export const chinaIchMuseum = {
  id: 'china-ich-museum',
  title: '中国工艺美术馆 中国非物质文化遗产馆',
  kind: 'institutions',
  buildingSticker: true,
  institutionType: '博物馆',
  cover: '/assets/research/china-ich-museum-cutout.png',
  wallCover: '/assets/research/china-ich-museum-wall.webp',
  place: '北京市朝阳区湖景东路16号',
  regionId: '110000',
  url: 'https://www.gmfyg.org.cn/service',
  nodeRefs: ['#/atlas/region/110000'],
  summary: '中国工艺美术馆、中国非物质文化遗产馆是隶属于文化和旅游部的公益一类事业单位，收藏展示中国工艺美术精品与非物质文化遗产代表性项目，开展研究、数字化保护、展览交流及公共教育。',
  sections: [
    {
      title: '建筑与区位',
      text: '馆舍建筑面积91126平方米，地上六层、地下两层，设7个展厅和1个多功能厅。场馆位于北京中轴线北延长线，处在奥林匹克水系与中国共产党历史展览馆之间，地址为北京市朝阳区湖景东路16号。'
    },
    {
      title: '馆藏',
      text: '馆藏涵盖玉雕、石雕、竹木雕、牙角骨雕、织染绣、陶瓷、漆器漆艺、金属工艺、玻璃、唐卡及民族民间（综合）11个门类，以新中国成立后创作的工艺美术作品为主，其中1895件套为工艺美术精珍。四件大型翡翠艺术珍品《岱岳奇观》《含香聚瑞》《群芳揽胜》《四海腾欢》为代表性馆藏。'
    }
  ],
  sources: [
    {title: '参观服务与馆址', url: 'https://www.gmfyg.org.cn/service'},
    {title: '我馆概况', url: 'https://www.gmfyg.org.cn/overview/info'}
  ]
};

const presets=[
  {id:'china-folklore',title:'中国民俗学网',kind:'websites',summary:'中国民俗学会主办的民俗学研究与信息平台。',url:'https://www.chinafolklore.org/',cover:'/assets/china-folklore-logo.gif'},
  {id:'black-silk', title:'京の黒染屋', titleLang:'ja', kind:'websites', coverFit:'contain', brandHeading:true,
    url:'https://www.black-silk.com/', cover:'/assets/research/black-silk/wordmark.png',
    host:'馬場染工業株式会社', country:'日本', place:'日本 · 京都府 · 京都市', regionId:'world-392',
    cityRegionId:'world-392-26100',
    address:'〒604-8242 京都府京都市中京区西洞院通三条下ル柳水町75番地',
    placeParts:[{name:'日本',id:'world-392'},{name:'京都府',id:'world-392-26'},{name:'京都市',id:'world-392-26100'}],
    nodeRefs:['#/region/world-392','#/region/world-392-26','#/region/world-392-26100'], directoryUrl:'https://www.black-silk.com/crest-list/'},
  {id:'shadow-digital-museum',title:'皮影数字博物馆',kind:'websites',coverFit:'contain',summary:'中国美术学院皮影数字博物馆，展示皮影艺术与相关数字资源。',url:'https://shadow.caa.edu.cn/',cover:'/assets/research/shadow-digital-museum-logo.png'},
  {id:'chinese-traditional-music-archive',title:'中国传统音乐录音档案',kind:'websites',summary:'中国艺术研究院建设的中国传统音乐录音档案与专题资源平台。',url:'https://www.ctmsa-cnaa.com/#/',cover:'/assets/research/chinese-traditional-music-archive-home.png'},

  {
    id:'fourdculture', title:'4DCulture', kind:'websites', coverFit:'contain',
    siteSplit:30.28,siteUpper:81.3,
    siteImages:[{src:'/assets/research/4dculture-brand.png',alt:'4DCulture 标志'},{src:'/assets/research/4dculture-erasmus.png',alt:'欧盟 Erasmus+ 计划共同资助'},{src:'/assets/research/4dculture-platform.webp',alt:'4DCulture 平台首页'}],
    cover:'/assets/research/4dculture-brand.png', url:'https://platform.4dculture.eu/',
    summary:'4DCulture 是由欧盟 Erasmus+ 计划资助、多国文化与高校机构合作的传统服饰与舞蹈数字化教育项目，下设欧洲五国（立陶宛、德国、希腊、保加利亚、葡萄牙）民俗百科及三维虚拟舞步、试衣体验课程。',
    sections:[
      {key:'regions',title:'收录范围与民族志分区',text:'立陶宛部分涵盖奥克施泰蒂亚（Aukštaitija）、萨莫吉希亚（Žemaitija）、苏瓦尔基亚（Suvalkija）、祖基亚（Dzūkija）及小立陶宛五大民族志区域，并以十九世纪至二十世纪初奥克施泰蒂亚的衬衫、围裙、腰带、头饰与鞋履标本作为主干实证；德国、希腊、保加利亚与葡萄牙篇则分别依地区或教堂教区比较山地、海岛及多民族交界地带的传统装束。'},
      {key:'captions',title:'馆藏索引与本地术语体系',text:'各图版依据原始页码编号对应到具体地方博物馆藏品号（如立陶宛 Kupiškio 民族志博物馆 KEM 与 Biržų 博物馆 BKM），同时保留 drobulė、sermėga、vyžos、naginės、sukman、sigouni、pafti、capa de honras 等原语言服饰专名，便于沿原始出处检索核对。'},
    ],
    relatedResources:['kaunas-university-of-technology'],
    sources:[
      {author:'4DCulture',title:'Folklorpedia',site:'4DCulture Platform',language:'en',date:'2023-02-23',modified:'2023-05-23',accessed:'2026-12-04',
        url:'https://platform.4dculture.eu/folklorpedia/',passage:'EUROPEAN ARTICLES'},
      {author:'4DCulture',title:'Lithuania',site:'4DCulture Platform',language:'en',modified:'2023-12-14',accessed:'2026-12-04',
        url:'https://platform.4dculture.eu/portfolio-item/lithuania/',section:'Sashes in Aukštaitija',figure:'图 16',passage:'Figure 16. Braided sashes'},
      {author:'4DCulture',title:'Germany',site:'4DCulture Platform',language:'en',modified:'2023-05-23',accessed:'2026-12-04',
        url:'https://platform.4dculture.eu/portfolio-item/germany/',passage:'The Sorbs are a Slavic minority'},
      {author:'4DCulture',title:'Academic material',site:'4DCulture Platform',language:'en',date:'2023-01-19',modified:'2023-12-12',accessed:'2026-12-04',
        url:'https://platform.4dculture.eu/academic-material/',passage:'Traditional Dancing as Cultural Heritage'},
      {author:'Kaunas University of Technology',title:'Dress up, Dance and Digitally Dive into Culture (4D CULTURE)',language:'en',accessed:'2026-12-04',
        url:'https://en.ktu.edu/projects/dress-up-dance-and-digitally-dive-into-culture-4d-culture/',passage:'2021-1-EL01-KA220-ADU-000028466'}
    ]
  },
  {
    id:'moroccan-caftan-2026', kind:'exhibitions', title:'天方织绣：摩洛哥传统服饰展',
    posterCover:true, cover:'/assets/research/moroccan-caftan-2026.png',
    host:'中国丝绸博物馆', place:'中国丝绸博物馆 · 纺织品文物修复展示馆、锦绣廊二楼',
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
  {id:'cnarts',facadeWidth:1820,buildingSticker:true,backdropLogo:'/assets/institution-cnarts.png',institutionType:'研究机构',title:'中国艺术研究院',kind:'institutions',summary:'艺术研究、艺术教育与非物质文化遗产保护机构。',url:'https://www.zgysyjy.org.cn/index.html',cover:'/assets/research/cnarts-building.webp'},
  {id:'cnarts-library',backdropLogo:'/assets/institution-cnarts-library.png',buildingSticker:true,title:'中国艺术研究院艺术与文献馆',kind:'institutions',institutionType:'专题图书馆',summary:'中国艺术研究院的艺术文献收藏与服务机构。',url:'https://lib.zgysyjy.org.cn/',wallCover:'/assets/research/cnarts-library-building-wall.webp',cover:'/assets/research/cnarts-library-building-cutout.png'},
  {
    id:'kaunas-university-of-technology', kind:'institutions', institutionType:'大学',
    title:'考纳斯理工大学', names:[
      {lang:'lt',text:'Kauno technologijos universitetas'},
      {lang:'en',text:'Kaunas University of Technology'}
    ],
    place:'立陶宛 · 考纳斯', url:'https://en.ktu.edu/',
    logo:'/assets/research/ktu-en.svg', cover:'/assets/research/ktu-santaka-cover.webp', buildingSticker:true,
    summary:'考纳斯理工大学（Kaunas University of Technology）为 4DCulture 项目的立陶宛合作高校；校方项目档案由其机械工程与设计学院生产工程系主持传统服饰与舞蹈动作捕捉的数字化研究。',
    sections:[{key:'building',title:'建筑与馆舍定位',text:'站点机构徽章配图取景于立陶宛考纳斯的 Santaka 科技谷创新中心，主体建筑以白色网格框架围合玻璃幕墙及深色侧翼体块。'}],
    relatedResources:['fourdculture'],
    sources:[
      {author:'Kauno technologijos universitetas',title:'Kauno technologijos universitetas',language:'lt',url:'https://ktu.edu/',accessed:'2026-12-04'},
      {author:'Kaunas University of Technology',title:'Dress up, Dance and Digitally Dive into Culture (4D CULTURE)',language:'en',url:'https://en.ktu.edu/projects/dress-up-dance-and-digitally-dive-into-culture-4d-culture/',passage:'Project partners: Kaunas University of Technology',accessed:'2026-12-04'},
      {author:'National Innovation and Entrepreneurship Centre',site:'Kaunas University of Technology',title:'Santaka Valley',language:'en',url:'https://niec.ktu.edu/santaka-valley/',passage:'KTU Santaka Valley is a state-of-the-art science and innovations centre',accessed:'2026-12-04'}
    ]
  },
  chinaIchMuseum,
  {
    id:'brooklyn-museum', kind:'institutions', institutionType:'博物馆', buildingSticker:true,
    title:'布鲁克林博物馆', names:[{lang:'en',text:'Brooklyn Museum'}],
    backdropLogo:'/assets/research/brooklyn-museum/brooklyn-museum-wordmark.png', facadeWidth:2836,
    cover:'/assets/research/brooklyn-museum/brooklyn-museum-skyline.webp',
    place:'美国 · 纽约州纽约市布鲁克林区', regionId:'world-840', country:'美国', nodeRefs:['#/region/world-840'],
    address:'200 Eastern Parkway, Brooklyn, NY 11238', url:'https://www.brooklynmuseum.org/zh-CN',
    summary:'布鲁克林博物馆（Brooklyn Museum）是位于纽约市布鲁克林区东公园路 200 号的综合艺术博物馆，前身为 1823 年成立的布鲁克林学徒图书馆，1897 年现馆舍开放。馆舍面积约 56 万平方英尺，为纽约市第二大博物馆，馆藏约 50 万件，涵盖古埃及、亚洲、欧洲、非洲、大洋洲与美国艺术。',
    sections:[
      {key:'building',title:'建筑与区位',text:'馆舍由 McKim, Mead & White 设计，为布杂艺术风格的钢框架石造建筑，西翼于 1897 年 10 月开放，中央入口亭于 1899 年获准增建。面向东公园路的北立面宽 510 英尺（约 160 米），中央门廊立六根爱奥尼柱，山花浮雕出自 Daniel Chester French，其上为低矮的碟形穹顶；入口两侧的寓意雕像《布鲁克林》与《曼哈顿》作于 1916 年，原属曼哈顿大桥的布鲁克林一侧，1963 年移至馆前。2004 年由 Polshek Partnership（现 Ennead Architects）设计落成的玻璃与钢入口亭及阶梯广场取代了原有台阶，即今日正门。'},
      {key:'collection',title:'馆藏与阿伊努文物',text:'亚洲艺术部收藏阿伊努人的串绳玻璃珠（入藏编号 12.446，Herman Stutzer 捐赠，19 世纪末至 20 世纪初，长 126 cm），现陈列于二层亚洲展厅的日本艺术展区。本站依据馆藏照片逐颗记录了这条珠串的 95 颗玻璃珠，并收入珠串编辑器的「项链」「手串」预设。'}
    ],
    relatedLinks:[
      {href:'#/asset/node-ethnic-accessories',label:'民族配饰（项链、手串）'},
      {href:'#/asset/WW-BKM-12-446',label:'串绳玻璃珠'}
    ],
    sources:[
      {author:'Brooklyn Museum',title:'Brooklyn Museum',site:'Brooklyn Museum',language:'zh-CN',accessed:'2026-12-07',
        url:'https://www.brooklynmuseum.org/zh-CN',passage:'200 Eastern Parkway, Brooklyn, New York 11238-6052'},
      {author:'Brooklyn Museum',title:'Beads Strung on Cord',site:'Brooklyn Museum',language:'en',accessed:'2026-12-07',
        url:'https://www.brooklynmuseum.org/zh-CN/objects/6265',passage:'Ainu. Beads Strung on Cord, late 19th – early 20th century.'},
      {author:'Brooklyn Museum',title:'Image services',site:'Brooklyn Museum',language:'en',accessed:'2026-12-07',
        url:'https://www.brooklynmuseum.org/zh-CN/image-services',passage:'You may use and share images from the website for noncommercial purposes with proper attribution.'},
      {author:'Wikipedia',title:'Brooklyn Museum',language:'en',accessed:'2026-12-07',
        url:'https://en.wikipedia.org/wiki/Brooklyn_Museum',passage:'The Brooklyn Museum is an art museum in the New York City borough of Brooklyn.'}
    ]
  }
];

export function withResearchPresets(resources = []) {
  if (!Array.isArray(resources)) throw new TypeError('resources 必须是数组');
  const ids = new Set(resources.map(row => row?.id));
  return [...resources, ...presets.filter(row => !ids.has(row.id))];
}
