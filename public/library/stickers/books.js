import {berlin} from './berlin.js';

// The book, the 1917 serial and the individual drawings have separate identities.
export const bookId='WW-BIB-DDPD-1978';
export const bookHref='#/asset/'+bookId;
export const rootHref='#/research/books/stickers/dolly/world';
export const collection={ip:'Dolly Dingle',title:'环球旅行',original:'Dolly Dingle’s Trip Around the World',artist:'Grace G. Drayton',historical:true};
export const series={magazine:'Pictorial Review',year:1917,book:'Dolly Dingle Paper Dolls',publisher:'Dover Publications',edition:1978,isbn:'0486237117',
  record:'https://openlibrary.org/books/OL15240149M/Dolly_Dingle_paper_dolls',
  museum:'https://search.smb.museum/object/obj-1701474',
  vdc:'https://www.virtualdollconvention.com/virtualconventionblog/dollydingle',
  scotland:'https://i.etsystatic.com/7228596/r/il/be8095/6204564608/il_fullxfull.6204564608_h6nq.jpg',
  archive:'https://archive.org/details/dollydinglepaper0000dray',
  preview:'https://www.scribd.com/document/787528359/Dolly-Dingle-paper-dolls-full-color-reproductions-of-30-Drayton-Grace-G-Grace-Gebbie-Margaret-Woodbury-Strong-1978-New-York-Dover-9'};

// Plate order from Jendrick's introduction and the two columns of the back cover.
// The December instalment occupies two plates. Numbers are not PDF page indices.
export const contents=[
  {number:1,title:'Dolly Dingle of Dingle Dell',plate:'dingle'},
  {number:2,title:'Billie Bumps of Dingle Dell',plate:'billie'},
  {number:3,title:'Kitty-Cutie of Dingle Dell',plate:'kitty'},
  {number:4,title:'日本 · 樱花之乡',plate:'japan'},
  {number:5,title:'中国',plate:'china'},{number:6,title:'印度',plate:'india'},
  {number:7,title:'埃及',plate:'egypt'},{number:8,title:'意大利',plate:'italy'},
  {number:9,title:'蒂罗尔 · 采雪绒花',plate:'tyrol'},{number:10,title:'西班牙',plate:'spain'},{number:11,title:'法国',plate:'france'},
  {number:12,title:'荷兰 · 须德海畔的郁金香',plate:'holland'},{number:13,title:'苏格兰 · 石南花之乡',plate:'scotland'},
  {number:14,title:'爱尔兰 · 布拉尼石',plate:'ireland'},{number:15,end:16,title:'回到美国过圣诞节',plate:'christmas'}
];
export const journeys=contents.slice(3);
const issue='https://archive.org/details/ladies-home-journal-v-027-n-17-1910-12-15';
export const lane={
  key:'lane',ipId:'lettie',ip:'Lettie Lane',title:'环球派对',original:'Lettie Lane’s Around-the-World Party',
  bookId:'WW-BIB-LHJ-19101215',book:'The Ladies’ Home Journal · 1910-12-15',
  artist:'Sheila Young',year:1910,stamp:'1910-12-15',historical:true,
  source:issue+'/page/n23/mode/1up',href:'#/research/books/stickers/lettie/party',
  entries:[{number:22,plate:'swiss',title:'Two Little Swiss Girls'}],unit:'页'
};
const dolly={...collection,ipId:'dolly',bookId,book:series.book,unit:'图版'};
export const early={...dolly,key:'early',href:'#/research/books/stickers/dolly/dell',
  title:'丁格尔谷',original:'Dingle Dell',entries:contents.slice(0,3),year:1913,stamp:'1913 年 3 至 5 月'};
export const world={...dolly,key:'world',href:rootHref,entries:journeys,year:1917,stamp:'1917 年'};
export const albums=[world,early,lane,berlin];
export const albumFor=page=>albums.find(a=>a.key===page.album);
export const albumBook=a=>a.collectionHref||'#/asset/'+a.bookId;
export const albumKey=a=>'ww.sticker.'+a.ipId+'.'+a.key+'.v1';
export const albumPage=(a,p)=>p.accession||(a.unit==='页'?'第 '+p.number+' 页':'图版 '+p.number+(p.end?'–'+p.end:''));
export const plateLabel=p=>p.recordId?p.title:p.title+'篇';
const msu='https://comics.lib.msu.edu/rri/drri/drawl.htm';
function volume(id,title,chinese,subtitle,year,isbn,cover,extra){
  const {catalogUrl,coverSource,notes,intro,chapters}=extra;
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls'],
    source:{title,author:collection.artist,year:String(year),place:'New York',language:'en',url:catalogUrl},
    bookTitles:{foreign:title,chinese,subtitle,language:'en'},
    catalogUrl,coverSource:coverSource||'https://covers.openlibrary.org/b/isbn/'+isbn+'-L.jpg?default=false',
    media:[{role:'source',label:'封面',path:'/library/book-covers/'+cover+'.jpg'}],
    aiSections:['catalog','intro',...(chapters?['early','contents']:[])],
    ...(chapters?{contents:chapters.map(row=>row.title)}:{}),
    notes:['绘者：'+collection.artist,'出版社：'+series.publisher,'出版年：'+year,'ISBN：'+isbn,'语言：英语',
      ...notes,'简介：'+intro].join('\n')
  };
}
export const dollyBooks=[
  volume(bookId,series.book,'多莉·丁格尔纸娃娃','Full Color Reproductions of 30 Antique Paper Dolls',series.edition,series.isbn,'ddpd-1978',{
    catalogUrl:series.record,chapters:contents,
    notes:['合作机构：The Margaret Woodbury Strong Museum','序言：Barbara Whitton Jendrick','图版：16 张，单面彩印','开本：31 × 23.5 cm','装帧：钉装'],
    intro:'这册换装贴纸书收录了《Pictorial Review》1913 年 3 月至 5 月最早的三张纸娃娃图版，以及 1917 年全年连载的《环球旅行》。全书共 30 个纸娃娃，另有衣装、玩具和宠物。'
  }),
  volume('WW-BIB-MDDPD-1979','More Dolly Dingle Paper Dolls','多莉·丁格尔纸娃娃续集','Full-Color Reproductions of 30 Antique Paper Dolls',1979,'0486238482','mddpd-1979',{
    catalogUrl:msu,coverSource:'https://www.thriftbooks.com/w/more-dolly-dingle-paper-dolls_grace-drayton/1974002/',
    notes:['馆藏索书号：Michigan State University · GV1219.D7M6 1979'],
    intro:'这册贴纸书从《Pictorial Review》1916 至 1922 年刊登的作品中选印了 30 个纸娃娃。'
  }),
  volume('WW-BIB-AODDPD-1985','Adventures of Dolly Dingle Paper Dolls','多莉·丁格尔纸娃娃历险记','16 Antique Plates in Full Color',1985,'0486248097','aoddpd-1985',{
    catalogUrl:msu,notes:['编者：Grayce Piemontesi','馆藏索书号：Michigan State University · GV1219.D7A3 1985'],
    intro:'这册贴纸书收录 16 张彩色图版，选自《Pictorial Review》1916 至 1923 年刊登的纸娃娃作品。'
  })
];
// The periodical issue is the bibliographic object. The party sheet is its game.
export const stickerBooks=[...dollyBooks,{
  id:lane.bookId,title:lane.book,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
  tagIds:['book-format-illustrated','book-subject-dolls'],
  source:{title:lane.book,year:'1910',place:'Philadelphia',language:'en',url:issue},
  bookTitles:{foreign:'The Ladies’ Home Journal',chinese:'妇女家庭杂志',subtitle:'1910-12-15',language:'en'},
  catalogUrl:issue,coverSource:issue+'/page/n0/mode/1up',
  media:[{role:'source',label:'封面',path:'/library/book-covers/lhj-19101215.jpg'}],
  aiSections:['catalog','intro','contents'],contents:[lane.original+' · Two Little Swiss Girls'],
  notes:['出版者：The Curtis Publishing Company','出版日期：1910-12-15','语言：英语',
    '图版绘者：Sheila Young','简介：这期《妇女家庭杂志》第 22 页刊登了希拉·扬绘制的《莱蒂·莱恩的环球派对》。画页上有两位瑞士女孩，衣装按日常、工作、礼拜和婚礼等场合标注。'].join('\n')
}];
export const isStickerBook=id=>stickerBooks.some(book=>book.id===id);
