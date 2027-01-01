import books from './research/ellis-books.json' with {type:'json'};

const home='https://www.ellisislandvintage.com/';
const id='ellis-island-vintage';
const images='/library/book-covers/ellis/';

const accessed='2027-01-01';
const banner='/assets/research/ellis-books/header.jpg';
const homepage='/assets/research/ellis-books/home.jpg';
const ellis='http://www.ellisislandvintage.com/';
const historyUrl=ellis+'about-us/';
const cite=(author,title,url,section)=>({author,title,url,section,accessed});
const intro=cite('Ellis Island Vintage','Home',ellis,'Welcome · 第 1 段');
const history=cite('Ellis Island Vintage','History',historyUrl,'Ellis Island Vintage: preservation & education · 第 1 段');
export const ellisSite={
  id,kind:'websites',title:'Ellis Island Vintage',url:home,cover:homepage,logo:banner,
  brandHeading:true,curated:true,siteImages:[{src:homepage,homepage:true,alt:"Ellis Island Vintage 首页"},{src:banner,alt:'Ellis Island Vintage · Old World Ethnic Style'},
    {src:'/assets/research/ellis-books/history.jpg',alt:'History · 欧洲传统服装'}],
  summaryOrigin:'original',summaryLanguage:'en',summaryReference:intro,
  summaryQuote:'Our mission is to preserve traditional forms of clothing worn throughout the rural regions of Europe by making them available to discerning collectors worldwide.',
  summary:'我们的使命是将欧洲各地乡村穿用的传统服装带给世界各地有鉴赏力的收藏者，让这些服装样式得以保存。',
  sections:[
    {key:'collection',title:'藏品与参考资料',origin:'original-edited',sourceUrl:ellis,reference:{...intro,section:'Welcome · 藏品来源及参考书介绍'},
      text:'网站从欧洲乡村、古董市场和大西洋两岸的收藏中选取服装，也提供有关世界各地民族服饰、民间首饰和传统纺织品的参考书及明信片。'},
    {key:'preservation',title:'创办人与服饰研究',origin:'original',translation:true,sourceUrl:historyUrl,reference:history,
      quote:'For nearly two decades Jan Letowski, founder of Ellis Island Vintage, has remained devoted to the mission of studying and safeguarding fading folk dress traditions.',lang:'en',
      text:'近二十年来，Ellis Island Vintage 创办人扬·莱托夫斯基（Jan Letowski）一直致力于研究和保护日渐消逝的民间服饰传统。'},
    {key:'costume-dating',title:'服装的年代与搭配',origin:'original-edited',sourceUrl:historyUrl,reference:history,
      text:'据网站自述，莱托夫斯基多次到东欧实地调查，也与博物馆和私人收藏者合作。即使衣物出自同一村庄、甚至同一户人家，也未必适合配成一套展出。研究者还须逐件核对年代、来源、穿用场合和用途。'}
  ],
  relatedLinks:[{href:'#/asset/WW-EIV-15332-PHOTO',label:'西波利西亚女装实物影像',category:'影像'},
      {href:'#/asset/WW-EIV-15332',label:'西波利西亚彩带女装',category:'模型套装'}],
  sources:[cite('Ellis Island Vintage','West Polissya, Ukraine',home+'product/15332/'),intro,history,cite('Ellis Island Vintage','Show All Books',home+'product-category/books/books-all/'),
    cite('Ellis Island Vintage','官网页眉',ellis+'wp-content/uploads/2017/03/cropped-header10d-1.jpg'),
    cite('Ellis Island Vintage','History · 服饰横幅',ellis+'wp-content/uploads/2017/03/banner.jpg')]
};
const product=key=>home+'product/'+key+'/';
// Preserve leading zeroes and language/volume suffixes in catalogue keys.
export const ellisBooks=books.map(({key,title,chinese,english,author,place,year,language,notes,cover,ext,catalog})=>{
  const url=product(key);
  const links=[];
  if(key==='13480'){
    links.push(['同版另一册',product('13242')],['数字图书馆 PDF（访问受限）','https://biblioteca-digitala.ro/reviste/carte/ISSEE/Florescu_Arta-populara-Arges-Muscel_1967.pdf']);
  }
  if(key==='12700')links.push(['另版 · 2020 年','#/asset/WW-BIB-SKIZHI-2020']);
  return {
    id:'WW-BIB-EIV-'+key.toUpperCase(),title,collection_id:'costume_books',category:'其他',
    record_type:'object',revision:1,status:'待整理',date_text:year||'',
    bookTitles:{chinese,foreign:title,language},names:english?[{lang:'en',text:english}]:[],
    source:{title,author,place,year,language,site:'Ellis Island Vintage',website_id:id,url,accessed},
    notes:notes.join('\n'),aiSections:['catalog'],catalogUrl:catalog,
    ...(links.length?{readingLinks:links}:{}),
    media:cover?[{role:'source',label:'封面',path:images+key+'.'+ext,originalUrl:cover}]:[{role:'source',label:'本站题签',path:images+'12700.png'}],
    ...(!cover?{coverNote:'本站题签'}:{}),
    coverSource:cover
  };
});
