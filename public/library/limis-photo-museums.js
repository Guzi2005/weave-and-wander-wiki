import {limisImages} from './limis-images.js';

const folder='/assets/research/limis/';
const museums=[
  ['kkm','Kėdainiai Regional Museum','凯代尼艾','Didžioji g. 19, Kėdainiai',55.28667,23.97889,
    'https://kedainiumuziejus.lt/','apie-muzieju/istorija/','Istorija','Kėdainių_krašto_muziejus',
    'Kėdainių_krašto_muziejus.jpg','Hugo.arg','入口立面局部',
    '1922 m. įkurtas Kėdainių krašto muziejus yra vienas seniausių Lietuvoje.',
    '凯代尼艾地方博物馆创建于 1922 年，是立陶宛历史最悠久的博物馆之一。创办人兼首任馆长 Vladas Rybelis 捐出了约一千件个人收藏的古物。','馆史第 1 段'],
  ['tkm','Tauragė Regional Museum “Santaka”','陶拉格','Dariaus ir Girėno g. 5, Tauragė',55.2525,22.28417,
    'https://tauragesmuziejus.lt/','apie-muzieju/','Apie muziejų','Tauragės_pilis',
    'Tauragės_pilis_2.JPG','Vilensija','陶拉格城堡',
    '1984 m. dviejuose pilies bokštuose buvo įkurtos laikinos ekspozicijos.',
    '1984 年，城堡的两座塔楼里开设了临时展览。1987 年决定筹建地方博物馆。馆方把首位工作人员到任的 1990-09-01 视作博物馆实际开始运作的日期。','馆史第 1–2 段'],
  ['vzm','A. Baranauskas and A. Vienuolis-Žukauskas Memorial Museum','阿尼克什奇艾','A. Vienuolio g. 2, Anykščiai',55.527002,25.09783,
    'https://www.baranauskas.lt/','lt/left/apie-mus/muziejaus-istorija/','Muziejaus istorija','A._Baranausko_ir_A._Žukausko-Vienuolio_memorialinis_muziejus',
    'Baranausko_ir_Vienuolio_muziejus_3.JPG','Karmen media','纪念馆木屋',
    'A. Baranausko ir A. Vienuolio-Žukausko memorialinis muziejus įkurtas 1927 m.',
    '纪念馆建于 1927 年，收藏、保存并介绍反映阿尼克什奇艾地区文化、文学、历史、农耕文化和技术史的实物资料。','馆史首段']
];

const source=(author,title,url,section)=>({author,title,url,section,accessed:'2026-12-30'});
const link=r=>({href:r.href,label:[r.accession,r.title].filter(Boolean).join(' · '),category:r.type,cover:r.cover});
export const photoLinks=limisImages.map(link);
export const photoMuseums=museums.map(([key,english,place,address,lat,lng,url,path,heading,article,file,author,buildingName,summaryQuote,summary,locator])=>{
  const id=key+'-lt';
  const items=limisImages.filter(r=>r.institution===id);
  const {museumName:title,record:{museum:{title:native}}}=items[0];
  const summaryReference=source(native,heading,url+path,locator);
  const facadeSource='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file);
  const shared=key==='tkm';
  return {id,kind:'institutions',institutionType:'博物馆',curated:true,title,names:[{lang:'lt',text:native},{lang:'en',text:english}],
    place,address,coordinates:{lat,lng,label:buildingName},country:'立陶宛',regionId:'world-440',nodeRefs:['#/region/world-440'],
    url,logo:folder+key+'-logo.'+(key==='vzm'?'jpg':'png'),cover:folder+key+'-skyline.webp',buildingSticker:true,
    buildingName,facadeSource,facadeLabel:'参考实景',facadeCredit:author+(shared?' · 原图及补绘 CC BY-SA 3.0':' · 原图公有领域'),
    facadeLicense:'https://creativecommons.org/'+(shared?'licenses/by-sa/3.0/':'publicdomain/mark/1.0/'),
    facadeWidth:shared?2150:1200,logoBox:key==='kkm'?[36,10,770,288]:[50,10,280,280],
    summary,summaryQuote,summaryLanguage:'lt',summaryOrigin:'original-edited',summaryHeading:'馆史',summaryReference,summarySourceUrl:url+path,
    relatedResources:['limis'],relatedLinks:items.map(link),
    sources:[summaryReference,source(native,native,url,'官网标志与联系信息'),
      ...(shared?[source(native,'Rekvizitai',url+'rekvizitai','馆址')]:[]),
      source(author,buildingName,facadeSource,'馆舍参考实景'),
      source('Vikipedija',article.replaceAll('_',' '),'https://lt.wikipedia.org/wiki/'+encodeURIComponent(article),'坐标栏'),
      ...items.flatMap(r=>r.members.map(m=>source(native,m.title,'https://www.limis.lt/valuables/e/'+m.museum.id+'/'+m.id,m.inventoryNo)))]};
});
