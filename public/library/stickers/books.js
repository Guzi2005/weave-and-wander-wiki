import {magazineIssues,magazinePlates,ivesImage} from '../paper-issues.js';
import {isPaperAlbum} from '../paper-doll-books.js';
import {sheetAlbums} from './sheet-albums.js';
import {dixon} from './dixon-album.js';
import {folios} from './folio-albums.js';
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
  ['LHJ-191505','billy','Betty Bonnet','比利·邦内特',true],
  ['PR-193008','summer','Dolly Dingle','多莉·丁格尔'],
  ['LHJ-191007','lane-japan',lane.ip,null,false,'WW-PD-3AAE81AF88F7'],
  ['LHJ-191008','lane-china',lane.ip,'中国女孩和男孩',true,'WW-PD-75104D285A8F'],
  ['LHJ-19100901','lane-russia',lane.ip,'俄罗斯女孩和男孩',true],
  ['LHJ-19101001','lane-norway',lane.ip,null,true],
  ['LHJ-19101101','lane-germany',lane.ip,null,true],
  ['LHJ-19101201','lane-austria',lane.ip,null,true],
  ['LHJ-19110101','lane-italy',lane.ip,null,true],
  ['LHJ-19110201','lane-spain',lane.ip,null,true],
  ['LHJ-19110301','lane-france',lane.ip,null,true],
  ['LHJ-19110401','lane-netherlands',lane.ip,null,true],
  ['LHJ-19110501','lane-britain',lane.ip,null,true],
  ['LHJ-191106','lane-america',lane.ip,null,true],
  ['LHJ-190811','twins',lane.ip,null,true],
  ['LHJ-190912','honor',lane.ip,null,true],
  ['LHJ-191001','minister',lane.ip,null,true],
  ['LHJ-191002','bridesmaids',lane.ip,null,true],
  ['LHJ-191003','flower-girls',lane.ip,null,true],
  ['LHJ-191004','guests',lane.ip,null,true],
  ['LHJ-191005','youngest',lane.ip,null,true],
  ['LHJ-191501','homecoming',lane.ip,null,true],
  ['LHJ-191507','nurse','Betty Bonnet',null,true],
  ['LHJ-191509','college-sister','Betty Bonnet',null,true],
  ['LHJ-191511','bob','Betty Bonnet',null,true],
  ['LHJ-191604','friend','Betty Bonnet',null,false],
  ['LHJ-191606','dolls','Betty Bonnet',null,false],
  ['LHJ-191607','cousins','Betty Bonnet',null,false],
  ['LHJ-191612','christmas-party','Betty Bonnet',null,false],
  ['LHJ-191701','nephew','Betty Bonnet',null,true],
  ['LHJ-191702','camp','Betty Bonnet',null,true],
  ['LHJ-191703','country','Betty Bonnet',null,true],
  ['LHJ-191704','teacher','Betty Bonnet',null,true],
  ['LHJ-191705','brother','Betty Bonnet',null,true],
  ['LHJ-191706','college','Betty Bonnet',null,true],
  ['LHJ-191707','patriotic','Betty Bonnet',null,true],
  ['LHJ-191709','grandparents','Betty Bonnet',null,true],
  ['LHJ-191710','halloween','Betty Bonnet',null,true],
  ['LHJ-191711','service','Betty Bonnet',null,true],
  ['LHJ-191712','shopping','Betty Bonnet',null,true],
  ['LHJ-191801','callers','Betty Bonnet',null,true],
  ['LHJ-191802','valentine','Betty Bonnet',null,true],
  ['LHJ-191803','household','Betty Bonnet',null,true],
  ['LHJ-191804','rain','Betty Bonnet',null,true],
  ['LHJ-191805','may','Betty Bonnet',null,true],
  ['LHJ-191806','bride','Betty Bonnet',null,true],
  ['LHJ-191807','groom','Betty Bonnet',null,true],
  ['LHJ-191809','page','Betty Bonnet',null,true],
  ['PR-193306','polly','Polly and Peter Perkins',null,false]
].map(([issue,key,ip,model,useIves,imageId='WW-PD-'+issue])=>{
  const row=magazinePlates.find(p=>p.key===issue);
  const {ip:ipId,title,original,artist,id:bookId,date:stamp,scan:source,page,ives}=row;
  const book=row.magazine+' · '+stamp;
  const japan=key==='lane-japan';
  const file=japan?'3aae81af88f7':useIves?'ives-'+String(ives).padStart(2,'0'):issue.toLowerCase();
  return {key,ip,ipId,title,original,artist,bookId,book,stamp,year:Number(stamp.slice(0,4)),source,model:model||title,
    ...(japan?{scanCredit:'收藏图版 · 日本篇',scanUrl:'https://www.pinterest.com/pin/896146025901462797/'}:{}),
    imageId,src:'/assets/research/paper-dolls/'+file+'.webp',
    ...(useIves?{scanCredit:'Susanna Ives 选辑 · PD'+ives,scanUrl:ivesImage(ives)}:{}),
    href:'#/research/books/stickers/'+ipId+'/'+key,historical:true,unit:'页',
    entries:[{number:page,plate:key,title:original}]};
});
export const albums=[world,early,lane,berlin,daisy,...issueAlbums,...sheetAlbums,dixon,...folios];
export const albumFor=page=>albums.find(a=>a.key===page.album);
export const albumBook=a=>a.collectionHref||'#/asset/'+a.bookId;
export const albumKey=a=>'ww.sticker.'+a.ipId+'.'+a.key+'.v1';
export function albumPage(a,p){
  if(a.sheets)return a.sheets.length+' 张合览';
  if(p.accession)return p.accession;
  if(p.sourceId)return a.key==='mckim'?'馆藏扫描 '+p.number:'收藏图版';
  return a.unit==='页'?'第 '+p.number+' 页':'图版 '+p.number+(p.end?'–'+p.end:'');
}
export const plateLabel=p=>p.recordId?p.title:p.title+'篇';
const msu='https://comics.lib.msu.edu/rri/drri/drawl.htm';
function volume(id,title,chinese,subtitle,year,isbn,cover,extra){
  const {catalogUrl,coverSource,notes,chapters,artist=collection.artist}=extra;
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls'],
    source:{title,author:artist,year:String(year),place:'New York',language:'en',url:catalogUrl},
    bookTitles:{foreign:title,chinese,subtitle,language:'en'},
    catalogUrl,coverSource:coverSource||'https://covers.openlibrary.org/b/isbn/'+isbn+'-L.jpg?default=false',
    media:[{role:'source',label:'封面',path:'/library/book-covers/'+cover+'.jpg'}],
    aiSections:['catalog',...(chapters?['early','contents']:[])],
    ...(chapters?{contents:chapters.map(row=>row.title)}:{}),
    notes:['绘者：'+artist,'出版社：'+series.publisher,'出版年：'+year,'ISBN：'+isbn,'语言：英语',
      ...notes].join('\n')
  };
}
export const dollyBooks=[
  volume(bookId,series.book,'多莉·丁格尔纸娃娃','Full Color Reproductions of 30 Antique Paper Dolls',series.edition,series.isbn,'ddpd-1978',{
    catalogUrl:series.record,chapters:contents,
    notes:['合作机构：The Margaret Woodbury Strong Museum','序言：Barbara Whitton Jendrick','图版：16 张，单面彩印','开本：31 × 23.5 cm','装帧：钉装']
  }),
  volume('WW-BIB-MDDPD-1979','More Dolly Dingle Paper Dolls','多莉·丁格尔纸娃娃续集','Full-Color Reproductions of 30 Antique Paper Dolls',1979,'0486238482','mddpd-1979',{
    catalogUrl:msu,coverSource:'https://www.thriftbooks.com/w/more-dolly-dingle-paper-dolls_grace-drayton/1974002/',
    notes:['馆藏索书号：Michigan State University · GV1219.D7M6 1979']
  }),
  volume('WW-BIB-AODDPD-1985','Adventures of Dolly Dingle Paper Dolls','多莉·丁格尔纸娃娃历险记','16 Antique Plates in Full Color',1985,'0486248097','aoddpd-1985',{
    catalogUrl:msu,notes:['编者：Grayce Piemontesi','馆藏索书号：Michigan State University · GV1219.D7A3 1985']
  }),
  volume('WW-BIB-DDCS-1984','Dolly Dingle Christmas Stickers & Seals','多莉·丁格尔圣诞贴纸','55 Pressure-Sensitive Full-Color Designs',1984,'0486246965','ddcs-1984',{
    catalogUrl:'https://archive.org/details/dollydinglechris0000dray',
    notes:['选编：Carol Belanger Grafton']
  }),
  volume('WW-BIB-DDPC-1985','Dolly Dingle Paper Doll Postcards in Full Color','多莉·丁格尔纸偶明信片','24 Ready-to-Mail Postcards',1985,'0486249212','ddpc-1985',{
    catalogUrl:'https://openlibrary.org/books/OL10343060M',coverSource:'https://pictures.abebooks.com/isbn/9780486249216-us.jpg',
    notes:['书目异题：Dolly Dingle Paper Doll Post-Cards in Color']
  }),
  volume('WW-BIB-FDDS-1985','Favorite Dolly Dingle Stickers & Seals','多莉·丁格尔精选贴纸','46 Full-Color Pressure-Sensitive Designs',1985,'0486249220','fdds-1985',{
    catalogUrl:'https://openlibrary.org/books/OL10343061M',coverSource:'https://pictures.abebooks.com/isbn/9780486249223-us.jpg',
    notes:['选编：Carol Belanger Grafton']
  }),
  volume('WW-BIB-LDDPD-1985','Little Dolly Dingle Paper Dolls in Full Color','小多莉·丁格尔彩色纸偶','',1985,'048624931X','lddpd-1985',{
    artist:'Susan Whited LaBelle',catalogUrl:'https://openlibrary.org/books/OL10343063M',coverSource:'https://pictures.abebooks.com/isbn/9780486249315-us.jpg',
    notes:[]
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
  aiSections:['catalog','contents'],contents:[lane.original+' · Two Little Swiss Girls'],
  notes:['出版社：The Curtis Publishing Company','出版日期：1910-12-15','册次：第 27 卷第 17 期','页数：扫描件 48 页（PDF）','语言：英语',
    '图版绘者：Sheila Young'].join('\n')
};
// Keep printed page numbers distinct from the leaf indices of the scans.
export const firstIssue='WW-BIB-PR-191303',flightIssue='WW-BIB-PR-192807';
const archive='https://archive.org/details/';
function journal(id,date,identifier,number,contents){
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
    aiSections:['catalog','contents'],contents,
    notes:['出版社：'+publisher,'出版日期：'+date,'册次：'+number,'语言：英语','图版绘者：'+artist,
      '页数：扫描件 '+(home?64:id===firstIssue?88:98)+' 页（PDF）'].join('\n')
  };
}
export const dollyEditions=[
  journal(firstIssue,'1913-03','pictorial-review-v-14-n-06-1913-03','第 14 卷第 6 期',
    ['Dolly Dingle of Dingle Dell · Grace G. Drayton　34','Dolly Dingle of Dingle Dell · Verses by Margaret G. Hays　35']),
  journal(flightIssue,'1928-07','pictorial-review-v-29-n-10-1928-07','第 29 卷第 10 期',
    ['Dolly Dingle Flies to China　45']),
  ...magazineIssues('dolly'),
  ...[...dollyBooks].sort((a,b)=>Number(a.source.year)-Number(b.source.year))
];
const lettieIssues=[...magazineIssues('lettie'),swissIssue,
  journal(daisy.bookId,daisy.stamp,'sim_ladies-home-journal_1911-03-15_28_6','第 28 卷第 6 期',
    [daisy.original+'　4']),
].sort((a,b)=>a.bookTitles.subtitle.localeCompare(b.bookTitles.subtitle));
export const lettieBooks=[...lettieIssues,
  volume('WW-BIB-LLPD-1981','Lettie Lane Paper Dolls','莱蒂·莱恩纸娃娃','Full-Color Reproductions of 24 Antique Paper Dolls',1981,'0486240894','llpd-1981',{
    artist:lane.artist,catalogUrl:'https://openlibrary.org/books/OL7635605M',notes:['OCLC：8791761']
  }),
  volume('WW-BIB-MLLPD-1981','More Lettie Lane Paper Dolls','莱蒂·莱恩纸娃娃续集','Full-Color Reproductions of 27 Antique Paper Dolls',1981,'0486242005','mllpd-1981',{
    artist:lane.artist,catalogUrl:'https://openlibrary.org/books/OL7635654M',coverSource:'https://pictures.abebooks.com/isbn/9780486242002-us.jpg',
    notes:['OCLC：8791789']
  })
];
export const bettyBooks=magazineIssues('betty'),perkinsBooks=magazineIssues('perkins');
export const stickerBooks=[...dollyEditions,...lettieBooks,...bettyBooks,...perkinsBooks];
export const isStickerBook=id=>isPaperAlbum(id)||stickerBooks.some(book=>book.id===id);
