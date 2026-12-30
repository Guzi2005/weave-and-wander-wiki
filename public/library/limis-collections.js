import {limisImages} from './limis-images.js';
import {pinikai,weddings} from './limis-show-index.js';

const folder='/assets/research/limis/';
const ref=(author,title,url,section)=>({author,title,url,section,language:'lt',accessed:'2026-12-31'});
const collection={country:'立陶宛',regionId:'world-440',nodeRefs:['#/region/world-440'],curated:true,
  summaryOrigin:'original-edited',summaryLanguage:'lt'};
const issue={href:'#/asset/WW-BIB-BALTICA-93',label:'Baltica’93',category:'期刊',cover:folder+'limis-1311640580.jpg'};
const journal={href:'#/asset/WW-BIB-ETNOGRAFIJA-18-19',label:'民族志年鉴 2008—2009（第 18–19 期）',category:'期刊',cover:folder+'etnografija-18-19.jpg'};
export const limisIssues=[issue,journal];
export const imagesAt=id=>limisImages.filter(row=>row.institution===id).map(r=>({
  href:r.href,label:[r.accession,r.title].filter(Boolean).join(' · '),cover:r.cover,category:r.type
}));
function museum({key,title,native,english,url,about,summaryQuote,summary,place,address,lat,lng,buildingName,file,credit,share,links,locator}){
  const facadeSource='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file);
  const summaryReference=ref(native,'Apie muziejų',url+about,'馆史与收藏');
  return {...collection,id:key==='kmm'?'kmm-lt-city':key,kind:'institutions',institutionType:'博物馆',
    title,names:[{lang:'lt',text:native},{lang:'en',text:english}],place,address,url,coordinates:{lat,lng,label:buildingName},
    logo:folder+key+'-logo.png',logoBox:[30,10,840,240],cover:folder+key+'-skyline.webp',buildingSticker:true,buildingName,
    facadeSource,facadeLabel:'参考实景',facadeCredit:credit+(share?' · 原图及补绘 CC BY-SA 4.0':' · 原图公有领域'),
    facadeLicense:'https://creativecommons.org/'+(share?'licenses/by-sa/4.0/':'publicdomain/mark/1.0/'),facadeWidth:share?1725:772,
    summary,summaryHeading:'馆史与收藏',summaryQuote,summaryReference,summarySourceUrl:url+about,
    relatedResources:['limis'],relatedLinks:links,sources:[summaryReference,ref(native,native,url,'官网标志与联系信息'),
      locator,ref(credit,buildingName,facadeSource,'馆舍补绘依据')]};
}
export const additions=[
  museum({key:'lndm',title:'立陶宛国家艺术博物馆',native:'Lietuvos nacionalinis dailės muziejus',english:'Lithuanian National Museum of Art',
    url:'https://www.lndm.lt/',about:'apie-muzieju/',place:'维尔纽斯',address:'Didžioji g. 4, Vilnius',
    lat:54.680716,lng:25.289852,buildingName:'维尔纽斯画廊 · 霍德凯维奇宫内院主楼',
    file:'Lietuvos_nacionalinis_dailės_muziejus.jpg',credit:'Gintarė Grigėnaite',share:true,
    summaryQuote:'Išaugęs iš nedidelio, 1933 m. įkurto Vilniaus miesto muziejaus, LNDM savo rinkinius išplėtė iki ketvirčio milijono saugojimo vienetų.',
    summary:'博物馆的前身是 1933 年创办的维尔纽斯市博物馆。馆方介绍，藏品已增至约 25 万件。',
    links:imagesAt('lndm'),locator:ref('LNDM','Kontaktai','https://www.lndm.lt/kontaktai/','总馆地址及地图标记')}),
  museum({key:'kmm',title:'考纳斯市博物馆',native:'Kauno miesto muziejus',english:'Kaunas City Museum',
    url:'https://kaunomuziejus.lt/',about:'apie',place:'考纳斯',address:'L. Zamenhofo g. 8, Kaunas（行政地址）',
    lat:54.8967,lng:23.8856,buildingName:'考纳斯旧市政厅展馆 · Rotušės aikštė',
    file:'Kauno_rotuse_2006-06-11.jpg',credit:'Creative（立陶宛语维基百科）',
    summaryQuote:'KMM nuspręsta atkurti 2005 m. kaip Kauno miesto savivaldybės biudžetinę įstaigą.',
    summary:'1882 年考纳斯开始修筑要塞，施工中发现的古生物标本成为建馆的基础。1936 年博物馆撤销，藏品分散。市政府于 2005 年决定恢复博物馆，2008-02-15 重新向公众开放。旧市政厅是该馆的展馆之一。',
    links:[issue],locator:ref('Vikipedija','Kauno rotušė','https://lt.wikipedia.org/wiki/Kauno_rotu%C5%A1%C4%97','市政厅坐标')})
];
const show={...collection,kind:'exhibitions',online:true,posterCover:true,place:'立陶宛',summaryHeading:'展览导读'};
const laceName='Pynių pinklės',laceAuthor='Živilė Paipulaitė';
const laceURL='https://www.limis.lt/v-exhibition/exhibitions/linear/805191/230000007260632';
const laceRef=section=>ref(laceAuthor,laceName,laceURL,section);
const techniques=[
  ['结编','MAZGYTI PINIKAI','策展人推测，打结可能与织造同时出现，甚至更早。在立陶宛，人们用不同的结固定尚未织入布面的经线末端。'],
  ['手指编结','MASTYTI PINIKAI','这种用手指交编、不打结的花边最常见。人们把它缀在床单边、毛巾两端、枕套和桌布上，也用它装饰围裙下摆。'],
  ['梭芯编结','RITELĖMIS PINTI PINIKAI','金银饰带被视为梭芯花边的前身。16 世纪图样书中的纹样既可以用金属线、丝线编成，也可以用亚麻线编成。'],
  ['机器编制','MAŠINA PINTI PINIKAI','机制花边可能在 19 世纪末已传入立陶宛。里加从 1880 年起就有花边工厂，策展人推测部分花边可能来自拉脱维亚。'],
  ['框架编结','ANT RĖMO PINTI PINIKAI','18 至 19 世纪，欧洲许多地方都使用框架编花边，也有人把这类花边缝成帽子。']
];
export const laceShow={...show,id:'limis-pinikai',title:'编织的奥妙 · 立陶宛镂空花边',names:[{lang:'lt',text:laceName}],
  url:laceURL,cover:folder+'pinikai.jpg',host:'立陶宛国家博物馆',curator:laceAuthor,period:'19 至 20 世纪',subject:'民族志 · 花边 · 家用纺织品',
  relatedResources:['national-museum-of-lithuania','limis'],relatedLinks:[journal],
  summaryQuote:'Pinikais vadinami neausti kiauraraščiai tekstilės dirbiniai, skirti interjero audinių bei drabužių puošybai*.',
  summary:'展览把 pinikai 定义为用来装饰家用织物和衣服的非机织镂空纺织品。早期使用捻度高的亚麻线，19 世纪后半叶开始使用棉线，20 世纪初也用工厂生产的毛线。展品中有许多花边残片，馆方借此呈现不同的编法和纹样。',
  summaryReference:laceRef('展览导言第 1–2 段'),summarySourceUrl:laceURL,
  sections:techniques.map(([name,original,text],i)=>({key:'unit-'+(i+1),title:'第 '+(i+1)+' 单元 · '+name,original,originalLang:'lt',
    text,reference:laceRef(original+' · 单元说明'),origin:'original-edited',objects:pinikai[i],museum:805191})),
  sources:[laceRef('导言及五个单元'),ref('Arūnas Baltėnas','Paklodės pašalys · Lietuvos nacionalinis muziejus · CC BY 4.0',laceURL,'展览横幅'),
    ref('Creative Commons','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','横幅及末页书影'),
    {bookId:'WW-BIB-ETNOGRAFIJA-18-19',title:journal.label,year:'2018',author:'Živilė Paipulaitė、Marytė Slušinskaitė'}]};
const weddingName='Vestuvių fotografijos iš Lietuvos etnografijos muziejaus rinkinių';
const compilers='Renata Banienė、Inga Levickaitė';
const url='https://www.limis.lt/v-exhibition/exhibitions/slides/805307/230000007671043';
const weddingRef=section=>ref(compilers,weddingName,url,section);
const photo=limisImages.find(r=>r.record.id===542492690);
export const weddingShow={...show,id:'limis-weddings',title:'立陶宛民族志博物馆藏婚礼照片',names:[{lang:'lt',text:weddingName}],
  previewCover:photo.cover,url,host:'立陶宛民族志博物馆',curator:compilers,period:'20 世纪（馆录标注世纪中叶）',subject:'民族志 · 婚礼 · 摄影',
  relatedResources:['lem-lithuania','limis'],relatedLinks:imagesAt('lem-lithuania').filter(r=>r.href===photo.href),
  summaryQuote:'Tarpukaryje fotografija buvo gana brangi paslauga, todėl vestuvinės nuotraukos tapdavo ypatingu šeimos relikvijos statusą turinčiu atminimu.',
  summary:'两次世界大战之间，摄影收费颇高，婚照因而常成为家庭珍藏的纪念物。策展人从人物的排列、姿态、礼服和照相馆的布景，讨论当时人们对家庭、婚姻和社会地位的看法。',summaryReference:weddingRef('展览导言'),summarySourceUrl:url,
  sections:[{key:'slides',title:'婚礼影像目录',origin:'original-edited',text:'展览选有 Juozas Daubaras、Tadas Bajarūnas 等摄影者的作品。第 29 幅为 1936 年的谢杜瓦婚礼合影，本页取该幅作封面。',reference:weddingRef('导言末段与第 29 幅'),objects:weddings,museum:805307}],
  sources:[weddingRef('导言及展览目录'),ref('Lietuvos etnografijos muziejus',photo.record.title,photo.source,'第 29 幅 · LEM M 11024 · 馆方在线预览，未注明开放许可')]};
