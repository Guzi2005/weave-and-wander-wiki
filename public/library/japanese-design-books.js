// The ISBN is from the publisher. The month, pagination and NDL ID are volume-specific.
const volumes=[
  ["源氏物語","源氏物语","从《源氏物语》五十四帖中的场景追查题材。可将画中服饰与借用故事情节的器物装饰分别记录。","9784879405524","2001-09",193,"000003045108"],
  ["秋草","秋草","以萩、芒草、女郎花、桔梗、藤袴、瞿麦等为线索，比较不同秋草的形态和组合。","9784879405531","2001-10",206,"000003053991"],
  ["牡丹・椿","牡丹与山茶","并列牡丹和山茶两类花木。出版社介绍追述牡丹题材从唐代中国传入后在日本逐渐流行的过程。","9784879405548","2002-02",204,"000003630987"],
  ["桜","樱花","以樱花为主，按作品查找樱花盛放、散落等时相的表现。可与第七卷的梅花对读。","9784879405555","2002-01",202,"000003630988"],
  ["鳥・蝶・虫","鸟、蝶与昆虫","可从鸟、蝶和其他昆虫的名称入手查纹样，再比对不同工艺中翅纹、触角和身体轮廓的处理。","9784879405562","2002-08",208,"000003678281"],
  ["伊勢物語・詩歌・能楽","伊势物语、诗歌与能乐","题材来自《伊势物语》、诗歌和能乐。适合查找同一文学或表演题材怎样进入工艺图案。","9784879405579","2002-04",195,"000003664685"],
  ["松・竹・梅","松、竹、梅","收松、竹、梅三种题材。出版社介绍以《万叶集》中的咏梅为线索讨论梅在日本的接受。查阅时可区分单独梅纹、折枝与三友合组。","9784879405586","2001-12",198,"000003066187"],
  ["人","人物","以人物形象为中心，兼及游艺活动。人物自身所穿衣物和以人物作花样的衣料可分别检索。","9784879405593","2002-10",211,"000004144803"],
  ["藤・柳・春夏草","藤、柳与春夏草花","并列藤、柳和春夏草花。藤花下垂的轮廓及其文学关联，可与第二卷的秋草组合比较。","9784879405609","2002-03",198,"000003664687"],
  ["獣・魚・貝","兽、鱼与贝","从兽、鱼、贝等题材看工艺图案。出版社节选还讨论马具、刀装具等器物上的时令意匠。","9784879405616","2002-09",205,"000003678285"],
  ["菊・紅葉","菊与红叶","并录菊和红叶，便于区分菊瓣的放射式排布、红叶的叶形，以及两者在秋景中的配合。","9784879405623","2001-11",197,"000003053992"],
  ["風月山水","风月山水","汇集风月和山水景物。可从山形、月轮和水流等构图线索，对读绘画与工艺图案。","9784879405630","2002-07",202,"000003678286"],
  ["吉祥","吉祥","讨论日本的吉祥题材及其与传入图式的关系。可循凤凰等瑞鸟的名称，核对具体作品的年代与载体。","9784879405647","2002-05",205,"000003664688"],
  ["五穀・蔬菜・果実","五谷、蔬菜与果实","按作物和果实查找题材。除了辨认单一植物，还可追查多种果蔬组合时采用的构图。","9784879405654","2002-06",202,"000003678287"],
  ["器物","器物","把器物本身作为图像题材。可将图案中描绘的器物与承载图案的器物或织物分别著录。","9784879405661","2002-11",202,"000004036891"],
  ["縞・格子・割付","条纹、格子与连续纹","附全十六卷总索引。出版社节选以能装束中的厚板为例，讨论条带颜色、宽窄和织物组织怎样共同形成条纹与格子。","9784879405678","2002-12",199,"000004036901"]
];
const base='https://www.artbooks-shikosha.com/shop/1104/';
const ndl=id=>'https://ndlsearch.ndl.go.jp/books/R100000002-I'+id;
const format=['book-format-illustrated'];
function record({key,title,original,author,credits,place,publisher,date,description,cover,catalogUrl,links,series,part,edition,pages,isbn,reader,extra=[]}){
  const fields=[...credits,['出版地',place],['出版社',publisher],['出版日期',date],['版次',edition],['丛书',series],['册次',part],['ISBN',isbn],['页数',pages],['语言','日语'],['简介',description]];
  return {
    id:'WW-BIB-'+key,title,bookTitles:{chinese:title,foreign:original,language:'ja'},
    names:extra.map(text=>({lang:'ja',text})),collection_id:'costume_books',category:'其他',status:'已整理',
    record_type:'object',revision:1,tagIds:[...format],aiSections:['intro','catalog'],
    source:{title:original,author,year:date.slice(0,4),place,language:'ja',documentType:reader?'M/OL':'M',url:reader||catalogUrl,...(reader?{readerPath:reader}:{})},
    media:cover?[{path:'/library/book-covers/'+cover+'.webp',label:'封面',role:'source'}]:[],
    ...(key.startsWith('REKIHAKU-CATALOG-')?{coverNote:links.at(-1)[0],coverSource:links.at(-1)[1]}:{}),
    catalogUrl,readingLinks:links,notes:fields.filter(([,value])=>value).map(([k,v])=>k+'：'+v).join('\n')
  };
}
const designs=volumes.map(([name,cn,description,isbn,date,pages,id],i)=>{
  const n=i+1;
  return record({key:'NIHON-DESIGN-'+n,title:'日本设计 · '+cn,original:'日本のデザイン '+n+'　'+name,
    author:'吉岡幸雄',credits:[['编者','吉岡幸雄']],place:'京都',publisher:'紫紅社',date,pages,isbn,
    edition:'新装普及版',series:'日本设计',part:'第 '+n+' 卷',description,cover:'nihon-design-'+n,
    catalogUrl:ndl(id),extra:['日本のデザイン：日本の意匠 第'+n+'巻'],
    links:[['出版社 · 简介与试读',base+isbn+'.html'],['全 16 卷目录',base]]});
});
const cuts=record({key:'TAISHO-CUTS-2012',title:'创作应用插图集 · 女子师范生收集的大正图案',
  original:'創作応用カット図案集：女子師範学生があつめた大正ロマン',author:'小山知弘；三好一',credits:[['编著','小山知弘'],['编者','三好一']],
  place:'京都',publisher:'紫紅社',date:'2012-09',pages:240,isbn:'9784879406064',edition:'复刻版',cover:'taisho-cuts',
  catalogUrl:ndl('023877702'),links:[['出版社 · 目录与试读',base+'9784879406064.html']],
  extra:['創作應用カット圖案集'],description:'1918 至 1924 年间，女子师范学校的学生按暑假作业要求，从报刊、广告等处收集小插图。复刻本收录 1,677 幅插图，并追查部分图案的刊载出处。它记录了学生怎样学习图案设计，不能据此认定图案曾用于校服。'});
const edo=[
  [1014339,'1918-04-05',5,12,'同一册并置小袖全形、局部和文字解说。查图时先看衣身外形，再对照花样在衣片上的位置。'],
  [1014341,'1918-06-15',6,11,'第六幅扫描可见花叶在长条形画面中交叠。第九幅的枝花占据局部，第十幅可见整件衣装的分布。'],
  [1014345,'1918-12-05',9,11,'第九幅扫描并列交叉线和花叶等图形，下一幅可见花样集中于衣身下部的例子。可对照局部单元与整衣构图。'],
  [1014347,'1920-04-15',7,11,'第七幅扫描呈现衣形、袖幅和下摆的纹样分布，末两幅图版可供对看枝叶和曲线的转折。']
].map(([pid,date,scan,imprint,description],i)=>{
  const reader='https://dl.ndl.go.jp/pid/'+pid;
  return record({key:'EDO-DRESS-'+(i+1),title:'江户时代衣服纹样集 · 第 '+(i+1)+' 辑',original:'江戸時代衣服文様集 第'+(i+1)+'輯',
    author:'風俗研究會',credits:[['编者','風俗研究會']],place:'京都',publisher:'芸艸堂',date,series:'江户时代衣服纹样集',part:'第 '+(i+1)+' 辑',
    description:description+' 国立国会图书馆所示为黑白影像。',cover:'edo-dress-'+(i+1),reader,
    catalogUrl:'https://ndlsearch.ndl.go.jp/books/R100000039-I'+pid,
    links:[['图版 · 第 '+scan+' 幅扫描',reader+'/1/'+scan],['版权页',reader+'/1/'+imprint],['全 4 辑书目',ndl('000000581342')]]});
});
// 振兴会旧目录中已售罄的几册，按旧书店逐册的封面、原题、编号及出版年核对。
const catalogUsed={1:83211846,2:76180867,3:83211750,4:83211684,5:46669759};
const catalogShop={6:152965101,7:152965332,8:152965347,9:152965358,10:152965364,11:152965382,12:167439355,13:180229578,14:186517078};
const history=[
  [1,'落合計策縄文時代遺物コレクション','落合计策收藏 · 绳文时代遗物','2001-03',341,'000003576308','第一册以落合计策收藏为单位编排绳文时代遗物。同系列第十一、十二册则按出土遗址查找。'],
  [3,'紀州徳川家伝来楽器コレクション','纪州德川家传世乐器收藏','2004-03',414,'000007509065','以纪州德川家传世乐器为对象。与第十三册生田收藏中的鼓胴对读时，可以分别检索乐器整体和鼓身部件。'],
  [4,'瓦コレクション','古瓦收藏','2006-02',267,'000008340470','以馆藏古瓦为主题。比对器表纹饰和染织花纹时，可同时记录材料、施纹位置和边界形状。'],
  [6,'弥生青銅器コレクション','弥生青铜器收藏','2009-03',253,'000010098822','收录弥生时期青铜器。馆方销售目录列 2008 年，国会图书馆与大学联合目录的出版记录均为 2009 年 3 月。此处依馆藏本著录。',
   [['发行目录 · 目次','https://www.rekishin.or.jp/yayoiseidoukimokuzi.jpg']]],
  [7,'死絵','死绘 · 役者追悼版画','2010-02','246，另编 5','000010790784','歌舞伎演员去世后，出版者将其肖像与讣告、追悼信息合成锦绘。图版从第 5 页开始。2016 年的莱顿与历博合藏图录另收后续入藏作品。',
   [['发行目录 · 目次','https://www.rekishin.or.jp/siniemokuzi.jpg'],['两馆合藏图录 · 编纂缘起','https://archive.rekihaku.ac.jp/research/list/joint/2010/siebold/jp/oc/oc20160318.html']]],
  [8,'古墳関連資料','古坟相关资料','2012-03',169,'023571191','按古坟相关资料编成的图录。馆方另提供原书目录影像，可依目录回查器物和图版位置。',
   [['发行目录 · 目次','https://www.rekishin.or.jp/kohunkanrenmokuzi.jpg']]],
  [11,'亀ヶ岡遺跡・是川遺跡縄文時代遺物','龟冈遗址与是川遗址的绳文时代遗物','2015-03',283,'026340753','分列龟冈、是川两处遗址的绳文时代遗物。国会图书馆馆藏本著录 283 页，发行目录列 284 页，两者的计页差异待核。',
   [['发行目录 · 目次','https://www.rekishin.or.jp/kamegaokaisekimokuji.jpg']]],
  [12,'槻の木遺跡出土品','槻之木遗址出土品','2022-03',165,'032105080','第十二册以槻之木遗址为单位整理出土品。与按收藏人归组的第一册合查时，宜保留出土地点与收藏来源两个字段。'],
  [13,'生田コレクション 鼓胴','生田收藏 · 鼓胴','2024-03',183,'033460966','以生田收藏的鼓身为对象。大学图书馆联合目录采用「鼓胴：生田コレクション」的题名次序。'],
  [14,'棟梁鈴木家資料江戸城御殿造営関係絵図面','铃木家匠师资料 · 江户城御殿营建图纸','2025-03',152,'034058240','整理匠师铃木家传下的江户城御殿营建图纸。原题中的「絵図面」指建筑营建资料，检索时可据此与衣装雏形图区分。'],
  [2,'野村コレクション小袖屏風','野村收藏 · 小袖屏风','2002-03',263,'000003576310','以野村收藏的小袖屏风为对象。馆藏 H-936 的说明列出多处能够与野村屏风互相参照的残片，保留了查找相关织物的馆藏号。',
   [['馆藏对照 · H-936','https://khirin.rekihaku.ac.jp/pid/nmjh_collection/H-936.html'],['大学馆藏书目','https://ci.nii.ac.jp/ncid/BA56769492']]],
  [5,'武具コレクション','武具收藏','2007-03',209,'000009203630','收录多组日本及海外武具资料，附分类目录与索引。可与《日本设计》兽、鱼与贝卷中有关武具装饰的讨论对读。',
   [['馆方发行目录 · 目次','https://www.rekishin.or.jp/bugumokuzi.jpg']]],
  [9,'野村コレクション服飾 1','野村收藏 · 服饰（一）','2013-03',345,'024368918','第一册从江户前期的意匠谈起，分列绞染与刺绣、描绘、糊防染、婚礼衣装等，并附小袖尺寸资料。',
   [['目录影像','https://www.rekishin.or.jp/nomuramokuzi.jpg']]],
  [10,'野村コレクション服飾 2','野村收藏 · 服饰（二）','2014-03',355,'025398932','第二册收公家、武家意匠以及格子、条纹和絣，另列儿童服饰、带与能装束。依馆方藏品记录，图 247 至 249 可对看矢絣振袖与细格子组合。第 308–309 页图 314 为麻叶、七宝、梅竹合组的带。',
   [['目录影像','https://www.rekishin.or.jp/nomura2mokuji.jpg'],...[1098,1095,1089,273].map((id,i)=>['馆藏记录 · 图 '+[247,248,249,314][i],'https://khirin.rekihaku.ac.jp/pid/nmjh_collection/H-35-'+id+'.html'])]]
].sort((a,b)=>a[0]-b[0]).map(([n,original,title,date,pages,id,description,links=[]])=>record({
  key:'REKIHAKU-CATALOG-'+n,title,original,author:'国立歴史民俗博物館',credits:[['编者','国立歴史民俗博物館']],
  place:'佐仓',publisher:n===5?'歴史民俗博物館振興会':(n>=6&&n!==13?'人間文化研究機構':'')+'国立歴史民俗博物館',
  date,pages,description,series:'国立历史民俗博物馆资料图录',part:'第 '+n+' 册',
  cover:'rekihaku-'+n,catalogUrl:ndl(id),extra:['国立歴史民俗博物館資料図録 '+n],
  links:[...links,['国会图书馆 · 分册书目',ndl(id)],['大学图书馆 · 丛书总目','https://ci.nii.ac.jp/ncid/BA56769390'],
    catalogShop[n]?['馆方书店 · 封面','https://rekihakushop.shop-pro.jp/?pid='+catalogShop[n]]:
      ['ハモニカ古書店 · 书影','https://hamonika-koshoten.com/?pid='+catalogUsed[n]]]
}));
// The 2016 catalogue has no volume number and supplements the holdings in volume 7.
const shinie=record({
  key:'SHINIE-2016',title:'死绘 · 莱顿与日本国立历史民俗博物馆藏品',original:'ライデン国立民族学博物館・国立歴史民俗博物館所蔵 死絵',
  author:'国立歴史民俗博物館',credits:[['编者','国立歴史民俗博物館']],place:'佐仓',publisher:'人間文化研究機構国立歴史民俗博物館',
  date:'2016-03-18',pages:160,cover:'rekihaku-shinie',catalogUrl:'https://ndlsearch.ndl.go.jp/books/R100000136-I1970586434869242503',
  description:'第一部分为莱顿国立民族学博物馆所藏的歌舞伎演员追悼版画，第二部分收入日本国立历史民俗博物馆在 2010 年《死绘》出版后收藏、前册未载的作品。目录将图版与解说、翻刻分列。馆方销售页记 160 页。',
  links:[['历博 · 编纂缘起与发行日期','https://archive.rekihaku.ac.jp/research/list/joint/2010/siebold/jp/oc/oc20160318.html'],
    ['目录 · 一页','https://archive.rekihaku.ac.jp/research/list/joint/2010/siebold/img/oc20160318/oc20160318.pdf'],
    ['馆方书店 · 封面','https://rekihakushop.shop-pro.jp/?pid=152965461'],['前编 · 图录第 7 册',ndl('000010790784')]]
});
// The six volumes share a single set ISBN. Preserve the source's leaf numbers.
const colors=[
  ['古代の色','古代之色','古代的染色样本。全套贴有 1395 枚织物小样，沿时代排列。第一卷馆目记 20 枚。'],
  ['平安時代の色（一） 重色目','平安时代之色（一）','本卷与下一卷合录「重色目」。从单色转入配色时，可循原名核对不同织物的组合。馆目记第 22 至 67 枚。'],
  ['平安時代の色（二） 重色目','平安时代之色（二）','续收「重色目」。馆目记第 68 至 87 枚，承接第二卷。引用配色时宜同时记录卷次和布样编号。'],
  ['平安時代の色（三） 襲色目・古代から中世の色概観','平安时代之色（三）','收「襲色目」及古代至中世色彩概观。馆目记第 89 至 122 枚。核对衣装叠色时，可与第二、三卷的「重色目」分开查阅。'],
  ['江戸の色','江户之色','收江户时期色样，馆目记第 124 至 168 枚。出版社指出，全套主要染在丝质羽二重上，江户的一枚绀染样本使用棉布。'],
  ['解説書','解说书','解说前五卷的染色材料、配色与历史变迁。出版社标为 256 页，横滨市立图书馆的分册目录记为 239 页。两种记录并存，尚待原书核页。']
].map(([name,cn,description],i)=>{
  const n=i+1,part=n===6?'别卷':'第 '+n+' 卷',catalogUrl='https://ndlsearch.ndl.go.jp/books/R100000001-I'+(14211113921534+n);
  const book=record({
    key:'SHIKISAI-TAIKAN-'+n,title:'日本色彩大鉴 · '+cn,original:'日本色彩大鑑 '+(n===6?'別巻':'第'+n+'巻')+'　'+name,
    author:'松本宗久',credits:[['著者','松本宗久'],['全套书号','ISBN 978-4-309-90217-3']],place:'东京',publisher:'河出書房新社',
    date:'1993-11',series:'日本色彩大鉴',part,description,catalogUrl,
    links:[['分册馆藏',catalogUrl],['国会图书馆 · 全套细目',ndl('000002351874')],['出版社 · 全套说明与装帧','https://www.kawade.co.jp/np/isbn/9784309902173']]
  });
  // 同一套实物的六个视窗，依照书签上的卷次定位。出版社合照仍作第二张。
  const coverSource='https://auctions.yahoo.co.jp/jp/auction/r1242123829';
  return {...book,tagIds:[...(n===6?[]:format),'book-subject-color','book-subject-ethnic-color'],
    coverSource,coverNote:'Yahoo!オークション · A-0064',
    media:[
      {path:'/library/book-covers/shikisai-'+n+'.svg',role:'source',label:'封面',originalUrl:coverSource},
      {path:'/library/book-covers/shikisai-set.webp',role:'source',label:'河出書房新社 · 全套装帧（五卷及别卷合照）'}
    ]};
});
export const japaneseDesignBooks=[...edo,...designs,cuts,...history,shinie,...colors];

// Use the catalogued pagination. Publishers sometimes count the unnumbered leaves.
const monyoPublisher='https://shikaku-d.stores.jp/items/680a0dab80278e1febee46a5';
export const costumeMotifBooks=[
  {key:'KIMONO-2005',title:'明治、大正、昭和的和服纹样图鉴',original:'明治・大正・昭和に見るきもの文様図鑑',
    author:'弓岡勝美',credits:[['编者','弓岡勝美'],['监修','長崎巌']],date:'2005-06',publisher:'平凡社',pages:270,isbn:'9784582620399',
    extra:['きもの文様図鑑'],catalogUrl:ndl('000007808357'),coverSource:'https://www.kinokuniya.co.jp/f/dsg-01-9784582620399',coverNote:'纪伊国屋书店 · 纸本书影',
    links:[['昭和馆 · 分类目录','https://search.showakan.go.jp/search/book/detail.php?material_cord=000047494']]},
  ...['上','下'].map((vol,i)=>({
    key:'MONYO-2024-'+(i+1),title:'日本纹样事典（'+vol+'卷）',original:'知って納得！はじめての文様の世界 日本の文様事典 '+vol+'巻',
    author:'早坂優子',credits:[['作者','早坂優子'],['编者','視覚デザイン研究所']],date:'2024-12',publisher:'視覚デザイン研究所',pages:[158,184][i],isbn:['9784881082997','9784881083000'][i],
    series:'日本の文様事典',part:vol+'巻',catalogUrl:ndl(['033800181','033800183'][i]),extra:['日本の文様事典 '+vol+'巻'],
    coverSource:'https://www.hanmoto.com/bd/isbn/'+['9784881082997','9784881083000'][i],coverNote:'版元ドットコム · '+vol+'卷书影',
    links:[['出版社 · 上下卷与样页（计页 '+[159,185][i]+' 页）',monyoPublisher]]
  })),
  {key:'MONYO-PIE-2013',title:'日本的纹样',original:'日本の文様',author:'濱田信義',credits:[['编者','濱田信義'],['译者','ルーシー・マクレリー']],
    date:'2013-08-20',publisher:'パイインターナショナル',pages:195,isbn:'9784756244246',catalogUrl:ndl('024732353'),
    coverSource:'https://pie.co.jp/book/i/4424/',coverNote:'PIE · 书影与样页（计页 192 页）',
    links:[['责任者 · 历博论文第 161 页文献 36','https://rekihaku.repo.nii.ac.jp/record/2562/files/kenkyuhokoku_220_07.pdf#page=25']]},
  {key:'IROHA-2010',title:'和服纹样事典伊吕波',original:'着物文様事典いろは：明治・大正・昭和の着物、帯の図柄',author:'弓岡勝美',
    credits:[['编者','弓岡勝美'],['监修','藤井健三']],date:'2010-03',publisher:'ピエ・ブックス',pages:263,isbn:'9784894448322',
    catalogUrl:'https://ci.nii.ac.jp/ncid/BB01959474',coverSource:'https://pie.co.jp/book/i/832/',coverNote:'PIE · 书影与样页（计页 256 页）',links:[]}
].map(item=>{
  const {coverNote,coverSource}=item;
  const links=[['馆藏书目 · 著录页数依据',item.catalogUrl],...item.links,[coverNote,coverSource]];
  return {...record({...item,place:'东京',cover:item.key.toLowerCase(),links}),coverNote,coverSource};
});
