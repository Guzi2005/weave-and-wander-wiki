import entries from './knot-books.json' with {type:'json'};

const languages={zh:'中文',ja:'日语',ko:'韩语',en:'英语'};
export const knotBooks=entries.map(b=>{
  // The bibliography reuses #ckintro for two different books.
  const url='https://chineseknotting.org/book/#'+(b.key==='ckintro'?':~:text=Chinese%20Knotting%3A%20Introduction':b.anchor);
  const lang=b.language.split(',').map(k=>languages[k]).join('、');
  const fields=[['出版社',b.publisher],['出版年',b.year],['ISBN',b.isbn],['语言',lang],
    ['丛书',b.series],['册次',b.volume],['版次',b.edition],['页数',b.pages],['简介',b.intro]];
  return {
    id:'WW-BIB-CK-'+b.key.toUpperCase(),title:b.title,record_type:'object',category:'其他',
    collection_id:'costume_books',status:'已整理',revision:1,tagIds:['book-format-craft'],
    bookTitles:{chinese:b.title,foreign:b.original||'',language:b.language.split(',')[0]},
    source:{title:b.original||b.title,author:b.author||'',year:b.year||'',url,documentType:'M',accessed:'2026-12-27'},
    catalogUrl:url,readingLinks:b.link?[b.link]:[],aiSections:['catalog','intro'],
    notes:fields.filter(([,value])=>value).map(([key,value])=>key+'：'+value).join('\n'),
    coverSource:b.cover,media:[{role:'source',label:'封面',path:'/library/book-covers/ck-'+b.key+'.jpg'}]
  };
});
