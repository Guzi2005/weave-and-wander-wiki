const catalogue='https://www.ecsponline.com/goods.php?id=193738';
const designSource='https://www.ecsponline.com/book/2018/f300/9787030568892-001001-fcv_pm300.jpg';
const seriesPhoto='https://www.ecsponline.com/book/2018/lt/9787030568892-001001-fcv_lt.jpg';
const seriesCopyright='https://www.ecsponline.com/book/2018/bq/9787030568892-001001-cp.jpg';
const refs='https://jf2.hep.com.cn/4795f53209fe47aa81c0a8b7e4d2d7ff.pdf#page=7';
const huichang='https://search.megbook.com.tw/mall/detail.jsp?proID=4065317';
const books=[
  ['WANG-TUZHIBU-2022','中国传统土织布手工技艺与复原','王宏付；柯莹；白艳惠','东华大学出版社','2022-01','9787566920225','https://dhupress.dhu.edu.cn/2022/0706/c17124a297134/page.psp','tu'],
  ['LIANG-HUICHANG-2024','惠畅土布制作技艺','梁孟华；胡精杰','北岳文艺出版社','2024-09-01','9787537869553','https://m.dushu.com/book/14149676/','huichang'],
  ['JIANG-NANTONG-2012','南通土布：江海耕织文化之根','姜平','苏州大学出版社','2012-08-01','9787567201736','https://product.dangdang.com/23041971.html','nantong'],
  ['XU-JIANGNAN-2018','江南土布史','徐新吾','科学出版社','2018-05','',catalogue,null,2],
  ['SHEN-ZHIWU-2014','织物组织与设计','沈兰萍','化学工业出版社','2014-09','9787122208330','https://aijiaocai.com/textbook/details?textbook_id=526550','shen',null,1],
  ['LIN-ZHIWU-2017','织物组织分析与设计','林晓云；马旭红','东华大学出版社','2017-08','9787566912435','https://dhupress.dhu.edu.cn/2019/0803/c17124a219314/page.htm','fen',null,2]
];
export const homespunBooks=books.map(([key,title,author,publisher,date,isbn,url,cover,ref,edition])=>({
  id:'WW-BIB-'+key,title,record_type:'object',category:'其他',collection_id:'costume_books',
  status:'已整理',revision:1,tagIds:edition?['book-format-textbook']:[],aiSections:['catalog'],
  bookTitles:{chinese:title,foreign:'',language:'zh'},
  source:{author,title,language:'zh',year:date.slice(0,4),url},catalogUrl:url,coverSource:cover==='huichang'?huichang:cover?url:undefined,
  ...(cover==='nantong'?{coverNote:'当当书影',coverSource:'https://img3m1.ddimg.cn/18/36/23041971-1_o_1.jpg'}:{}),
  ...(cover==='huichang'?{coverNote:'台灣大書城书影'}:{}),
  readingLinks:[[ref?'科学出版社 · 全套目录':'书目',url],...(ref?[
    ['封面复原参照（第十六种）',designSource],['丛刊版权页',seriesCopyright],['全套书影（左起第 4 册）',seriesPhoto],
    ['邓璐瑶等，第 44 页参考文献 ['+ref+']',refs]
  ]:[]),...(cover==='nantong'?[['邓璐瑶等，第 44 页参考文献 [3]',refs]]:[]),...(cover==='huichang'?[['台灣大書城 · 书影',huichang]]:[])],
  notes:['出版社：'+publisher,'出版日期：'+date,'语言：中文',isbn&&'ISBN：'+isbn,
    ...(ref?['丛书：中国资本主义工商业史料丛刊','目录序号：第 18 种','书脊编号：46','全套书号：ISBN 978-7-03-056889-2']:[]),
    cover==='nantong'&&'丛书：江海文化丛书',edition&&'版次：第'+edition+'版',edition&&'主编：'+author,cover==='shen'&&'副主编：白燕；陈益人',cover==='fen'&&'页数：102'].filter(Boolean).join('\n'),
  ...(ref?{coverNote:'复原封面',coverSource:designSource}:{}),
  media:ref?[
    {path:'/library/book-covers/jiangnan-restored.png',role:'source',label:'复原封面'},
    {path:'/library/book-covers/jiangnan-series.jpg',role:'source',label:'丛刊全套书影（左起第 4 册，书脊编号 46）'}
  ]:cover?[{role:'source',label:'封面',path:'/library/book-covers/homespun-'+cover+(['shen','nantong'].includes(cover)?'.jpg':'.webp')}]:[]
}));
const plates='https://img.resource.qikan.cn/qkimages/sich/sich201904/sich20190411-';
export const nantongPaper={
  key:'SHAO-NANTONG-2019',title:'南通色织土布芦扉花布机织复原数据分析和研究',
  creator:['邵卓尔','张毅'],issued:'2019',venue:'丝绸',pages:'56(4), 63–71',area:'NANTONG',
  subject:['南通色织土布','芦扉花','机织复原'],abstract:'https://www.fx361.com/page/2019/0910/9942277.shtml',
  links:[[5,'图 7'],[6,'图 8、9'],[7,'表 1、图 10、11'],[8,'表 2、图 12、13'],[9,'表 3、图 14–16'],[10,'图 17'],[11,'图 18、19'],[2,'图 20'],[3,'图 21']].map(([n,label])=>[label,plates+n+'-l.jpg'])
};
export const clothCitations=[
  ['WANG-NANTONG-2017','南通色织土布中组织与纹样关系的特色分析',['王丽','王越平','刘琦','等'],'2017','北京服装学院学报（自然科学版）','37(2), 1–7',8,'NANTONG'],
  ['ZHANG-JIANGNAN-2012','民国时期江南土布流行纹样研究',['张茹'],'2012','江苏地方志','(6), 10–13',10,'JIANGNAN'],
  ['WANG-CHONGMING-2021','崇明色织土布经典芦菲花纹样变迁探究',['王悦','马誉珂'],'2021','装饰','(3), 116–119',11,'CHONGMING'],
  ['WANG-JIANGNAN-2020','江南土布中格纹的艺术特征探究',['汪溪'],'2020','流行色','(12), 25–26',13,'JIANGNAN']
].map(([key,title,creator,issued,venue,pages,ref,area])=>({
  key,title,creator,issued,venue,pages,area,subject:['色织土布','纹样'],catalog:refs,ref
}));
