import books from './heritage-books.json' with {type:'json'};

// 跳页按扫描件的 PDF 页序计，保留原书的卷期和出版年。
export const heritageBooks=books.map(book=>{
  const {key,title,original,year,author,publisher,language,series,volume,pdf,catalog,pages,titlePage,plate,license}=book;
  const links=[['题名页',titlePage],['图版',plate],...(book.links||[])]
    .map(([label,page])=>[label+' · PDF 第 '+page+' 页',pdf+'#page='+page]);

  if(book.otherEdition){
    const other=books.find(row=>row.key===book.otherEdition);
    links.push(['同书另版 · '+other.year+' 年本','#/asset/WW-BIB-'+other.key]);
  }
  if(book.rights)links.push([book.rights,'https://creativecommons.org/publicdomain/mark/1.0/']);
  if(book.notice)links.push([book.notice,pdf+'#page=6']);
  if(license){
    links.push(['扫描件许可 · '+license+'（署名、非商业性使用、禁止演绎）','https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans']);
    links.push(['原件馆藏 · '+book.holding,'https://uluv.sk/kniznica/']);
    links.push(['上传说明另标 CC BY-NC-SA 4.0，使用前请向馆方核实',catalog]);
  }
  const notes=[['版次',book.edition],['出版社',publisher],['出版年',year],['丛书',series],['册次',volume],
    ['页数',[book.extent,'扫描件 '+pages+' 页（PDF）'].filter(Boolean).join('；')],['开本',book.format],
    ['绘者',book.illustrator],['译者',book.translator],
    ['扫描件许可',license&&'许可字段标注 '+license+'，须署名、仅限非商业使用、不得分发改编版本。上传说明另标 CC BY-NC-SA 4.0。']];
  return {
    id:'WW-BIB-'+key,title,record_type:'object',category:'其他',collection_id:'costume_books',
    status:'已整理',revision:1,tagIds:['book-format-illustrated'],aiSections:['catalog'],
    bookTitles:{chinese:title,foreign:original,subtitle:book.subtitle,language:language.split(',')[0]},
    source:{title:original,author,year,place:book.place,language,url:pdf,documentType:'M/OL',accessed:book.accessed||'2026-12-27',license:license||book.rights||book.notice},
    catalogUrl:catalog,readingLinks:links,
    notes:notes.filter(([,value])=>value).map(([label,value])=>label+'：'+value).join('\n'),
    ...(book.coverSource?{
      coverNote:'Internet Archive',coverSource:book.coverSource,
      media:[{role:'source',label:'封面',path:'/library/book-covers/'+key.toLowerCase()+'.jpg'}]
    }:license||book.notice?{coverNote:'本站题签',media:[]}:{
      coverNote:'原书题名页',coverSource:pdf+'#page='+titlePage,
      media:[{role:'source',label:'原书题名页',path:'/library/book-covers/'+key.toLowerCase()+'.webp'}]
    })
  };
});

// Match only the archived editions checked against the catalogue or the title page.
// Retain supplied credits and later corrections when refreshing the public snapshot.
const editions={
  'WW-BIB-ENGC':{
    url:'https://archive.org/details/englishcostumepa00calt',
    source:{author:'Dion Clayton Calthrop',place:'London',year:'1907',language:'en'},
    fields:{外文书名:'English Costume, Painted & Described',出版社:'A. & C. Black',版次:'1907 年英文合订本（在线本）',页数:'463 页（印本）；在线扫描件 784 页（PDF）',开本:'23 cm'}
  },
  'WW-BIB-ZSDFL-ZG':{
    url:'https://opac.uibe.edu.cn/opac/book/41ce20aadaf135c7cd27e2deb4ca8faa',
    source:{author:'欧文·琼斯',place:'南京',year:'2020',language:'zh'},
    fields:{译者:'徐恒迦',出版社:'江苏凤凰文艺出版社',页数:'199 页',开本:'25 cm',丛书:'装饰的法则',册次:'第 2 册'}
  },
  'WW-BIB-XSL':{
    url:'https://taiwanebook.ncl.edu.tw/zh-tw/book/NTUL-9910003688',
    source:{author:'黄成（字大成）',place:'合肥',year:'1926',language:'zh'},
    fields:{注者:'楊明',页数:'91 页',版次:'1926 年本（国立台湾大学图书馆，登录号 1848916）'}
  }
};
export function enrichOldBooks(records){
  for(const r of records){
    const edition=editions[r.id];
    if(!edition)continue;
    r.source={...r.source};
    let notes=String(r.notes||'').split('\n').filter(Boolean);
    if(r.id==='WW-BIB-ZSDFL-ZG'){
      if(!notes.some(line=>line.replaceAll('-','').includes('9787559447548')))continue;
      notes=notes.map(line=>line==='出版年：1867'?'出版年：2020':line);
      if(String(r.source.year)==='1867')r.source.year='2020';
    }
    if(r.id==='WW-BIB-XSL'&&r.source.author==='黄大成')r.source.author=edition.source.author;
    for(const [key,value] of Object.entries(edition.source))r.source[key]||=value;
    for(const [label,value] of Object.entries(edition.fields)){
      if(!notes.some(line=>line.startsWith(label+'：')||line.startsWith(label+':')))notes.push(label+'：'+value);
    }
    r.notes=notes.join('\n');
    r.catalogUrl||=edition.url;
  }
}
