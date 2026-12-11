import {palaceMuseumResources} from './minghuaji.js';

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
  ...palaceMuseumResources,
  {id:'china-folklore',title:'中国民俗学网',kind:'websites',summary:'中国民俗学会主办的民俗学研究与信息平台。',url:'https://www.chinafolklore.org/',cover:'/assets/china-folklore-logo.gif'},
  {id:'black-silk', title:'京の黒染屋', titleLang:'ja', kind:'websites', coverFit:'contain', brandHeading:true,
    url:'https://www.black-silk.com/', cover:'/assets/research/black-silk/wordmark.png',
    host:'馬場染工業株式会社', country:'日本', place:'日本 · 京都府 · 京都市', regionId:'world-392',
    cityRegionId:'world-392-26100',
    address:'〒604-8242 京都府京都市中京区西洞院通三条下ル柳水町75番地',
    coordinates:{lat:35.0088,lng:135.7544,label:'京都中京区 · 柳水町'},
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
    address:'200 Eastern Parkway, Brooklyn, NY 11238', coordinates:{lat:40.6712,lng:-73.9636,label:'纽约布鲁克林 · 东公园路 200 号'}, url:'https://www.brooklynmuseum.org/zh-CN',
    summary:'布鲁克林博物馆（Brooklyn Museum）是位于纽约市布鲁克林区东公园路 200 号的综合艺术博物馆，前身为 1823 年成立的布鲁克林学徒图书馆，1897 年现馆舍开放。馆舍面积约 56 万平方英尺，为纽约市第二大博物馆，馆藏约 50 万件，涵盖古埃及、亚洲、欧洲、非洲、大洋洲与美国艺术。',
    sections:[
      {key:'building',title:'建筑与区位',text:'馆舍由 McKim, Mead & White 设计，为布杂艺术风格的钢框架石造建筑，西翼于 1897 年 10 月开放，中央入口亭于 1899 年获准增建。面向东公园路的北立面宽 510 英尺（约 160 米），中央门廊立六根爱奥尼柱，山花浮雕出自 Daniel Chester French，其上为低矮的碟形穹顶；入口两侧的寓意雕像《布鲁克林》与《曼哈顿》作于 1916 年，原属曼哈顿大桥的布鲁克林一侧，1963 年移至馆前。2004 年由 Polshek Partnership（现 Ennead Architects）设计落成的玻璃与钢入口亭及阶梯广场取代了原有台阶，即今日正门。'}
    ],
    sources:[
      {author:'Brooklyn Museum',title:'Brooklyn Museum',site:'Brooklyn Museum',language:'zh-CN',accessed:'2026-12-07',
        url:'https://www.brooklynmuseum.org/zh-CN',passage:'200 Eastern Parkway, Brooklyn, New York 11238-6052'},
      {author:'Wikipedia',title:'Brooklyn Museum',language:'en',accessed:'2026-12-07',
        url:'https://en.wikipedia.org/wiki/Brooklyn_Museum',passage:'The Brooklyn Museum is an art museum in the New York City borough of Brooklyn.'}
    ]
  },
  {
    id:'australian-museum-site', kind:'websites', coverFit:'contain', brandHeading:true,
    title:'澳大利亚博物馆官网', names:[{lang:'en',text:'The Australian Museum'}],
    cover:'/assets/research/australian-museum/am-logo.png',
    url:'https://australian.museum/', host:'The Australian Museum',
    country:'澳大利亚', regionId:'world-036', place:'澳大利亚 · 新南威尔士州 · 悉尼',
    address:'1 William Street, Sydney NSW 2010, Australia',
    coordinates:{lat:-33.8744,lng:151.2133,label:'悉尼 · 威廉街 1 号'},
    nodeRefs:['#/region/world-036'], relatedResources:['australian-museum'],
    summary:'澳大利亚博物馆（The Australian Museum）官方网站。作为澳大利亚创立于 1827 年的第一座公共博物馆，官网致力于成为澳大利亚及太平洋地区生命、地球与文化丰富性的领先声音，优先呈现原住民与托雷斯海峡岛民文化收藏（First Nations Collections），并提供逾 2200 万件馆藏、展览与澳大利亚博物馆研究所（AMRI）的公开检索与数字化教育档案。',
    sections:[
      {key:'about',title:'站点定位与自我介绍',text:'馆方立足悉尼市中心威廉街 1 号，承诺推动围绕气候变化、生态保护、原住民文化传承与世界领先科研及文化教育项目的公共对话，日常常设展面向公众免费开放（每日 10:00–17:00）。官网 Learn & Connect 栏目系统公开原住民日常器物、饰品与太平洋文化藏品图注、地域考据及材质工艺文章。'},
      {key:'collections',title:'文化收藏与编目体系',text:'文化藏品专页涵盖原住民与托雷斯海峡岛民饰品（如北昆士兰 Gugu-Yalanji 语群贝片额带“jil-nga”）、编织袋、树皮画及太平洋地区手工艺，每件文物均详列语群名称、材质尺寸、19–20 世纪田野采集史及高分辨率正视图。'}
    ],
    sources:[
      {author:'The Australian Museum',title:'The Australian Museum — Official Website',language:'en',accessed:'2026-12-07',
        url:'https://australian.museum/',passage:'1 William Street Sydney NSW 2010 Australia'},
      {author:'The Australian Museum',title:'About the Museum',site:'The Australian Museum',language:'en',accessed:'2026-12-07',
        url:'https://australian.museum/about/',passage:'Our mission is to be the leading voice for the richness of life, the Earth, and culture in Australia and the Pacific.'}
    ]
  },
  {
    id:'australian-museum', kind:'institutions', institutionType:'博物馆', buildingSticker:true,
    title:'澳大利亚博物馆', names:[{lang:'en',text:'Australian Museum'}],
    logo:'/assets/research/australian-museum/am-logo.png', facadeWidth:2289,
    cover:'/assets/research/australian-museum/australian-museum-skyline.webp',
    country:'澳大利亚', regionId:'world-036', place:'澳大利亚 · 新南威尔士州 · 悉尼',
    address:'1 William Street, Sydney NSW 2010, Australia',
    coordinates:{lat:-33.8744,lng:151.2133,label:'悉尼 · 威廉街 1 号'},
    url:'https://australian.museum/', nodeRefs:['#/region/world-036'], relatedResources:['australian-museum-site'],
    summary:'澳大利亚博物馆（Australian Museum）创立于 1827 年，位于悉尼市中心海德公园东侧威廉街 1 号，是澳大利亚历史最悠久的第一座自然历史与民族文化博物馆，馆藏超过 2200 万件自然标本与人类学文物，并以澳大利亚原住民、托雷斯海峡岛民及太平洋诸岛文化研究与公共科学教育著称。',
    sections:[
      {key:'building',title:'建筑与馆舍定位',text:'威廉街主立面由两部分历史与当代架构共同构成：右侧为始建于 1849 年的维多利亚新古典主义本地黄砂岩翼楼（Lewis 与 Barnet 相继主持扩建），带有三角形窗楣、粗面石基座与屋顶石栏杆；左侧为当代砂岩展墙与折面锯齿状玻璃幕墙入口厅 Crystal Hall，玻璃立面前方以通高大台阶连接威廉街人行道，砂岩外墙上方悬挂博物馆红橙三峰折线“AM”标志。'},
      {key:'collections',title:'馆藏与原住民文化档案',text:'馆藏总量逾 2200 万件，覆盖原住民与托雷斯海峡岛民文化遗产、太平洋文化、生物多样性与地球科学，并设有澳大利亚博物馆研究所（AMRI）与公民科学项目。二十世纪初由 Walter Edmund Roth 博士于北昆士兰采集的两千余件文物现构成了重要的人类学原住民藏品核心。'}
    ],
    sources:[
      {author:'The Australian Museum',title:'About the Museum',site:'The Australian Museum',language:'en',accessed:'2026-12-07',
        url:'https://australian.museum/about/',passage:'For two centuries, the Australian Museum has been the leading voice for the richness of life, the Earth, and culture in Australia and the Pacific.'},
      {author:'The Australian Museum',title:'Australian Museum Collections',site:'The Australian Museum',language:'en',accessed:'2026-12-07',
        url:'https://australian.museum/about/organisation/collections/',passage:'The Australian Museum has a vast collection of over 22 million objects and specimens'}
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
    summary: '北京大学创办于 1898 年，是国家「双一流」建设高校，位于北京市海淀区颐和园路 5 号。北京大学数字人文研究中心是北京大学的校级跨学科研究虚体，为其下属研究机构。',
    relatedResources: [
      'peking-university-digital-humanities'
    ],
    sources: [
      {
        author: '北京大学',
        title: '北京大学',
        url: 'https://www.pku.edu.cn/',
        accessed: '2026-12-09'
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
    url: 'https://www.dhcn.cn/dhlab',
    summary: '北京大学数字人文研究中心是北京大学的校级跨学科研究虚体。中心于 2020 年 5 月成立；2022 年 2 月在北京大学人工智能研究院下设立数字人文中心；中心是中国古籍保护协会「古籍智能」专业委员会的牵头组织单位，致力于开拓智能技术在古典文献领域的应用。',
    relatedResources: [
      'peking-university'
    ],
    sources: [
      {
        author: '北京大学数字人文研究中心',
        title: '数字人文实验室',
        url: 'https://www.dhcn.cn/dhlab',
        accessed: '2026-12-09'
      }
    ]
  },
  {
    id: 'fu-jen-catholic-university',
    kind: 'institutions',
    institutionType: '大学',
    title: '辅仁大学',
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
    summary: '辅仁大学于 1925 年在北京创校，1961 年在中国台湾新北市新庄区复校，是天主教综合性大学。织品服装学系下设中华服饰文化中心，为台湾服饰文化研究与典藏重镇。《辅仁服饰辞典》（辅仁大学出版社 1999，1006 页）即由织品服装学系编绘。',
    relatedResources: [
      'fju-chinese-costume-culture-center'
    ],
    sources: [
      {
        author: '辅仁大学',
        title: '辅仁大学',
        url: 'https://www.fju.edu.tw/',
        accessed: '2026-12-09'
      }
    ]
  },
  {
    id: 'fju-chinese-costume-culture-center',
    kind: 'institutions',
    institutionType: '研究机构',
    title: '辅仁大学织品服装学系中华服饰文化中心',
    place: '中国台湾 · 新北市新庄区中正路 510 号朝橒楼六楼',
    regionId: '710000',
    nodeRefs: [
      '#/atlas/region/710000'
    ],
    url: 'https://ctccc.tc.fju.edu.tw/',
    summary: '辅仁大学织品服装学系中华服饰文化中心于 1993 年正式成立，由罗麦瑞修女（Maryta Laumann, S.SP.S.）推动，隶属织品服装学系，由系主任负责，下设中华服饰文化中心管理委员会。中心以保存台湾本土汉人及原住民织品服饰起步，1987 年台湾解严后扩展至中国西南少数民族服饰采集，1999 年移至朝橒楼六楼，现藏织品服饰 9479 件、研究资料约 6440 册，已具备小型「织品服装博物馆」规模。出版《苗族纹饰》（1993）、《辅仁服饰辞典》（1999）等。',
    sections: [
      {
        key: 'collections',
        title: '典藏与空间',
        text: '典藏范围由台湾原住民逐步扩大到台湾汉人（闽南、客家）与中国汉人传统织品服饰；1989 年获德国教友捐助取得近 42 坪展示与典藏空间，昵称「红门」；1999 年移至朝橒楼新增建六楼，现含恒温恒湿空调典藏室、登录与摄影工作室、展示室、图书室、行政办公室、小型艺廊与会客室。已故辅仁大学荣誉教授王宇清捐赠藏书近八百余册，使该图书室成为台湾传统服饰专业研究相当齐全的资源。'
      },
      {
        key: 'publications',
        title: '出版',
        text: '罗麦瑞、李春芳、何兆华《中国纹饰》1–2（南天书局 1987）、3–4（1991）；罗麦瑞、何兆华《苗族纹饰》（辅仁大学出版社 1993，ISBN 9789579000024）；罗麦瑞、陈永源《边域明珠——黔东南苗族服饰特展》（史博馆 1999）；江碧贞、方绍能《苗族服饰图志——黔东南》（辅大织研所 2000）；王宇清《国服史学钩沉》上下（辅仁大学出版社 1999）、《万古中华服装史》（2005）；何兆华《鉴古织今》（辅大中华服饰文化中心 2007）；《织杼声起：台湾原住民服饰传承与创新图录》（2010）。'
      }
    ],
    relatedResources: [
      'fu-jen-catholic-university'
    ],
    sources: [
      {
        author: '辅仁大学织品服装学系中华服饰文化中心',
        title: '苗族紋飾',
        language: 'zh',
        url: 'https://ctccc.tc.fju.edu.tw/index.php?ch=view&auto_seq=23&pro_id=res01&t=&fm=info01',
        passage: '出版社:輔仁大學織品服裝研究所中華服飾文化中心、輔大出版社 出版日:1993/01/01',
        accessed: '2026-12-09'
      },
      {
        author: '台湾人类学与民族学学会',
        title: '我在「另类博物馆」的二三事',
        language: 'zh',
        url: 'https://www.taiwananthro.org.tw/post/2v7JeZalBOS89gjd9fs9cSQzVuf',
        passage: '目前藏品達有9479件',
        accessed: '2026-12-09'
      }
    ]
  },
  {
    id: 'yunnan-ethnic-research-institute',
    kind: 'institutions',
    institutionType: '研究机构',
    title: '云南省民族研究所民族艺术研究室',
    place: '云南省昆明市',
    regionId: '530000',
    nodeRefs: [
      '#/atlas/region/530000'
    ],
    url: '',
    summary: '云南省民族研究所民族艺术研究室为《云南少数民族织绣纹样》（文物出版社 1987，224 页，16 开）的编纂单位。该书由杨均、李和林、白庆芳搜集整理，收入云南省境内傣、白、哈尼、彝、傈僳、拉祜、佤、纳西、景颇、布朗、苦聪等少数民族传统织绣图案，含挑花、刺绣、织锦等服饰图案，并有杨德鋆撰《云南少数民族织绣艺术概说》。',
    sections: [
      {
        key: 'publication',
        title: '《云南少数民族织绣纹样》',
        text: '文物出版社 1987 年 4 月第 1 版第 1 次印刷，16 开平装，224 页。《中国少数民族艺术词典》著录「全书选辑云南彝、傣、纳西、白、景颇、德昂、哈尼、阿昌、佤、基诺、壮、苗、藏、瑶、傈僳、拉祜等民族图案共一百六十八页，包括挑花、刺绣、织锦等各种服饰图案，并有云南少数民族织绣艺术概说（杨聪鋆写）以及图片说明」。'
      }
    ],
    sources: [
      {
        author: '中国少数民族文化大辞典·综合卷',
        title: '云南少数民族织绣纹样',
        language: 'zh',
        url: 'https://mall.cnki.net/reference/R2006071890002218.html',
        passage: '云南省民族研究所民族艺术研究室编,文物出版社1987年版,16开,224页',
        accessed: '2026-12-09'
      },
      {
        author: '中国少数民族艺术词典',
        title: '云南少数民族织绣纹样',
        language: 'zh',
        url: 'https://mall.cnki.net/reference/R2006060140008509.html',
        passage: '杨均、李和林、白庆芳搜集整理。云南省民族研究所民族艺术研究室编。文物出版社1987年出版',
        accessed: '2026-12-09'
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
    summary: '利兹大学创办于 1904 年，位于英国英格兰利兹，是罗素大学集团成员。《英国利兹大学藏中国纺织服饰文物研究》（东华大学出版社 2022，303 页，ISBN 9787566919472）由李晓君、钟宏与 Michael Hann 合著，是该馆藏中国纺织服饰文物的系统研究，获第十七届上海图书奖二等奖。',
    sources: [
      {
        author: 'University of Leeds',
        title: 'University of Leeds',
        language: 'en',
        url: 'https://www.leeds.ac.uk/',
        accessed: '2026-12-09'
      }
    ]
  },
  {
    id: 'hainan-ich-audit-office',
    kind: 'institutions',
    institutionType: '文物行政机构',
    title: '国家文物进出境审核海南管理处',
    place: '海南省海口市琼山区龙昆南路 112 号金霖花园 45 栋',
    regionId: '460000',
    nodeRefs: [
      '#/atlas/region/460000'
    ],
    url: 'https://lwt.hainan.gov.cn/xxgk_55333/0100/0102/zsdw/202411/t20241128_3776074.html',
    summary: '国家文物进出境审核海南管理处创办于 2012 年 12 月，由国家文物局和海南省人民政府联合组建，是隶属于海南省旅游和文化广电体育厅的正处级公益一类事业单位，为文物行政执法机构。承担海南省文物进出境审核及鉴定、涉案文物鉴定评估、文物鉴定咨询等工作。陈江于 2012 年受命组建该处，任内主持编撰《黎锦》（科学出版社 2016）。',
    sections: [
      {
        key: 'duty',
        title: '机构职能',
        text: '受国家文物局、海南省文物局指定，为文物流通和交流提供审核管理与鉴定咨询服务；文物进出境审核及鉴定，涉案文物鉴定评估，文物鉴定咨询服务，承办上级主管部门交办的工作。核定事业编制 26 名。办公时间周一至周五 8:30–12:00、14:30–17:30。'
      },
      {
        key: 'founding',
        title: '组建与《黎锦》',
        text: '2012 年陈江受命组建该处，从零开始建设软硬件、建章立制、招聘人才，使国家文物局设在海南的业务派出机构得以顺利开展业务。此间陈江花四年时间与同事多次赴各市县指导和协助海南省第一次全国可移动文物普查，共采集文物信息 108856 件，建立「海南省文化遗产信息管理系统」；并主持编撰出版《黎锦》，现已成为黎锦研究的工具书。'
      }
    ],
    sources: [
      {
        author: '海南省旅游和文化广电体育厅',
        title: '国家文物进出境审核海南管理处',
        language: 'zh',
        url: 'https://lwt.hainan.gov.cn/xxgk_55333/0100/0102/zsdw/202411/t20241128_3776074.html',
        passage: '正处级公益一类事业单位',
        accessed: '2026-12-09'
      },
      {
        author: '南海网',
        title: '国家文物进出境审核海南管理处2024年公开招聘事业编制工作人员公告（第1号）',
        language: 'zh',
        url: 'https://www.hinews.cn/news/system/2024/08/16/033191006.shtml',
        passage: '创办于2012年12月,由国家文物局和海南省人民政府联合组建',
        accessed: '2026-12-09'
      },
      {
        author: '海南省博物馆',
        title: '琼博拾吾珍丨陈江：旅途即归途，始终行走在文博之路上',
        language: 'zh',
        url: 'https://mp.weixin.qq.com/s/__biz=MzE5MTgzNjE4Mg==&mid=2247535778&idx=2&sn=e4129a688d0d21a9520d3f0ca375f216',
        passage: '他主持编撰出版的《黎锦》,现成了黎锦研究的工具书',
        accessed: '2026-12-09'
      }
    ]
  },
  {
    id: 'muc-ethnic-craft-group',
    kind: 'institutions',
    institutionType: '大学',
    title: '中央民族大学民族工艺美术品课题组',
    place: '北京市海淀区中关村南大街 27 号',
    regionId: '110000',
    nodeRefs: [
      '#/atlas/region/110000'
    ],
    url: 'https://www.muc.edu.cn/',
    summary: '中央民族大学民族工艺美术品课题组为《少数民族工艺美术品》的编纂单位。中央民族大学位于北京市海淀区中关村南大街 27 号，是国家「双一流」建设高校，以民族学、人类学、民族艺术等学科见长。',
    sources: [
      {
        author: '中央民族大学',
        title: '中央民族大学',
        url: 'https://www.muc.edu.cn/',
        accessed: '2026-12-09'
      }
    ]
  },
  {
    id: 'qapqal-sibo-pattern-committee',
    kind: 'institutions',
    institutionType: '编纂机构',
    title: '察布查尔锡伯自治县《锡伯族民间图案集》编纂委员会',
    place: '新疆维吾尔自治区伊犁哈萨克自治州察布查尔锡伯自治县',
    regionId: '650000',
    nodeRefs: [
      '#/atlas/region/650000'
    ],
    url: '',
    summary: '察布查尔锡伯自治县《锡伯族民间图案集》编纂委员会为该图案集的编纂单位。察布查尔锡伯自治县位于新疆维吾尔自治区伊犁哈萨克自治州，是中国唯一的锡伯族自治县，也是锡伯族西迁戍边的历史纪念地。',
    sources: []
  },
  {
    id: 'shanghai-textile-costume-museum',
    kind: 'institutions',
    institutionType: '博物馆',
    title: '上海纺织服饰博物馆',
    place: '上海市长宁区中山西路 849 号东华大学延安路校区教学大楼 4 层',
    regionId: '310000',
    nodeRefs: [
      '#/atlas/region/310000'
    ],
    coordinates: {
      lat: 31.206218,
      lng: 121.410545,
      label: '东华大学延安路校区'
    },
    url: 'https://web.dhu.edu.cn/mtc/4057/list.htm',
    summary: '上海纺织服饰博物馆坐落于东华大学延安路校区，2009 年 1 月 5 日正式开馆，由原东华大学纺织史博物馆与服饰博物馆新建而成，是国内唯一全面综合反映中国纺织服饰历史文化和科技知识的博物馆。建筑面积 6700 余平方米，一期展出面积 3000 余平方米，分科普馆、古代馆、近代馆和少数民族馆四个分馆，馆藏 3000 余件，最早馆藏为唐代联珠纹织物残片。《中国南方少数民族服饰艺术》即由该馆编纂。',
    sections: [
      {
        key: 'halls',
        title: '展馆布局',
        text: '一楼科普馆以动静结合形式辅以高科技展示手段与互动展项，集中纺、织、染及服装设计等互动项目，含电脑刺绣、针织和机织、喷墨印花、手绘 T 恤、盘扣结制作、首饰 DIY 与服装款式数字化拼接。二楼古代馆陈列历代纺织服饰图片与实物，展示从先秦踞织机、综版织机、两汉多综多蹑机、两宋壮族竹笼机到明清漳缎机与环形花本大提花机的纺织器具演进，并展出蜀锦、宋锦、壮锦、云锦四大名锦。三楼近代馆展示晚清至民国的中国传统服装与饰品；少数民族馆以实物场景、图片与多媒体展示各民族纺织工艺与服饰风貌。'
      }
    ],
    sources: [
      {
        author: '东华大学',
        title: '上海纺织服饰博物馆概况',
        language: 'zh',
        url: 'https://web.dhu.edu.cn/mtc/4057/list.htm',
        passage: '是目前国内唯一一个全面综合反映中国纺织服饰历史文化和科技知识的博物馆',
        accessed: '2026-12-09'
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
    url: 'https://ww.gzmuseum.com/',
    summary: '贵州省博物馆老馆 1958 年开馆，新馆 2017 年 9 月 30 日全面开馆，为国家一级博物馆，占地面积 70860 平方米、总建筑面积 46450 平方米，藏品 5.3 万余件。《中国贵州民族服饰全集》即由该馆编。',
    sections: [
      {
        key: 'ethnic-hall',
        title: '民族贵州基本陈列',
        text: '中区一层和二层为「民族贵州」基本陈列，展陈汉族、苗族、布依族、侗族等民族文物，含贵阳市花溪苗族女装、贵阳苗族挑方块花背扇、苗族彩挑「米」「囍」花块背扇、黄平县革家挑几何纹背扇、六枝布依族蜡染女盛装、苗族银饰等。三层为「历史贵州」基本陈列。'
      }
    ],
    sources: [
      {
        author: '贵州省博物馆',
        title: '贵州省博物馆',
        language: 'zh',
        url: 'https://ww.gzmuseum.com/',
        passage: '贵阳市观山湖区林城东路107号',
        accessed: '2026-12-09'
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
    summary: '上海市历史博物馆（上海革命历史博物馆）始建于 1952 年，是全面反映上海地方历史与革命历程的综合性博物馆，2018 年在南京西路 325 号焕新开放，下辖元代水闸遗址、崧泽遗址两座分馆。馆藏文物文献约 12 万件。《衷藏雅尚·海上流晖——王水衷捐赠服饰精选》即由该馆编。',
    sections: [
      {
        key: 'collections',
        title: '馆藏与陈列',
        text: '藏品分书画、金属、陶瓷、工艺、证章、文献、印刷、纺织品、石刻、钱币、照片、剪纸、邮票、唱片等十五大类，其中 1841 年江南提督陈化成督造的振远将军铜炮、1880 年吴猷豫园宴乐图轴、1895 年英商道白生公司制清花机、清末点石斋画报原稿、1923 年上海汇丰银行铜狮、民国百子大礼轿等为重要文物。基本陈列「古代上海」与「近代上海」以 1100 余件展品呈现上海六千年变迁。曾举办「意象——中国西南少数民族服饰审美及其当代重塑」特展，聚焦苗绣、侗锦、银饰等非遗技艺。'
      }
    ],
    sources: [
      {
        author: '上海市文化和旅游局',
        title: '上海市历史博物馆（上海革命历史博物馆）',
        language: 'zh',
        url: 'https://whlyj.sh.gov.cn/zsdw/20151007/0022-30547.html',
        passage: '馆藏文物文献约10万件',
        accessed: '2026-12-09'
      },
      {
        author: '上海市历史博物馆',
        title: '东方既至·历历不凡——上海市历史博物馆与上海时装周东方·新中式达成战略合作',
        language: 'zh',
        url: 'https://www.shh-shrhmuseum.org.cn/historymuseum/historymuseum/zx/xwdt/lbgb/2025/09/28/3419955b9816524601998fdf701976d2.html',
        passage: '馆内珍藏文物文献约12万件',
        accessed: '2026-12-09'
      }
    ]
  }

];

export function withResearchPresets(resources = []) {
  if (!Array.isArray(resources)) throw new TypeError('resources 必须是数组');
  const ids = new Set(resources.map(row => row?.id));
  return [...resources, ...presets.filter(row => !ids.has(row.id))];
}
