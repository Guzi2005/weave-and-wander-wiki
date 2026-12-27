export const ivesGallery='https://susannaives.com/wordpress/2017/11/beautiful-paper-dolls-from-the-1910s/';
export const ivesImage=n=>'https://i0.wp.com/susannaives.com/wordpress/wp-content/uploads/2017/11/pd'+n+'.jpg';

// Date, volume, issue, printed page, IA leaf, Ives image number, Ota page, titles and description.
// The journal sometimes appeared twice a month. Keep the original precision and issue number.
const lane=[
  ["1908-11",25,12,27,28,8,72,"The Lettie Lane Paper Family · Introducing Lettie’s Little Twin Brother and Sister","莱蒂的双胞胎弟妹","莱蒂的双胞胎弟妹并肩站在页心，周围是水手服、外套和宽檐帽。左上方的白外套还连着一只玩具熊。"],
  ["1909-12",27,1,29,30,1,72,"Lettie’s Sister’s Wedding · The Maid of Honor","莱蒂姐姐的婚礼 · 首席伴娘","伴娘的长裙在腰间收紧，裙摆垂到脚面。几顶宽檐帽分开绘制，能看清帽檐上的花饰。"],
  ["1910-01",27,2,25,26,31,72,"Lettie’s Sister’s Wedding · The Minister and the Best Man","莱蒂姐姐的婚礼 · 牧师与伴郎","牧师的黑色长袍和伴郎的深色礼服并列。另有高筒礼帽、手套和一只手提箱。"],
  ["1910-02",27,3,27,28,42,72,"Lettie’s Sister’s Wedding · Lettie’s Sister’s Bridesmaids","莱蒂姐姐的婚礼 · 伴娘","伴娘的粉红色长裙旁还画有外出穿的长衣。几顶帽子的帽檐宽窄不同，帽冠上的装饰也各不相同。"],
  ["1910-03",27,4,27,28,32,72,"Lettie’s Sister’s Wedding · The Flower-Girls","莱蒂姐姐的婚礼 · 女花童","白色和浅蓝色的裙装配上宽腰带。几顶宽檐帽与裙子分开画，方便给小花童换戴。"],
  ["1910-04",27,5,25,28,2,72,"Lettie’s Sister’s Wedding · Some of the Wedding Guests","莱蒂姐姐的婚礼 · 小宾客","三位小宾客的衣装排在同一页。男孩的短裤套装和女孩的裙子、帽子可以放在一起比较。"],
  ["1910-05",27,6,27,28,33,72,"Lettie’s Sister’s Wedding · The Youngest Wedding Guest","莱蒂姐姐的婚礼 · 最小的来宾","小客人有短衫、裙子和包住头部的婴儿帽。一辆马车横跨页脚，旁边还有小推车和婴儿床。"],
  ["1910-07",27,8,25,26,null,72,"Lettie Lane’s Around-the-World Party · A Japanese Girl and a Japanese Boy","日本女孩和男孩","《环球派对》日本篇画出和服、腰带和外褂，另配一盏提灯。两位孩子的袖形和腰带系法各有不同。"],
  ["1910-08",27,9,19,18,34,72,"Lettie Lane’s Around-the-World Party · A Chinese Girl and a Chinese Boy","中国女孩和男孩","《环球派对》中国篇把日常衣裤与节庆服装画在同一页。可以对照刺绣袍服和帽饰，了解美国杂志在 1910 年如何描绘中国儿童。"],
  ["1910-09-01",27,10,21,22,35,72,"Lettie Lane’s Around-the-World Party · A Russian Girl and a Russian Boy","俄罗斯女孩和男孩","《环球派对》俄罗斯篇为女孩配了围裙，为男孩画出束腰的长袖上衣和长靴。"],
  ["1910-10-01",27,12,25,26,36,72,"Lettie Lane’s Around-the-World Party · A Norwegian Girl and Boy and Their Nurse","挪威儿童与保姆","挪威篇的原刊把两个孩子和保姆画在同一页。三人的衣装可以依次比对，尤其是围裙、背心和节日服装上的装饰。"],
  ["1910-11-01",27,14,25,26,37,72,"Lettie Lane’s Around-the-World Party · A German Girl and Some German Costumes","德国女孩与各地服装","德国篇围绕一个女孩画出多套地方服装。上学、日常活动和节庆时穿的衣裙各有搭配，头饰的变化也很明显。"],
  ["1910-12-01",27,16,25,28,38,72,"Lettie Lane’s Around-the-World Party · An Austrian Girl and Boy","奥地利女孩和男孩","奥地利篇按日常工作和做礼拜等场合安排衣服。可以从帽子、背心和围裙的细节辨认不同的穿法。"],
  ["1911-01-01",28,1,19,20,40,72,"Lettie Lane’s Around-the-World Party · An Italian Boy and Girl","意大利男孩和女孩","意大利篇画了两个孩子和一头驴。乡村衣装中，帽子和围裙的轮廓格外鲜明。"],
  ["1911-02-01",28,3,25,26,41,72,"Lettie Lane’s Around-the-World Party · A Spanish Boy and Girl","西班牙男孩和女孩","西班牙篇把斗牛士的短上装和短裤配成一套。女孩的聚会服装另配了头饰。"],
  ["1911-03-01",28,5,25,30,3,72,"Lettie Lane’s Around-the-World Party · A French Girl and a Punch and Judy Show","法国女孩与木偶戏","法国女孩的衣裙和帽饰旁还有一座小戏台。原刊把看戏的女孩、她能换穿的衣服和戏里的手偶都印在一张纸上。"],
  ["1911-04-01",28,7,25,26,4,72,"Lettie Lane’s Around-the-World Party · A Boy and Girl of The Netherlands","荷兰男孩和女孩","荷兰篇的两个孩子分别配有宽腿裤和围裙。女孩的白色头巾单独绘出，能看清折角和两侧的轮廓。"],
  ["1911-05-01",28,9,25,26,5,72,"Lettie Lane’s Around-the-World Party · A Scotch Boy and an Irish Girl","苏格兰男孩与爱尔兰女孩","原刊把苏格兰男孩和爱尔兰女孩排在一起。男孩的格纹裙与女孩的斗篷各配有成套的衣帽。"],
  ["1911-06",28,11,25,28,6,72,"Lettie Lane’s Around-the-World Party · A Little American Girl","美国小女孩","美国篇为女孩准备了上学、午后活动和聚会时穿的几套衣裙，另画了一件晚间披肩。"],
  ["1915-01",32,1,21,27,10,73,"Lettie Lane Comes Home for Christmas","莱蒂回家过圣诞","莱蒂带着外套、鞋和帽子回家过圣诞。画页预告了她要向读者介绍的新朋友贝蒂·邦内特。"]
];
const bonnets=[
  ["1915-03",32,3,22,23,null,74,"Lettie Lane Introduces Betty Bonnet","莱蒂介绍贝蒂","莱蒂介绍了贝蒂和她的玩偶。短裙、外套和不同帽檐的帽子围绕着贝蒂，页脚另给玩偶配了两身小衣服。"],
  ["1915-05",32,5,20,24,11,74,"Lettie Lane Introduces Billy Bonnet","贝蒂的弟弟比利","比利的衣橱里有短裤套装、条纹水手服、长外衣和帽子。副题注明他是贝蒂的弟弟。"],
  ["1915-07",32,7,18,23,12,75,"Lettie Lane Introduces Betty Bonnet’s Little Sister and Her Nurse","贝蒂的妹妹与保姆","莱蒂向读者介绍贝蒂的妹妹和照顾她的保姆。图中有孩子的水手服、保姆的围裙和一辆玩具车。"],
  ["1915-09",32,9,18,21,13,74,"Betty Bonnet’s College Sister","贝蒂读大学的姐姐","姐姐的日常长裙和外出套装旁配有帽子、长手套和高尔夫球杆。一件上衣连着握球杆的手，另一件则连着抱书的手。"],
  ["1915-11",32,11,26,27,14,75,"Betty Bonnet’s Brother Bob","贝蒂的兄弟鲍勃","鲍勃的衣服里有水手领上衣、短裤和长袜，也有一套棒球服。图版在原刊第 26 页，同期第 32 页另有纸家具。"],
  ["1916-04",33,4,30,33,null,74,"Betty Bonnet’s Best Friend","贝蒂的好朋友","画页把女孩和她抱着的玩偶分开绘制。可对照两种尺寸的裙子、帽子和外出大衣。"],
  ["1916-06",33,6,32,37,null,76,"Betty Bonnet’s Dearest Dolls","贝蒂心爱的玩偶","两位玩偶分列纸页上下，身边配有带褶边的裙装、外套和帽子。原刊第 32 页可见完整衣片。"],
  ["1916-07",33,7,38,39,null,74,"Betty Bonnet’s Twin Cousins","贝蒂的双胞胎表亲","两个孩子并排站在中间。衣片在左右分列，领口、腰带和裙裤的搭配可以成对比较。"],
  ["1916-12",33,12,29,30,null,74,"Betty Bonnet’s Christmas Party","贝蒂的圣诞聚会","圣诞老人的大口袋里露出几只玩偶。下方的仙女装有一双翅膀，手里还握着星形魔杖。"],
  ["1917-01",34,1,33,34,15,76,"Betty Bonnet’s Sister’s Son","贝蒂姐姐的儿子","小男孩穿的灯笼短裤在膝边收口。图中还画了手持球帽的红上衣、成套的骑装和一匹备好鞍的马。"],
  ["1917-02",34,2,37,40,16,75,"Betty Bonnet’s Camp-Fire Cousin","贝蒂的表亲与营火活动","贝蒂的表亲参加营火活动，画页为她配了户外服、帽子和长靴。"],
  ["1917-03",34,3,29,30,17,74,"Betty Bonnet’s Country Cousins","贝蒂在乡间的表亲","男孩的外套、短裤和女孩的裙装分列两边。另有围裙、草帽、篮子和一只狗。"],
  ["1917-04",34,4,27,30,18,75,"Betty Bonnet’s Teacher","贝蒂的老师","贝蒂的老师戴着宽檐帽，周围有外套、连衣裙和条纹裙装，可以比较不同场合的穿着。"],
  ["1917-05",34,5,40,41,19,76,"Betty Bonnet’s Big Brother","贝蒂的大哥","红色骑装在整页中很醒目。与运动装、西装并排看，能比较几套男装的衣长和裤形。"],
  ["1917-06",34,6,33,36,20,75,"Betty Bonnet’s College Cousins","上大学的表亲","两位学生身边配有运动衣和带方帽的学位服。衣片上的球拍和书本提示了换装的场合。"],
  ["1917-07",34,7,26,29,21,74,"Betty Bonnet’s Patriotic Party","贝蒂的爱国主题聚会","鼓手旁边是军装和护士裙。下排还有配着长披风、马裤和长靴的历史装束。"],
  ["1917-09",34,9,26,27,22,76,"Betty Bonnet’s Grandparents Now and Long Ago","祖父母的今昔衣装","画家把祖父母年轻时和年长时的衣服放在同一页上。女装的裙幅、袖形和帽饰对比尤其清楚。"],
  ["1917-10",34,10,38,39,23,74,"Betty Bonnet’s Halloween Party","贝蒂的万圣节聚会","南瓜灯、扫帚和黑猫穿插在衣片之间。画家给两套小丑装分别配了蜡烛顶帽和尖帽。"],
  ["1917-11",34,11,34,35,24,76,"Betty Bonnet’s Army and Navy Cousins","陆军与海军中的表亲","两位表亲分别配有陆军和海军服装。对照两侧的帽型、衣领和裤脚，还能看到运动衣和犬只配件。"],
  ["1917-12",34,12,33,34,25,74,"Betty Bonnet Shops Early","贝蒂提前置办礼物","贝蒂手里的书封上写着圣诞节的故事。周围的外套连着礼物篮、包裹和玩偶，页脚另画了蜡烛和穿婚纱的娃娃。"],
  ["1918-01",35,1,24,27,26,74,"Betty Bonnet’s New Year’s Callers","贝蒂的新年访客","来拜年的小客人各有一套外出衣帽。脱下大衣和保暖帽，还可以换上做客的礼服。"],
  ["1918-02",35,2,40,42,27,74,"Betty Bonnet’s Valentine","贝蒂的情人节","男孩的几套短裤套装围着纸框排列。红心图案把纸偶页装点成一张情人节贺卡。"],
  ["1918-03",35,3,34,31,28,76,"Betty Bonnet’s Household Servants","贝蒂家的帮工","画页把厨师、女佣和照顾孩子的保姆放在一起。不同的围裙、帽子和制服显示了各自的工作。"],
  ["1918-04",35,4,26,31,29,74,"Betty Bonnet’s Rainy Day Party","贝蒂的雨天聚会","三名孩子身边摆着雨衣、雨伞和帽子。下方另有带茶具的小桌、婴儿车和玩偶。"],
  ["1918-05",35,5,26,31,30,76,"Betty Bonnet’s May Basket","贝蒂的五月花篮","婴儿的软帽和宽松长裙画在花篮旁边，纸页上还配了一辆童车。"],
  ["1918-06",35,6,24,27,43,null,"Betty Bonnet Goes to a Wedding · The Bride","贝蒂去参加婚礼 · 新娘","新娘的白色礼服配有头纱和花束，旁边还画了外出服。这一页可以和七月号的新郎衣装对读。"],
  ["1918-07",35,7,28,32,44,76,"Betty Bonnet Goes to a Wedding · The Bridegroom","贝蒂去参加婚礼 · 新郎","新郎有军装和深色礼服两种装束。军帽与高筒礼帽分别配合不同的上衣。"],
  ["1918-09",35,9,24,19,45,74,"Betty Bonnet Goes to a Wedding · The Page and the Flower Girl","贝蒂去参加婚礼 · 男女花童","小男傧相和捧花的女孩一同出场。女孩的裙子在腰间系起蝴蝶结，手边配有花篮。"]
];
const colorCovers=new Set(["1909-12","1910-02","1910-03","1910-04","1910-08","1911-06","1915-01","1915-03","1915-05","1916-04","1916-06","1916-07","1917-03","1917-04","1917-06"]);
function journalPlates(ip,rows){
  return rows.map(([date,volume,number,page,leaf,ives,studyPage,original,title,intro])=>({
    date,volume,number,page,leaf,ives,studyPage,original,title,intro,ip,artist:'Sheila Young',
    item:'sim_ladies-home-journal_'+date+'_'+volume+'_'+number
  }));
}

export const magazinePlates=[
  ...journalPlates('lettie',lane),
  ...journalPlates('betty',bonnets),
  {ip:'dolly',artist:'Grace G. Drayton',date:'1930-08',page:53,leaf:54,original:'Dolly Dingle',title:'多莉的夏日衣装',
    item:'pictorial-review-v-31-n-11-1930-08-missing-pp-17-18',intro:'泳装配有鸭形泳圈。其余衣片分别画出喂鸟、打槌球和浇花时的穿着。图版在原刊第 53 页，这份扫描本缺第 17 至 18 页。'},
  {ip:'perkins',artist:'Gertrude A. Kay',date:'1933-06',page:49,leaf:50,original:'Adventures of Polly and Peter Perkins',
    title:'波莉在婚礼上当花童',item:'pictorial-review-v-34-n-09-1933-06',intro:'波莉给宝琳姨妈当花童。图版并列新娘的长礼服、头纱和花束，以及波莉的裙子、帽子和花篮。'}
].map(row=>{
  const {date,ip,item,leaf}=row;
  const home=ip==='betty'||ip==='lettie';
  const key=(home?'LHJ-':'PR-')+date.replaceAll('-','');
  const url='https://archive.org/details/'+item;
  const magazine=home?'The Ladies’ Home Journal':'Pictorial Review';
  return {...row,home,magazine,key,id:'WW-BIB-'+key,url,scan:url+'/page/n'+leaf+'/mode/1up'};
});

function makeIssue({id,key,home,magazine,volume,number,artist,date,original,page,url,scan,intro}){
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
    aiSections:['catalog','intro','contents'],contents:[original+' · '+artist+'　'+page],
    notes:['出版者：'+publisher,'出版日期：'+date,...(home?['卷期：第 '+volume+' 卷第 '+number+' 期']:[]),'语言：英语','图版绘者：'+artist,'简介：'+intro].join('\n')
  };
}
export const magazineIssues=ip=>magazinePlates.filter(row=>row.ip===ip).map(makeIssue);
