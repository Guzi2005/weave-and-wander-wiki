import {limisImages} from './limis-images.js';
import {skyIndex,harvestIds} from './limis-gallery-data.js';

const folder='/assets/research/limis/',accessed='2026-12-31';
const base={country:'立陶宛',regionId:'world-440',nodeRefs:['#/region/world-440'],curated:true,summaryOrigin:'original-edited',summaryLanguage:'lt'};
const source=(author,title,url,section,language='lt')=>({author,title,url,section,language,accessed});
const link=row=>({href:row.href,label:[row.accession,row.title].filter(Boolean).join(' · '),category:row.type,cover:row.cover});

function exhibition(id,path,title,original,curator,period,subject,quote,summary,units){
  const pages=limisImages.filter(r=>r.show===id);
  const cover=pages[id==='limis-buracas'?1:0];
  const url='https://www.limis.lt/v-exhibition/exhibitions/slides/'+path;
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
    logo:folder+id+'-logo.png',logoBox:id==='cdm'?[60,20,300,300]:[30,10,840,240],cover:folder+id+'-skyline.webp',
    facadeSource,facadeLicense,facadeLabel:'参考实景',facadeWidth:id==='cdm'?1931:958,
    facadeCredit:author+' · Wikimedia Commons · ImageGen 馆舍示意，局部遮挡与边缘经补绘 · 实景与补绘 CC BY-SA '+version,
    relatedResources:['limis',show],relatedLinks:limisImages.filter(t=>t.institution===id).map(link),
    sources:[summaryReference,source(native,native,url,'官网馆标'),source(native,native,url+contact,'访客地址',language),
      source('Vikipedija',native,'https://lt.wikipedia.org/wiki/'+encodeURIComponent(article),'坐标栏'),
      source(author,file,facadeSource,'馆舍参考实景及补绘依据 · CC BY-SA '+version),
      source(native,'LIMIS',row.source,'馆藏目录 · '+row.accession)]};
}
export const galleryMuseums=[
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
