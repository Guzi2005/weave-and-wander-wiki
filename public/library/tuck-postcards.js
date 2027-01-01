import {tuckSite} from './tuck-site.js';

const url=tuckSite.url;
const england=['world-826','gb-eng'],us='world-840',india='world-356',egypt='world-818';
const kenya='world-404',uganda='world-800',southSudan='world-728';
const kikuyu='基库尤人';
const mail='有寄外说明',plain='无寄外说明';

// Each row identifies one TuckDB item. Keep all address scans attached to
// that item, including two postal layouts of the same Indian portrait.
const editions=[
  {
    key:'8668',path:'american-indians',title:'美国原住民骑像',seriesName:'American Indians',
    locations:[us],number:'Oilette 8668',illustrator:'G. de L.',pack:'6 张，另附封套正反面',
    facts:[['销售地','美国、英国'],['目录著录','1930 年']],
    references:[['族名对照','美国印第安事务局西南区','https://www.bia.gov/regional-offices/southwest/tribes-served']],
    context:['两张阿帕奇骑像','红衣骑手的图题印作 Jiccarilla Apache，另一张横幅印作 Muscalero Apache。今名分别写作 Jicarilla 和 Mescalero，检索时保留两种拼法。'],
    featured:['117462','117466','117464','117463'],wrapper:117462,
    rows:[
      [117462,'阿拉帕霍人','Arapahoe',['阿拉帕霍人'],['Arapaho']],
      [117463,'夏延人','Cheyenne',['夏延人'],['夏安人']],
      [117465,'希卡里亚阿帕奇人','Jiccarilla Apache',['希卡里亚阿帕奇人','阿帕奇人'],['Jicarilla Apache']],
      [117467,'梅斯卡莱罗阿帕奇人','Muscalero Apache',['梅斯卡莱罗阿帕奇人','阿帕奇人'],['Mescalero Apache']],
      [117464,'纳瓦霍人','Navajo',['纳瓦霍人'],['Diné']],
      [117466,'苏族','Sioux',['苏族']]
    ]
  },
  {
    key:'9051',path:'native-types-of-india',title:'印度人物肖像',seriesName:'Native Types of India',
    locations:[india],number:'Aquarette 9051',illustrator:'G. E. M.',pack:'6 张，图录附 10 幅地址面',
    facts:[['销售地','印度、英国'],['目录著录','1908/1909、1911/1912 年度'],['首见使用','1909-03-16']],
    context:['写信的位置','拉米、皮尔·巴克斯、兰吉特·辛格和祖胡伦各有两幅地址面。其中一版在左栏印有寄往国外时只可填写寄件人姓名和地址的提示，另一版留白。'],
    featured:['68176','68174','68173','68175'],
    variants:{68173:[plain,mail],68174:[mail,plain],68175:[plain,mail],68177:['有手书',mail]},
    rows:[
      [68178,'拉杰普特猎人戈文德·辛格','Govind Sing, Rajpoot Shikaree (Hunter)',['拉杰普特人'],['Rajput']],
      [68177,'裁缝皮尔·巴克斯','Peer Bux, Durzee (Tailor)'],
      [68173,'乡村妇女拉米','Ramee (Village Matron)'],
      [68174,'锡克教军官兰吉特·辛格','Risaldar Ranjeet Singh (Sikh Officer)',[],['锡克教徒']],
      [68176,'学者赛义德·穆巴里克·阿里','Saiyad Mobarik Ali, Moolvee (Learned Man)'],
      [68175,'舞者祖胡伦','Zuhoorun (Nautch-Girl)']
    ]
  },
  {
    key:'3479',path:'a-picturesque-egyptian-type',title:'埃及人物肖像',seriesName:'A Picturesque Egyptian Type',
    locations:[egypt],number:'Oilette 3479',illustrator:'V. Vassilion（按片背印名）',pack:'6 张',
    facts:[['销售地','埃及、英国'],['目录著录','1930 年']],
    context:['画家署名','片背左缘印有 V. Vassilion。TuckDB 的套系说明引用唐·理查兹的研究，推测画家为 V. Vassiliou。'],
    featured:['91983','91982','91984','91981'],
    rows:[
      [91982,'街头唱赞歌的人','A Singer of Sacred Hymns in the Street'],
      [91984,'贝都因人','Bedouin',['贝都因人']],
      [91985,'沙漠中的贝都因人','Bedouin of the Desert',['贝都因人']],
      [91981,'身着外出服的埃及女子','Egyptian Lady in Outdoor Costume'],
      [91980,'农家姑娘','Peasant Girl'],
      [91983,'马车前的开道者','Sais – A Runner in Front of Carriages']
    ]
  },
  {
    key:'2925',path:'balkan-folk-types-2925',title:'巴尔干民俗人物',seriesName:'Balkan Folk Types',
    locations:['area-039'],subjectPlaces:['world-070','world-499','world-191'],number:'Gravure 2925',
    pack:'6 张，另附封套正反面',facts:[['首见使用','1914-11-27'],['目录著录','1930 年']],
    context:['市集上的服饰','达尔马提亚市集一片的背文提到男子披着深红色斗篷，束着多色腰带。采蒂涅一片则写到男女都穿白色长羊毛外衣，圆帽上绣有国王姓名的首字母。'],
    featured:['88378','88377','88376','88374'],wrapper:88374,
    rows:[
      [88374,'波斯尼亚农民','Bosnian Peasants',[],[],['world-070']],
      [88376,'桑扎克的库尔德人','A Kurd from the Sandjak',['库尔德人']],
      [88377,'古斯莱琴演奏者','A Guzla Player',[],['Gusle']],
      [88379,'星期日礼拜后','Sunday Scene after Church'],
      [88375,'达尔马提亚的市集','A Market Place in Dalmatia',[],[],['world-191']],
      [88378,'采蒂涅市集上的黑山人','Montenegrins in Cettinge Market',['黑山人'],['Cetinje'],['world-499']]
    ]
  },
  {
    key:'east-africa',path:'kenya-uganda-southern-sudan-unnumbered',title:'东非各族与日常生活',
    seriesName:'Kenya, Uganda & Southern Sudan',locations:['area-002'],subjectPlaces:[kenya,uganda,southSudan],
    pack:'图录合编 21 张，无系列号。原发售分组未定',columns:4,
    facts:[['销售地','英国、英属东非'],['首见使用','1945-10-02']],
    context:['同题的三张市集照片','三幅地址面都题作 Kikuyu Market。第一幅介绍衣着，第二幅记下赶集的时间，第三幅列举当地人带来的鼻烟、马铃薯和珠环。编号依 TuckDB，三幅各有对应的背文。'],
    featured:['48064','141199','118581','47867'],variants:{48059:['实寄面','广告面']},
    groups:{47867:'人物与衣饰',48060:'舞蹈与集市',48056:'聚落与交通'},
    rows:[
      [47867,'基库尤女子','Kikuyu Belle',[kikuyu],[],[kenya]],
      [48064,'基库尤妇女','Kikuyu Women',[kikuyu],[],[kenya]],
      [140980,'马赛战士','Masai Moran (Warriors), Kenya Colony',['马赛人'],['Maasai'],[kenya]],
      [48063,'布索加的年轻女子','A Young Busoga Woman',[],['Busoga'],[uganda]],
      [118581,'卡维龙多长者','An Old Kavirondo'],
      [118582,'卡维龙多女子','Kavirondo Woman'],
      [48055,'西尼罗地区各族妇女','Ladies of the West Nile Tribes',[],[],[uganda]],
      [48060,'阿乔利人的舞蹈','A Native Dance – Acholi Tribe, Uganda',['阿乔利人'],[],[uganda]],
      [141199,'基库尤人的舞蹈','A Native Dance – Kikuyu Tribe',[kikuyu],[],[kenya]],
      [140981,'基库尤市集　衣着','Kikuyu Market',[kikuyu],[],[kenya]],
      [48065,'基库尤市集　赶集时间','Kikuyu Market',[kikuyu],[],[kenya]],
      [137971,'基库尤市集　货物','Kikuyu Market',[kikuyu],[],[kenya]],
      [48056,'特索人的公共粮仓','A Communal Granary, Teso Tribe, Uganda',['特索人'],['Iteso'],[uganda]],
      [136600,'拉图卡人的露天法庭','A Native Court of Justice, Latuka Tribe, Southern Sudan',['拉图卡人'],['Lotuko'],[southSudan]],
      [47865,'基库尤的运输','Kikuyu Transport',[],[],[kenya]],
      [48057,'基特古姆汽车旅行营地','Motor Tours Camp, Kitgum, Northern Uganda',[],[],[uganda]],
      [48061,'乌干达的道路','A Typical Uganda Road',[],[],[uganda]],
      [47866,'清理林间道路','Clearing a Forest Road',[],[],[kenya]],
      [48058,'深水河上的浮桥','Deep River Pontoon'],
      [48059,'火山口湖','Crater Lake'],
      [48062,'森林与猴群','Forest Scenery and Monkeys']
    ]
  },
  {
    key:'9310',path:'native-life-in-india-series-iii',title:'英属印度西北边地',
    seriesName:'Native Life in India, Series III',locations:['area-034'],subjectPlaces:['world-586'],
    number:'Oilette 9310',pack:'6 张，另附封套正面',wrapper:69469,
    facts:[['销售地','印度、英国'],['目录著录','1908/1909、1911/1912、1913/1914 年度']],
    context:['片背的族名与军团名','两幅阿夫里迪人肖像的背文都使用 Pathan 一词。开伯尔步枪团一片只说士兵来自多个边地部族，没有逐一写明族属。'],
    references:[['族名对照','Encyclopaedia Iranica, AFRĪDĪ','https://www.iranicaonline.org/articles/afridi-or-apridi-singular-ay-designation-of-a-major-patun-tribe-in-northwest-pakistan-with-a-few-members-in-afghan/']],
    featured:['69469','69474','69471','69472'],
    rows:[
      [69473,'瓦济尔人群像','Group of Waziris',['瓦济尔人','普什图人'],['Wazir']],
      [69474,'开伯尔步枪团士兵','Sepoys, Khyber Rifles'],
      [69471,'阿夫里迪男子','An Afridi',['阿夫里迪人','普什图人'],['Pathan','Pashtun']],
      [69469,'巴兰德凯尔人群像','Group of Baland Khels',['巴兰德凯尔人']],
      [69472,'阿夫里迪女孩','An Afridi Girl',['阿夫里迪人','普什图人'],['Pathan','Pashtun']],
      [69470,'西北边地的村街','A Native Village Street, N.W. Frontier, India']
    ]
  },
  {
    key:'4103',path:'russian-tribesmen',title:'俄帝国时期各族骑马像',seriesName:'Russian Tribesmen',
    locations:['world-643'],number:'Continental 4103',illustrator:'F. Kuczera',pack:'6 张',
    makers:[['印制',[],'普鲁士（珂罗版）']],
    facts:[['销售地','俄国、英国'],['首见使用','1903-07-20']],
    context:['片上的旧称','六幅骑马像都在画面上缘题写族名。第 94014 号题作 Kirghige，片上未注明人物来自何地，保留原拼法，族属待考。'],
    contextItems:[94014],featured:['94015','94019','94017','94018'],
    rows:[
      [94015,'巴什基尔人','Bashkir',['巴什基尔人']],
      [94019,'卡尔梅克人','Kalmuck',['卡尔梅克人'],['Kalmyk']],
      [94014,'骑手与猎鸟','Kirghige'],
      [94017,'蒙古人','Mongol',['蒙古族']],
      [94018,'切尔克斯人','Tscherkesse',['切尔克斯人'],['Circassian']],
      [94016,'乌兹别克人','Usbek',['乌兹别克人'],['Uzbek']]
    ]
  },
  {
    key:'2171',path:'indian-chiefs-2171',title:'美国原住民领袖肖像',seriesName:'Indian Chiefs',
    locations:[us],number:'Oilette 2171',pack:'两包各 6 张，另附第二包封套的 3 幅扫描',
    facts:[['销售地','美国、英国'],['首见使用','1907-04-12'],['选图','每一图号取第 1、2 幅为一对'],['人名','中文名据图录英文题名直译']],
    makers:[['印制',england,'部分版本未印产地']],
    context:['羽饰与珠绣','“空角”像的背文提醒读者，单凭羽冠无法辨别佩戴者的族属。“陌生马”像的背文则请读者留意他手中的烟斗袋和袋上的珠绣。'],
    contextItems:[108679,108687],
    featured:['108679','108681','108687','108678'],wrapper:108678,
    groups:{108679:'第一包',108678:'第二包'},
    rows:[
      [108679,'空角','Chief “Hollow Horn”'],
      [108681,'冲锋熊','Chief “Charging Bear”'],
      [108682,'鹰迹','Chief “Eagle Track”'],
      [108683,'射鹰','Chief “Shooting Hawk”'],
      [108684,'红鸮','Chief “Red Owl”'],
      [108686,'黄雷','Chief “Yellow Thunder”',['苏族'],['Sioux']],
      [108678,'黑鸡','Chief “Black Chicken”',['苏族'],['Sioux']],
      [108680,'铁鸮','Chief “Iron Owl”',['苏族'],['Sioux']],
      [108685,'黑雷','Chief “Black Thunder”'],
      [108687,'陌生马','Chief “Stranger Horse”',['苏族'],['Sioux']],
      [108688,'白天鹅','Chief “White Swan”',['扬克顿苏人','苏族'],['Yankton','Sioux']],
      [108689,'不惧波尼人','Chief “Not Afraid of Pawnee”',['苏族'],['Sioux']]
    ]
  },
  {
    key:'8973',path:'historic-india-types-of-india-series-iii',title:'印度人物与日常生活',seriesName:'Historic India, Types of India, Series III',
    locations:[india],number:'Oilette 8973',pack:'原套 6 张，收录有双面扫描的 5 张',
    facts:[['销售地','印度、英国'],['首见使用','1921-11-17'],['目录著录','1930 年']],
    references:[['缺图','第 61 团先遣队（仅有图录）',url+'items/78370-some-galiant-pioneers-61st-regiment']],
    context:['披肩与长袖上衣','《两位托达女子》的片背把两人裹着的披肩比作毯子。《与友人交谈》的背文则逐件介绍白色内衣、称作 anga 的长袖上衣、帽子和便于入室时脱下的轻鞋。'],
    contextItems:[78371,78366],featured:['78369','78367','78366','78371'],
    rows:[
      [78371,'两位托达女子','A Pair of Toda Beauties',['托达人'],['Toda']],
      [78366,'与友人交谈','A Chat with a Friend'],
      [78367,'沿途乞讨的女子','Able and Unable. A Beggar Going Her Rounds'],
      [78369,'迈索尔邦播种','Sowing the Raji, Mysore State'],
      [78368,'一家人给婴儿洗澡','The Household Washes the Baby']
    ]
  }
];

// Item paths and original scan dimensions from the TuckDB detail pages.
const scans={
  94015:['bashkir','1063/1677'],
  94019:['kalmuck','1056/1610'],
  94014:['kirghige','1060/1677'],
  94017:['mongol','1058/1678'],
  94018:['tscherkesse','1028/1612'],
  94016:['usbek','1060/1690'],
  108678:['chief-black-chicken','1023/1635'],
  108685:['chief-black-thunder','1031/1632'],
  108681:['chief-charging-bear','1016/1637'],
  108682:['chief-eagle-track','1031/1635'],
  108679:['chief-hollow-horn','1033/1644'],
  108680:['chief-iron-owl','1023/1631'],
  108689:['chief-not-afraid-of-pawnee','1021/1630'],
  108684:['chief-red-owl','1020/1632'],
  108683:['chief-shooting-hawk','1025/1636'],
  108687:['chief-stranger-horse','1037/1645'],
  108688:['chief-white-swan','1033/1635'],
  108686:['chief-yellow-thunder','1030/1648'],
  78367:['able-and-unable-a-beggar-going-her-rounds','1034/1650'],
  78366:['a-chat-with-a-friend','1043/1625'],
  78371:['a-pair-of-toda-beauties','1031/1636'],
  78369:['sowing-the-raji-mysore-state','1632/1030'],
  78368:['the-household-washes-the-baby','1647/1037'],
  69469:['group-of-baland-khels','1641/1039'],
  69470:['a-native-village-street-n-w-frontier-india','1644/1042'],
  69471:['an-afridi','1046/1650'],
  69472:['an-afridi-girl','1041/1646'],
  69473:['group-of-waziris','1045/1640'],
  69474:['sepoys-khyber-rifles','1045/1649'],
  117462:['arapahoe','1643/1052'],
  117463:['cheyenne','1060/1656'],
  117465:['jiccarilla-apache','1045/1622'],
  117467:['muscalero-apache','1630/1040'],
  117464:['navajo','1051/1623'],
  117466:['sioux','1047/1627'],
  68178:['govind-sing-rajpoot-shikaree-hunter','1029/1646'],
  68177:['peer-bux-durzee-tailor','1026/1651'],
  68173:['ramee-village-matron','1037/1653'],
  68174:['risaldar-ranjeet-singh-sikh-officer','1034/1638'],
  68176:['saiyad-mobarik-ali-moolvee-learned-man','1037/1643'],
  68175:['zuhoorun-nautch-girl','1038/1655'],
  91982:['a-singer-of-sacred-hymns-in-the-street','1056/1647'],
  91984:['bedouin','1045/1655'],
  91985:['bedouin-of-the-desert','1043/1658'],
  91981:['egyptian-lady-in-outdoor-costume','1056/1660'],
  91980:['peasant-girl','1033/1648'],
  91983:['sais-a-runner-in-front-of-carriages','1053/1655'],
  88377:['a-guzla-player','1042/1656'],
  88376:['a-kurd-from-sandjak','1036/1638'],
  88375:['a-market-place-in-dalmatia','1655/1046'],
  88374:['bosnian-peasants','1060/1664'],
  88378:['montenegrins-in-cettinge-market','1629/1071'],
  88379:['sunday-scene-after-church','1039/1645'],
  48056:['a-communal-granary-teso-tribe','1647/1037'],
  136600:['a-native-court-of-justice-latuka-tribe-southern-sudan','1645/1048'],
  48060:['a-native-dance-acholi-tribe','1645/1033'],
  141199:['a-native-dance-kikuyu-tribe','1281/819'],
  118581:['an-old-kavirondo','1036/1666'],
  48061:['a-typical-uganda-road','1647/1053'],
  48063:['a-young-busoga-woman','1633/1036'],
  47866:['clearing-a-forest-road','1660/1034'],
  48059:['crater-lake','1636/1035'],
  48058:['deep-river-pontoon','1648/1035'],
  48062:['forest-scenery-and-monkeys','1030/1636'],
  118582:['kavirondo-woman','1036/1659'],
  47867:['kikuyu-belle','1032/1650'],
  140981:['kikuyu-market','1633/1032'],
  48065:['kikuyu-market-on-back-market-day','1639/1035'],
  137971:['kikuyu-market-on-back-natives-from-near-by','1640/1034'],
  47865:['kikuyu-transport','1644/1037'],
  48064:['kikuyu-women','1649/1036'],
  48055:['ladies-of-the-west-nile-tribes','1630/1033'],
  140980:['masai-moran-warriors-kenya-colony','1628/1048'],
  48057:['motor-tours-camp-kitgum-northern-uganda','1635/1036']
};

export const tuckAlbums=editions.map(({key,path,rows,wrapper,variants,groups,featured,contextItems,...info})=>{
  const source=url+'sets/'+path,plates=[];
  let group;
  const scansByFace=rows.map(([num,title,english,people=[],aliases=[],depicted=info.locations])=>{
    const id=String(num),[slug,ratio]=scans[num];
    const originalUrl=url+'items/'+id+'-'+slug;
    const backIds=(variants?.[num]||['地址面']).map((label,i)=>{
      const back='back-'+id+(i?'-'+(i+1):'');
      plates.push([back,label,{pairedWith:id,originalUrl,people,depicted}]);
      return back;
    });
    if(groups?.[num])group=groups[num];
    return {id,title,group,ratio,sourceId:id,originalUrl,people,depicted,backIds,inscriptions:[english],aliases:[id,...aliases,...people]};
  });
  if(wrapper){
    const originalUrl=scansByFace.find(p=>p.id===String(wrapper)).originalUrl;
    plates.push(['wrapper','封套正面',{originalUrl,sourceId:wrapper}]);
    if(key==='2171')plates.push(['imprint-band','封套背面（附纸带）',{originalUrl,sourceId:wrapper}]);
    if(key!=='9310')plates.push(['imprint','封套背面',{originalUrl,sourceId:wrapper}]);
  }
  return {id:'postcard-tuck-'+key,category:'postcards',postcardSeries:true,columns:3,
    source,site:tuckSite,credit:tuckSite.title,publisher:'Raphael Tuck & Sons',publisherPlaces:[...england,'city-gb-london'],
    makers:[['印制',england,'']],featured,scansByFace,plates,
    contextSources:contextItems?.map(id=>scansByFace.find(p=>p.id===String(id))),
    ...info,references:[...(info.references||[]),['使用说明','TuckDB 图片与数据',url+'faq']]};
});
