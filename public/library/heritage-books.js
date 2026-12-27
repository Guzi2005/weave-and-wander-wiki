import books from './heritage-books.json' with {type:'json'};

// 跳页按扫描件的 PDF 页序计，保留原书的卷期和出版年。
export const heritageBooks=books.map(book=>{
  const {key,title,original,year,author,publisher,language,series,volume,pdf,catalog,pages,titlePage,plate,license}=book;
  const links=[['题名页',titlePage],['图版',plate],...(book.links||[])]
    .map(([label,page])=>[label+' · PDF 第 '+page+' 页',pdf+'#page='+page]);
  let intro=book.intro;
  if(license){
    links.push(['扫描件许可 · '+license+'（署名、非商业性使用、禁止演绎）','https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans']);
    intro+=' Internet Archive 标注此扫描件采用 '+license+' 许可。分享时须注明来源和许可，不得用于商业目的，也不得分发改编版本。';
  }
  const notes=[['出版社',publisher],['出版年',year],['丛书',series],['册次',volume],['页数','PDF 共 '+pages+' 页'],['简介',intro]];
  return {
    id:'WW-BIB-'+key,title,record_type:'object',category:'其他',collection_id:'costume_books',
    status:'已整理',revision:1,tagIds:['book-format-illustrated'],aiSections:['catalog','intro'],
    bookTitles:{chinese:title,foreign:original,language:language.split(',')[0]},
    source:{title:original,author,year,language,url:pdf,documentType:'M/OL',accessed:'2026-12-27',license},
    catalogUrl:catalog,readingLinks:links,
    notes:notes.filter(([,value])=>value).map(([label,value])=>label+'：'+value).join('\n'),
    ...(license?{coverNote:'本站题签',media:[]}:{
      coverNote:'原书题名页',coverSource:pdf+'#page='+titlePage,
      media:[{role:'source',label:'原书题名页',path:'/library/book-covers/'+key.toLowerCase()+'.webp'}]
    })
  };
});
