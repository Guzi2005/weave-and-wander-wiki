// Each label denotes the locality named in the entry or register. The link and
// highlighted polygon can be broader, e.g. Aomori prefecture for Aomori city.
const places={
  laba:['330100','浙江省 · 杭州市',null,'名录所举地区'],
  zhongyuan:['450329','广西 · 桂林市资源县',null,'河灯节流传地'],
  nebuta:['JP-02','青森县 · 青森市'],hakata:['JP-40','福冈县 · 博多'],sawara:['JP-12','千叶县 · 佐原'],
  chichibu:['JP-11','埼玉县 · 秩父'],dainichido:['JP-05','秋田县 · 鹿角市八幡平'],
  'takayama-spring':['JP-21','岐阜县 · 高山市'],'takayama-autumn':['JP-21','岐阜县 · 高山市'],
  mibu:['JP-34','广岛县 · 北广岛町'],'gion-saki':['JP-26','京都府 · 京都市','26100'],
  'gion-ato':['JP-26','京都府 · 京都市','26100'],hayachine:['JP-03','岩手县 · 花卷市'],
  oga:['JP-05','秋田县 · 男鹿市'],'nachi-fire':['JP-30','和歌山县 · 熊野那智大社'],
  'sisters-meal':['522630','贵州省 · 台江县'],'hezhang-torch':['520527','贵州省 · 赫章县'],
  'miao-fourth':['433101','湖南省 · 吉首市',null,'申报地'],panwang:['440200','广东省 · 韶关市',null,'申报地'],
  'qiang-year':['513223','四川省 · 茂县'],'zhuang-sanyuesan':['450110','广西 · 南宁市武鸣区'],
  nadun:['630222','青海省 · 民和县三川地区'],
  'pasto-carnival':['CO-NAR','纳里尼奥省 · 帕斯托'],'san-pacho':['CO-CHO','乔科省 · 基布多'],
  popayan:['CO-CAU','考卡省 · 波帕扬'],barranquilla:['CO-ATL','大西洋省 · 巴兰基亚'],
  cuadrillas:['CO-MET','梅塔省 · 圣马丁'],surova:['BG-14','佩尔尼克地区'],
  'binche-carnival':['BE-WHT','埃诺省 · 班什'],bruges:['BE-VWV','西弗兰德省 · 布鲁日'],
  'basel-carnival':['CH-BS','巴塞尔城市州 · 巴塞尔'],'old-silvester':['CH-AR','外阿彭策尔州'],
  chalandamarz:['CH-GR','格劳宾登州'],mendrisio:['CH-TI','提契诺州 · 门德里西奥'],
  'valencia-fallas':['ES-V','瓦伦西亚省 · 瓦伦西亚'],algemesi:['ES-V','瓦伦西亚省 · 阿尔赫梅西'],
  'wine-horses':['ES-MU','穆尔西亚 · 卡拉瓦卡德拉克鲁斯'],logrono:['ES-LO','拉里奥哈 · 洛格罗尼奥'],
  'pahela-baishakh':['BD-C','达卡',null,'游行地点'],'gangneung-danoje':['KR-42','江原道 · 江陵'],
  'rotterdam-carnival':['NL-ZH','南荷兰省 · 鹿特丹'],vollenhove:['NL-OV','上艾瑟尔省 · 福伦霍弗'],
  zundert:['NL-NB','北布拉班特省 · 津德尔特'],'sint-maarten':['NL-UT','乌得勒支省 · 乌得勒支'],
  chutillos:['BO-P','波托西省 · 波托西'],alasita:['BO-L','拉巴斯省 · 拉巴斯'],
  gloeckler:['AT-4','上奥地利州 · 埃本塞'],fetzenzug:['AT-4','上奥地利州 · 埃本塞'],
  gauder:['AT-7','蒂罗尔州 · 齐勒河谷采尔'],rabinal:['GT-BV','下维拉帕斯省 · 拉比纳尔'],
  barriletes:['GT-SA','萨卡特佩克斯省 · 圣地亚哥萨卡特佩克斯、孙潘戈'],
  granville:['FR-NOR','诺曼底 · 格朗维尔'],podence:['PT-04','布拉干萨区 · 波登塞'],
  luegde:['DE-NW','北莱茵－威斯特法伦州 · 吕格德'],spycimierz:['PL-10','罗兹省 · 斯皮齐梅日'],
  lajkonik:['PL-12','小波兰省 · 克拉科夫'],szopka:['PL-12','小波兰省 · 克拉科夫'],
  'inti-raymi':['PE-CUS','库斯科大区 · 库斯科'],paucartambo:['PE-CUS','库斯科大区 · 保卡坦博'],
  huaconada:['PE-JUN','胡宁大区 · 米托'],cirio:['BR-PA','帕拉州 · 贝伦'],
  mardijooksmine:['EE-51','耶尔瓦县 · 耶尔瓦马迪塞'],oaxaca:['MX-OAX','瓦哈卡州 · 瓦哈卡城'],
  parachicos:['MX-CHP','恰帕斯州 · 恰帕德科尔索'],zapopan:['MX-JAL','哈利斯科州 · 萨波潘'],
  paixtles:['MX-JAL','哈利斯科州'],lastovo:['HR-19','杜布罗夫尼克－内雷特瓦县 · 拉斯托沃'],
  blaise:['HR-19','杜布罗夫尼克'],gorjani:['HR-14','奥西耶克－巴拉尼亚县 · 戈尔亚尼'],
  hvar:['HR-17','斯普利特－达尔马提亚县 · 赫瓦尔岛'],'sinjska-alka':['HR-17','斯普利特－达尔马提亚县 · 锡尼'],
  'watt-town':['JM-06','圣安娜区 · 瓦特镇'],laufarija:['SI-014','采尔克诺'],
  'kerry-biddy':['IE-KY','凯里郡中部'],busojaras:['HU-BA','巴兰尼亚州 · 莫哈奇'],
  ponagar:['VN-34','庆和省 · 芽庄'],vlcnov:['CZ-ZL','兹林州 · 弗尔奇诺夫'],
  'nino-viajero':['EC-A','阿苏艾省 · 昆卡'],
  kurtuvenai:['LT-6','希奥利艾县 · 库尔图韦奈'],verba:['LT-10','维尔纽斯地区']
};
const shared={
  'march-thread':[['100','保加利亚'],['807','北马其顿'],['498','摩尔多瓦'],['642','罗马尼亚']],
  'corpus-christi':[['862','委内瑞拉'],['591','巴拿马']],
  'pyrenees-fire':[['724','西班牙'],['250','法国'],['020','安道尔']],
  hidrellez:[['792','土耳其'],['807','北马其顿']],colindat:[['642','罗马尼亚'],['498','摩尔多瓦']]
};
// These sources document different kinds of places. Keep the event year separate
// from the calendar year, and retain the place name below the map's resolution.
const documented={
  seollal:[
    ['韩服拜年教学地点（2020）','韩国国立民俗博物馆，景福宫段','https://www.nfm.go.kr/user/bbs/home/7/96/bbsDataView/21157.do?bbsDataCategory=&column=&page=9&search=&searchEDate=&searchSDate=',
      [['KR-11','首尔 · 景福宫제수합']]]
  ],
  yeondeunghoe:[
    ['燃灯游行路线','首尔市，2021-05-20 导言','https://mediahub.seoul.go.kr/archives/2001669',
      [['KR-11','首尔 · 东国大学至曹溪寺']]]
  ],
  ganggangsullae:[
    ['传承地','首尔市 · 首尔民谣博物馆，「추석 〈강강술래〉」曲目解说','https://museum.seoul.go.kr/sekm/front/curation/clt/listView.do?cc_id=112&cm_id=4&locale=KO&menu=4',
      [['KR-46','全罗南道 · 珍岛郡、海南郡']]]
  ],
  virpominen:[
    ['名录所载地域','芬兰活态遗产名录，Location、传承团体与 1970 年代图注','https://wiki.aineetonkulttuuriperinto.fi/wiki/The_Orthodox_and_Karelian_tradition_of_virpominen',
      [['FI-13','北卡累利阿区（约恩苏的校园活动、伊洛曼齐 Hattuvaara 村 1970 年代的记录）'],['FI-02','南卡累利阿区']]]
  ],
  eimaischen:[
    ['陶市地点','魏斯万帕赫市镇，新居民手册第 51 页','https://www.weiswampach.lu/media/nf4i3lpn/brochure-pour-nouvels-arrivants-fr-2025.pdf#page=51',
      [['LU-LU','卢森堡市老城鱼市'],['LU-CA','凯伦市镇诺斯佩尔特村（Nospelt）']]]
  ],
  echternach:[
    ['游行地点','卢森堡政府，跳步游行路线','https://luxembourg.public.lu/en/society-and-culture/festivals-and-traditions/echternach-hopping-procession.html',
      [['LU-EC','埃希特纳赫市 · 原修道院庭院、市区街道与宗座圣殿']]]
  ],
  chingay:[
    ['主巡游场地（2010 年起）','妆艺大游行官网，2010 年条','https://www.chingay.gov.sg/about-us/the-chingay-timeline/',
      [['SG-01','滨海湾 F1 维修站大楼']]],
    ['社区巡游（2026）','妆艺大游行官方节目册，第 14 页','https://isomer-user-content.by.gov.sg/100/9411ba6d-e7b6-4947-9ad3-5fbf28f33722/Chingay%20Parade%202026%20-%20Wish%20Programme%20Booklet%20%281%29.pdf#page=14',
      [['SG-04','樟宜四美民众俱乐部'],['SG-05','武吉巴督东 5 道'],['SG-03','兀兰民众俱乐部'],['SG-02','榜鹅数码园区']]]
  ],
  songkran:[
    ['活动地点举例（2026）','泰国政府门户，国家旅游局宋干节分区活动表','https://www.thailand.go.th/public/issue-focus-detail/67-major-events-to-celebrate-songkran-in-thailand-2026',
      [
        ['TH-10','曼谷 · 是隆路'],['TH-73','佛统府 · Salaya'],['TH-75','沙没颂堪府 · Urbana House 酒店前广场'],
        ['TH-71','北碧府 · Rattanakanchan 岛'],['TH-14','大城府 · 柴瓦塔那兰寺'],
        ['TH-63','达府 · 湄索'],['TH-64','素可泰府 · 西萨查那莱'],['TH-55','难府 · Wat Suan Tan'],
        ['TH-56','帕尧府 · Pho Khun Ngam Mueang 纪念碑'],['TH-50','清迈府 · 契迪龙寺'],
        ['TH-51','南奔府 · Rod Kaew 路'],['TH-53','程逸府 · Longlin 路'],['TH-66','披集府 · Pho Prathap Chang 县'],
        ['TH-20','春武里府 · 芭提雅海滩'],['TH-21','罗勇府 · Durian 路'],['TH-23','达叻府 · 象岛'],
        ['TH-27','沙缴府 · Khao Lam 路'],['TH-11','沙没巴干府 · 帕巴登县'],
        ['TH-41','乌隆府 · 班清'],['TH-37','安纳乍伦府 · Phana'],['TH-40','孔敬府 · Wat Chai Si'],
        ['TH-48','那空拍侬府 · Phanom Naka 公园'],['TH-34','乌汶府 · Kaeng Saphue'],
        ['TH-30','那空叻差是玛府 · Sikhio 县'],['TH-32','素林府 · Chaloem Phra Kiat 公园'],
        ['TH-47','沙功那空府 · Phanna Nikhom 县'],['TH-86','春蓬府 · Saphli 海滩'],
        ['TH-85','拉廊府 · Kra Buri 县'],['TH-80','那空是贪玛叻府 · 府行政组织体育场'],
        ['TH-84','素叻府 · 苏梅岛'],['TH-83','普吉府 · 芭东海滩']
      ]]
  ]
};
export function calendarPlaces(entry){
  const key=entry.id.replace(/^festival-/,'');
  if(shared[key])return shared[key].map(([code,label])=>({href:'#/region/world-'+code,label,role:'关联国家'}));
  const [area,label,city,role='节庆地域']=places[key]||[];
  const country='#/region/'+entry.regionId;
  if(documented[key])return documented[key].flatMap(([role,author,url,sites])=>
    sites.map(([locator,label])=>({locator,label,role,author,url,href:country+'/adm1/'+locator.toLowerCase()})));
  if(!area)return entry.regionId?[{href:country,label:key==='nowruz'?'伊朗（多国之一）':entry.country,locator:entry.regionId,role:'关联国家'}]:[];
  const href=area.startsWith('JP-')?country+'-'+(city||area.slice(3)):
    /^\d+$/.test(area)?'#/region/'+area:
    country+'/adm1/'+(area.startsWith('LT-')?area.slice(3):area.toLowerCase());
  return [{href,label,role,locator:area}];
}
