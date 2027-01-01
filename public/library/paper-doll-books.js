import bibliography from './research/book-bibliography.json' with {type:'json'};
import volumes from './paper-doll-books.json' with {type:'json'};
import sources from './book-isbn-sources.json' with {type:'json'};

export const isPaperAlbum=id=>volumes.some(row=>row.kind==='album'&&'WW-BIB-'+row.key===id);
export const paperDollBooks=volumes.map(row=>{
  const {key,title,chinese,subtitle,author,date,publisher,series,coverSource,language='en'}=row;
  const id='WW-BIB-'+key,year=date.slice(0,4);
  const {isbn,url:catalogUrl}=sources[id]||{url:row.catalogUrl};
  const album=row.kind==='album';
  // The Henry Ford PDF is a finding aid. Keep it out of the full-book reader.
  const findingAid=key==='PCE-1934';
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:[...(album?['book-format-illustrated']:[]),'book-subject-dolls'],
    source:{title,author,year,place:row.place,language,url:findingAid?coverSource:catalogUrl},
    bookTitles:{foreign:title,chinese,subtitle,language},
    catalogUrl,coverSource,aiSections:['catalog'],
    readingLinks:findingAid?[['封面 · 第 900 号',coverSource],
      ['ClassicVintageLady · 数字版列 8 张彩页','https://www.etsy.com/listing/1543981803/vintage-paper-dollspeasant-costumes-of'],
      ['法国与保加利亚 · 下方版权行','https://i.pinimg.com/originals/91/5e/06/915e06b3941f256ebd145c120c1098f3.jpg']]:[],
    media:coverSource?[{role:'source',label:'封面',path:'/library/book-covers/'+key.toLowerCase()+'.webp'}]:[],
    notes:[(album?'绘者':'著者')+'：'+author,subtitle&&'副标题：'+subtitle,publisher&&'出版社：'+publisher,
      (date.length===4?'出版年':'出版日期')+'：'+date,series&&'丛书：'+series,isbn&&'ISBN：'+isbn,
      language==='ko'?'语言：韩语':'语言：英语'].filter(Boolean).join('\n')
  };
});

export const paperDollStudies=[
  {
    key:'PODRAZA-COMICS-2024',zh:'玩转漫画 · 二十世纪美国读者手中的物质文化',
    title:'Playing with Comics: Material Culture in the Hands of 20th-Century American Readers',
    creator:['Morgan Michelle Podraza'],issued:'2024',student:true,publisher:'The Ohio State University',
    venue:'英语博士论文',pages:'xii, 224 页',subject:['纸偶','漫画','时装版画','服饰纸样'],
    fullText:'https://etd.ohiolink.edu/acprod/odb_etd/ws/send_file/send?accession=osu1732719509093769&disposition=inline',
    links:[['纸偶与时装纸样 · 第 33–35 页','https://etd.ohiolink.edu/acprod/odb_etd/ws/send_file/send?accession=osu1732719509093769&disposition=inline#page=45']]
  },
  {
    key:'HAMMELL-DOLLS-1988',zh:'寓教于乐 · 1640 至 1900 年的纸偶与玩具',
    title:'To Educate and Amuse: Paper Dolls and Toys, 1640-1900',creator:['Rebecca Jordan Hammell'],
    issued:'1988-05',student:true,publisher:'University of Delaware',venue:'早期美国文化硕士论文',pages:'vi, 69 页',
    subject:['纸偶','服饰史','时装版画','玩具史'],
    fullText:'https://udspace.udel.edu/server/api/core/bitstreams/109d4a2b-6322-4c13-96e0-c6c03e9c30bc/content',
    links:[['特拉华大学论文库','https://udspace.udel.edu/handle/19716/27153'],['时装与换装纸偶 · 第 28–29 页','https://udspace.udel.edu/server/api/core/bitstreams/109d4a2b-6322-4c13-96e0-c6c03e9c30bc/content#page=38']]
  },
  {
    key:'OTA-BONNET-2023',zh:'从换装人偶附录看童装与教育效果 · 以贝蒂·邦内特为例',
    title:'着せ替え人形付録にみる子ども服と教育効果 ―Betty Bonnet を題材として―',
    creator:['太田茜'],issued:'2023',language:'ja',publisher:'東京家政学院大学',venue:'東京家政学院大学紀要',pages:'63, 71–77',
    subject:['纸偶','童装史','贝蒂·邦内特','莱蒂·莱恩','服饰规范'],
    fullText:'https://www.kasei-gakuin.ac.jp/tkgu_cms/wp-content/uploads/2022/04/21861951_63_71-77.pdf',
    links:[['莱蒂的环球派对 · 第 72 页','https://www.kasei-gakuin.ac.jp/tkgu_cms/wp-content/uploads/2022/04/21861951_63_71-77.pdf#page=2'],['贝蒂的原刊期页 · 第 74–76 页','https://www.kasei-gakuin.ac.jp/tkgu_cms/wp-content/uploads/2022/04/21861951_63_71-77.pdf#page=4']]
  },
  {
    key:'FIELD-DOLLS-2012',zh:'用一组人形讲故事 · 十九世纪纸偶与道德故事的分歧',
    title:'“A Story, Exemplified in a Series of Figures”: Paper Doll versus Moral Tale in the Nineteenth Century',
    creator:['Hannah Field'],issued:'2012',publisher:'Berghahn Journals',venue:'Girlhood Studies',pages:'5(1), 37–56',
    doi:'10.3167/ghs.2012.050104',abstract:'https://www.berghahnbooks.com/journals/ghs/issue/5/1',
    links:[['论文在线版 · Academia.edu','https://www.academia.edu/2053097/A_Story_Exemplified_in_a_Series_of_Figures_Paper_Doll_versus_Moral_Tale_in_the_Nineteenth_Century']],
    subject:['纸偶','童书','换装','性别']
  },
  {
    key:'KANE-DINGLE-2022',zh:'给多莉·丁格尔换装 · 二十世纪初美国纸偶研究',
    title:'Dressing Dolly Dingle: An Examination of Early Twentieth Century American Paper Dolls',
    creator:['Rachael Kane'],issued:'2022',student:true,publisher:'University of Delaware',
    venue:'美国物质文化硕士论文',pages:'ix, 106 页',subject:['纸偶','多莉·丁格尔','服饰图册','旅行','东方主义'],
    fullText:'https://udspace.udel.edu/bitstreams/f60d3a92-0f2d-423e-bf91-0db3cc76d22f/download',
    links:[['特拉华大学论文库','https://udspace.udel.edu/handle/19716/32037']]
  },
  {
    key:'AKIN-DOLLS-2023',zh:'在纸艺与视觉艺术教学中运用纸偶',
    title:'Using Paper Dolls in Education of Paper Arts and Visual Arts',creator:['Nalan Okan Akın'],
    issued:'2023-03-05',publisher:'IJOEEC',venue:'International Journal of Eurasian Education and Culture',
    pages:'8(20), 589–618',doi:'10.35826/ijoecc.648',subject:['纸偶','纸艺','视觉艺术','教学'],
    fullText:'https://www.ijoeec.com/Makaleler/570311215_21.%20589-618%20nalan%20okan%20ak%C4%B1n.pdf',links:[['期刊摘要','https://ijoeec.com/DergiTamDetay.aspx?Detay=Ozet&ID=648']]
  },
  {
    key:'BEEHLER-BRONTE-2022',zh:'夏洛蒂·勃朗特的纸偶',title:'Charlotte Brontë’s Paper Dolls',
    creator:['Brianna Beehler'],issued:'2022',publisher:'Johns Hopkins University Press',venue:'ELH',pages:'89(1), 115–135',
    subject:['纸偶','夏洛蒂·勃朗特','英国文学'],doi:'10.1353/elh.2022.0004',
    catalog:'https://briannabeehler.com/research/',links:[['期刊页面','https://muse.jhu.edu/article/848857/summary']]
  },
  {
    key:'GOULD-TOYS-2010',zh:'玩具塑造国家 · 美国族裔玩具史',title:'Toys Make a Nation: A History of Ethnic Toys in America',
    creator:['Sarah Zenaida Gould'],issued:'2010',student:true,publisher:'University of Michigan',venue:'美国文化博士论文',
    pages:'正文 PDF 第 124–125、140 页',subject:['纸偶','族裔玩具','儿童文化','美国'],
    catalog:'https://hdl.handle.net/2027.42/78965',
    links:[['题名页','https://deepblue.lib.umich.edu/bitstream/handle/2027.42/78965/goulds_1.pdf#page=1'],
      ['纸偶段落 · 正文文件第 124 页','https://deepblue.lib.umich.edu/bitstream/handle/2027.42/78965/goulds_2.pdf#page=124']]
  }
].map(study=>({...study,description:bibliography['WW-BIB-'+study.key]?.introduction?.text}));
