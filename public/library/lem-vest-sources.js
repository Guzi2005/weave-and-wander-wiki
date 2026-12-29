const root='https://www.lnkc.lt/eknygos/lt_kostiumas/';
const catalog='https://www.lituanistika.lt/content/5456';
export const vestPatterns=[['IV','XI'],['I','m_XII'],['III','m_XIV'],['X','m_XS']].map(([n,key])=>({
  n,description:root+'HTML/Suvalkija/Moterys/Sm_'+n+'/liemenes_aprasymas.htm',
  pdf:root+'Iskarpos/PDF/S_liemene_'+key+'.pdf#page=1'
}));
export const lithuanianCostume={
  id:'WW-BIB-JURKUVIENE-2006',title:'立陶宛民族服装',record_type:'object',collection_id:'costume_books',
  category:'其他',status:'已整理',revision:1,place:'立陶宛',tagIds:['book-format-illustrated'],
  bookTitles:{chinese:'立陶宛民族服装',foreign:'Lietuvių tautinis kostiumas',language:'lt'},
  source:{author:'Teresė Jurkuvienė',title:'Lietuvių tautinis kostiumas',year:'2006',language:'lt',country:'立陶宛',
    place:'Vilnius',regionLabel:'立陶宛',regionHref:'#/region/world-440',documentType:'M',url:catalog},
  notes:['作者：Teresė Jurkuvienė','出版地：Vilnius','出版社：Baltos lankos','出版年：2006','ISBN：9955230207','页数：246','语言：立陶宛语'].join('\n'),
  catalogUrl:catalog,coverSource:root+'pradzia.htm',coverNote:'立陶宛国家文化中心电子版扉页图',faceRatio:684/511,
  media:[{path:'/library/book-covers/jurkuviene-2006.webp',role:'source',label:'电子版扉页图'}],
  aiSections:['catalog'],
  readingLinks:[['纸本书目',catalog],['电子版目录',root+'index.htm'],['苏瓦尔基亚女装',root+'HTML/Suvalkija/Moterys/s_moterys.htm'],
    ...vestPatterns.flatMap(({n,description,pdf})=>[['女装 '+n+' 马甲裁剪说明',description],['女装 '+n+' 纸样 PDF',pdf]])],
  citations:[
    {title:'Lietuvių tautinis kostiumas',site:'Lituanistika',url:catalog},
    {title:'Elektroninis leidinys „Lietuvių tautinis kostiumas“',site:'Lietuvos nacionalinis kultūros centras',url:'https://sena.lnkc.lt/go.php/lit/Placiau/836'},
    {title:'Autoriai',site:'Lietuvos nacionalinis kultūros centras',url:root+'sudarytojai.htm'}
  ].map(row=>({...row,language:'lt',accessed:'2026-12-30'}))
};
