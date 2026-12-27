import scans from './magazine-scans.json' with {type:'json'};
export const ivesGallery='https://susannaives.com/wordpress/2017/11/beautiful-paper-dolls-from-the-1910s/';
export const ivesImage=n=>'https://i0.wp.com/susannaives.com/wordpress/wp-content/uploads/2017/11/pd'+n+'.jpg';

// Date, volume, issue, printed page, IA leaf, Ives image number, Ota page, and titles.
// The journal sometimes appeared twice a month. Keep the original precision and issue number.
const lane=[
  ["1908-11",25,12,27,28,8,72,"The Lettie Lane Paper Family · Introducing Lettie’s Little Twin Brother and Sister","莱蒂的双胞胎弟妹"],
  ["1909-12",27,1,29,30,1,72,"Lettie’s Sister’s Wedding · The Maid of Honor","莱蒂姐姐的婚礼 · 首席伴娘"],
  ["1910-01",27,2,25,26,31,72,"Lettie’s Sister’s Wedding · The Minister and the Best Man","莱蒂姐姐的婚礼 · 牧师与伴郎"],
  ["1910-02",27,3,27,28,42,72,"Lettie’s Sister’s Wedding · Lettie’s Sister’s Bridesmaids","莱蒂姐姐的婚礼 · 伴娘"],
  ["1910-03",27,4,27,28,32,72,"Lettie’s Sister’s Wedding · The Flower-Girls","莱蒂姐姐的婚礼 · 女花童"],
  ["1910-04",27,5,25,28,2,72,"Lettie’s Sister’s Wedding · Some of the Wedding Guests","莱蒂姐姐的婚礼 · 小宾客"],
  ["1910-05",27,6,27,28,33,72,"Lettie’s Sister’s Wedding · The Youngest Wedding Guest","莱蒂姐姐的婚礼 · 最小的来宾"],
  ["1910-07",27,8,25,26,null,72,"Lettie Lane’s Around-the-World Party · A Japanese Girl and a Japanese Boy","日本女孩和男孩"],
  ["1910-08",27,9,19,18,34,72,"Lettie Lane’s Around-the-World Party · A Chinese Girl and a Chinese Boy","中国女孩和男孩"],
  ["1910-09-01",27,10,21,22,35,72,"Lettie Lane’s Around-the-World Party · A Russian Girl and a Russian Boy","俄罗斯女孩和男孩"],
  ["1910-10-01",27,12,25,26,36,72,"Lettie Lane’s Around-the-World Party · A Norwegian Girl and Boy and Their Nurse","挪威儿童与保姆"],
  ["1910-11-01",27,14,25,26,37,72,"Lettie Lane’s Around-the-World Party · A German Girl and Some German Costumes","德国女孩与各地服装"],
  ["1910-12-01",27,16,25,28,38,72,"Lettie Lane’s Around-the-World Party · An Austrian Girl and Boy","奥地利女孩和男孩"],
  ["1911-01-01",28,1,19,20,40,72,"Lettie Lane’s Around-the-World Party · An Italian Boy and Girl","意大利男孩和女孩"],
  ["1911-02-01",28,3,25,26,41,72,"Lettie Lane’s Around-the-World Party · A Spanish Boy and Girl","西班牙男孩和女孩"],
  ["1911-03-01",28,5,25,30,3,72,"Lettie Lane’s Around-the-World Party · A French Girl and a Punch and Judy Show","法国女孩与木偶戏"],
  ["1911-04-01",28,7,25,26,4,72,"Lettie Lane’s Around-the-World Party · A Boy and Girl of The Netherlands","荷兰男孩和女孩"],
  ["1911-05-01",28,9,25,26,5,72,"Lettie Lane’s Around-the-World Party · A Scotch Boy and an Irish Girl","苏格兰男孩与爱尔兰女孩"],
  ["1911-06",28,11,25,28,6,72,"Lettie Lane’s Around-the-World Party · A Little American Girl","美国小女孩"],
  ["1915-01",32,1,21,27,10,73,"Lettie Lane Comes Home for Christmas","莱蒂回家过圣诞"]
];
const bonnets=[
  ["1915-03",32,3,22,23,null,74,"Lettie Lane Introduces Betty Bonnet","莱蒂介绍贝蒂"],
  ["1915-05",32,5,20,24,11,74,"Lettie Lane Introduces Billy Bonnet","贝蒂的弟弟比利"],
  ["1915-07",32,7,18,23,12,75,"Lettie Lane Introduces Betty Bonnet’s Little Sister and Her Nurse","贝蒂的妹妹与保姆"],
  ["1915-09",32,9,18,21,13,74,"Betty Bonnet’s College Sister","贝蒂读大学的姐姐"],
  ["1915-11",32,11,26,27,14,75,"Betty Bonnet’s Brother Bob","贝蒂的兄弟鲍勃"],
  ["1916-04",33,4,30,33,null,74,"Betty Bonnet’s Best Friend","贝蒂的好朋友"],
  ["1916-06",33,6,32,37,null,76,"Betty Bonnet’s Dearest Dolls","贝蒂心爱的玩偶"],
  ["1916-07",33,7,38,39,null,74,"Betty Bonnet’s Twin Cousins","贝蒂的双胞胎表亲"],
  ["1916-12",33,12,29,30,null,74,"Betty Bonnet’s Christmas Party","贝蒂的圣诞聚会"],
  ["1917-01",34,1,33,34,15,76,"Betty Bonnet’s Sister’s Son","贝蒂姐姐的儿子"],
  ["1917-02",34,2,37,40,16,75,"Betty Bonnet’s Camp-Fire Cousin","贝蒂的表亲与营火活动"],
  ["1917-03",34,3,29,30,17,74,"Betty Bonnet’s Country Cousins","贝蒂在乡间的表亲"],
  ["1917-04",34,4,27,30,18,75,"Betty Bonnet’s Teacher","贝蒂的老师"],
  ["1917-05",34,5,40,41,19,76,"Betty Bonnet’s Big Brother","贝蒂的大哥"],
  ["1917-06",34,6,33,36,20,75,"Betty Bonnet’s College Cousins","上大学的表亲"],
  ["1917-07",34,7,26,29,21,74,"Betty Bonnet’s Patriotic Party","贝蒂的爱国主题聚会"],
  ["1917-09",34,9,26,27,22,76,"Betty Bonnet’s Grandparents Now and Long Ago","祖父母的今昔衣装"],
  ["1917-10",34,10,38,39,23,74,"Betty Bonnet’s Halloween Party","贝蒂的万圣节聚会"],
  ["1917-11",34,11,34,35,24,76,"Betty Bonnet’s Army and Navy Cousins","陆军与海军中的表亲"],
  ["1917-12",34,12,33,34,25,74,"Betty Bonnet Shops Early","贝蒂提前置办礼物"],
  ["1918-01",35,1,24,27,26,74,"Betty Bonnet’s New Year’s Callers","贝蒂的新年访客"],
  ["1918-02",35,2,40,42,27,74,"Betty Bonnet’s Valentine","贝蒂的情人节"],
  ["1918-03",35,3,34,31,28,76,"Betty Bonnet’s Household Servants","贝蒂家的帮工"],
  ["1918-04",35,4,26,31,29,74,"Betty Bonnet’s Rainy Day Party","贝蒂的雨天聚会"],
  ["1918-05",35,5,26,31,30,76,"Betty Bonnet’s May Basket","贝蒂的五月花篮"],
  ["1918-06",35,6,24,27,43,null,"Betty Bonnet Goes to a Wedding · The Bride","贝蒂去参加婚礼 · 新娘"],
  ["1918-07",35,7,28,32,44,76,"Betty Bonnet Goes to a Wedding · The Bridegroom","贝蒂去参加婚礼 · 新郎"],
  ["1918-09",35,9,24,19,45,74,"Betty Bonnet Goes to a Wedding · The Page and the Flower Girl","贝蒂去参加婚礼 · 男女花童"]
];
const colorCovers=new Set(["1909-12","1910-02","1910-03","1910-04","1910-08","1911-06","1915-01","1915-03","1915-05","1916-04","1916-06","1916-07","1917-03","1917-04","1917-06"]);
function journalPlates(ip,rows){
  return rows.map(([date,volume,number,page,leaf,ives,studyPage,original,title])=>({
    date,volume,number,page,leaf,ives,studyPage,original,title,ip,artist:'Sheila Young',
    item:'sim_ladies-home-journal_'+date+'_'+volume+'_'+number
  }));
}

export const magazinePlates=[
  ...journalPlates('lettie',lane),
  ...journalPlates('betty',bonnets),
  {ip:'dolly',artist:'Grace G. Drayton',date:'1930-08',volume:31,number:11,page:53,leaf:54,original:'Dolly Dingle',title:'多莉的夏日衣装',
    item:'pictorial-review-v-31-n-11-1930-08-missing-pp-17-18'},
  {ip:'perkins',artist:'Gertrude A. Kay',date:'1933-06',volume:34,number:9,page:49,leaf:50,original:'Adventures of Polly and Peter Perkins',
    title:'波莉在婚礼上当花童',item:'pictorial-review-v-34-n-09-1933-06'}
].map(row=>{
  const {date,ip,item,leaf}=row;
  const home=ip==='betty'||ip==='lettie';
  const key=(home?'LHJ-':'PR-')+date.replaceAll('-','');
  const url='https://archive.org/details/'+item;
  const magazine=home?'The Ladies’ Home Journal':'Pictorial Review';
  // Only checked scans have a PDF. The printed page and PDF position are independent.
  const [pages,pdfPage,file]=scans[key]||[];
  return {...row,home,magazine,key,pages,pdfPage,file,id:'WW-BIB-'+key,url,scan:url+'/page/n'+leaf+'/mode/1up'};
});

function makeIssue({id,key,home,magazine,volume,number,artist,date,original,page,url,scan,pages}){
  const year=date.slice(0,4),stamp=date.replaceAll('-','');
  const title=magazine+' · '+date;
  const publisher=home?'The Curtis Publishing Company':'The Pictorial Review Company';
  const colorCover=home&&colorCovers.has(date);
  const coverSource=colorCover?'https://archive.org/download/LadiesHomeJournal'+stamp+'/Ladies%27%20Home%20Journal%20'+date+'.jpg':url+'/page/n0/mode/1up';
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls'],
    source:{title,year,place:home?'Philadelphia':'New York',language:'en',url},
    bookTitles:{foreign:magazine,chinese:home?'妇女家庭杂志':'图画评论',subtitle:date,language:'en'},
    catalogUrl:url,coverSource,readingLinks:[['原刊第 '+page+' 页 · '+original,scan]],
    media:[{role:'source',label:'封面',path:'/library/book-covers/'+key.toLowerCase()+'.webp'}],
    aiSections:['catalog','contents'],contents:[original+' · '+artist+'　'+page],
    notes:['出版社：'+publisher,'出版日期：'+date,'册次：第 '+volume+' 卷第 '+number+' 期',
      ...(pages?['页数：扫描件 '+pages+' 页（PDF）']:[]),'语言：英语','图版绘者：'+artist].join('\n')
  };
}
export const magazineIssues=ip=>magazinePlates.filter(row=>row.ip===ip).map(makeIssue);
