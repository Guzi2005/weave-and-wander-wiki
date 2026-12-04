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
  {id:'black-silk', title:'京の黒染屋', kind:'websites', coverFit:'contain', brandHeading:true,
    url:'https://www.black-silk.com/', cover:'/assets/research/black-silk/wordmark.png',
    host:'馬場染工業株式会社', country:'日本', place:'日本 · 京都府 · 京都市', regionId:'world-392',
    cityRegionId:'world-392-26100', locationUrl:'https://www.black-silk.com/company/',
    address:'〒604-8242 京都府京都市中京区西洞院通三条下ル柳水町75番地',
    placeParts:[{name:'日本',id:'world-392'},{name:'京都府',id:'world-392-26'},{name:'京都市',id:'world-392-26100'}],
    nodeRefs:['#/region/world-392','#/region/world-392-26','#/region/world-392-26100'], directoryUrl:'https://www.black-silk.com/crest-list/'},
  {id:'shadow-digital-museum',title:'皮影数字博物馆',kind:'websites',coverFit:'contain',summary:'中国美术学院皮影数字博物馆，展示皮影艺术与相关数字资源。',url:'https://shadow.caa.edu.cn/',cover:'/assets/research/shadow-digital-museum-logo.png'},
  {id:'chinese-traditional-music-archive',title:'中国传统音乐录音档案',kind:'websites',summary:'中国艺术研究院建设的中国传统音乐录音档案与专题资源平台。',url:'https://www.ctmsa-cnaa.com/#/',cover:'/assets/research/chinese-traditional-music-archive-home.png'},

  {
    id:'fourdculture', title:'4DCulture', kind:'websites', coverFit:'contain',
    cover:'/assets/research/4dculture-brand.png', url:'https://platform.4dculture.eu/',
    summary:'4DCulture 是一个以舞蹈和穿着为主题的欧洲教育项目。民俗百科收录立陶宛、德国、希腊、保加利亚和葡萄牙五国的材料，并与舞蹈虚拟现实体验、服饰和舞蹈课程相连。',
    sections:[
      {key:'regions',title:'选材与地域',text:'立陶宛篇先列出五个民族志区域，再集中介绍 Aukštaitija 地区十九世纪至二十世纪初的服饰。德国篇从地区差异讲到卢萨蒂亚索布人的服饰，继而观察部分天主教社群的头饰与礼服。'},
      {key:'captions',title:'怎样读图与名称',text:'立陶宛篇图 3 将三条格纹裙分别对应到馆藏编号，图 16 把四条腰带按织作方式分组。鞋履部分沿用 vyžos、naginės 和 medpadžiai 等名称，可用原词继续检索。各国篇章的图注详略不同，可循所列图号查对原页。'},
      {key:'comparison',title:'与本站的对读',text:'两个项目都把穿着放回具体地方，也让读者循图查找实物。4DCulture 的阅读单位是国家篇章，读者可以接着学习舞蹈课程。本站把地区、服装类别和原文图版分别建成可互相跳转的条目。同一幅图出现两件藏品时，馆藏号仍应逐件对应；原文仅用文字描述的木底皮面鞋 medpadžiai，则保留段落出处。'}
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
  {id:'cnarts',facadeWidth:1820,buildingSticker:true,backdropLogo:'/assets/institution-cnarts.png',originalPhoto:'/assets/research/cnarts-building-original.png',institutionType:'研究机构',title:'中国艺术研究院',kind:'institutions',summary:'艺术研究、艺术教育与非物质文化遗产保护机构。',url:'https://www.zgysyjy.org.cn/index.html',cover:'/assets/research/cnarts-building.webp'},
  {id:'cnarts-library',backdropLogo:'/assets/institution-cnarts-library.png',buildingSticker:true,title:'中国艺术研究院艺术与文献馆',kind:'institutions',institutionType:'专题图书馆',summary:'中国艺术研究院的艺术文献收藏与服务机构。',url:'https://lib.zgysyjy.org.cn/',wallCover:'/assets/research/cnarts-library-building-wall.webp',cover:'/assets/research/cnarts-library-building-cutout.png'},
  {
    id:'kaunas-university-of-technology', kind:'institutions', institutionType:'大学',
    title:'考纳斯理工大学', names:[
      {lang:'lt',text:'Kauno technologijos universitetas'},
      {lang:'en',text:'Kaunas University of Technology'}
    ],
    place:'立陶宛 · 考纳斯', url:'https://en.ktu.edu/',
    logo:'/assets/research/ktu-en.svg', cover:'/assets/research/ktu-santaka-cover.webp', buildingSticker:true,
    summary:'考纳斯理工大学是 4DCulture 的合作机构。校方项目档案将这项服饰与舞蹈的数字化研究列在机械工程与设计学院生产工程系名下。',
    sections:[{key:'building',title:'封面建筑',text:'封面取景于考纳斯的 Santaka 科技谷。白色格架围住玻璃立面，深色体块立在一侧。建筑图由参考照片抠取，左上叠放校方英文标志。'}],
    relatedResources:['fourdculture'],
    sources:[
      {author:'Kauno technologijos universitetas',title:'Kauno technologijos universitetas',language:'lt',url:'https://ktu.edu/',accessed:'2026-12-04'},
      {author:'Kaunas University of Technology',title:'Dress up, Dance and Digitally Dive into Culture (4D CULTURE)',language:'en',url:'https://en.ktu.edu/projects/dress-up-dance-and-digitally-dive-into-culture-4d-culture/',passage:'Project partners: Kaunas University of Technology',accessed:'2026-12-04'},
      {author:'National Innovation and Entrepreneurship Centre',site:'Kaunas University of Technology',title:'Santaka Valley',language:'en',url:'https://niec.ktu.edu/santaka-valley/',passage:'KTU Santaka Valley is a state-of-the-art science and innovations centre',accessed:'2026-12-04'}
    ]
  },
  chinaIchMuseum
];

export function withResearchPresets(resources = []) {
  if (!Array.isArray(resources)) throw new TypeError('resources 必须是数组');
  const ids = new Set(resources.map(row => row?.id));
  return [...resources, ...presets.filter(row => !ids.has(row.id))];
}
