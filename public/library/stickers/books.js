import {magazineIssues,magazinePlates,ivesImage} from '../paper-issues.js';
import {isPaperAlbum} from '../paper-doll-books.js';
import {berlin} from './berlin.js';

// The 1978 book, the 1917 serial and the individual drawings have separate identities.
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
export const daisy={
  key:'daisy',ipId:lane.ipId,ip:lane.ip,title:'会动的娃娃',original:'The Doll That Has Come to Life',
  bookId:'WW-BIB-LHJ-19110315',book:'The Ladies’ Home Journal · 1911-03-15',
  artist:lane.artist,year:1911,stamp:'1911-03-15',historical:true,unit:'页',
  source:'https://archive.org/details/the-ladies-home-journal-1911-03-15-vol-28-iss-6-select-color-pages/page/n0/mode/1up',
  href:'#/research/books/stickers/lettie/daisy',entries:[{number:4,plate:'daisy',title:'The Doll That Has Come to Life'}]
};
const dolly={...collection,ipId:'dolly',bookId,book:series.book,unit:'图版'};
export const early={...dolly,key:'early',href:'#/research/books/stickers/dolly/dell',
  title:'丁格尔谷',original:'Dingle Dell',entries:contents.slice(0,3),year:1913,stamp:'1913 年 3 至 5 月'};
export const world={...dolly,key:'world',href:rootHref,entries:journeys,year:1917,stamp:'1917 年'};
// Only sheets with a confirmed model and fitted pieces have a game. An issue
// keeps its own citation and save key even when the character reappears.
export const issueAlbums=[
  ['LHJ-191503','betty','Betty Bonnet','贝蒂·邦内特'],
  ['LHJ-191505','billy','Betty Bonnet','比利·邦内特'],
  ['PR-193008','summer','Dolly Dingle','多莉·丁格尔']
].map(([issue,key,ip,model])=>{
  const row=magazinePlates.find(p=>p.key===issue);
  const {ip:ipId,title,original,artist,id:bookId,date:stamp,scan:source,page}=row;
  const book=row.magazine+' · '+stamp;
  return {key,ip,ipId,title,original,artist,bookId,book,stamp,year:Number(stamp.slice(0,4)),source,model,
    imageId:'WW-PD-'+issue,src:'/assets/research/paper-dolls/'+(key==='billy'?'ives-11':issue.toLowerCase())+'.webp',
    ...(key==='billy'?{scanCredit:'Susanna Ives 选辑 · PD11',scanUrl:ivesImage(11)}:{}),
    href:'#/research/books/stickers/'+ipId+'/'+key,historical:true,unit:'页',
    entries:[{number:page,plate:key,title:original}]};
});
export const albums=[world,early,lane,berlin,daisy,...issueAlbums];
export const albumFor=page=>albums.find(a=>a.key===page.album);
export const albumBook=a=>a.collectionHref||'#/asset/'+a.bookId;
export const albumKey=a=>'ww.sticker.'+a.ipId+'.'+a.key+'.v1';
export const albumPage=(a,p)=>p.accession||(a.unit==='页'?'第 '+p.number+' 页':'图版 '+p.number+(p.end?'–'+p.end:''));
export const plateLabel=p=>p.recordId?p.title:p.title+'篇';
const msu='https://comics.lib.msu.edu/rri/drri/drawl.htm';
function volume(id,title,chinese,subtitle,year,isbn,cover,extra){
  const {catalogUrl,coverSource,notes,intro,chapters,artist=collection.artist}=extra;
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls'],
    source:{title,author:artist,year:String(year),place:'New York',language:'en',url:catalogUrl},
    bookTitles:{foreign:title,chinese,subtitle,language:'en'},
    catalogUrl,coverSource:coverSource||'https://covers.openlibrary.org/b/isbn/'+isbn+'-L.jpg?default=false',
    media:[{role:'source',label:'封面',path:'/library/book-covers/'+cover+'.jpg'}],
    aiSections:['catalog','intro',...(chapters?['early','contents']:[])],
    ...(chapters?{contents:chapters.map(row=>row.title)}:{}),
    notes:['绘者：'+artist,'出版社：'+series.publisher,'出版年：'+year,'ISBN：'+isbn,'语言：英语',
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
  }),
  volume('WW-BIB-DDCS-1984','Dolly Dingle Christmas Stickers & Seals','多莉·丁格尔圣诞贴纸','55 Pressure-Sensitive Full-Color Designs',1984,'0486246965','ddcs-1984',{
    catalogUrl:'https://archive.org/details/dollydinglechris0000dray',
    notes:['选编：Carol Belanger Grafton'],
    intro:'全册有 55 枚圣诞贴纸。封面上的多莉从长袜里探出头，猫和小狗也出现在礼物签上。'
  }),
  volume('WW-BIB-DDPC-1985','Dolly Dingle Paper Doll Postcards in Full Color','多莉·丁格尔纸偶明信片','24 Ready-to-Mail Postcards',1985,'0486249212','ddpc-1985',{
    catalogUrl:'https://openlibrary.org/books/OL10343060M',coverSource:'https://pictures.abebooks.com/isbn/9780486249216-us.jpg',
    notes:['书目异题：Dolly Dingle Paper Doll Post-Cards in Color'],
    intro:'这册明信片共 24 张。封面上，多莉与护士服印在同一张卡片上，小狗菲多也有一张自己的换装卡。'
  }),
  volume('WW-BIB-FDDS-1985','Favorite Dolly Dingle Stickers & Seals','多莉·丁格尔精选贴纸','46 Full-Color Pressure-Sensitive Designs',1985,'0486249220','fdds-1985',{
    catalogUrl:'https://openlibrary.org/books/OL10343061M',coverSource:'https://pictures.abebooks.com/isbn/9780486249223-us.jpg',
    notes:['选编：Carol Belanger Grafton'],
    intro:'全册有 46 枚彩色贴纸，封面选印了玩具熊、木马、节日贺卡和多莉的头像。'
  }),
  volume('WW-BIB-LDDPD-1985','Little Dolly Dingle Paper Dolls in Full Color','小多莉·丁格尔彩色纸偶','',1985,'048624931X','lddpd-1985',{
    artist:'Susan Whited LaBelle',catalogUrl:'https://openlibrary.org/books/OL10343063M',coverSource:'https://pictures.abebooks.com/isbn/9780486249315-us.jpg',
    notes:[],intro:'封面上的两个孩子都抱着小包被，一个穿棕色连身衣，另一个穿粉色圆点裙。'
  })
];
// The issue is the bibliographic object. Only verified illustrated pages get a game.
const swissIssue={
  id:lane.bookId,title:lane.book,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
  tagIds:['book-format-illustrated','book-subject-dolls'],
  source:{title:lane.book,year:'1910',place:'Philadelphia',language:'en',url:issue},
  bookTitles:{foreign:'The Ladies’ Home Journal',chinese:'妇女家庭杂志',subtitle:'1910-12-15',language:'en'},
  catalogUrl:issue,coverSource:issue+'/page/n0/mode/1up',
  media:[{role:'source',label:'封面',path:'/library/book-covers/lhj-19101215.jpg'}],
  aiSections:['catalog','intro','contents'],contents:[lane.original+' · Two Little Swiss Girls'],
  notes:['出版者：The Curtis Publishing Company','出版日期：1910-12-15','语言：英语',
    '图版绘者：Sheila Young','简介：这期《妇女家庭杂志》第 22 页刊登了希拉·扬绘制的《莱蒂·莱恩的环球派对》。画页上有两位瑞士女孩，衣装按日常、工作、礼拜和婚礼等场合标注。'].join('\n')
};
// Keep printed page numbers distinct from the leaf indices of the scans.
export const firstIssue='WW-BIB-PR-191303',flightIssue='WW-BIB-PR-192807';
const archive='https://archive.org/details/';
function journal(id,date,identifier,number,contents,intro){
  const home=id===daisy.bookId,magazine=home?'The Ladies’ Home Journal':series.magazine;
  const title=magazine+' · '+date,artist=home?lane.artist:collection.artist,url=archive+identifier;
  const publisher=home?'The Curtis Publishing Company':'The Pictorial Review Company';
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls'],
    source:{title,year:date.slice(0,4),place:home?'Philadelphia':'New York',language:'en',url},
    bookTitles:{foreign:magazine,chinese:home?'妇女家庭杂志':'图画评论',subtitle:date,language:'en'},
    catalogUrl:url,coverSource:url+'/page/n0/mode/1up',
    media:[{role:'source',label:'封面',path:'/library/book-covers/'+(home?'lhj':'pr')+'-'+date.replaceAll('-','')+'.jpg'}],
    aiSections:['catalog','intro','contents'],contents,
    notes:['出版者：'+publisher,'出版日期：'+date,'卷期：'+number,'语言：英语','图版绘者：'+artist,'简介：'+intro].join('\n')
  };
}
export const dollyEditions=[
  journal(firstIssue,'1913-03','pictorial-review-v-14-n-06-1913-03','第 14 卷第 6 期',
    ['Dolly Dingle of Dingle Dell · Grace G. Drayton　34','Dolly Dingle of Dingle Dell · Verses by Margaret G. Hays　35'],
    '多莉的第一张换装画页在第 34 页。翻到对页，玛格丽特·海斯以多莉的口吻写下她的一天，诗旁还画出了她换上裙装和外套的样子。'),
  journal(flightIssue,'1928-07','pictorial-review-v-29-n-10-1928-07','第 29 卷第 10 期',
    ['Dolly Dingle Flies to China　45'],
    '本期目录的儿童栏列有格蕾丝·德雷顿的《多莉飞往中国》。现存这份扫描本缺第 45 页，尚无法核对画面。'),
  ...magazineIssues('dolly'),
  ...[...dollyBooks].sort((a,b)=>Number(a.source.year)-Number(b.source.year))
];
const lettieIssues=[...magazineIssues('lettie'),swissIssue,
  journal(daisy.bookId,daisy.stamp,'sim_ladies-home-journal_1911-03-15_28_6','第 28 卷第 6 期',
    [daisy.original+'　4'],
    '莱蒂的玩偶黛西从纸页走进了读者家中。原刊第 4 页介绍了一款 18 英寸的素烧瓷娃娃，画出了晨裙、午后裙、宴会裙、大衣和两顶帽子。随娃娃附送的纸样可用来缝制衣服。'),
].sort((a,b)=>a.bookTitles.subtitle.localeCompare(b.bookTitles.subtitle));
export const lettieBooks=[...lettieIssues,
  volume('WW-BIB-LLPD-1981','Lettie Lane Paper Dolls','莱蒂·莱恩纸娃娃','Full-Color Reproductions of 24 Antique Paper Dolls',1981,'0486240894','llpd-1981',{
    artist:lane.artist,catalogUrl:'https://openlibrary.org/books/OL7635605M',notes:['OCLC：8791761'],
    intro:'希拉·扬为《妇女家庭杂志》绘制的纸偶选集，彩印 24 个纸偶。封面下排是新娘、新郎和随行的花童。'
  }),
  volume('WW-BIB-MLLPD-1981','More Lettie Lane Paper Dolls','莱蒂·莱恩纸娃娃续集','Full-Color Reproductions of 27 Antique Paper Dolls',1981,'0486242005','mllpd-1981',{
    artist:lane.artist,catalogUrl:'https://openlibrary.org/books/OL7635654M',coverSource:'https://pictures.abebooks.com/isbn/9780486242002-us.jpg',
    notes:['OCLC：8791789'],intro:'续集彩印 27 个纸偶。封面下排并列着穿水手服的女孩、提桶的孩子和穿格裙的男孩。'
  })
];
export const bettyBooks=magazineIssues('betty'),perkinsBooks=magazineIssues('perkins');
export const stickerBooks=[...dollyEditions,...lettieBooks,...bettyBooks,...perkinsBooks];
export const isStickerBook=id=>isPaperAlbum(id)||stickerBooks.some(book=>book.id===id);
