import books from './research/ellis-books.json' with {type:'json'};

const home='https://www.ellisislandvintage.com/';
const id='ellis-island-vintage';
const images='/library/book-covers/ellis/';
const about=home+'about-us/';
const accessed='2027-01-01';
const banner='/assets/research/ellis-books/header.jpg';
const homepage='/assets/research/ellis-books/home.jpg';
export const ellisSite={
  id,kind:'websites',title:'Ellis Island Vintage',url:home,cover:homepage,logo:banner,
  brandHeading:true,curated:true,siteImages:[{src:homepage,homepage:true,alt:"Ellis Island Vintage 首页"},{src:banner,alt:'Ellis Island Vintage · Old World Ethnic Style'}],
  summary:'Ellis Island Vintage 的创办人扬·莱托夫斯基近二十年来致力于研究和保护日渐式微的民间服饰传统。',
  summaryOrigin:'original',
  sections:[{key:'original',title:'原文',lang:'en',origin:'original',sourceUrl:about,
    text:'For nearly two decades Jan Letowski, founder of Ellis Island Vintage, has remained devoted to the mission of studying and safeguarding fading folk dress traditions.'}],
  relatedLinks:[{href:'#/asset/WW-EIV-15332-PHOTO',label:'西波利西亚女装实物影像',category:'影像'},
      {href:'#/asset/WW-EIV-15332',label:'西波利西亚彩带女装',category:'模型套装'}],
  sources:[['West Polissya, Ukraine',home+'product/15332/'],['Ellis Island Vintage',home],['Show All Books',home+'product-category/books/books-all/'],['About Us',about],
    ['Ellis Island Vintage · 页眉','https://ellisislandvintage.com/wp-content/uploads/2017/03/cropped-header10d-1.jpg']]
    .map(([title,url])=>({author:'Ellis Island Vintage',title,url,accessed}))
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
