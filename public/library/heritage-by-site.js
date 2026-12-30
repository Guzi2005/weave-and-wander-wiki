const url='https://heritage.gov.by/';
const logo='/assets/research/heritage-by/logo.svg',cover='/assets/research/heritage-by/home.png';
const author='白俄罗斯国家图书馆',accessed='2026-12-30';
export const heritageBySite={
  id:'heritage-by',kind:'websites',title:'白俄罗斯历史文化遗产数据库',
  names:[{lang:'be',text:'Банк звестак аб гісторыка-культурнай спадчыне Рэспублікі Беларусь'}],
  url,logo,cover,host:author,country:'白俄罗斯',regionId:'world-112',nodeRefs:['#/region/world-112'],
  place:'白俄罗斯 · 明斯克',address:'г. Мінск, пр. Незалежнасці, 116',
  siteImages:[{src:logo,alt:'数据库页眉标志'},{src:cover,alt:'白俄罗斯历史文化遗产数据库首页，2026-12-30',homepage:true}],
  curated:true,summaryOrigin:'original-edited',summarySourceUrl:url+'about',
  summary:'数据库收录列入白俄罗斯国家历史文化遗产名录的不可移动物质遗产、可移动物质遗产和非物质遗产。每项遗产都有独立的电子档案。',
  sections:[{key:'custodian',title:'维护单位',sourceUrl:url+'contacts',origin:'original-edited',text:'白俄罗斯国家图书馆受托维护该数据库。'}],
  sources:[
    {author,title:'Пра Банк звестак（数据库介绍，第 1 段、分类及电子档案）',url:url+'about',accessed},
    {author,title:'Кантакты（受托单位与联系地址）',url:url+'contacts',accessed},
    {author,title:'首页与页眉标志',url,accessed},
    {author,title:'Нематэрыяльныя каштоўнасці',url:url+'catalog?forms=intangible',accessed}
  ],
  relatedLinks:[{href:'#/research/techniques/catalog/belarus',category:'技艺与目录',label:'白俄罗斯国家级非遗选录',cover}]
};
