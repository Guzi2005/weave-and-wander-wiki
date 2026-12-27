// Printed pagination and the zero-based Internet Archive leaf differ by issue.
const bonnets=[
  ["1915-03",22,23,"Lettie Lane Introduces Betty Bonnet","莱蒂介绍贝蒂","莱蒂介绍了贝蒂和她的玩偶。短裙、外套和不同帽檐的帽子围绕着贝蒂，页脚另给玩偶配了两身小衣服。"],
  ["1915-05",20,24,"Lettie Lane Introduces Billy Bonnet","贝蒂的弟弟比利","比利的衣橱里有短裤套装、条纹水手服、长外衣和帽子。副题注明他是贝蒂的弟弟。"],
  ["1916-04",30,33,"Betty Bonnet’s Best Friend","贝蒂的好朋友","画页把女孩和她抱着的玩偶分开绘制。可对照两种尺寸的裙子、帽子和外出大衣。"],
  ["1916-06",32,37,"Betty Bonnet’s Dearest Dolls","贝蒂心爱的玩偶","两位玩偶分列纸页上下，身边配有带褶边的裙装、外套和帽子。原刊第 32 页可见完整衣片。"],
  ["1916-07",38,39,"Betty Bonnet’s Twin Cousins","贝蒂的双胞胎表亲","两个孩子并排站在中间。衣片在左右分列，领口、腰带和裙裤的搭配可以成对比较。"],
  ["1917-03",29,30,"Betty Bonnet’s Country Cousins","贝蒂在乡间的表亲","男孩的外套、短裤和女孩的裙装分列两边。另有围裙、草帽、篮子和一只狗。"],
  ["1917-04",27,30,"Betty Bonnet’s Teacher","贝蒂的老师","贝蒂的老师戴着宽檐帽，周围有外套、连衣裙和条纹裙装，可以比较不同场合的穿着。"],
  ["1917-06",33,36,"Betty Bonnet’s College Cousins","上大学的表亲","两位学生身边配有运动衣和带方帽的学位服。衣片上的球拍和书本提示了换装的场合。"],
  ["1917-09",26,27,"Betty Bonnet’s Grandparents Now and Long Ago","祖父母的今昔衣装","画家把祖父母年轻时和年长时的衣服放在同一页上。女装的裙幅、袖形和帽饰对比尤其清楚。"],
  ["1917-11",34,35,"Betty Bonnet’s Army and Navy Cousins","陆军与海军中的表亲","两位表亲分别配有陆军和海军服装。对照两侧的帽型、衣领和裤脚，还能看到运动衣和犬只配件。"]
];

export const magazinePlates=[
  ...bonnets.map(([date,page,leaf,original,title,intro])=>{
    const [year,month]=date.split('-');
    return {date,page,leaf,original,title,intro,ip:'betty',artist:'Sheila Young',
      item:'sim_ladies-home-journal_'+date+'_'+(Number(year)-1883)+'_'+Number(month)};
  }),
  {ip:'dolly',artist:'Grace G. Drayton',date:'1930-08',page:53,leaf:54,original:'Dolly Dingle',title:'多莉的夏日衣装',
    item:'pictorial-review-v-31-n-11-1930-08-missing-pp-17-18',intro:'泳装配有鸭形泳圈。其余衣片分别画出喂鸟、打槌球和浇花时的穿着。图版在原刊第 53 页，这份扫描本缺第 17 至 18 页。'},
  {ip:'perkins',artist:'Gertrude A. Kay',date:'1933-06',page:49,leaf:50,original:'Adventures of Polly and Peter Perkins',
    title:'波莉在婚礼上当花童',item:'pictorial-review-v-34-n-09-1933-06',intro:'波莉给宝琳姨妈当花童。图版并列新娘的长礼服、头纱和花束，以及波莉的裙子、帽子和花篮。'}
].map(row=>{
  const {date,ip,item,leaf}=row;
  const key=(ip==='betty'?'LHJ-':'PR-')+date.replace('-','');
  const url='https://archive.org/details/'+item;
  return {...row,key,id:'WW-BIB-'+key,url,scan:url+'/page/n'+leaf+'/mode/1up'};
});

function makeIssue({id,key,ip,artist,date,original,page,url,scan,intro}){
  const home=ip==='betty',year=date.slice(0,4),stamp=date.replace('-','');
  const magazine=home?'The Ladies’ Home Journal':'Pictorial Review',title=magazine+' · '+date;
  const publisher=home?'The Curtis Publishing Company':'The Pictorial Review Company';
  const colorCover=home&&date<'1917-09';
  const coverSource=colorCover?'https://archive.org/download/LadiesHomeJournal'+stamp+'/Ladies%27%20Home%20Journal%20'+date+'.jpg':url+'/page/n0/mode/1up';
  return {
    id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls'],
    source:{title,year,place:home?'Philadelphia':'New York',language:'en',url},
    bookTitles:{foreign:magazine,chinese:home?'妇女家庭杂志':'图画评论',subtitle:date,language:'en'},
    catalogUrl:url,coverSource,readingLinks:[['原刊第 '+page+' 页 · '+original,scan]],
    media:[{role:'source',label:'封面',path:'/library/book-covers/'+key.toLowerCase()+'.webp'}],
    aiSections:['catalog','intro','contents'],contents:[original+' · '+artist+'　'+page],
    notes:['出版者：'+publisher,'出版日期：'+date,'语言：英语','图版绘者：'+artist,'简介：'+intro].join('\n')
  };
}
export const magazineIssues=ip=>magazinePlates.filter(row=>row.ip===ip).map(makeIssue);
