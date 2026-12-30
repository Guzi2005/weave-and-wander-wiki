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
const monograph={
  ...publication(tumenasId,'立陶宛传统挑织带纹样：类型学与语义学','Lietuvių tradicinių rinktinių juostų ornamentas: tipologija ir semantika',
    {...lt,year:'2002',url:tumenasPdf,author,documentType:'M/OL'},['book-format-illustrated'],
    image('lt-2002','扉页',911,1200,tumenasPdf+'#page=2')),
  coverNote:'原书扉页',coverSource:tumenasPdf+'#page=2',catalogUrl:'https://www.lituanistika.lt/content/78613',
  notes:['出版地：Vilnius','出版社：Diemedis','出版年：2002','丛书：Lietuvos etnologija','册次：9','ISBN：9986-23-102-7','ISSN：1392-4028','版印说明：扉页和版权页纪年 2002，书末编目记为 2003，签印日期 2003-03-18。','语言：立陶宛语'].join('\n'),
  related_ids:['WW-PAT-LT-10',paper.id],
  readingLinks:[['全文',tumenasPdf],['表 XIX · 第 82–84 页',tumenasPdf+'#page=81'],['版权页',tumenasPdf+'#page=3'],['书末出版记录',tumenasPdf+'#page=279']]
};
export const ltOpRecords=[paper,monograph,book,ltSheet,opSheet,opLayout,op08Sheet,op08Layout,op10Sheet,op10Layout,op12Sheet,op12Layout];

export const labels={
  'lt-10-03':'roželė','lt-10-14':'panevala','lt-10-23':'keturių V raidžių pavidalo kryžiukas',
  'op-12-a':'花苞','op-12-b':'红花','op-12-c':'白花','op-12-d':'双叶',
  'lt-10-01':'rombas','lt-10-02':'kryžiukas','lt-10-22':'skersinis zigzagas',
  'op-10-a':'主花','op-10-b':'白花','op-10-c':'花苞与双叶','op-10-d':'三叶枝',
  'lt-10-07':'žirgeliai','lt-10-24':'žvaigždinis kryžiukas','lt-10-32':'išilginis zigzagas',
  'op-08-a':'主花','op-08-b':'左侧花苞','op-08-c':'中间小花','op-08-d':'三叶枝',
  'lt-10-17':'penkialangis kryžiukas','lt-10-19':'grėbliukinis kryžius','lt-10-25':'žvaigždinis vėžlelis',
  'op-06-a':'主花','op-06-b':'小花枝','op-06-c':'中叶','op-06-d':'三瓣叶'
};
