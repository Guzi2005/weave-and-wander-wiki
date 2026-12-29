const editions=[
  {
    key:'TRNK-1997',chinese:'俄罗斯民间服饰类型学',title:'Типология русского народного костюма',
    author:'Л. В. Беловинский',year:'1997',city:'Москва',publisher:'Родникъ',
    pages:'48 页，附 16 幅图表',fields:['丛书：Традиционные промыслы и ремёсла','册次：1997 年第 3 期'],
    catalog:'https://ru.djvu.online/file/1YcuqcU5HYiyP',
    links:[['1997 年第 3 期 · 书目信息','https://www.klex.ru/kty']]
  },
  {
    key:'SKIZHI-2020',chinese:'基日博物馆保护区藏萨拉凡',title:'Сарафаны в собрании музея-заповедника «Кижи»',
    author:'Елена Михайловна Наумова',year:'2020',city:'Петрозаводск',publisher:'Музей-заповедник «Кижи»',
    pages:'166，[1] 页',format:'27 cm',isbn:'978-5-94431-401-7',fields:['装帧：精装'],
    catalog:'https://www.knigi-janzen.de/view.php?gid=811520',
    links:[['2020 年本 · 馆藏目录第 2 页（仅书目）','https://sortlib.karelia.pro/files/6035.pdf#page=2'],
      ['另版 · 2016 年本书目（ISBN 978-5-94431-364-5）','https://rusist.info/book/11391860']]
  },
  {
    key:'POV-2022',chinese:'以衣识人：图拉州与梁赞州的传统民间服饰',title:'По одёжке встречают',
    subtitle:'Традиционный народный костюм Тульской и Рязанской областей',
    author:'Ольга Николаевна Прокопец',year:'2022',city:'Тула',publisher:'Свамия',
    pages:'208 页',format:'24 cm',isbn:'978-5-94298-085-6',fields:['印数：300 册'],
    contents:['封面所列工艺课程（节选）','Мастер-класс по кружевоплетению · Ольга Скворцова','Мастер-класс по ткачеству · Екатерина Зернова','Мастер-класс по вышивке · Галина Супрун'],
    catalog:'https://rounb.ru/uploads/new/2022/new112022.pdf#page=15',
    links:[['梁赞图书馆新书目录 · 第 115 条（仅书目）','https://kraeved.rounb.ru/uploads/new/2022/new112022.pdf#page=15']]
  },
  {
    key:'TRKPK-S-2024',chinese:'彼尔姆边疆区俄罗斯传统服饰：萨拉凡（19 世纪中叶至 20 世纪初）',
    title:'Традиционный русский костюм Пермского края. Сарафаны',subtitle:'Середина XIX — начало XX века',
    author:'Ольга Ивановна Шейерман',year:'2024',city:'Пермь',isbn:'978-5-6052090-2-7',pages:'383 页',format:'27 cm',
    fields:['丛书：Традиционный русский костюм Пермского края','册次：Сарафаны'],
    catalog:'https://omsklib.ru/ask/question/3602',
    links:[['同系列 · 衬衫（2021）','#/asset/WW-BIB-TRKPK-R-2021'],['梁赞图书馆 · 第 633 条','https://rounb.ru/uploads/new/2025/new092025.pdf#page=70'],
      ['斯维尔德洛夫斯克州图书馆 · 新书目录','https://book.uraic.ru/project/new/20251022/'],
      ['同系列《衬衫》 · 2021 年本书目','https://kpolibrary.ru/news/1623-kraevedcheskie-novinki-literatury-mart.html']]
  },
  {
    key:'RIKS-2014',chinese:'舞台用俄罗斯历史服装：基辅罗斯与莫斯科罗斯',
    title:'Русский исторический костюм для сцены',subtitle:'Киевская и Московская Русь',
    author:'Надежда Владимировна Гиляровская',year:'2014',city:'Москва',publisher:'В. Шевчук',
    pages:'159，[1] 页',format:'26 cm',isbn:'978-5-94232-097-3',fields:['编者：Надежда Владимировна Гиляровская','装帧：平装'],
    catalog:'https://search.rsl.ru/ru/record/01007210140',
    links:[['2014 年版 · 封面与出版项','https://www.books.ru/books/russkii-istoricheskii-kostyum-dlya-stseny-kievskaya-i-moskovckaya-rus-4187652/'],
      ['1945 年版 · 乌克兰国家图书馆藏本','https://elib.nlu.org.ua/object.html?id=259']]
  },
  {
    key:'TRKPK-R-2021',chinese:'彼尔姆边疆区俄罗斯传统服饰：衬衫（19 世纪中叶至 20 世纪初）',
    title:'Традиционный русский костюм Пермского края. Рубахи',subtitle:'Середина XIX — начало XX века',
    author:'Ольга Ивановна Шейерман',year:'2021',city:'Пермь',pages:'357，[2] 页',format:'27 cm',isbn:'978-5-907334-31-1',
    fields:['丛书：Традиционный русский костюм Пермского края','册次：Рубахи','序言：А. В. Черных','印数：500 册'],
    catalog:'https://rounb.ru/uploads/new/2021/new112021.pdf#page=31',
    links:[['同系列 · 萨拉凡（2024）','#/asset/WW-BIB-TRKPK-S-2024'],['梁赞图书馆 · 第 264 条','https://rounb.ru/uploads/new/2021/new112021.pdf#page=31'],
      ['彼尔姆博物馆','https://museumperm.ru/event/116'],['地方文献书目','https://kpolibrary.ru/news/1623-kraevedcheskie-novinki-literatury-mart.html']]
  },
  {
    key:'RNK-PARMON-1994',chinese:'俄罗斯民间服饰：作为艺术与结构设计的创作源泉',
    title:'Русский народный костюм',subtitle:'Как художественно-конструкторский источник творчества',
    author:'Ф. М. Пармон',year:'1994',city:'Москва',publisher:'Легпромбытиздат',pages:'269，[2] 页',format:'26 cm',isbn:'5-7088-0046-1',
    fields:['版本说明：出版项据馆藏。在线本缺尾，止于印页 255，印次未核。'],
    catalog:'https://rusneb.ru/catalog/000199_000009_001692079/',
    links:[['俄罗斯国家电子图书馆 · 书目','https://rusneb.ru/catalog/000199_000009_001692079/']]
  },
  {
    key:'RNK-GIM',chinese:'俄罗斯民间服饰（国家历史博物馆藏品图册）',title:'Русский народный костюм',
    author:'Л. В. Ефимова',year:'[1989]',city:'Москва',publisher:'Внешторгиздат',pages:'32 页',
    fields:['并列题名：Russian Folk Costume','丛书：Сокровища Государственного ордена Ленина Исторического музея','插图：23 幅','版本说明：出版年据参考书目推定，扫描本未见明确印年。'],
    catalog:'https://djvu.online/file/SItTE6tm0MLrr',
    links:[['原书 · 题名页','https://djvu.online/jpg/S/I/t/SItTE6tm0MLrr/003.webp'],['原书 · 第 8 页署名','https://djvu.online/jpg/S/I/t/SItTE6tm0MLrr/010.webp'],
      ['参考书目 · 第 23 条','https://dm-centre.ru/wp-content/uploads/2024/06/po.02.up.01.besedy-ob-iskusstve_dlya-2024.pdf#page=35']]
  },
  {
    key:'RK-MUD-2020',chinese:'俄罗斯服饰图解大百科',title:'Русский костюм',subtitle:'Большая иллюстрированная энциклопедия',
    author:'Лидия Мудрагель',year:'2020',city:'Москва',publisher:'Эксмо',pages:'416 页',format:'84×108/16',isbn:'978-5-04-113574-4',
    fields:['丛书：Русская школа шитья','付印日期：2020-08-17','版权：© Л. Д. Мудрагель、Эксмо，2020。版权页声明未经许可不得复制。'],
    catalog:'https://eksmo.ru/book/bolshaya-illyustrirovannaya-entsiklopediya-russkogo-kostyuma-ITD1107024/',
    links:[['Эксмо · 电子版','https://eksmo.ru/ebook/russkiy-kostyum-bolshaya-illyustrirovannaya-entsiklopediya-ITD1107024/'],
      ['原书 · 版权页','https://djvu.online/jpg2/o/E/W/oEWQo3yioJsZ4/418.webp']]
  }
];

// 书目 PDF 仅作著录依据，在线阅读按书号与版本在 book-readings.js 中单列。
const documentedCovers={
  'TRKPK-R-2021':['彼尔姆博物馆 · 新书发布会书影','https://museumperm.ru/event/116'],
  'RNK-PARMON-1994':['在线本封面 · 印次待核','https://djvu.online/jpg/A/Q/U/AQUwMoqR0CQKd/001.webp'],
  'RNK-GIM':['博物馆图册 · 扫描本封面','https://djvu.online/jpg/S/I/t/SItTE6tm0MLrr/001.webp'],
  'RK-MUD-2020':['Эксмо · 出版社封面','https://eksmo.ru/book/bolshaya-illyustrirovannaya-entsiklopediya-russkogo-kostyuma-ITD1107024/']
};
export const russianCostumeBooks=editions.map(({key,chinese,title,subtitle,author,year,city,publisher,pages,format,isbn,fields,contents,catalog,links})=>{
  const suppliedCover=['TRNK-1997','SKIZHI-2020','POV-2022','TRKPK-S-2024','RIKS-2014'].includes(key);
  const cover=documentedCovers[key];
  const fullTitle=[title,subtitle].filter(Boolean).join('. ');
  return {
    id:'WW-BIB-'+key,title:fullTitle,collection_id:'costume_books',category:'其他',record_type:'object',
    status:'已整理',revision:1,place:'俄罗斯',tagIds:['book-format-illustrated'],
    bookTitles:{chinese,foreign:title,subtitle,language:'ru'},
    source:{title:fullTitle,author,year,place:city,language:'ru',documentType:'M',regionHref:'#/region/world-643',regionLabel:'俄罗斯',accessed:suppliedCover&&key!=='TRKPK-S-2024'?'2026-12-29':'2026-12-30'},
    notes:[publisher&&'出版社：'+publisher,'出版年：'+year,'页数：'+pages,format&&'开本：'+format,isbn&&'ISBN：'+isbn,...fields,'语言：俄语'].filter(Boolean).join('\n'),
    catalogUrl:catalog,readingLinks:cover&&!links.some(([,url])=>url===cover[1])?[...links,cover]:links,contents,aiSections:contents?['catalog','contents']:['catalog'],
    ...(cover?{coverNote:cover[0],coverSource:cover[1]}:{}),
    media:suppliedCover||cover?[{path:'/library/book-covers/'+key.toLowerCase()+'.webp',role:'source',label:'封面'}]:[]
  };
});
