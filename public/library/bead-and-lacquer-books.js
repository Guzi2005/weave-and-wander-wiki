import bibliography from './research/book-bibliography.json' with {type:'json'};

const books = [
  {
    id:'WW-BIB-GZCTHDZSYJ-2020', title:'广州出土汉代珠饰研究',
    url:'https://www.ecsponline.com/goods.php?id=203986',
    coverSource:'https://www.ecsponline.com/book_2019/2026/f300/9787030638731-001001-fcv_pm300.jpg',
    cover:'gzcthdzsyj.webp'
  },
  {
    id:'WW-BIB-GZZM-2024', title:'古珠之美',
    url:'https://www.megbook.com.tw/mall/detail.jsp?proID=4126903',
    coverSource:'https://xinwen.bjd.com.cn/content/s6731d7d4e4b0e1ace8a8383a.html',
    cover:'gzzm.webp'
  },
  {
    id:'WW-BIB-HDQQTAJ-2002', title:'汉代漆器图案集',
    url:'https://memory.nlc.cn/topic/resource/25',
    coverSource:'https://down-tw.img.susercontent.com/file/tw-11134207-7rase-m63rwc0l2xa92e',
    cover:'hdqqatj.webp', tagIds:['book-format-illustrated']
  }
];

export const beadAndLacquerBooks = books.map(({id,title,url,coverSource,cover,tagIds=[]})=>{
  const {contributors,editions}=bibliography[id];
  const edition=editions.find(row=>row.primary);
  const author=contributors.map(row=>row.name).join('、');
  const {year,publisher,isbn,pages,binding}=edition;
  return {
    id,title,tagIds,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    source:{author,year,title,url},date_text:year,coverSource,
    notes:['出版社：'+publisher,'出版年：'+year,'ISBN：'+isbn[0],'页数：'+pages,
      '装帧：'+binding,'语言：中文'].join('\n'),
    media:[{path:'/library/book-covers/'+cover,role:'source',label:'《'+title+'》封面'}]
  };
});
