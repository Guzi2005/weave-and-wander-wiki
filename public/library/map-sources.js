import {researchEntryHref} from './research-routes.js';

const ekgtMap='https://www.ekgt.lt/etnografiniai-regionai/zemelapis/';
const polishAtlas='https://ptl.info.pl/dzialalnosc-wydawnicza/serie-ptl/52,Atlas-Polskich-Strojow-Ludowych.html';
const proceedings='https://publish.sutd.ru/docs/content/sb_cifrtransform_2025.pdf';
const russianAtlas='https://www.booksite.ru/fulltext/russkije/index.htm';
const source=(author,title,url)=>({author,title,url,accessed:'2026-12-13'});

export const mapInstitutions=[
  {
    id:'ekgt',title:'立陶宛民族文化保护委员会',native:'Etninės kultūros globos taryba',abbr:'EKGT',
    lang:'lt',institutionType:'研究机构',country:'立陶宛',place:'立陶宛 · 维尔纽斯',code:'440',url:'https://www.ekgt.lt/',
    summary:'委员会就民族文化保护政策和非物质文化遗产保护向立陶宛议会及政府提供咨询。1999 年议会通过民族文化国家保护基本法，规定由政府设立委员会。',
    sections:[{key:'map',title:'民族志区域地图',text:'委员会于 2003 年委托绘制立陶宛民族志区域图。2022 年和 2023 年先后核准修订图，2025 年 5 月 13 日核准的版本进一步校订了基层行政界线、地名和行政中心名称。'}],
    sources:[source('EKGT','EKGT įkūrimo aplinkybės','https://www.ekgt.lt/apie-mus/tarybos-istorija/ekgt-ikurimo-aplinkybes.html'),source('EKGT','Lietuvos etnografinių regionų žemėlapis',ekgtMap)]
  },
  {
    id:'ptl',title:'波兰民族学会',native:'Polskie Towarzystwo Ludoznawcze',abbr:'PTL',
    lang:'pl',institutionType:'协会与学会',country:'波兰',place:'波兰 · 弗罗茨瓦夫',code:'616',url:'https://ptl.info.pl/',
    summary:'学会于 1895 年在利沃夫成立，总部现设于弗罗茨瓦夫。1948 年，学会与波兰文化艺术部签订《波兰民俗服饰图集》的出版协议。',
    sections:[{key:'atlas',title:'服饰图集',text:'图集自 1949 年起按地区或城市分册出版。各册记录服饰流行范围、男女服装的差异、制作材料与装饰工艺，并附分布图。'}],
    sources:[source('PTL','Historia Polskiego Towarzystwa Ludoznawczego','https://ptl.info.pl/o-ptl/historia'),source('PTL','Atlas Polskich Strojów Ludowych',polishAtlas),source('PTL','Kontakt','https://ptl.info.pl/kontakt')]
  },
  {
    id:'iea-ras',title:'俄罗斯科学院米克卢霍-马克莱民族学与人类学研究所',native:'Институт этнологии и антропологии им. Н. Н. Миклухо-Маклая РАН',abbr:'ИЭА РАН',
    lang:'ru',institutionType:'研究机构',country:'俄罗斯',place:'俄罗斯 · 莫斯科',code:'643',url:'https://iea-ras.ru/',
    summary:'研究所的历史可追溯至 1933 年成立的苏联科学院人类学、考古学与民族志研究所。1947 年，研究所以尼古拉·米克卢霍-马克莱命名。1992 年起隶属俄罗斯科学院。',
    sections:[{key:'atlas',title:'历史民族志图集',text:'苏联科学院民族志研究所于 1961 年出版《西伯利亚历史民族志图集》，1967 年出版《俄罗斯人》。后者以地图、图表和说明文字呈现俄罗斯族农业、民居与服饰的历史变化。'}],
    sources:[source('ИЭА РАН','История института','https://iea-ras.ru/?page_id=155'),source('Ю. В. Бромлей','Советская этнография, 1974, № 2','https://eo.iea.ras.ru/wp-content/uploads/1974/02/eoarchive_1974_2_020_bromley.pdf#page=6')]
  },
  {
    id:'sutd',title:'圣彼得堡国立工业技术与设计大学',native:'Санкт-Петербургский государственный университет промышленных технологий и дизайна',abbr:'СПбГУПТД',
    lang:'ru',institutionType:'大学',country:'俄罗斯',place:'俄罗斯 · 圣彼得堡',code:'643',url:'https://sutd.ru/',
    summary:'该校位于圣彼得堡。学校于 2026 年出版《数字化转型：展望未来》会议论文集，收录 2025 年 11 月 21 日全俄科学技术会议的研究成果。',
    sections:[{key:'publication',title:'服饰研究文献',text:'论文集第 175–178 页讨论白俄罗斯女性传统服饰在游戏角色设计中的应用。第 176 页图 1 转载了 В. С. Цітоў 绘制的历史民族志区域图。'}],
    sources:[source('СПбГУПТД','Университет','https://sutd.ru/universitet/'),source('СПбГУПТД','Цифровая трансформация: взгляд в будущее',proceedings)]
  }
];

export const mapBooks=[
  {id:'WW-BIB-PL-DPG-2016',title:'Dziedzictwo ponad granicami',chinese:'跨越国界的遗产',language:'pl',lang:'波兰语',country:'波兰',
    author:'Magdalena Zylik',year:'2016',place:'Poznań',isbn:'978-83-946371-0-1',url:'https://jbc.bj.uj.edu.pl/Content/375854/PDF/NDIGOZ018762.pdf#page=31',
    detail:'副标题：Scenariusze warsztatów dotyczące kultury i dziedzictwa narodowego Polski',
    intro:'这本教学用书围绕波兰文化与民族遗产设计工作坊。第 31 页附图《波兰民族志区域》同时标注大区、地方群体与地名，图上的群体名称不能单独确定各自的分布边界。'},
  {id:'WW-BIB-PL-APSL',title:'Atlas Polskich Strojów Ludowych',chinese:'波兰民俗服饰图集',language:'pl',lang:'波兰语',country:'波兰',
    org:'ptl',author:'Polskie Towarzystwo Ludoznawcze',year:'1949–',publisher:'Polskie Towarzystwo Ludoznawcze',url:polishAtlas,
    detail:'册次：分册连续出版',intro:'图集以地方服饰为单位出版。首册由 Roman Reinfuss 撰写，记录什恰夫尼察一带山民的服饰。各册的分布图对应特定服饰及调查地域。'},
  {id:'WW-BIB-BY-BNA-1981',title:'Беларускае народнае адзенне',chinese:'白俄罗斯民间服饰',language:'be',lang:'白俄罗斯语',country:'白俄罗斯',
    author:'Міхась Раманюк',year:'1981',publisher:'Беларусь',place:'Мінск',url:'https://books.google.com/books?id=ajtSMQAACAAJ',
    intro:'米哈西·拉马纽克编著的白俄罗斯传统服饰图册。本条所据为密歇根大学馆藏的 1981 年版书目记录。'},
  {id:'WW-BIB-BY-SUTD-2026',title:'Цифровая трансформация: взгляд в будущее',chinese:'数字化转型：展望未来',language:'ru',lang:'俄语',country:'白俄罗斯',
    org:'sutd',year:'2026',place:'Санкт-Петербург',publisher:'СПбГУПТД',isbn:'978-5-7937-2914-7',pages:580,url:proceedings+'#page=178',
    intro:'论文集收录 2025 年 11 月 21 日举行的全俄科学技术会议论文。А. О. Петрова 与 И. Ю. Моргоева 的文章见第 175–178 页。第 176 页图 1 署名 В. С. Цітоў，图中斜线表示十九世纪至二十世纪初白俄罗斯历史民族志区域的示意分界。'},
  {id:'WW-BIB-RU-MANAKOV-14',title:'Структура геокультурного пространства России: подходы к делимитации',chinese:'俄罗斯地理文化空间结构及其划界方法',language:'ru',lang:'俄语',country:'俄罗斯',
    author:'А. Г. Манаков',year:'2012',detail:'丛书：Псковский регионологический журнал，№ 14，22–35',url:'https://prj-pgpu.narod.ru/prj_14_3.pdf#page=6',
    intro:'文章讨论俄罗斯地理文化空间的分层划界。第 27 页图 2 将历史民族志区域与自然地带并列，区分十一个主区和两个次区。'},
  {id:'WW-BIB-RU-IEA-1967',title:'Русские. Историко-этнографический атлас',chinese:'俄罗斯人历史民族志图集',language:'ru',lang:'俄语',country:'俄罗斯',
    org:'iea-ras',author:'Институт этнографии им. Н. Н. Миклухо-Маклая АН СССР',year:'1967',publisher:'Наука',place:'Москва',url:russianAtlas,
    detail:'副标题：Земледелие. Крестьянское жилище. Крестьянская одежда. Середина XIX — начало XX века',
    intro:'图集以十九世纪中叶至二十世纪初的俄罗斯族为研究对象，分农业、农民住宅和农民服饰三个主题。服饰图分别记录不同衣物的形制、面料及其分布。'}
];

for(const org of mapInstitutions){
  org.kind='institutions';
  org.curated=true;
  org.summaryOrigin='original-edited';
  for(const section of org.sections)section.origin='original-edited';
  org.names=[{lang:org.lang,text:org.native},{lang:org.lang,text:org.abbr}];
  org.regionId='world-'+org.code;
  org.relatedLinks=mapBooks.filter(book=>book.org===org.id).map(book=>({href:'#/asset/'+book.id,label:book.title,category:'图书画册'}));
  if(org.id==='ekgt')org.relatedLinks.push({href:'#/region/world-440',label:'立陶宛民族志区域图',category:'地图'});
}

export function includeMapBooks(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const book of mapBooks){
    if(ids.has(book.id))continue;
    const org=mapInstitutions.find(row=>row.id===book.org);
    const notes=[book.publisher&&'出版社：'+book.publisher,'出版年：'+book.year,book.isbn&&'ISBN：'+book.isbn,
      book.pages&&'页数：'+book.pages,'语言：'+book.lang,book.detail,'简介：'+book.intro].filter(Boolean).join('\n');
    db.records.push({
      id:book.id,title:book.title,category:'其他',record_type:'object',collection_id:'costume_books',status:'已整理',revision:1,
      bookTitles:{foreign:book.title,chinese:book.chinese,language:book.language},
      source:{author:book.author,year:book.year,url:book.url},notes,media:[],place:book.country,
      mapCatalog:{mapHref:'#/region/world-'+({'波兰':'616','俄罗斯':'643','白俄罗斯':'112'})[book.country],place:book.place,org:org&&{title:org.title,href:researchEntryHref(org)},url:book.url}
    });
  }
}
