import {bookId as tumenasId,pdf as tumenasPdf} from './lt-xix.js';
export const plateDir='/assets/patterns/lt-op/';
const accessed='2026-12-30';
const ltURL='https://etalpykla.lituanistika.lt/object/LT-LDB-0001%3AJ.04~2003~1367161664617/J.04~2003~1367161664617.pdf';
const opURL='https://annaland.pl/download/attachment/8166/wzornik-haftow-opolskich-wersja-cyfrowa.pdf?v=1671090654';
const ltCatalog='https://www.lituanistika.lt/content/14882';
const opCatalog='https://annaland.pl/3498/wzornik-haftu-opolskiego-jest-juz-z-nami.html';
const article='Baltiškų juostų simbolių sistemos paieškos: nuo mokslinės interpretacijos iki autentiškos tradicinės liaudiškos tipologijos';
const journal='Acta Academiae Artium Vilnensis, 31';
const author='Vytautas Tumėnas';
const manual='Hafty opolskie. Wzornik / ścieg płaski wielobarwny';
const common={record_type:'object',status:'已整理',revision:1};
const lt={language:'lt',year:'2003',regionHref:'#/region/world-440',regionLabel:'立陶宛',site:'Lituanistika',accessed};
const pl={language:'pl',year:'2022',regionHref:'#/region/world-616',regionLabel:'波兰',site:'Stowarzyszenie Kraina św. Anny',accessed};
function image(key,label,width,height,originalUrl){
  return {role:'source',path:plateDir+key+'.png',label,width,height,originalUrl};
}
function publication(id,title,foreign,source,tagIds,cover){
  return {...common,id,title,category:'其他',collection_id:'costume_books',tagIds,date_text:source.year,
    bookTitles:{chinese:title,foreign,language:source.language},names:[{text:foreign,lang:source.language}],
    source:{...source,title:foreign},media:[cover]};
}
const first=image('lt-first','论文首页 · 第 21 页',901,1260,ltURL+'#page=1');
const paper={
  ...publication('WW-BIB-LT-TUMENAS-2003','探寻波罗的海织带的符号体系：从学术解释到传统民间分类',article,
    {...lt,url:ltURL,author,documentType:'J/OL'},['book-format-paper'],first),
  paper:{resources:[['全文',ltURL],['文献目录',ltCatalog]],readable:true,firstPage:first.path,pages:'21–38'},
  dc:{title:article,creator:[author],language:'lt',issued:'2003',identifier:ltURL,isPartOf:journal,
    type:['http://purl.org/dc/dcmitype/Text','http://purl.org/coar/resource_type/c_6501'],subject:[],
    bibliographicCitation:[author,article,journal,'2003','21–38'].join('. ')+'.'}
};
const book={
  ...publication('WW-BIB-PL-OPOLE-2022','奥波莱刺绣图谱：多色平绣',manual,
    {...pl,url:opCatalog,author:'Małgorzata Goc、Anna Kmita'},['book-format-illustrated'],
    image('op-first','封面',1012,1432,opURL+'#page=1')),
  notes:'出版地：Krapkowice\n出版年：2022\n语言：波兰语\n编辑：Lubomira Trojan\n平面设计、摄影与排版：Anna Kmita\n责任说明：PDF 第 55 页',
  readingLinks:[['发布方全文',opURL]]
};
function plate(parent,key,id,title,pdf,page,caption,size){
  const source={...parent.source,record_id:parent.id,pages:caption,url:pdf+'#page='+page};
  source.shortCitation=parent===paper?'Tumėnas（2003），第 29 页，表 10':'Hafty opolskie（2022），'+caption.replace(' · PDF','，');
  source.plateCitation=parent===paper
    ?author+'（2003）《'+parent.title+'》，第 29 页，表 10'
    :'《'+manual+'》（2022），'+caption;
  return {...common,id,category:'图像',title,collection_id:'lt-op-plates',date_text:source.year,
    tagIds:[source.regionHref.slice(9)],source,media:[image(key,caption,...size,source.url)]};
}
export const ltSheet=plate(paper,'lt-10','WW-IMG-LT-TUMENAS-10','立陶宛挑织带纹样类型 · 表 10',ltURL,9,'第 29 页 · 表 10（PDF 第 9 页）',[3009,4200]);
export const opSheet=plate(book,'op-06','WW-IMG-PL-OPOLE-06','奥波莱刺绣 · wzór_06 构件与色板',opURL,19,'wzór_06 · PDF 第 19 页',[2382,3368]);
export const opLayout=plate(book,'op-06-layout','WW-IMG-PL-OPOLE-06-LAYOUT','奥波莱刺绣 · wzór_06 组合图',opURL,20,'wzór_06 · PDF 第 20 页',[1786,2526]);
export const op08Sheet=plate(book,'op-08','WW-IMG-PL-OPOLE-08','奥波莱刺绣 · wzór_08 构件与色板',opURL,23,'wzór_08 · PDF 第 23 页',[2382,3368]);
export const op08Layout=plate(book,'op-08-layout','WW-IMG-PL-OPOLE-08-LAYOUT','奥波莱刺绣 · wzór_08 组合图',opURL,24,'wzór_08 · PDF 第 24 页',[1786,2526]);
export const op10Sheet=plate(book,'op-10','WW-IMG-PL-OPOLE-10','奥波莱刺绣 · wzór_10 构件与色板',opURL,27,'wzór_10 · PDF 第 27 页',[2382,3368]);
export const op10Layout=plate(book,'op-10-layout','WW-IMG-PL-OPOLE-10-LAYOUT','奥波莱刺绣 · wzór_10 组合图',opURL,28,'wzór_10 · PDF 第 28 页',[1786,2526]);
export const op12Sheet=plate(book,'op-12','WW-IMG-PL-OPOLE-12','奥波莱刺绣 · wzór_12 构件与色板',opURL,31,'wzór_12 · PDF 第 31 页',[2382,3368]);
export const op12Layout=plate(book,'op-12-layout','WW-IMG-PL-OPOLE-12-LAYOUT','奥波莱刺绣 · wzór_12 组合图',opURL,32,'wzór_12 · PDF 第 32 页',[1786,2526]);
export const op14Sheet=plate(book,'op-14','WW-IMG-PL-OPOLE-14','奥波莱刺绣 · wzór_14 构件与色板',opURL,35,'wzór_14 · PDF 第 35 页',[2382,3368]);
export const op14Layout=plate(book,'op-14-layout','WW-IMG-PL-OPOLE-14-LAYOUT','奥波莱刺绣 · wzór_14 组合图',opURL,36,'wzór_14 · PDF 第 36 页',[1786,2526]);
export const op16Sheet=plate(book,'op-16','WW-IMG-PL-OPOLE-16','奥波莱刺绣 · wzór_16 构件与色板',opURL,39,'wzór_16 · PDF 第 39 页',[2382,3368]);
export const op16Layout=plate(book,'op-16-layout','WW-IMG-PL-OPOLE-16-LAYOUT','奥波莱刺绣 · wzór_16 组合图',opURL,40,'wzór_16 · PDF 第 40 页',[1786,2526]);
export const op17Sheet=plate(book,'op-17','WW-IMG-PL-OPOLE-17','奥波莱刺绣 · wzór_17 构件与色板',opURL,41,'wzór_17 · PDF 第 41 页',[2382,3368]);
export const op17Layout=plate(book,'op-17-layout','WW-IMG-PL-OPOLE-17-LAYOUT','奥波莱刺绣 · wzór_17 组合图',opURL,42,'wzór_17 · PDF 第 42 页',[1786,2526]);
export const op18Sheet=plate(book,'op-18','WW-IMG-PL-OPOLE-18','奥波莱刺绣 · wzór_18 构件与色板',opURL,43,'wzór_18 · PDF 第 43 页',[2382,3368]);
export const op18Layout=plate(book,'op-18-layout','WW-IMG-PL-OPOLE-18-LAYOUT','奥波莱刺绣 · wzór_18 组合图',opURL,44,'wzór_18 · PDF 第 44 页',[1786,2526]);
export const op19Sheet=plate(book,'op-19','WW-IMG-PL-OPOLE-19','奥波莱刺绣 · wzór_19 构件与色板',opURL,45,'wzór_19 · PDF 第 45 页',[2382,3368]);
export const op19Layout=plate(book,'op-19-layout','WW-IMG-PL-OPOLE-19-LAYOUT','奥波莱刺绣 · wzór_19 组合图',opURL,46,'wzór_19 · PDF 第 46 页',[1786,2526]);
export const op20Sheet=plate(book,'op-20','WW-IMG-PL-OPOLE-20','奥波莱刺绣 · wzór_20 构件与色板',opURL,47,'wzór_20 · PDF 第 47 页',[2382,3368]);
export const op20Layout=plate(book,'op-20-layout','WW-IMG-PL-OPOLE-20-LAYOUT','奥波莱刺绣 · wzór_20 组合图',opURL,48,'wzór_20 · PDF 第 48 页',[1786,2526]);

const monograph={
  ...publication(tumenasId,'立陶宛传统挑织带纹样：类型学与语义学','Lietuvių tradicinių rinktinių juostų ornamentas: tipologija ir semantika',
    {...lt,year:'2002',url:tumenasPdf,author,documentType:'M/OL'},['book-format-illustrated'],
    image('lt-2002','扉页',911,1200,tumenasPdf+'#page=2')),
  coverNote:'原书扉页',coverSource:tumenasPdf+'#page=2',catalogUrl:'https://www.lituanistika.lt/content/78613',
  notes:['出版地：Vilnius','出版社：Diemedis','出版年：2002','丛书：Lietuvos etnologija','册次：9','ISBN：9986-23-102-7','ISSN：1392-4028','版印说明：扉页和版权页纪年 2002，书末编目记为 2003，签印日期 2003-03-18。','语言：立陶宛语'].join('\n'),
  related_ids:['WW-PAT-LT-10',paper.id],
  readingSources:[{record_id:paper.id,url:ltURL+'#page=9',pages:'第 28–29 页，表 10'}],
  readingLinks:[['全文',tumenasPdf],['表 XIX · 第 82–84 页',tumenasPdf+'#page=81'],['版权页',tumenasPdf+'#page=3'],['书末出版记录',tumenasPdf+'#page=279']]
};
// 2003 table 10 → comparable drawings in 2002 table XIX, not identical numbering.
export const regionalTypes={
  '01':1,'02':2,'03':3,'04':4,'05':5,'06':6,'07':7,'08':8,'09':9,
  '11':10,'13':12,'14':13,'15':14,'16':15,'17':16,'18':17,'19':18,
  '20':19,'21':20,'22':21,'23':22,'24':23,'25':24,'26':25,'27':27,
  '29':28,'30':29,'32':31,'33':32,'34':33,'35':34,'36':35,'37':36,'38':37
};
export const cataloguedLT=["01","02","03","04","05","07","13","14","16","17","18","19","22","23","24","25","26","27","29","30","32","33","34","35","37","38"];
for(const record of [paper,monograph,ltSheet]){
  record.related_ids=[...record.related_ids||[],...cataloguedLT.map(n=>'WW-PAT-LT-10-'+n)];
}
for(const [group,sheet,layout,letters] of [
  ['14',op14Sheet,op14Layout,'ABCDE'],['16',op16Sheet,op16Layout,'ABCDE'],
  ['17',op17Sheet,op17Layout,'ABCD'],['18',op18Sheet,op18Layout,'ABCDEF'],
  ['19',op19Sheet,op19Layout,'ABC'],['20',op20Sheet,op20Layout,'ABC']
]){
  const ids=[...letters].map(n=>'WW-PAT-PL-OPOLE-'+group+'-'+n);
  sheet.related_ids=layout.related_ids=ids;
  book.related_ids=[...book.related_ids||[],...ids];
}
export const ltOpRecords=[paper,monograph,book,ltSheet,opSheet,opLayout,op08Sheet,op08Layout,op10Sheet,op10Layout,op12Sheet,op12Layout,op14Sheet,op14Layout,op16Sheet,op16Layout,op17Sheet,op17Layout,op18Sheet,op18Layout,op19Sheet,op19Layout,op20Sheet,op20Layout];

// The Polish booklet numbers the plates. Component labels in both languages are editorial.
export const plateNames={
  'lt-10-10':["斜线","įstrižainė"],
  'lt-10-11':["带方格斜线","įstrižainė su langučiais"],
  'lt-10-15':["两顶饰山羊蹄形心纹的菱形","rombas su ožkanagučiais-širdelėmi viršūnėse"],
  'lt-10-18':["云杉形括纹间的基本纹","elementarūs raštai tarp eglutinių skliaustelių"],
  'lt-10-20':["小耙","grėbliukas"],
  'lt-10-21':["折齿小耙","grėbliukas su užlaužtais dantukais"],
  'lt-10-30':["齿状菱形","danteliuotas rombas"],
  'lt-10-33':["方形伸枝菱形","rombas su kvadratinėmis ataugėlėmis"],
  'lt-10-36':["齿形折线","dantytas zigzagas"],
  'lt-10-37':["卍形玫瑰","svastikinė roželė"],
  'lt-10-04':["十字点饰菱形","rombas su kryžiuku bei taškučiais"],
  'lt-10-05':["小蛙与小龟","varlytė, vėžliukas"],
  'lt-10-06':["带钩屋顶","stogelis su kabliukais"],
  'lt-10-08':["双顶伸枝菱形","rombas su ataugėlėmis dviejose viršūnėse"],
  'lt-10-09':["小云杉","eglutė"],
  'op-17-a':["多瓣花","Kwiat wielopłatkowy"],
  'op-17-b':["圆心五瓣花","Kwiat pięciopłatkowy z okrągłym środkiem"],
  'op-17-c':["左侧卷枝双叶","Dwa listki z zawijasem po lewej stronie"],
  'op-17-d':["中间双叶","Para listków pośrodku"],
  'op-18-a':["左侧四瓣花","Kwiat czteropłatkowy po lewej stronie"],
  'op-18-b':["中间六瓣花","Kwiat sześciopłatkowy pośrodku"],
  'op-18-c':["右侧五瓣花","Kwiat pięciopłatkowy po prawej stronie"],
  'op-18-d':["四瓣小花","Mały kwiat czteropłatkowy"],
  'op-18-e':["双卷枝","Para zawijasów"],
  'op-18-f':["三叶组合","Układ trzech listków"],
  'op-19-a':["环心十二瓣花","Kwiat dwunastopłatkowy z pierścieniem kółek"],
  'op-19-b':["八瓣花","Kwiat o ośmiu płatkach"],
  'op-19-c':["双叶枝组合","Układ dwóch gałązek z listkami"],
  'op-20-a':["十瓣花","Kwiat o dziesięciu płatkach"],
  'op-20-b':["扇形五瓣花","Wachlarzowaty kwiat pięciopłatkowy"],
  'op-20-c':["锯齿叶组合","Układ listków o ząbkowanych brzegach"],

  'lt-10-01':["菱形","rombas"],
  'lt-10-02':["小十字","kryžiukas"],
  'lt-10-03':["小玫瑰","roželė"],
  'lt-10-07':["小马","žirgeliai"],
  'lt-10-13':["屋顶","stogelis"],
  'lt-10-14':["帕涅瓦拉","panevala"],
  'lt-10-16':["马头","arklio galvutė"],
  'lt-10-17':["五格十字","penkialangis kryžiukas"],
  'lt-10-19':["耙齿十字","grėbliukinis kryžius"],
  'lt-10-22':["横向折线","skersinis zigzagas"],
  'lt-10-23':["四个 V 形组成的十字","keturių V raidžių pavidalo kryžiukas"],
  'lt-10-24':["星形十字","žvaigždinis kryžiukas"],
  'lt-10-25':["星形小蟹","žvaigždinis vėžlelis"],
  'lt-10-26':["猫足","katpėdėlė"],
  'lt-10-27':["回折纹","meandras"],
  'lt-10-29':["山羊蹄","ožkanagutis"],
  'lt-10-32':["纵向折线","išilginis zigzagas"],
  'lt-10-34':["小蛇","žalčiukas"],
  'lt-10-35':["卍形与半卍形","svastika, pusinė svastika"],
  'lt-10-38':["卍形小蟹","svastikinis vėžlelis"],
  'op-06-a':["主花","Kwiat główny"],
  'op-06-b':["小花枝","Gałązka z małym kwiatem"],
  'op-06-c':["中叶","Środkowy liść"],
  'op-06-d':["三瓣叶","Liść trójklapowy"],
  'op-08-a':["主花","Kwiat główny"],
  'op-08-b':["左侧花苞","Pąk po lewej stronie"],
  'op-08-c':["中间小花","Środkowy kwiatek"],
  'op-08-d':["三叶枝","Gałązka z trzema liśćmi"],
  'op-10-a':["主花","Kwiat główny"],
  'op-10-b':["白花","Biały kwiat"],
  'op-10-c':["花苞与双叶","Pąk z dwoma liśćmi"],
  'op-10-d':["三叶枝","Gałązka z trzema liśćmi"],
  'op-12-a':["花苞","Pąk"],
  'op-12-b':["红花","Czerwony kwiat"],
  'op-12-c':["白花","Biały kwiat"],
  'op-12-d':["双叶","Para liści"],
  'op-14-a':["层瓣主花","Kwiat główny z wieloma warstwami płatków"],
  'op-14-b':["双叶小花","Kwiat na łodyżce z dwoma liśćmi"],
  'op-14-c':["带叶脉的长叶","Podłużny liść z żyłkami"],
  'op-14-d':["六瓣花枝","Gałązka z sześciopłatkowym kwiatem"],
  'op-14-e':["点饰双叶","Para listków z kropkami"],
  'op-16-a':["八瓣花","Kwiat o ośmiu płatkach"],
  'op-16-b':["四叶组合","Układ czterech listków"],
  'op-16-c':["左侧叶枝","Gałązka z listkami po lewej stronie"],
  'op-16-d':["卷纹菱格边饰","Bordiura z rombową kratką i zawijasami"],
  'op-16-e':["圆孔四瓣花","Kwiat o czterech płatkach z okrągłym otworem"]
};
export const labels=Object.fromEntries(Object.entries(plateNames).map(([key,names])=>[key,names.join(' · ')]));
