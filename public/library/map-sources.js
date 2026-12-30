import {polishAtlas,polishSociety} from './polish-institutions.js';
import {lithuaniaProfiles} from './lithuania-profiles.js';
import {researchEntryHref} from './research-routes.js';

const ekgtMap='https://www.ekgt.lt/etnografiniai-regionai/zemelapis/';
const proceedings='https://publish.sutd.ru/docs/content/sb_cifrtransform_2025.pdf';
const russianAtlas='https://www.booksite.ru/fulltext/russkije/index.htm';
const source=(author,title,url)=>({author,title,url,accessed:'2026-12-13'});

const gregUrl='https://icr.ethz.ch/data/greg/';
const jpClothing='https://ndlsearch.ndl.go.jp/books/R100000002-I000007582538';
export const mapInstitutions=[
  {
    id:'jp-bunka',title:'日本文化厅',native:'文化庁',abbr:'Agency for Cultural Affairs',abbrLang:'en',
    logo:'/assets/research/jp-bunka.png',
    lang:'ja',institutionType:'政府机构',country:'日本',place:'日本 · 京都',code:'392',url:'https://www.bunka.go.jp/',
    summary:'日本文化厅主管文化艺术振兴与文化财保护。其编纂的《日本民俗地图》按主题记录各地民俗。',
    sections:[{key:'clothing',title:'衣生活调查',text:'《日本民俗地图》第八卷以衣生活为主题，地图与解说书配套出版。读图时需按各幅图的调查项目辨别分布范围。'}],
    sources:[source('文化庁','文化財','https://www.bunka.go.jp/seisaku/bunkazai/index.html'),source('国立国会図書館','日本民俗地図 8（衣生活）',jpClothing)]
  },
  {
    id:'eth-zurich',title:'苏黎世联邦理工学院',native:'Eidgenössische Technische Hochschule Zürich',abbr:'ETH Zurich',abbrLang:'en',
    lang:'de',institutionType:'大学',country:'瑞士',place:'瑞士 · 苏黎世',code:'756',url:'https://ethz.ch/en.html',
    logo:'/assets/research/eth-zurich.svg',cover:'/assets/research/eth-zurich.jpg',buildingName:'苏黎世联邦理工学院主楼',
    summary:'苏黎世联邦理工学院创立于 1855 年，是一所以科学与技术为主的大学。',
    sections:[{key:'greg',title:'族群空间数据',text:'学院国际冲突研究组（ICR）发布的 GREG 数据集把苏联《世界民族图集》中的族群分布转为 8,969 个多边形。一个图斑可同时记录多个群体。'}],
    sources:[source('ETH Zurich','Portrait','https://ethz.ch/en/the-eth-zurich/portrait.html'),source('ICR','Geo-referencing of Ethnic Groups',gregUrl)]
  },
  {
    id:'ekgt',title:'立陶宛民族文化保护委员会',native:'Etninės kultūros globos taryba',abbr:'EKGT',
    lang:'lt',institutionType:'研究机构',country:'立陶宛',place:'立陶宛 · 维尔纽斯',code:'440',url:'https://www.ekgt.lt/',
    summary:'委员会就民族文化保护政策和非物质文化遗产保护向立陶宛议会及政府提供咨询。1999 年议会通过民族文化国家保护基本法，规定由政府设立委员会。',
    sections:[{key:'map',title:'民族志区域地图',text:'委员会于 2003 年委托绘制立陶宛民族志区域图。2022 年和 2023 年先后核准修订图，2025-05-13核准的版本进一步校订了基层行政界线、地名和行政中心名称。'}],
    sources:[source('EKGT','EKGT įkūrimo aplinkybės','https://www.ekgt.lt/apie-mus/tarybos-istorija/ekgt-ikurimo-aplinkybes.html'),source('EKGT','Lietuvos etnografinių regionų žemėlapis',ekgtMap)]
  },
  {...polishSociety},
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
    summary:'该校位于圣彼得堡。学校于 2026 年出版《数字化转型：展望未来》会议论文集，收录 2025-11-21全俄科学技术会议的研究成果。',
    sections:[{key:'publication',title:'服饰研究文献',text:'论文集第 175–178 页讨论白俄罗斯女性传统服饰在游戏角色设计中的应用。第 176 页图 1 转载了 В. С. Цітоў 绘制的历史民族志区域图。'}],
    sources:[source('СПбГУПТД','Университет','https://sutd.ru/universitet/'),source('СПбГУПТД','Цифровая трансформация: взгляд в будущее',proceedings)]
  }
];

export const mapBooks=[
  {id:'WW-BIB-JP-OBAYASHI-1990',title:'東と西海と山 : 日本の文化領域',chinese:'东与西、海与山：日本的文化区域',language:'ja',lang:'日语',country:'日本',
    cover:'/library/book-covers/jp-obayashi-1990.webp',coverSource:'https://m.media-amazon.com/images/P/4096261718.09.LZZZZZZZ.jpg',
    author:'大林太良',year:'1990',publisher:'小学館',place:'東京',url:'https://ci.nii.ac.jp/ncid/BN04550246',
    detail:'CiNii Books：BN04550246',
    intro:'大林太良从东西、南北、太平洋侧与日本海侧等方向讨论日本的文化差异，并把沿海文化和森林生态纳入比较。不同问题对应不同的地域划分。'},
  {id:'WW-BIB-JP-MINZOKU-1982',title:'日本民俗地図 8 (衣生活)',chinese:'日本民俗地图 8（衣生活）',language:'ja',lang:'日语',country:'日本',
    cover:'/library/book-covers/jp-minzoku-1982.webp',coverSource:jpClothing,coverNote:'本站书衣',
    org:'jp-bunka',author:'文化庁 編',year:'1982',publisher:'国土地理協会',place:'東京',url:jpClothing,
    detail:'1982 年 6 月。含解说书共两册，27 厘米。',
    intro:'文化厅编纂的衣生活专题地图，附解说书。可用于对照各地衣着习俗的分布，单项习俗的分界不能直接推广为综合文化区界。'},
  {id:'WW-BIB-GREG-2010',article:true,title:'Representing Ethnic Groups in Space: A New Dataset',chinese:'族群的空间表达：一套新数据',language:'en',lang:'英语',country:'世界',
    cover:'/library/book-covers/greg-2010.webp',coverSource:'https://icr.ethz.ch/data/greg/weidmann10greg.pdf',coverNote:'预印本首页',
    org:'eth-zurich',author:'Nils B. Weidmann；Jan Ketil Rød；Lars-Erik Cederman',year:'2010',url:gregUrl,
    detail:'刊载：Journal of Peace Research，47（4），491–499',
    intro:'作者在预印本第 12 页说明，原图集的数据采集于 20 世纪 60 年代初。GREG 将聚居地绘成图斑，并保留混居区的多个族群。本站按国家底图裁切，原图名称与历史分布不能直接用于推断当代人口比例或服饰流行范围。'},
  {id:'WW-BIB-SCMZ-2000',title:'四川省志·民族志',language:'zh',lang:'中文',country:'中国',place:'成都',
    author:'四川省地方志编纂委员会',publisher:'四川民族出版社',year:'2000',
    url:'https://search.worldcat.org/title/48368992',cover:'/library/book-covers/scmz.webp',
    coverSource:'https://www.scsqw.cn/upload/main/contentmanage/article/file/201701162210080130.pdf#page=76',coverNote:'正文第 162 页',
    detail:'第二篇《世居民族概况》，第八节“风俗习惯和语言文字”，第 162 页。',mapLabel:'凉山 · 服饰三式（四川省志）',mapHref:'#/region/513400?layer=dress',
    intro:'本志记录四川各民族的历史与社会生活。彝族一章按以诺、圣乍、所地三个方言区介绍凉山服饰，分别记述男子裤脚宽窄和女子服装、头饰的差异。'},
  {id:'WW-BIB-MSW-2026',article:true,title:'彝语漫水湾话音系及词汇语法特点研究',language:'zh',lang:'中文',country:'中国',
    author:'曲木铁西；叶康杰',year:'2026',url:'https://xbsk.xcc.edu.cn/xcxyxbsk/article/abstract/20251028002',
    cover:'/library/book-covers/msw.webp',coverSource:'https://xbsk.xcc.edu.cn/xcxyxbsk/article/pdf/20251028002',coverNote:'论文首页',
    detail:'刊载：西昌学院学报（社会科学版），第 38 卷第 1 期，第 78–87 页',mapLabel:'凉山 · 地方七支（曲木铁西、叶康杰）',mapHref:'#/region/513400?layer=branches',
    intro:'文章以冕宁县漫水湾话为对象，讨论木黑苏支系的语音、词汇及语法。第 78 页列出彝语北部方言区七个地方支系及其分布地名。'},
  {id:'WW-BIB-PL-DPG-2016',title:'Dziedzictwo ponad granicami',chinese:'跨越国界的遗产',language:'pl',lang:'波兰语',country:'波兰',
    cover:'/library/book-covers/pl-dpg-2016.webp',coverSource:'https://orpeg.gov.pl/db/web/uploaded/5869fe5d78c7c-dziedzictwo-ponad-granicami-v-5-0-pdf.pdf',
    author:'Magdalena Zylik',year:'2016',place:'Poznań',isbn:'978-83-946371-0-1',url:'https://jbc.bj.uj.edu.pl/Content/375854/PDF/NDIGOZ018762.pdf#page=31',
    detail:'副标题：Scenariusze warsztatów dotyczące kultury i dziedzictwa narodowego Polski',
    intro:'这本教学用书围绕波兰文化与民族遗产设计工作坊。第 31 页附图《波兰民族志区域》同时标注大区、地方群体与地名，图上的群体名称不能单独确定各自的分布边界。'},
  {id:'WW-BIB-PL-APSL',title:'Atlas Polskich Strojów Ludowych',chinese:'波兰民俗服饰图集',language:'pl',lang:'波兰语',country:'波兰',
    org:'ptl',cover:'/library/book-covers/apsl-series.webp',author:'Polskie Towarzystwo Ludoznawcze',year:'1949–',publisher:'Polskie Towarzystwo Ludoznawcze',url:polishAtlas,
    detail:'册次：分册连续出版',intro:'图集以地方服饰为单位出版。首册由 Roman Reinfuss 撰写，记录什恰夫尼察一带山民的服饰。各册的分布图对应特定服饰及调查地域。'},
  {id:'WW-BIB-BY-BNA-1981',title:'Беларускае народнае адзенне',chinese:'白俄罗斯民间服饰',language:'be',lang:'白俄罗斯语',country:'白俄罗斯',
    cover:'/library/book-covers/by-bna-1981.webp',coverSource:'https://www.perunica.ru/tradicii/3845-romanyuk-mf-belorusskaya-narodnaya-odezhda-1981-g.html',
    author:'Міхась Раманюк',year:'1981',publisher:'Беларусь',place:'Мінск',url:'https://books.google.com/books?id=ajtSMQAACAAJ',
    intro:'米哈西·拉马纽克编著的白俄罗斯传统服饰图册。本条所据为密歇根大学馆藏的 1981 年版书目记录。'},
  {id:'WW-BIB-BY-SUTD-2026',title:'Цифровая трансформация: взгляд в будущее',chinese:'数字化转型：展望未来',language:'ru',lang:'俄语',country:'白俄罗斯',
    cover:'/library/book-covers/by-sutd-2026.webp',coverSource:proceedings,coverNote:'本站书衣',
    org:'sutd',year:'2026',place:'Санкт-Петербург',publisher:'СПбГУПТД',isbn:'978-5-7937-2914-7',pages:580,url:proceedings+'#page=178',
    intro:'论文集收录 2025-11-21举行的全俄科学技术会议论文。А. О. Петрова 与 И. Ю. Моргоева 的文章见第 175–178 页。第 176 页图 1 署名 В. С. Цітоў，图中斜线表示十九世纪至二十世纪初白俄罗斯历史民族志区域的示意分界。'},
  {id:'WW-BIB-RU-MANAKOV-14',article:true,title:'Структура геокультурного пространства России: подходы к делимитации',chinese:'俄罗斯地理文化空间结构及其划界方法',language:'ru',lang:'俄语',country:'俄罗斯',
    cover:'/library/book-covers/ru-manakov-14.webp',coverSource:'https://prj-pgpu.narod.ru/prj_14_3.pdf',coverNote:'论文首页',
    author:'А. Г. Манаков',year:'2012',detail:'丛书：Псковский регионологический журнал，№ 14，22–35',url:'https://prj-pgpu.narod.ru/prj_14_3.pdf#page=6',
    intro:'文章讨论俄罗斯地理文化空间的分层划界。第 27 页图 2 将历史民族志区域与自然地带并列，区分十一个主区和两个次区。'},
  {id:'WW-BIB-RU-IEA-1967',title:'Русские. Историко-этнографический атлас',chinese:'俄罗斯人历史民族志图集',language:'ru',lang:'俄语',country:'俄罗斯',
    cover:'/library/book-covers/ru-iea-1967.webp',coverSource:'https://www.booksite.ru/fulltext/russkije/text1.pdf',
    org:'iea-ras',author:'Институт этнографии им. Н. Н. Миклухо-Маклая АН СССР',year:'1967',publisher:'Наука',place:'Москва',url:russianAtlas,
    detail:'副标题：Земледелие. Крестьянское жилище. Крестьянская одежда. Середина XIX — начало XX века',
    intro:'图集以十九世纪中叶至二十世纪初的俄罗斯族为研究对象，分农业、农民住宅和农民服饰三个主题。服饰图分别记录不同衣物的形制、面料及其分布。'}
];

for(const org of mapInstitutions){
  org.kind='institutions';
  org.curated=true;
  org.summaryOrigin='original-edited';
  for(const section of org.sections)section.origin='original-edited';
  org.names??=[{lang:org.lang,text:org.native},{lang:org.abbrLang||org.lang,text:org.abbr}];
  org.regionId='world-'+org.code;
  org.relatedLinks=mapBooks.filter(book=>book.org===org.id).map(book=>({href:'#/asset/'+book.id,label:book.title,category:'图书与文献'}));
  if(org.id==='ekgt'){
    org.relatedLinks.push({href:'#/region/world-440',label:'立陶宛民族志区域图',category:'地图'});
    for(const [key,{name}] of Object.entries(lithuaniaProfiles)){
      org.relatedLinks.push({href:'#/region/world-440/ethno/'+key.toLowerCase(),label:name,category:'民族志区域'});
    }
  }
}

export function includeMapBooks(db){
  const existing=new Map(db.records.map(r=>[r.id,r]));
  for(const book of mapBooks){
    const org=mapInstitutions.find(row=>row.id===book.org);
    const mapCatalog={mapLabel:book.mapLabel,reference:book.mapLabel?book.detail:undefined,mapHref:book.mapHref||(book.country==='世界'?'#/atlas':'#/region/world-'+({'日本':'392','波兰':'616','俄罗斯':'643','白俄罗斯':'112'})[book.country]),place:book.place,org:org&&{id:org.id,title:org.title,href:researchEntryHref(org)},url:book.url};
    const record=existing.get(book.id);
    // Earlier snapshots can already contain the bibliography but no cover.
    // Keep any uploaded cover and all local catalogue edits.
    if(record){
      if(book.article)record.documentType='journalArticle';
      // 只规范与旧版署名完全相同的名单，保留管理员后来改过的姓名及顺序。
      if(book.author?.includes('；')&&record.source?.author===book.author.replaceAll('；',', ')){
        record.source={...record.source,author:book.author};
      }
      if(book.cover&&!record.media?.length&&!record.thumbnail){
        record.media=[{path:book.cover,role:'source'}];
      }
      // The compact public index only keeps the image path.
      record.mapCatalog??=mapCatalog;
      if(record.mapCatalog.org?.id==='eth-icr'&&book.org==='eth-zurich')record.mapCatalog.org=mapCatalog.org;
      if(record.media?.[0]?.path===book.cover){
        record.coverNote??=book.coverNote;
        record.coverSource??=book.coverSource;
      }
      continue;
    }
    const notes=[book.publisher&&'出版社：'+book.publisher,'出版年：'+book.year,book.isbn&&'ISBN：'+book.isbn,
      book.pages&&'页数：'+book.pages,'语言：'+book.lang,book.detail,'简介：'+book.intro].filter(Boolean).join('\n');
    db.records.push({
      ...(book.article?{documentType:'journalArticle'}:{}),
      id:book.id,title:book.title,category:'其他',record_type:'object',collection_id:'costume_books',status:'已整理',revision:1,
      bookTitles:book.language==='zh'?{chinese:book.title,language:book.language}:{foreign:book.title,chinese:book.chinese,language:book.language},
      source:{author:book.author,year:book.year,url:book.url},notes,media:book.cover?[{path:book.cover,role:"source"}]:[],place:book.country,
      coverNote:book.coverNote,coverSource:book.coverSource,
      mapCatalog
    });
  }
}
