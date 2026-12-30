import {limisImages} from './limis-images.js';
import {skyIndex,harvestIds} from './limis-gallery-data.js';

const folder='/assets/research/limis/',accessed='2026-12-31';
const base={country:'立陶宛',regionId:'world-440',nodeRefs:['#/region/world-440'],curated:true,summaryOrigin:'original-edited',summaryLanguage:'lt'};
const source=(author,title,url,section,language='lt')=>({author,title,url,section,language,accessed});
const link=row=>({href:row.href,label:[row.accession,row.title].filter(Boolean).join(' · '),category:row.type,cover:row.cover});

function exhibition(id,path,title,original,curator,period,subject,quote,summary,units){
  const pages=limisImages.filter(r=>r.show===id);
  const cover=pages[id==='limis-spindles'?13:id==='limis-buracas'?1:0];
  const url='https://www.limis.lt/v-exhibition/exhibitions/'+(id==='limis-spindles'?'linear/':'slides/')+path;
  const ref=section=>source(curator,original,url,section);
  const sections=units.map(([key,heading,text,location],i)=>({
    key,title:heading,text,reference:ref(location),origin:'original-edited',
    ...(i===units.length-1?{plates:pages.map(r=>({...link(r),accession:r.accession,title:r.title,page:r.page,source:r.views[0].source})),
      ...(id==='limis-sky'?{objects:skyIndex,museum:805272}:id==='limis-harvest'?{
        objects:harvestIds.map((v,j)=>[v,'收割节现场 · '+(j+1),pages[0].record.title]),museum:805307}:{})}:{})
  }));
  return {...base,id,kind:'exhibitions',online:true,posterCover:true,title,names:[{lang:'lt',text:original}],
    ...(cover.cover.startsWith('/')?{cover:cover.cover}:{previewCover:cover.cover}),url,place:'立陶宛',host:cover.museumName,curator,period,subject,
    summary,summaryQuote:quote,summarySourceUrl:url,summaryReference:ref('展览导言'),summaryHeading:'展览导读',sections,
    relatedResources:[cover.institution,'limis'],
    sources:[ref('导言与展签'),source(cover.record.authors?.[0]?.title||cover.record.museum.title,cover.record.title,cover.views[0].source,
      '封面 · '+cover.accession+' · '+(cover.views[0].obj.licence.abbreviation||'馆方在线预览'))]};
}
export const galleryShows=[
  exhibition('limis-sky','805272/60309','奥克施泰蒂亚纹样中的天象','Dangaus ženklai aukštaičių raštuose',
    'Virginija Bareikienė、Jūratė Zamuškienė','2023 年奥克施泰蒂亚年','织物 · 嫁妆 · 天体纹样',
    'Tradicinė gyvensena Lietuvos kaime klostėsi pagal gamtos diktuojamą ritmą.',
    '立陶宛乡村生活随自然节律而展开。馆方为纪念奥克施泰蒂亚之名见于 1323 年的条约满七百年，从馆藏中选出十件日用品，介绍人们如何借天象辨别时日、安排农事和出行，以及这些经验与装饰纹样的联系。',[
      ['chest','嫁妆箱上的树与鸟','展览把 1887 年嫁妆箱上的树解释为联系天、地与地下世界的生命树，树梢上的一对鸟则往来于天与地之间。展览也把成对的鸟与婚姻中的结合联系起来。','导言中以 Parodoje kraitinė skrynia 开头的段落及第 2 图'],
      ['stars','床罩与木器上的星纹','展览介绍，金星在早晚有不同的称呼，人们借它辨认晨昏。馆方也把纺杆、织幅撑和熨衣板上的圆形分瓣星纹与太阳联系起来，并指出一些纹样后来仅作装饰。','导言中 Lovatiesės、Atsagtė 两段及第 1、5、6 图']
    ]),
  exhibition('limis-harvest','805307/128242','一把把撒，满怀抱回，再分给众人（谷粒）',
    'Beria saujom, ima glėbiais, vėl ima saujom ir dalina visiems (Grūdai)','Sigita Žukauskaitė','1975-07-26','黑麦收割节 · 乡村习俗 · 彩色幻灯片',
    'Rugiapjūtė – vienas svarbiausių ir sunkiausių darbų.',
    '收割黑麦是一年中极重要也极辛苦的农活。展览记载，天气转好后，农户拿帽子扫过麦穗，若有几粒麦子落进帽中，就该准备收割了。老人还会劝人等到满月再动镰。',[
      ['slides','从节庆现场到幻灯片','1975-07-26，立陶宛民俗生活博物馆的音乐民俗小组举办了纪念黑麦收割习俗的活动。文字记录没有留存，馆藏留下 Živilė Baltušnikaitė（笔名 Živilė Baltė）拍摄的 100 张幻灯片。线上展览选出 30 张，首张为 LEM N 8557。馆方称，自 2009 年起每年都会庆祝圣安娜日与黑麦收割节。','导言第 2 段及线上展览第 1–30 图']
    ]),
  exhibition('limis-buracas','805209/128867','巴利斯·布拉恰斯镜头下的民族服饰',
    'Balys Buračas (1897–1972): žmonės su tautiniais drabužiais','Monika Gineikienė','1921–1938 年（照片）','立陶宛民族服饰 · 摄影 · 婚俗',
    'Balys Buračas gimė 1897 m. sausio 18 d. Sidarių kaime, Šiaulių apskrityje.',
    '巴利斯·布拉恰斯生于 1897-01-18，家乡是旧希奥利艾县的 Sidariai 村。1915 年，他用自己雕刻的手杖向一名德国士兵换来第一部皮腔相机。1928 年起，他专注于地方调查，用摄影记录立陶宛各地的生活。',[
      ['history','从田野调查到纪念展','1937 年，布拉恰斯凭 27 幅民族志照片在巴黎世界博览会上获得大奖。为纪念他诞辰 120 周年，丘尔廖尼斯国家艺术博物馆于 2017-08-17 至 2017-09-17 举办实体摄影展。这组线上照片选自当时展出的民族服饰专题。','导言第 2–3 段'],
      ['dress','服饰、身份与节日','展览涉及奥克施泰蒂亚、祖基亚、苏瓦尔基亚和萨莫吉希亚四个民族志地区。馆方把歌手、婚礼参与者和乐手的摆拍与现场纪实放在一起，借女子的花饰头冠、长巾、方巾和便帽讨论家庭身份，也记录了男子用帽、腰带和花袜搭配长衬衫、长裤、马甲或深色西装的方式。','导言末段及第 1–25 图']
    ]),
  exhibition('limis-spindles','805209/403887','早期纺纱工具 · 纺杆与纺锤','Pirmieji verpimo įrankiai: verpstė ir verpstukas',
    'Gražina Daunienė','19 世纪器物与 1936–1937 年照片','纺杆 · 纺锤 · 插针 · 纺纱',
    'Prie pastarosios pritvirtindavo verpalų kuodelį, o ant verpstuko vyniodavo siūlą.',
    '把待纺的纤维束固定在纺杆上，纺出的线绕到纺锤上。展览以馆藏木器和田野照片介绍两件工具怎样配合使用。',[
      ['methods','站着纺与坐着纺','展览引述民族志学者的记录。站着纺时把纺杆夹在腋下，让纺锤下坠，捻合纤维，速度较快。坐着纺时手放得很低，用手转动纺锤，速度较慢。','导言 Etnografų teigimu 一段'],
      ['pin','板头上的小孔','纺杆由板头、杆身和坐板组成。插针穿过板头的小孔，固定待纺的纤维束。有时也用绳子绑住。纤维遮住板头内侧，装饰多集中在外侧。','导言 Verpstė sudaryta 至 Atskiros verpsčių dalys 各段及第 7 件'],
      ['collection','馆藏与田野记录','馆方记载，1925 年从立陶宛美术协会接收了 11 件纺杆，1937 年的考察又留下 37 件。这里按展览顺序列出 7 件纺杆、5 件纺锤、1 件插针，以及 3 张纺纱照片。','导言 Muziejuje saugomos 一段及展品 1–16']
    ])
];

function museum(id,show,english,url,about,contact,place,address,lat,lng,article,file,author,version,summaryQuote,summary){
  const row=limisImages.find(t=>t.institution===id);
  const native=row.record.museum.title,language=id==='cdm'?'en':'lt';
  const summaryReference=source(native,id==='cdm'?'Our History':'Apie muziejų',url+about,'馆史沿革',language);
  const facadeSource='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file);
  const facadeLicense='https://creativecommons.org/licenses/by-sa/'+version+'/';
  return {...base,id,kind:'institutions',institutionType:'博物馆',title:row.museumName,names:[{lang:'lt',text:native},{lang:'en',text:english}],
    place,address,url,coordinates:{lat,lng,label:row.museumName},summary,summaryQuote,summaryHeading:'馆史与收藏',summaryLanguage:language,
    summarySourceUrl:url+about,summaryReference,buildingSticker:true,buildingName:place+' · '+row.museumName,
    logo:folder+id+'-logo.png',logoBox:id==='cdm'?[60,20,300,300]:[30,10,840,240],cover:folder+id+'-skyline.webp',facadePhoto:id==='etnocosmos',
    facadeSource,facadeLicense,facadeLabel:'参考实景',facadeWidth:id==='cdm'?1931:642,
    facadeCredit:id==='etnocosmos'?author+' · Wikimedia Commons · 2012 年春季实景，沿轮廓取景 · CC BY-SA '+version:author+' · Wikimedia Commons · ImageGen 馆舍示意，局部遮挡与边缘经补绘 · 实景与补绘 CC BY-SA '+version,
    relatedResources:['limis',show,...(id==='cdm'?['limis-spindles']:[])],relatedLinks:limisImages.filter(t=>t.institution===id).map(link),
    sources:[summaryReference,source(native,native,url,'官网馆标'),source(native,native,url+contact,'访客地址',language),
      source('Vikipedija',native,'https://lt.wikipedia.org/wiki/'+encodeURIComponent(article),'坐标栏'),
      source(author,file,facadeSource,'馆舍实景 · CC BY-SA '+version),
      source(native,'LIMIS',row.source,'馆藏目录 · '+row.accession)]};
}
const native='Šiaulių „Aušros“ muziejus';
const site='https://www.ausrosmuziejus.lt/';
const facade='https://lt.wikipedia.org/wiki/Vaizdas:Venclauskio.jpg';
const museumRef=source(native,'Apie mus',site+'apie-mus/','馆史首段');
const directory=source(native,'LIMIS · '+native,'https://www.limis.lt/api/museums/805391?language=lt','aboutInfo 与 collectionsInfo 首段');
const addressRef=source('Military Heritage Tourism','Venclauskių namai-muziejus','https://militaryheritagetourism.info/lt/military/sites/view/794','地址、坐标及馆舍沿革');
const mark='https://www.ausrosmuziejus.lt/uploads/news/id360/pictures/0001_sam-logotipas-patvirtinta_1565698933.png';
const sam={...base,id:'sam-lt',kind:'institutions',institutionType:'博物馆',title:'希奥利艾“晨曦”博物馆',
  names:[{lang:'lt',text:native},{lang:'en',text:'Šiauliai “Aušros” Museum'}],url:site,place:'希奥利艾',
  address:'Venclauskių namai-muziejus · Vytauto g. 89, Šiauliai',
  coordinates:{lat:55.92757,lng:23.31558,label:'文茨劳斯基家宅博物馆（分馆）'},
  summaryHeading:'馆史与收藏',summaryQuote:'Muziejus įkurtas 1923 m. ir pavadintas pirmojo lietuviško laikraščio „Aušra“ vardu.',
  summary:'博物馆于 1923 年成立，得名于立陶宛语报纸《晨曦》。馆藏分属考古、民族志、历史、近现代史、美术与摄影等部门。',
  summaryReference:directory,summarySourceUrl:directory.url,
  sections:[{key:'house',title:'文茨劳斯基家宅分馆',origin:'original-edited',reference:addressRef,
    text:'这栋住宅于 1926 年为文茨劳斯基一家建造，1991 年由家族捐给博物馆。这里的街区图标出家宅分馆。'}],
  logo:folder+'sam-lt-logo.png',logoBox:[0,0,128,128],
  buildingSticker:true,buildingName:'希奥利艾 · 文茨劳斯基家宅',cover:folder+'sam-lt-skyline.webp',
  facadeSource:facade,facadeLicense:facade,facadeWidth:1433,facadeLabel:'馆藏明信片',
  facadeCredit:'ŠAM 藏明信片 · 立陶宛语维基百科标为公有领域，未细列依据 · ImageGen 补绘，树后、暗部及开窗细节有推定',
  relatedResources:['limis'],relatedLinks:limisImages.filter(t=>t.institution==='sam-lt').map(link),
  sources:[museumRef,directory,addressRef,source(native,'Venclauskių namai-muziejus',site+'venclauskiu-namai/','分馆'),
    source(native,'Venclauskio.jpg',facade,'馆藏明信片及使用标记'),source(native,'ŠAM',mark,'馆方标志原图'),
    source(native,'ŠAM','https://shop.ausrosmuziejus.lt/','馆方商店网站图标 · Google 站点图标缓存')]};
export const galleryMuseums=[
  sam,
  museum('etnocosmos','limis-sky','Lithuanian Museum of Ethnocosmology','https://etnokosmomuziejus.lt/','apie-muzieju/','kontaktai/',
    '库廖尼斯','Žvaigždžių g. 10, Kulionys, Molėtų r.',55.31539,25.55506,'Lietuvos_etnokosmologijos_muziejus',
    'Lithuanian_Museum_of_Ethnocosmology_in_Spring_2012.jpg','Daugilas','3.0',
    'Lietuvos etnokosmologijos muziejus – unikali vieta, jungianti astronomiją, etninę kultūrą ir žmogaus santykį su Kosmosu.',
    '博物馆将天文学与民族文化放在一起，探讨人怎样理解自己在宇宙中的位置。早期的民族志藏品陈列在天文台内。1990-03-15，科学院决定将民族宇宙学博物馆独立设立，1997 年馆内望远镜开始运行。'),
  museum('cdm','limis-buracas','M. K. Čiurlionis National Art Museum','https://ciurlionis.lt/','our-history/','about-the-museum-contacts/',
    '考纳斯','V. Putvinskio g. 55, Kaunas',54.90028,23.91194,'Nacionalinis_M._K._Čiurlionio_dailės_muziejus',
    'M._K._Ciurlionis_National_Art_Museum_(2018).jpg','Pofka','4.0',
    'The main impetus to this was the need to collect and save M. K. Čiurlionis’ creative inheritance.',
    '博物馆以征集和保存丘尔廖尼斯的创作遗产为初衷，将 1921-12-14 作为建馆日。1925-12-13，丘尔廖尼斯画廊开放，已有近 4,500 件藏品。1995 年，收藏家 Mykolas Žilinskas 捐赠的 1,682 件藏品全部抵馆。')
];
