import {latgaleBooks} from './latgale-books.js';
const folder='/assets/research/latgale/';
const association='https://muzeji.lv/index.php/lv/muzeji-latvija/museum/';
const directory='#/assets?type=images&topic=latgale';
const lnvm='https://lnvm.gov.lv/',lebm='https://www.lebm.gov.lv/lv';
const preili='https://www.preili.lv/lv/strukturvieniba/preilu-vestures-un-lietiskas-makslas-muzejs';
const accessed='2026-12-29';
const source=(title,url,section,extra={})=>({title,url,section,accessed,...extra});
const paragraph=(key,title,text,reference,original)=>({
  key,title,text,reference,sourceUrl:reference.url,original,origin:original?'original':'original-edited',translation:!!original
});
const museums=[
  {
    id:'lnvm',title:'拉脱维亚国家历史博物馆',native:'Latvijas Nacionālais vēstures muzejs',
    english:'Latvian National Museum of History',place:'里加',address:'Pils laukums 3, Rīga, LV-1050',
    coordinates:{lat:56.95099,lng:24.10124,label:'里加城堡展馆'},
    url:lnvm,logo:'lnvm.svg',facadeWidth:1960,logoBox:[620,18,1390,320],
    buildingName:'里加城堡 · 道加瓦河一侧',credit:'Jorge Franganillo · CC BY 2.0',
    license:'https://creativecommons.org/licenses/by/2.0/',
    facadeSource:'https://commons.wikimedia.org/wiki/File:Riga_Pils_Latvia_%28cropped%29.jpg',
    sections:[
      paragraph('summary','建馆沿革','馆藏源于里加拉脱维亚人协会在 1869 年成立的学术委员会。拉脱维亚共和国成立后，协会将藏品交由国家保管，成为 1920 年 1 月成立的国家民族志博物馆的基础。2005 年，博物馆取得国家级地位并启用现名。',
        source('Muzeja vēsture',lnvm+'par-mums/muzeja-vesture/','开篇馆史与更名段')),
      paragraph('castle','里加城堡','自 1920 年起，里加城堡便是拉脱维亚国家历史博物馆的馆址。这座建筑本身也具有重要的建筑价值，并见证了许多历史事件。',
        source('Rīgas pils',lnvm+'rigas-pils/','首段'),
        'Rīgas pils ir gan Latvijas Nacionālā vēstures muzeja mājvieta kopš 1920. gada, gan ēka ar izcilu arhitektūras vērtību un vēsturisku notikumu lieciniece.')
    ],
    sources:[
      source('Rīgas pils · Darba laiks un kontakti',lnvm+'rigas-pils/kontakti/','展馆地址、入口实景及页眉馆徽'),
      source('Latviešu tautas tērpi','https://emuzejs.lnvm.lv/resursi/petijumi-un-izdevumi/izdevumi/latviesu-tautasterpi','I–III 卷及附录'),
      source('Nacionālā muzeju krājuma kopkatalogs',lnvm+'kratuve/nmkk/','联合目录')
    ]
  },{
    id:'lebm',title:'拉脱维亚民族志露天博物馆',native:'Latvijas Etnogrāfiskais brīvdabas muzejs',
    english:'Latvian Ethnographic Open Air Museum',place:'里加',address:'Brīvdabas iela 21, Rīga, LV-1024',
    coordinates:{lat:56.99415,lng:24.26871,label:'露天博物馆入口'},
    url:lebm,logo:'lebm.png',facadeWidth:2625,logoBox:[16,0,595,595],coverBox:[510,235,2200,855],
    buildingName:'露天博物馆 · 拉特加莱展区木屋',credit:'Zairon · CC BY-SA 4.0',
    license:'https://creativecommons.org/licenses/by-sa/4.0/',
    facadeSource:'https://commons.wikimedia.org/wiki/File:Bergi_Ethnografisches_Museum_Bergi_Latgale_02.JPG',
    sections:[
      paragraph('summary','建馆与开放','博物馆建于 1924 年，迁至此地、重新搭建并布置的老建筑于 1932 年夏季向公众开放。',
        source('Iepazīsti Latvijas Etnogrāfisko brīvdabas muzeju',lebm+'/iepazisti-latvijas-etnografisko-brivdabas-muzeju','开篇建馆段'),
        'Muzejs dibināts 1924. gadā, bet šeit pārvestas, atkal uzstādītas un iekārtotas senceltnes publiskai apskatei atvērtas 1932.gada vasarā.'),
      paragraph('textiles','纺织品收藏','服装收藏包括劳动服和节庆服，体现了各地的特点。纺织品藏品总计超过 6000 件。',
        source('Tekstiliju krājums',lebm+'/tekstiliju-krajums','末两段',{date:'2026-04-17'}),
        'Apģērbu kolekcijā pārstāvēts gan darba, gan svētku apģērbs ar tam raksturīgajām reģionālajām īpatnībām. Kopumā tekstiliju krājumā ir vairāk nekā 6000 vienību.')
    ],
    sources:[source('Latvijas Etnogrāfiskais brīvdabas muzejs',association+'latvijas-etnografiskais-brivdabas-muzejs','馆徽和地址',{author:'Latvijas Muzeju biedrība'})]
  },{
    id:'pvlmm',title:'普雷利历史与应用艺术博物馆',native:'Preiļu Vēstures un lietišķās mākslas muzejs',
    english:'Preiļi Museum of History and Applied Arts',place:'普雷利',address:'Raiņa bulvāris 28, Preiļi, LV-5301',
    coordinates:{lat:56.289497,lng:26.725742,label:'普雷利历史与应用艺术博物馆 · 登记馆址'},
    url:preili,logo:'pvlmm.jpg',facadeWidth:1102,logoBox:[0,0,695,695],coverBox:[575,300,858,795],
    buildingName:'普雷利庄园礼拜堂展址 · Raiņa bulvāris 23',credit:'Visit Preiļi',
    facadeSource:'https://www.visitpreili.lv/lv/objekti/ko-darit-un-apskatit/apskates-vietas/vieta/preilu-parka-kapela/',
    sections:[
      paragraph('summary','建馆沿革','普雷利历史与应用艺术博物馆成立于 1985-01-01，隶属于普雷利地方议会。',
        source('Preiļu Vēstures un lietišķās mākslas muzejs',preili,'馆情介绍首段',{modified:'2026-01-28'}),
        'Preiļu vēstures un lietišķās mākslas muzejs dibināts 1985. gada 1. janvārī, un ir Preiļu novada domes iestāde.'),
      paragraph('collections','主要收藏','馆藏包括波利卡尔普斯·切尔尼亚夫斯基及普雷利陶艺群体的作品，也包括纺织品、民族志实物、照片、文献和拉特加莱艺术家的绘画及版画。',
        source('Preiļu Vēstures un lietišķās mākslas muzejs',preili,'Pamatkolekcijās',{modified:'2026-01-28'})),
      paragraph('chapel','礼拜堂展址','庄园礼拜堂位于 Raiņa bulvāris 23，建于 1817 年，2006 年修复。这里展出拉脱维亚艺术学院学生临摹的文艺复兴时期绘画和 Ēvī Upeniece 的雕塑。',
        source('Preiļu muižas kapela',association+'preilu-muizas-kapela','地点与展陈介绍',{author:'Latvijas Muzeju biedrība'}))
    ],
    sources:[
      source('Preiļu Vēstures un lietišķās mākslas muzejs',association+'preilu-vestures-un-lietiskas-makslas-muzejs','登记馆址与社交主页',{author:'Latvijas Muzeju biedrība'}),
      source('Preiļu vēstures un lietišķās mākslas muzejs','https://www.facebook.com/preilimuseum/','馆方主页头像（馆徽）')
    ]
  }
];
function overview(part){
  return {summary:part.text,summaryHeading:part.title,summaryOrigin:part.origin,summaryReference:part.reference,
    summarySourceUrl:part.sourceUrl,summaryQuote:part.original,summaryLanguage:part.originalLang||'lv'};
}
export const latgaleMuseums=museums.map(({native,english,logo,sources,sections,credit,license,...museum})=>{
  const text=sections.map(s=>({...s,reference:{author:native,...s.reference}}));
  return {
    ...museum,kind:'institutions',institutionType:'博物馆',curated:true,sections:text.slice(1),...overview(text[0]),
    country:'拉脱维亚',regionId:'world-428',nodeRefs:['#/region/world-428'],
    names:[{lang:'lv',text:native},{lang:'en',text:english}],
    logo:folder+logo,cover:folder+museum.id+'-skyline.webp',buildingSticker:true,
    facadeCredit:credit,facadeLicense:license,facadeLabel:'查看实景出处',
    relatedResources:['textilebase','nmkk'],
    relatedLinks:[{label:'拉特加莱服饰藏品',href:directory+'&'+new URLSearchParams({repository:museum.title}),category:'馆藏服饰'}],
    sources:[...(museum.id==='lnvm'?latgaleBooks.slice(0,3).map(b=>({bookId:b.id,author:b.source.author,title:b.bookTitles.foreign})):[]),...text.map(s=>s.reference),...sources.map(s=>({author:native,...s})),
      source(museum.buildingName,museum.facadeSource,'封面实景依据，本站用 AI 补绘并去背',{author:credit})]
  };
});
export const garmentMuseum=name=>latgaleMuseums.find(m=>m.names.some(n=>n.text===name));
export const textileIntro='https://reprexbase.eu/textilebase/Linked_Open_Datasets_on_Garments_from_the_Latgale_Region';
const providers=latgaleMuseums.map(m=>m.id);
const intro=source('TextileBase','https://reprexbase.eu/textilebase/Main_Page','首页介绍',{author:'Textilebase'});
export const latgaleSites=[
  {id:'textilebase',title:'Textilebase',kind:'websites',url:intro.url,relatedResources:providers,
    curated:true,logo:folder+'textilebase.png',cover:folder+'textilebase-site.webp',coverFit:'contain',
    ...overview({...paragraph('summary','项目介绍','TextileBase 是一个协作平台，用于整理难以获取的数据，并通过关联开放数据，跨学科研究历史服装。',intro,
      'TextileBase is a collaborative platform for curating hard-to-find data and exploring historical clothing through linked open data in a broad interdisciplinary context.'),originalLang:'en'}),
    sources:[{bookId:latgaleBooks[3].id,authorRole:'author',author:latgaleBooks[3].source.author,title:latgaleBooks[3].bookTitles.foreign},intro,source('Linked Open Datasets on Garments from the Latgale Region',textileIntro,'Shirts / Skirts',{author:'Textilebase'}),
      source('TextileBase','https://zenodo.org/communities/textilebase/','项目站标',{author:'TextileBase'}),
      source('TextileBase','https://reprex.nl/project/textilebase/','项目页四件服饰截图',{author:'Reprex'})]},
  {id:'nmkk',kind:'websites',title:'拉脱维亚国家馆藏联合目录',names:[{lang:'lv',text:'Nacionālā muzeju krājuma kopkatalogs'}],
    url:'https://www.nmkk.lv/',country:'拉脱维亚',regionId:'world-428',relatedResources:providers,
    logo:folder+'nmkk.svg',cover:folder+'nmkk-home.jpg',coverFit:'contain',curated:true,
    ...overview(paragraph('summary','目录检索','你想在拉脱维亚博物馆的馆藏中找到什么？',source('NMKK','https://www.nmkk.lv/','首页检索框',{author:'NMKK'}),'Ko vēlies atrast Latvijas muzeju krājumos?')),
    sources:[source('Nacionālā muzeju krājuma kopkatalogs','https://www.nmkk.lv/','首页及站标',{author:'NMKK'})]}
];
