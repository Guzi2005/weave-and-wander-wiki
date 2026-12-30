// Cataloguing is independent of the image host. Never infer an owner from a domain.
const base='/assets/research/catalog-museums/';
const cite=(author,title,url)=>({author,title,url,accessed:'2026-12-31'});
const profiles=[
  {
    id:'heye-foundation',title:'美洲印第安人博物馆（海伊基金会）',institutionType:'博物馆',
    names:[{lang:'en',text:'Museum of the American Indian, Heye Foundation'}],
    country:'美国',regionId:'world-840',place:'美国 · 纽约',address:'Audubon Terrace, Broadway at 155th Street（历史馆址）',
    coordinates:{lat:40.832721,lng:-73.945716,label:'Audubon Terrace · 历史馆址'},
    logo:base+'heye.png',cover:base+'heye.webp',coverAspect:1000/801,
    buildingName:'纽约旧馆北立面 · Carmelo Guadagno / Smithsonian Institution · 无已知版权限制',
    coverMask:[[2,97],[2,21],[15,17],[51,35],[63,41],[97,56],[97,96]],
    summary:'乔治·古斯塔夫·海伊于 1916 年在纽约创办这座博物馆。1922 年，博物馆在奥杜邦广场向公众开放。',
    summaryReference:cite('Smithsonian Institution Archives','National Museum of the American Indian · 关于海伊创馆的段落','https://siarchives.si.edu/history/national-museum-american-indian'),
    sources:[
      cite('Smithsonian Institution Archives','1922 年开馆记录','https://siarchives.si.edu/blog/now-open-public-1922-museum-american-indian'),
      cite('Carmelo Guadagno / Smithsonian Institution','旧馆实景与定位 · 无已知版权限制 · 拼图裁切','https://commons.wikimedia.org/wiki/File:Transparency_(4108829301).jpg'),
      cite('W. C. Orchard','出版机构原署名（非馆徽）· 1916 年版扉页，扫描页 3','https://archive.org/download/techniqueofporc00orch/techniqueofporc00orch.pdf#page=3')
    ]
  },
  {
    id:'liangshan-museum',title:'凉山彝族自治州博物馆',institutionType:'博物馆',
    country:'中国',regionId:'510000',place:'中国 · 四川省西昌市',address:'西昌市风情园路52号（州博物院）',
    coordinates:{lat:27.87523,lng:102.252964,label:'风情园路街区（概略）',approximate:true},
    logo:base+'liang.png',cover:base+'liang.webp',coverAspect:1000/564,
    buildingName:'凉山州博物院挂牌 · 凉山州委宣传部供图 · 未标开放许可',
    coverMask:[[0,0],[46,0],[55,2],[89,37],[95,40],[93,47],[86,51],[81,51],[83,69],[92,83],[98,85],[94,94],[87,92],[87,100],[78,100],[76,85],[34,61],[29,100],[9,100],[10,77],[0,73]],
    summary:'2025 年 1 月 1 日，凉山州博物院挂牌。新设的博物院整合了原凉山州博物馆和凉山彝族奴隶社会博物馆。',
    summaryReference:cite('何勤华／川观新闻','凉山州博物院挂牌 · 第 1、2 段及题图，凉山州委宣传部供图','https://liangshan.scol.com.cn/sdxw/202501/82874428.html'),
    sources:[
      cite('国家文物局','2019 年度全国博物馆名录 · 第 4546、4547 项','https://www.gov.cn/zhengce/zhengceku/2020-05/22/5513734/files/1b6a0d01bf584c20bf17d5801a3e3e6f.pdf#page=45'),
      {author:'凉山彝族自治州博物馆',title:'凉山彝族文物图谱·服装（扉页编绘署名，非馆徽）',bookId:'WW-BIB-LSYZWWTP-2026'},
      cite('CiNii Books','凉山彝族文物图譜 · 编绘单位','https://ci.nii.ac.jp/ncid/BN15386756'),
      cite('高德地图','凉山彝族自治州博物馆 · 地址','https://www.amap.com/place/B0I045TA0A'),
      cite('川渝本地消息','凉山州博物院 · 风情园路馆址','https://www.sohu.com/a/1037849850_121106884')
    ]
  },
  {
    id:"cleveland-museum-of-art",title:"克利夫兰艺术博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"Cleveland Museum of Art"}],url:"https://www.clevelandart.org/",
    country:"美国",regionId:"world-840",place:"美国 · 克利夫兰",address:"11150 East Boulevard, Cleveland, OH",
    coordinates:{lat:41.50889,lng:-81.61167,label:"11150 East Boulevard, Cleveland, OH"},
    logo:base+"cleveland.png",cover:base+"cleveland.webp",coverAspect:960/639,
    coverMask:[[14,64],[24,51],[27,26],[42,26],[42,24],[50,21],[59,25],[68,26],[70,49],[81,64]],
    buildingName:"克利夫兰艺术博物馆 · Erik Drost · CC BY 2.0",
    summary:"克利夫兰艺术博物馆创立于 1913 年，1916 年 6 月 6 日向公众开放。馆藏涵盖多个时期和地区的艺术作品。",
    summaryReference:cite("Cleveland Museum of Art","Museum History · 建馆与开馆","https://www.clevelandart.org/about-museum/museum-history"),
    sources:[
      cite("Cleveland Museum of Art","馆藏目录","https://www.clevelandart.org/art/collection/search"),
      cite("克利夫兰艺术博物馆","机构标志","https://www.clevelandart.org/images/android-chrome-512x512.png"),
      cite("Erik Drost · CC BY 2.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Cleveland_Museum_of_Art.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Cleveland_Museum_of_Art")
    ]
  },
  {
    id:"science-museum-minnesota",title:"明尼苏达科学博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"Science Museum of Minnesota"}],url:"https://smm.org/",
    country:"美国",regionId:"world-840",place:"美国 · 圣保罗",address:"120 W Kellogg Boulevard, Saint Paul, MN",
    coordinates:{lat:44.9425,lng:-93.09861,label:"120 W Kellogg Boulevard, Saint Paul, MN"},
    logo:base+"smm.png",cover:base+"smm.webp",coverAspect:1100/486,
    coverMask:[[0,82],[0,38],[12,39],[12,33],[21,30],[21,25],[26,22],[33,24],[33,26],[41,26],[41,18],[55,12],[77,15],[77,22],[80,23],[80,55],[98,55],[98,82]],
    buildingName:"明尼苏达科学博物馆 · McGhiever · CC BY-SA 4.0",
    summary:"博物馆的历史可追溯至 1907 年成立的圣保罗研究所。1959 年，该馆成为当时世界上仅有的四座拥有完整三角龙骨架的博物馆之一。",
    summaryReference:cite("Science Museum of Minnesota","About the Museum · 1907、1959 年条目","https://smm.org/about/"),
    sources:[
      cite("Science Museum of Minnesota","馆藏目录","https://collections.smm.org/"),
      cite("明尼苏达科学博物馆","机构标志","https://i0.wp.com/smm.org/wp-content/uploads/2025/08/smm_logo_type_blue.png?fit=1688%2C197&ssl=1"),
      cite("McGhiever · CC BY-SA 4.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Science_Museum_of_Minnesota_front.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Science_Museum_of_Minnesota")
    ]
  },
  {
    id:"cooper-hewitt",title:"库珀·休伊特史密森尼设计博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"Cooper Hewitt, Smithsonian Design Museum"}],url:"https://www.cooperhewitt.org/",
    country:"美国",regionId:"world-840",place:"美国 · 纽约",address:"2 East 91st Street, New York, NY",
    coordinates:{lat:40.7847,lng:-73.9581,label:"2 East 91st Street, New York, NY"},
    logo:base+"cooper.png",cover:base+"cooper.webp",coverAspect:1100/825,
    coverMask:[[1,85],[1,24],[9,23],[10,12],[14,12],[14,23],[17,20],[19,25],[23,22],[26,26],[33,27],[34,31],[46,34],[47,27],[51,26],[51,35],[62,38],[64,33],[67,34],[67,40],[72,43],[73,85]],
    buildingName:"库珀·休伊特史密森尼设计博物馆 · Ajay Suresh · CC BY 2.0",
    summary:"萨拉和埃莉诺·休伊特姐妹于 1897 年创办了这座设计博物馆。馆藏跨越约三千年，涵盖历史与当代设计。",
    summaryReference:cite("Cooper Hewitt, Smithsonian Design Museum","About Cooper Hewitt · 馆藏与创办人","https://www.cooperhewitt.org/about/"),
    sources:[
      cite("Cooper Hewitt, Smithsonian Design Museum","馆藏目录","https://collection.cooperhewitt.org/"),
      cite("库珀·休伊特史密森尼设计博物馆","机构标志","https://www.cooperhewitt.org/wp-content/themes/cooperhewitt/assets/images/cooper-hewitt-logo.svg"),
      cite("Ajay Suresh · CC BY 2.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Cooper_Hewitt_%2848059131921%29.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Cooper_Hewitt,_Smithsonian_Design_Museum")
    ]
  },
  {
    id:"victoria-albert-museum",title:"维多利亚与阿尔伯特博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"Victoria and Albert Museum"}],url:"https://www.vam.ac.uk/",
    country:"英国",regionId:"world-826",place:"英国 · 伦敦",address:"Cromwell Road, South Kensington, London",
    coordinates:{lat:51.49667,lng:-0.17194,label:"Cromwell Road, South Kensington, London"},
    logo:base+"va.png",cover:base+"va.webp",coverAspect:1036/1000,
    coverMask:[[0,87],[0,40],[30,40],[30,32],[33,30],[33,21],[36,17],[37,10],[40,15],[44,15],[46,8],[48,17],[51,20],[51,42],[58,44],[58,55],[66,56],[66,64],[75,67],[77,51],[80,60],[82,68],[91,73],[91,87]],
    buildingName:"维多利亚与阿尔伯特博物馆 · Diliff · CC BY-SA 3.0",
    summary:"博物馆于 1852 年创办，初称制造品博物馆。1857 年迁往伦敦南肯辛顿，当时名为南肯辛顿博物馆。",
    summaryReference:cite("Victoria and Albert Museum","100 Facts about the V&A · 馆名沿革","https://www.vam.ac.uk/articles/100-facts-about-the-va"),
    sources:[
      cite("Victoria and Albert Museum","馆藏目录","https://collections.vam.ac.uk/"),
      cite("维多利亚与阿尔伯特博物馆","机构标志","https://upload.wikimedia.org/wikipedia/commons/d/d7/Victoria_and_Albert_Museum_Logo.svg"),
      cite("Diliff · CC BY-SA 3.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Victoria_%26_Albert_Museum_Entrance%2C_London%2C_UK_-_Diliff.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Victoria_and_Albert_Museum"),
      cite('V&A','Fez · T.111-1971','https://collections.vam.ac.uk/item/O364517/fez-unknown/')
    ]
  },
  {
    id:"hokkaido-museum",title:"北海道博物馆",institutionType:"博物馆",
    names:[{"lang":"ja","text":"北海道博物館"}],url:"https://www.hm.pref.hokkaido.lg.jp/",
    country:"日本",regionId:"world-392",place:"日本 · 札幌",address:"札幌市厚別区厚別町小野幌53-2",
    coordinates:{lat:43.053123,lng:141.496845,label:"札幌市厚別区厚別町小野幌53-2"},
    logo:base+"hm.png",cover:base+"hm.webp",coverAspect:960/720,
    coverMask:[[10,79],[12,56],[11,53],[55,53],[55,50],[62,50],[62,53],[82,53],[81,56],[84,79]],
    buildingName:"北海道博物馆 · 禁樹なずな · CC BY-SA 4.0",
    summary:"北海道开拓纪念馆与道立阿伊努民族文化研究中心合并后，北海道博物馆于 2015 年 4 月开馆。馆内研究人与自然环境的关系、阿伊努民族文化和移居者的生活。",
    summaryReference:cite("北海道博物館","北海道博物館について · 沿革与调查研究","https://www.hm.pref.hokkaido.lg.jp/about/index/"),
    sources:[
      cite("北海道博物館","馆方首页 · 资料与出版物","https://www.hm.pref.hokkaido.lg.jp/"),
      cite("北海道博物馆","机构标志","https://www.hm.pref.hokkaido.lg.jp/wp-content/uploads/2025/03/cropped-hm_favicon-192x192.png"),
      cite("禁樹なずな · CC BY-SA 4.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Hokkaido_Museum.JPG"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Hokkaido_Museum")
    ]
  },
  {
    id:"te-papa",title:"新西兰国家博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"Museum of New Zealand Te Papa Tongarewa"}],url:"https://www.tepapa.govt.nz/",
    country:"新西兰",regionId:"world-554",place:"新西兰 · 惠灵顿",address:"55 Cable Street, Wellington",
    coordinates:{lat:-41.2906,lng:174.7819,label:"55 Cable Street, Wellington"},
    logo:base+"tepapa.png",cover:base+"tepapa.webp",coverAspect:1100/550,
    coverMask:[[0,81],[5,68],[5,35],[25,33],[26,22],[30,24],[27,26],[26,33],[36,34],[42,39],[53,40],[59,32],[58,29],[63,23],[67,16],[73,9],[78,14],[77,17],[88,30],[97,47],[97,81]],
    buildingName:"新西兰国家博物馆 · Ulrich Lange · CC BY-SA 3.0",
    summary:"1998 年 2 月 14 日，蒂帕帕博物馆在惠灵顿海滨开馆。建馆时提出的双文化理念让毛利人与欧洲裔新西兰人的文化在同一座博物馆中并置。",
    summaryReference:cite("Museum of New Zealand Te Papa Tongarewa","Te Papa 二十周年纪念文 · 开篇与双文化办馆","https://www.tepapa.govt.nz/about/press-and-media/press-releases/2018-media-releases/te-papa-celebrates-20-years-our-place-on-14"),
    sources:[
      cite("Museum of New Zealand Te Papa Tongarewa","馆藏目录","https://collections.tepapa.govt.nz/"),
      cite("新西兰国家博物馆","机构标志","https://www.tepapa.govt.nz/logo.svg"),
      cite("Ulrich Lange · CC BY-SA 3.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Museum_of_New_Zealand_Te_Papa_Tongarewa_unsaturated.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Museum_of_New_Zealand_Te_Papa_Tongarewa")
    ]
  },
  {
    id:"auckland-war-memorial-museum",title:"奥克兰战争纪念博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"Auckland War Memorial Museum"}],url:"https://www.aucklandmuseum.com/",
    country:"新西兰",regionId:"world-554",place:"新西兰 · 奥克兰",address:"Auckland Domain, Parnell, Auckland",
    coordinates:{lat:-36.86028,lng:174.77778,label:"Auckland Domain, Parnell, Auckland"},
    logo:base+"auckland.png",cover:base+"auckland.webp",coverAspect:960/640,
    coverMask:[[16,85],[16,63],[25,63],[25,61],[35,61],[35,53],[66,53],[66,61],[86,61],[86,85]],
    buildingName:"奥克兰战争纪念博物馆 · Iswzo · CC BY-SA 4.0",
    summary:"奥克兰战争纪念博物馆自 1852 年起建设和保管馆藏。藏品分属自然科学、人类历史、文献遗产和军事史等领域。",
    summaryReference:cite("Auckland War Memorial Museum","About our Collection · 馆藏范围","https://www.aucklandmuseum.com/collections-research/collections-online/about-our-collection"),
    sources:[
      cite("Auckland War Memorial Museum","馆藏目录","https://www.aucklandmuseum.com/discover/collections/search"),
      cite("奥克兰战争纪念博物馆","机构标志","https://www.aucklandmuseum.com/favicon.svg"),
      cite("Iswzo · CC BY-SA 4.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Auckland_War_Memorial_Museum_Front_View_2023.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Auckland_War_Memorial_Museum")
    ]
  },
  {
    id:"library-of-congress",title:"美国国会图书馆",institutionType:"政府机构",
    names:[{"lang":"en","text":"Library of Congress"}],url:"https://www.loc.gov/",
    country:"美国",regionId:"world-840",place:"美国 · 华盛顿",address:"Thomas Jefferson Building, 10 First Street SE, Washington, DC",
    coordinates:{lat:38.8887,lng:-77.0046,label:"Thomas Jefferson Building, 10 First Street SE, Washington, DC"},
    logo:base+"loc.png",cover:base+"loc.webp",coverAspect:1024/577,
    coverMask:[[0,100],[0,0],[100,0],[100,100]],
    buildingName:"美国国会图书馆 · Carol M. Highsmith · 公有领域 · 杰斐逊楼西立面局部",
    summary:"美国国会图书馆于 1800 年在国会大厦内创立。1897 年建成的托马斯·杰斐逊楼是图书馆第一座独立馆舍。",
    summaryReference:cite("Library of Congress","General Information · 首段","https://www.loc.gov/about/general-information/"),
    sources:[
      cite("Library of Congress","馆藏目录","https://www.loc.gov/collections/"),
      cite("Library of Congress","How We Buy · 美国联邦立法部门所属机构","https://www.loc.gov/about/doing-business-with-the-library/how-we-buy/"),
      cite("Library of Congress","Peasant girls · LC-DIG-ppmsc-03954","https://www.loc.gov/pictures/item/2018678943/"),
      cite("美国国会图书馆","机构标志","https://www.loc.gov/static/images/favicons/open-graph-logo.png"),
      cite("Carol M. Highsmith · 公有领域 · 杰斐逊楼西立面局部",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Exterior_view._View_of_approaches_from_the_west_fa%C3%A7ade_of_the_Jefferson_Building._Library_of_Congress_Thomas_Jefferson_Building%2C_Washington%2C_D.C._%28LOC%29.jpg"),
      cite("Wikipedia","杰斐逊楼坐标","https://en.wikipedia.org/wiki/Thomas_Jefferson_Building")
    ]
  },
  {
    id:"china-national-silk-museum",title:"中国丝绸博物馆",institutionType:"博物馆",
    names:[{"lang":"en","text":"China National Silk Museum"}],url:"https://www.chinasilkmuseum.com/",
    country:"中国",regionId:"330000",place:"中国 · 浙江省杭州市",address:"杭州市西湖区玉皇山路73-1号",
    coordinates:{lat:30.225,lng:120.1472,label:"杭州市西湖区玉皇山路73-1号"},
    relatedResources:["moroccan-caftan-2026"],
    logo:base+"silk.png",cover:base+"silk.webp",coverAspect:1100/733,
    coverMask:[[0,72],[0,27],[3,26],[9,29],[10,34],[15,26],[31,33],[49,33],[58,34],[65,35],[77,32],[82,36],[87,36],[91,43],[96,42],[96,72]],
    buildingName:"中国丝绸博物馆 · Siyuwj · CC BY-SA 4.0",
    summary:"中国丝绸博物馆位于杭州玉皇山下，1992 年 2 月 26 日建成开放。馆内开展丝绸藏品征集、纺织品文物保护和蚕桑丝织技艺传承。",
    summaryReference:cite("China National Silk Museum","博物馆概况 · 首两段","https://chinasilkmuseum.com/bwggk/index_3.aspx"),
    sources:[
      cite("China National Silk Museum","天方织绣 · 展览公告","https://www.chinasilkmuseum.com/yz/info_18.aspx?itemid=31764"),
      cite("中国丝绸博物馆","馆标 · Seeklogo 存档","https://images.seeklogo.com/logo-png/35/1/china-national-silk-museum-logo-png_seeklogo-357336.png"),
      cite("Siyuwj · CC BY-SA 4.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:China_Silk_Museum%2C_2017-11-12_01.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/China_National_Silk_Museum"),
      cite('Seeklogo','China National Silk Museum','https://seeklogo.com/vector-logo/357336/china-national-silk-museum')
    ]
  },
  {
    id:"scottish-tartans-center",title:"苏格兰格纹博物馆与遗产中心",institutionType:"博物馆",
    names:[{"lang":"en","text":"The Scottish Tartans Museum and Heritage Center, Inc."}],url:"https://scottishtartansmuseum.org/",
    country:"美国",regionId:"world-840",place:"美国 · 北卡罗来纳州富兰克林",address:"86 E Main Street, Franklin, NC",
    coordinates:{lat:35.18222,lng:-83.37961,label:"86 E Main Street, Franklin, NC"},
    relatedResources:["scottish-tartans-museum"],
    logo:base+"tartan.png",cover:base+"tartan.webp",coverAspect:960/720,
    coverMask:[[14,79],[15,60],[13,60],[15,53],[17,22],[85,14],[87,53],[89,60],[88,60],[88,79]],
    buildingName:"苏格兰格纹博物馆与遗产中心 · Warren LeMay · CC0",
    summary:"苏格兰格纹协会创办了这座博物馆，向美国公众介绍苏格兰高地服饰传统。自 1994 年起，博物馆设在北卡罗来纳州富兰克林。",
    summaryReference:cite("The Scottish Tartans Museum and Heritage Center, Inc.","Home · 创办宗旨与馆址","https://scottishtartansmuseum.org/"),
    sources:[
      cite("The Scottish Tartans Museum and Heritage Center, Inc.","Contact Us · 地图定位","https://scottishtartansmuseum.org/contact/"),
      cite("苏格兰格纹博物馆与遗产中心","机构标志","https://scottishtartansmuseum.org/wp-content/uploads/2026/11/cropped-cropped-Scottish-Tartans-Museum-Logo-Recolor.png"),
      cite("Warren LeMay · CC0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Scottish_Tartans_Museum,_Franklin,_NC_(45931248044).jpg")
    ]
  },
  {
    id:"rekihaku",title:"日本国立历史民俗博物馆",institutionType:"博物馆",
    names:[{"lang":"ja","text":"国立歴史民俗博物館"}],url:"https://www.rekihaku.ac.jp/",
    country:"日本",regionId:"world-392",place:"日本 · 千叶县佐仓市",address:"千葉県佐倉市城内町117",
    coordinates:{lat:35.724497,lng:140.219081,label:"千葉県佐倉市城内町117"},
    relatedResources:["khirin"],
    logo:base+"reki.png",cover:base+"reki.webp",coverAspect:1100/580,
    coverMask:[[0,71],[0,56],[3,56],[3,61],[25,61],[29,56],[43,56],[50,49],[55,48],[60,52],[71,54],[77,55],[95,57],[95,70]],
    buildingName:"日本国立历史民俗博物馆 · Wiiii · CC BY-SA 3.0",
    summary:"国立历史民俗博物馆于 1981 年设立，坐落在佐仓城遗址内。博物馆结合历史学、考古学和民俗学研究，展示从史前到现代的日本历史和民俗文化。",
    summaryReference:cite("国立歴史民俗博物館","歴博とは · 设立目的与常设展","https://www.rekihaku.ac.jp/about/"),
    sources:[
      cite("国立歴史民俗博物館","馆藏目录","https://khirin.rekihaku.ac.jp/"),
      cite("日本国立历史民俗博物馆","机构标志","https://www.rekihaku.ac.jp/assets/images/common/logo.svg?v=dcb5d3bb99ed475e9bf212072ac04ac1"),
      cite("Wiiii · CC BY-SA 3.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:National_Museum_of_Japanese_History_2008.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/National_Museum_of_Japanese_History")
    ]
  },
  {
    id:"pera-museum",title:"佩拉博物馆",institutionType:"博物馆",
    names:[{"lang":"tr","text":"Pera Müzesi"}],url:"https://www.peramuseum.org/",
    country:"土耳其",regionId:"world-792",place:"土耳其 · 伊斯坦布尔",address:"Meşrutiyet Caddesi No. 65, Tepebaşı, Beyoğlu",
    coordinates:{lat:41.03181,lng:28.97519,label:"Meşrutiyet Caddesi No. 65, Tepebaşı, Beyoğlu"},
    logo:base+"pera.png",cover:base+"pera.webp",coverAspect:951/1000,
    coverMask:[[12,100],[12,24],[7,13],[85,15],[89,7],[89,100]],
    buildingName:"佩拉博物馆 · Free smyrnan · CC BY-SA 3.0",
    summary:"佩拉博物馆的三组常设收藏分别为东方主义绘画、安纳托利亚度量衡器具和屈塔希亚瓷砖与陶器。",
    summaryReference:cite("Pera Müzesi","About Pera Museum · 常设收藏","https://www.peramuseum.org/Content/about-pera-museum/58"),
    sources:[
      cite("Pera Müzesi","馆方首页 · Collections","https://www.peramuseum.org/"),
      cite("佩拉博物馆","机构标志","https://www.peramuseum.org/assetsv2/img/logos/PM-2023logo-en.svg"),
      cite("Free smyrnan · CC BY-SA 3.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Peramuzesi_nighttime.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Pera_Museum")
    ]
  },
  {
    id:"tokyo-kasei-museum",title:"东京家政大学博物馆",institutionType:"博物馆",
    names:[{"lang":"ja","text":"東京家政大学博物館"}],url:"https://tkuhp.tokyo-kasei.ac.jp/academics/museum/index.html",
    country:"日本",regionId:"world-392",place:"日本 · 东京板桥区",address:"東京都板橋区加賀1-18-1 · 140周年記念館",
    coordinates:{lat:35.755972,lng:139.7206,label:"東京都板橋区加賀1-18-1 · 140周年記念館（校区）"},
    logo:base+"kasei.png",cover:base+"kasei.webp",coverAspect:1100/660,
    coverMask:[[0,88],[0,36],[9,41],[12,38],[31,51],[34,12],[42,9],[52,6],[58,7],[65,16],[69,26],[71,61],[86,65],[92,71],[89,76],[82,76],[82,94]],
    buildingName:"东京家政大学博物馆 · 东京家政大学 · 创校140周年纪念馆 · 校方图，未标开放许可",
    summary:"馆藏数据库收录裁缝雏形、危地马拉民族服饰、台湾原住民族服饰、印度尼西亚哇扬、谷中织带及西洋服饰。",
    summaryReference:cite("東京家政大学博物館","収蔵品データベース · 主要收藏","https://www.tokyo-kasei.ac.jp/academics/museum/collection/database.html"),
    sources:[
      cite("東京家政大学博物館","板橋キャンパス · 140周年記念館","https://tkuhp.tokyo-kasei.ac.jp/campus_support/cumpus_guide/itabashi.html#140"),
      cite("东京家政大学博物馆","校方标志（大学馆）","https://tkuhp.tokyo-kasei.ac.jp/common/image/logo.png"),
      cite("东京家政大学 · 创校140周年纪念馆 · 校方图，未标开放许可",'馆舍实景 · 拼图按轮廓裁切',"https://tkuhp.tokyo-kasei.ac.jp/campus_support/itabashi_cumpus_140.jpg"),
      cite("Wikipedia","板桥校区坐标","https://ja.wikipedia.org/wiki/%E6%9D%B1%E4%BA%AC%E5%AE%B6%E6%94%BF%E5%A4%A7%E5%AD%A6")
    ]
  },
  {
    id:"shanxi-museum",title:"山西博物院",institutionType:"博物馆",
    names:[{"lang":"en","text":"Shanxi Museum"}],url:"https://www.shanximuseum.com/",
    country:"中国",regionId:"140000",place:"中国 · 山西省太原市",address:"太原市万柏林区滨河西路13号",
    coordinates:{lat:37.865,lng:112.5264,label:"太原市万柏林区滨河西路13号"},
    logo:base+"shanxi.png",cover:base+"shanxi.webp",coverAspect:1100/825,
    coverMask:[[3,34],[72,34],[62,60],[62,68],[16,68],[16,60]],
    buildingName:"山西博物院 · Roland Longbow · CC BY-SA 3.0",
    summary:"山西博物院于 2005 年正式开放。以「晋魂」为主题的展览经过三个月预展，馆方根据观众意见调整了陈列。",
    summaryReference:cite("文化和旅游部","文化和旅游部 · 山西博物院成立并正式向社会开放","https://www.mct.gov.cn/whzx/whyw/201111/t20111130_698088.htm"),
    sources:[
      cite("每日环球展览","「晋魂」基本陈列 · 地址","https://art.idai.ly/m/ime/4dung0f"),
      cite("山西博物院","院徽 · 《一场展览，讲述晋侯鸟尊的前世今生》","https://imagepphcloud.thepaper.cn/pph/image/232/949/53.jpg"),
      cite("Roland Longbow · CC BY-SA 3.0",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Shanxi_Museum_20110719.jpg"),
      cite("Wikipedia","馆址坐标","https://en.wikipedia.org/wiki/Shanxi_Museum"),
      cite('澎湃新闻','院徽出处','https://www.thepaper.cn/newsDetail_forward_21467301')
    ]
  },
  {
    id:"trc-leiden",title:"莱顿纺织研究中心",institutionType:"研究机构",
    names:[{"lang":"en","text":"Textile Research Centre Leiden"}],url:"https://trc-leiden.nl/trc/",
    country:"荷兰",regionId:"world-528",place:"荷兰 · 莱顿",address:"Boerhaavelaan 6, 2334 EN Leiden",
    coordinates:{lat:52.16920168,lng:4.48281034,label:"Boerhaavelaan 6, 2334 EN Leiden"},
    logo:base+"trc.png",cover:base+"trc.webp",coverAspect:500/667,
    coverMask:[[1,86],[6,11],[100,10],[100,86]],
    buildingName:"莱顿纺织研究中心 · Rudolphous · CC BY-SA 3.0 NL · Hogewoerd 164 旧址",
    summary:"莱顿纺织研究中心成立于 1991 年，是一家非营利基金会。中心设有纺织专题图书馆，并收藏纺织品、服装和相关实物。",
    summaryReference:cite("Textile Research Centre Leiden","TRC · 机构报告，第 3 页执行摘要","https://trc-leiden.nl/trc/images/stories/pdf/TRC_current_status_and_future_ambition.pdf#page=3"),
    sources:[
      cite("Open Monumentendagen Leiden","莱顿遗产开放日 · 2026 年 4 月迁入新址","https://www.omdleiden.nl/omd-monument/35-boerhaavelaan-6-stadsvilla/"),
      cite("A. M. LaVey","中心标志 · ARLIS/NY 2024 演示文稿第 2 页","https://arlisftc.wordpress.com/wp-content/uploads/2024/10/arlis_ny-2024.pdf#page=2"),
      cite("Rudolphous · CC BY-SA 3.0 NL · Hogewoerd 164 旧址",'馆舍实景 · 拼图按轮廓裁切',"https://commons.wikimedia.org/wiki/File:Leiden_-_Hogewoerd_164.JPG"),
      cite("OpenKaartData","新址坐标","https://openkaartdata.nl/adres/leiden/boerhaavelaan-6"),
      cite('Monumentenbezit','新馆建筑与实景','https://monumentenbezit.nl/monumenten/boerhaavelaan-6/')
    ]
  },
];
export const catalogMuseums=profiles.map(row=>({
  ...row,kind:'institutions',curated:true,summaryOrigin:'original-edited',
  summarySourceUrl:row.summaryReference.url,sources:[row.summaryReference,...row.sources],
  nodeRefs:[(row.regionId.startsWith('world-')?'#/region/':'#/atlas/region/')+row.regionId]
}));

const hosts=new Map(catalogMuseums.flatMap(org=>(org.relatedResources||[]).map(id=>[id,org.id])));
export function withCatalogHost(row){
  const host=hosts.get(row.id);
  return host&&!row.relatedResources?.includes(host)
    ? {...row,relatedResources:[...(row.relatedResources||[]),host]}:row;
}
