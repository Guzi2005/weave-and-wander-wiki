import {sheetRegions,coverHref} from '../lt-postal.js';
import {lithuanianIssues} from './lithuania.js';
import {nmpStamps} from './nmp.js';
import {anniversaries} from './anniversaries.js';
import {wnsSets} from './wns-sets.js';
import {selections,existingRegistrations} from './wns.js';
import {belarusIssues,registrations,belarusTitle,byScans,byPostalImages} from './belarus.js';
import sources from './sources.json' with {type:'json'};
import {stampsHref as topic} from '../image-navigation.js';

export {topic};
const seriesLanguage={lv150:'lv',cn:'zh-Hans',hk:'zh-Hant',sg:'en',dz:'fr',pe:'es',us:'en',fo:'en',by:'be',by4:'ru',by01:'ru',ru:'ru',ua:'uk'};
const names=(lang,text)=>text?[{lang,text}]:[];
export const series=[
  {id:'lv150',title:'拉脱维亚歌唱节150周年',original:'Dziesmu svētkiem Latvijā – 150',country:'拉脱维亚',code:'428',prefix:'LV',issuer:'Latvijas Pasts',
    reading:{title:'拉脱维亚交通部 · 歌唱节150周年发行公告',url:'https://www.sam.gov.lv/lv/jaunums/latvijas-pasts-ar-kori-dziesmu-pasts-9junija-prezentes-dziesmu-svetku-150gadskartai-veltitas-pastmarkas'} },
  {id:'by4',selection:true,title:'第四套普通邮票',original:'Четвертый стандартный выпуск',issuer:'Белпошта',country:'白俄罗斯',code:'112'},
  {id:'by01',title:'白俄罗斯民间服装',original:'Белорусская народная одежда',issuer:'Белпошта',country:'白俄罗斯',code:'112'},
  {id:'cn',title:'民族大团结',original:'中华人民共和国成立五十周年——民族大团结',issuer:'国家邮政局',country:'中国',region:'china'},
  ...[
    ['dance','中国民间舞蹈','特49、特53、特55'],
    ['xz47','西藏人民的新生','特47'],
    ['nx29','宁夏回族自治区成立二十周年','J29'],
    ['gx33','广西壮族自治区成立二十周年','J33'],
    ['xj119','新疆维吾尔自治区成立三十周年','J119']
  ].map(([id,title,code])=>({id,title,original:title,code,issuer:'中华人民共和国邮电部',country:'中国',region:'china'})),
  ...anniversaries.map(a=>a.group),
  {id:'sg',title:'可峇雅多国联合列入人类非物质文化遗产名录',original:'Multinational Inscription of Kebaya on the UNESCO List of Intangible Cultural Heritage of Humanity',issuer:'SingPost',country:'新加坡',code:'702'},
  {id:'dz',title:'阿尔及利亚东部女性礼服',original:'Les tenues féminines de cérémonie dans le grand est de l’Algérie',issuer:'Algérie Poste',country:'阿尔及利亚',code:'012'},
  {id:'pe',title:'秘鲁传统舞蹈',original:'Danzas Típicas del Perú',issuer:'Serpost',country:'秘鲁',code:'604'},
  {id:'us',title:'马里亚奇',original:'Mariachi',issuer:'USPS',country:'美国',code:'840'},
  {id:'hk',title:'中西婚嫁习俗',original:'中西婚嫁習俗',issuer:'香港邮政',country:'中国香港',region:'810000'},
  {id:'fo',title:'法罗群岛民族服装',original:'Faroese National Costumes',issuer:'Posta',country:'法罗群岛',code:'234'},
  {id:'by',aliases:['WW-POST-SERIES-BY-160TO162-233TO235-893TO894'],title:'白俄罗斯民族服装',original:'Беларускі нацыянальны касцюм',reading:{title:'ЭТНАЎСЁ · Міхаіл Раманюк（1995–1997 年邮票系列）',url:'https://ethnoby.org/persanalii/392110093'},issuer:'Белпошта',country:'白俄罗斯',code:'112'},
  {id:'ru',title:'俄罗斯各民族文化·民族服装（头饰）',original:'Культура народов России. Народные костюмы (головные уборы)',issuer:'Марка',country:'俄罗斯',code:'643'},
  {id:'ua',title:'乌克兰民间服装',original:'Український народний одяг',issuer:'Укрпошта',country:'乌克兰',code:'804'}
].map(row=>({...row,names:names(seriesLanguage[row.id]||'zh-Hans',row.original),region:row.region||'world-'+row.code,href:topic+'&series='+row.id}));

// Place codes point to current geographic indexes. Historic names stay on the issue.
// Former selection keys survive only for stable stamp IDs.
const selectionsById=new Map(['byfest','bydance','bycraft','bygames'].map(id=>[id,{
  id,country:'白俄罗斯',region:'world-112',code:'112',issuer:'Белпошта',prefix:'BY'
}]));
export const stamps=[];
function issue(key,date,edition,rows,extra={}){
  const group=selectionsById.get(key)||series.find(s=>s.id===key);
  for(const [slug,caption,value,place,area,originalCaption] of rows){
    // A shared issue title stays intact. Denominations and motifs are metadata.
    const title=extra.issueTitle?extra.issueTitle.title:caption;
    const original=extra.issueTitle?extra.issueTitle.original:originalCaption;
    const id=key+'-'+slug;
    stamps.push({id,group,names:names(key==='sg'?'ms':seriesLanguage[key],original),date,edition,title,value,place,area,original,source:sources[id],
      cover:'/library/stamps/'+id+'.webp',href:topic+'&stamp='+id,...extra});
  }
}
for(const [slug,title,original] of [['song','歌唱','Dziesma'],['dance','舞蹈','Deja']]){
  issue('lv150','2023-06-09','2023-06-09 发行',[[slug,title,'1.65 EUR','拉脱维亚',[],original]],{
    source:'https://www.sam.gov.lv/lv/jaunums/latvijas-pasts-ar-kori-dziesmu-pasts-9junija-prezentes-dziesmu-svetku-150gadskartai-veltitas-pastmarkas',credit:'拉脱维亚交通部',sourceTitle:'Latvijas Pasts · Dziesmu svētku 150. gadskārta',
    artist:'Arta Ozola-Jaunarāja',volume:'2',depicts:'world-428',format:'单枚，另有双枚小全张（4,000 张）',
    scanSource:{title:'拉脱维亚公共媒体 LSM · Dziesma un Deja · 发行宣传图，2023-06-05',url:'https://www.lsm.lv/raksts/kultura/dziesmu-un-deju-svetki/05.06.2023-dziesmu-svetku-150-gadskartai-velta-jaunas-pastmarkas-dziesma-un-deja.a511453/'}
  });
}
function sharedTitle(key,suffix='',originalSuffix=''){
  const group=series.find(g=>g.id===key);
  return {issueTitle:{title:group.title+suffix,original:group.original+originalSuffix},titleBasis:'沿用发行套名'};
}
const peoples='汉族 蒙古族 回族 藏族 维吾尔族 苗族 彝族 壮族 布依族 朝鲜族 满族 侗族 瑶族 白族 土家族 哈尼族 哈萨克族 傣族 黎族 傈僳族 佤族 畲族 高山族 拉祜族 水族 东乡族 纳西族 景颇族 柯尔克孜族 土族 达斡尔族 仫佬族 羌族 布朗族 撒拉族 毛南族 仡佬族 锡伯族 阿昌族 普米族 塔吉克族 怒族 乌孜别克族 俄罗斯族 鄂温克族 德昂族 保安族 裕固族 京族 塔塔尔族 独龙族 鄂伦春族 赫哲族 门巴族 珞巴族 基诺族'.split(' ');
for(const [index,name] of peoples.entries()){
  const n=index+1,slug=String(n).padStart(2,'0');
  issue('cn','1999-10-01','1999-11 J · 全套 56 枚',[[slug,name,'80 分']],{
    number:'1999-11 J (56-'+n+')',ethnic:'ethnic-'+slug,artist:'周秀清、金向',
    source:'https://stampprint.chinapost.com.cn/ypc/report/1909/5042-1.html',credit:'中国邮政 · 邮票印制局'
  });
}
// 印制局的图片排序不一定对应票序，按票面志号编排。
const bureau=page=>'https://stampprint.chinapost.com.cn/ypc/report/1909/'+page+'-1.html';
function domestic(key,page,date,edition,artist,rows,{region,place,artwork,prefix='',volumes,issueGroup}={}){
  const group=series.find(g=>g.id===key);
  rows.forEach(([title,value,people,serial],index)=>{
    const slug=prefix+(index+1);
    const number=serial?edition.split(' ')[0]+'（'+serial+'）':group.code+'（'+rows.length+'-'+slug+'）';
    const ethnic=people?'ethnic-'+String(people).padStart(2,'0'):undefined;
    issue(key,date,edition,[[slug,title,value+' 分',place]],{
      issueGroup,source:typeof page==='string'?page:bureau(page),credit:typeof page==='string'?'中国邮政 · 发行通告':'中国邮政 · 邮票印制局',artist,artwork,number,
      volume:volumes?.[index],depicts:region,ethnic,ethnicName:people?peoples[people-1]:undefined
    });
  });
}
for(const [code,page,date,set,start,groups,dances] of [
  [49,3320,'1962-10-15','第一组',246,[1,2,8,4,7,5],'花鼓灯 鄂尔多斯舞 捞虾舞 弦子舞 朋友舞 手鼓舞'],
  [53,3333,'1963-06-15','第二组',261,[9,17,52,23,6,10],'织布舞 双人舞 鄂伦春舞 劳动舞 芦笙舞 扇舞'],
  [55,3335,'1963-06-30','第三组',279,[22,14,13,19,21,18],'婚礼舞 绕山林 长鼓舞 三月三 刀舞 孔雀舞']
]){
  const rows=dances.split(' ').map((dance,i)=>[peoples[groups[i]-1]+dance,[4,8,10,20,30,50][i],groups[i],start+i]);
  domestic('dance',page,date,'特'+code+' · '+set,'卢天骄',rows,{
    issueGroup:set,artwork:'倪常明',prefix:code+'-',volumes:[300,500,200,100,100,100]
  });
}
// 印制局的第 265 枚图上叠有提示框，图像改用电子目录同套扫描。
Object.assign(stamps.find(s=>s.id==='dance-53-5'),{
  reference:'https://chinesestamp.org/wp-content/uploads/1963/06/s53.jpg',
  referenceTitle:'中国邮票目录 · 特53 全套扫描（本枚图源）'
});
domestic('xz47',3314,'1961-11-25','特47 · 全套五枚','刘硕仁',[
  ['翻身曲',4,null,238],['幸福从此扎下根（播种）',8,null,239],['庆丰收',10,null,240],['过去是奴隶，今天是代表（民主生活）',20,null,241],['幸福的一代',30,null,242]
],{region:'540000',place:'西藏自治区',artwork:'潘世勋',volumes:[530,900,400,300,1500]});
domestic('nx29',4064,'1978-10-25','J29 · 全套三枚','张克让',[
  ['建设新宁夏',8,3],['煤都新貌',8],['塞北江南',10]
],{region:'640000',place:'宁夏回族自治区'});
domestic('gx33',4075,'1978-12-11','J33 · 全套三枚','王明旨、吴祖强、邓二龙',[
  ['欢庆',8],['工业',8],['农业',10]
],{region:'450000',place:'广西壮族自治区'});
domestic('xj119',4539,'1985-10-01','J119 · 全套三枚','张克让',[
  ['戈壁绿洲',8,5],['油田、天池',10],['天山牧场',20,5]
],{region:'650000',place:'新疆维吾尔自治区'});
for(const {group,page,date,artist,rows,region,place,volumes} of anniversaries){
  domestic(group.id,page,date,group.code+' · 全套 '+rows.length+' 枚',artist,rows,{region,place,volumes});
  for(const stamp of stamps.filter(s=>s.group.id===group.id)){
    if(rows.length===1)stamp.issueTitle=group;
    if(group.id==='xz2025')Object.assign(stamp,{
      reference:'https://www.chinapost.com.cn/cn/report/2508/6317-1.htm',referenceTitle:'中国邮政报 · 图案说明（2025-08-18 刊）'
    });
  }
}
issue('sg','2025-04-04','',[
  ['panjang','长款可峇雅','1st Local',null,null,'Kebaya Panjang'],
  ['kotabaru','Kotabaru式可峇雅','80¢',null,null,'Kebaya Kotabaru'],
  ['sulam','刺绣可峇雅','80¢',null,null,'Kebaya Sulam'],
  ['pendek','短款可峇雅','85¢',null,null,'Kebaya Pendek']
],{artist:'Syed Ismail · Pinch Design',sourceTitle:'新加坡邮政关于可峇雅纪念邮票的发行说明',source:'https://www.singpost.com/corporate/media-centre/singapore-post-celebrates-unesco-recognition-kebaya-commemorative-stamp',
  credit:'新加坡邮政 · 发行图',reference:'https://philately.singpost.com/en/explore-stamps/multinational-inscription-kebaya-unesco-list-intangible-cultural-heritage',referenceTitle:'新加坡邮政集邮目录'});
const dresses={2086:'梅勒哈裹衣',2087:'卡夫坦长袍',2088:'甘杜拉长裙'};
for(const n of [2086,2087,2088,2089]){
  issue('dz','2025-03-27',n===2089?'小型张':'礼服三款',[[n,null,n===2089?'120 DA':'25 DA','阿尔及利亚东部']],{
    ...sharedTitle('dz'),format:n===2089?'小型张':'单票',motif:dresses[n],
    source:'https://algeria.arabpostalstamps.com/timbre_detail.php?id='+n,credit:'ArabPostalStamps · 电子目录',
    reference:'https://www.poste.dz/uploads/stamp/67e2a2317c9c5894372226.pdf',referenceTitle:'阿尔及利亚邮政 · 礼服专题'
  });
}
issue('pe','2018-02-19','安卡什大区舞服',[
  ['pallas','帕利亚斯舞','S/ 10','科龙戈',null,'Pallas'],
  ['shacshas','沙克沙斯舞','S/ 10','永盖',null,'Shacshas']
],{source:'https://www.serpost.com.pe/assets/pdf/Catalogo/Catalogo_2017.pdf#page=7',credit:'秘鲁邮政 · 2017 年目录第 7 页'});
for(const [slug,motif] of [['guitar','吉他'],['vihuela','维韦拉琴'],['violin','小提琴'],['bass','吉塔龙琴'],['trumpet','小号']]){
  issue('us','2022-07-15','',[[slug,null,'Forever']],{
    ...sharedTitle('us'),motif,source:'https://about.usps.com/newsroom/national-releases/2022/0111-usps-reveals-more-stamps-for-2022.htm',
    credit:'© 2022 USPS · 发行图',reference:'https://about.usps.com/postal-bulletin/2022/pb22599/html/info_002.htm',
    referenceTitle:'美国邮政 · 第 22-22 号公告',artist:'Rafael López',place:'墨西哥',depicts:'world-484'});
}
const weddingFolder='https://georgehbalazs.com/wp-content/uploads/2024/02/2011-Chinese-Western-Wedding-Customs-Postage-Stamps.pdf#page=';
const weddingIssue={
  artist:'陈超宏（Eric Chan）',
  reference:'https://stamps.hongkongpost.hk/filemanager/newsletter/tc/2013/6/20130626a.pdf#page=1',
  referenceTitle:'香港邮政 · 《中西婚嫁习俗》发行通告，第 1 页',
  reading:{url:weddingFolder+2,title:'香港邮政 · 邮折第 2 页，票面图案与婚俗'}
};
for(const [slug,value,subject,description] of [
  [140,'1.40','拜堂与婚服','拜堂时，新娘穿裙褂，新郎穿袍褂。裙褂上的龙凤纹寄托着对新人百年好合的祝愿。两人身后的「囍」字剪纸和大红灯笼点明了婚礼场景。'],
  [240,'2.40','订亲礼物','「过大礼」是订亲仪式。男家把礼金、礼饼、椰子和茶叶等送到女家，两家借此正式订立婚约。票面把盛放礼物的多层礼盒画在前景。'],
  [300,'3','合卺与祝愿','「囍」字下方的金色剪影是一对新人，二人举杯同饮合卺酒，寓意结为夫妻、永不分离。两侧的龙凤纹与红底相衬，取龙凤呈祥之意。'],
  [1000,'10','婚服与龙凤手镯','小型张以大红为底。左上方悬着红灯笼，左下方是一对龙凤手镯。中式婚服从齿孔内延伸到下方边纸，能看到新娘长裙上的龙凤纹和新郎袍服的下摆。']
]){
  const sheet=slug===1000,page=sheet?3:4;
  issue('hk','2013-07-23',sheet?'邮票小型张':'中式婚俗 · 单票选录',[[slug,null,value+' HKD']],{
    ...sharedTitle('hk'),format:sheet?'邮票小型张':'单票',
    ...weddingIssue,subject,description,source:weddingFolder+page,credit:'香港邮政邮折 · 第 '+page+' 页实票扫描',
    size:sheet?'100 × 40 毫米':'28 × 45 毫米',sheetSize:sheet?'135 × 90 毫米':undefined
  });
}
Object.assign(series.find(g=>g.id==='hk'),{
  introduction:'「執子之手，與子偕老」是香港邮政印在邮折上的题句。婚礼让新人在亲友见证下结为夫妻。各地婚俗随生活环境而异，香港至今保留着过大礼、拜堂等中式礼仪。这组邮票用红、金两色描绘订亲、拜堂与合卺。原套六枚单票，这里选录中式婚俗三枚，另收同日发行的十元小型张。',
  reading:{url:weddingFolder+5,title:'香港邮政 · 邮折第 5 页，婚嫁习俗题记'}
});
issue('fo','2016-09-26','Ⅰ · 上装',[
  [835,null,'17 DKK'],[836,null,'20 DKK']
],{...sharedTitle('fo','（第一辑）',' I'),source:'https://en.stamps.fo/ShopItem/FAROEISLANDS/0/PPA000916',credit:'Posta · 官方电子票图'});
issue('fo','2017-10-02','Ⅱ · 下装',[
  [870,null,'9.50 DKK'],[871,null,'17 DKK']
],{...sharedTitle('fo','（第二辑）',' II'),source:'https://en.stamps.fo/media/1535/posta-stamps-nr-32-uk.pdf#page=12',credit:'Posta · Stamps 第 32 期，第 12 页（试样）'});
issue('fo','2018-09-24','Ⅲ · 帽饰',[
  [894,null,'18 DKK'],[895,null,'20 DKK']
],{...sharedTitle('fo','（第三辑）',' III'),source:'https://en.stamps.fo/media/1742/posta-stamps-nr-36-uk_web.pdf#page=10',credit:'Posta · Stamps 第 36 期，第 10 页（试样）'});
for(const [key,date,n,title,original,value,place,area,format] of belarusIssues){
  const year=date.slice(0,4);
  issue(key,date,year+' 年组',[[n,title,value,place,area,original]],{
    number:'№ '+n,names:names('ru',original),format,credit:'Belarussian Collection',
    source:'https://www.belarussiancollection.com/stamps/pic/'+year+'/'+n+'.jpg'
  });
}
issue('by','1996-08-13','1996 年组',[
  ['davyd','达维德城与图罗夫服饰','2200','达维德城、图罗夫',['by-br','by-ho'],'Давыд-Гарадоцка-Тураўскі строй'],
  ['kobryn','科布林服饰','3300','科布林',['by-br'],'Кобрынскі строй'],
  ['kopyl','科佩尔与克列茨克服饰','1800','科佩尔、克列茨克',['by-mi'],'Капыльска-Клецкі строй']
]);
issue('by','1997-07-10','1997 年组',[
  ['bykhaw','贝霍夫服饰','4500','贝霍夫',['by-ma'],'Быхаўскі строй'],
  ['dzisna','季斯纳服饰','2000','季斯纳',['by-vi'],'Дзісенскі строй'],
  ['navahrudak','新格鲁多克服饰','3000','新格鲁多克',['by-hr'],'Навагрудскі строй']
]);
issue('by','2011-10-11','2011 年组',[
  ['kalinkavichy','卡林科维奇服饰','P','卡林科维奇',['by-ho'],'Калінкавіцкі строй'],
  ['malaryta','马洛里塔服饰','H','马洛里塔',['by-br'],'Маларыцкі строй']
],{artist:'Тамара Стасевіч'});
for(const [slug,garmentTitle,place,province,original] of [
  ['mos','少女额带','莫斯科省','Московская губерния','Девичья повязка'],
  ['yar','女子科科什尼克头冠','雅罗斯拉夫尔省','Ярославская губерния','Женский кокошник'],
  ['tve','男式帽','特维尔省','Тверская губерния','Мужская шляпа'],
  ['niz','婚礼花冠','下诺夫哥罗德省','Нижегородская губерния','Свадебный венец']
]){
  const late=slug==='tve';
  const title=place+'·'+garmentTitle+'（19世纪'+(late?'后半叶':'中叶')+'）';
  const caption=province+'. '+original+'. '+(late?'2-я половина':'Середина')+' XIX в.';
  issue('ru','2009-09-23','19 世纪头饰',[[slug,title,'9 ₽',place,['ru-'+slug],caption]],{garmentTitle});
}
const festivals=[
  ['亚夫多哈节','库尔斯克',['ru-krs'],'Курщина. Свято Явдохи'],
  ['普罗科皮节','库尔斯克',['ru-krs'],'Курщина. Свято Прокопія'],
  ['复活节','别尔哥罗德',['ru-bel'],'Білгородщина. Великдень'],
  ['科洛季节','别尔哥罗德',['ru-bel'],'Білгородщина. Колодій'],
  ['罗德节','库班',[],'Кубань. Свято Роду'],
  ['圣乔治节','库班',[],'Кубань. Свято Георгія']
];
const scan={credit:'Roysma 扫描 · Wikimedia Commons'};
const ukrposhta='https://postmark.ukrposhta.ua/poshtovi-marky/hudozhni/';
for(const [i,slug] of ['kurshchyna','bilgorodshchyna','kuban'].entries()){
  const [name,place,area,original]=festivals[2*i];
  issue('ua','2025-01-22','全张版 · U',[[2139+i,place+' · '+name,'U',place,area,original]],{
    ...scan,reference:ukrposhta+'arkush-ukrayinskyj-narodnyj-odyag-'+slug,referenceTitle:'乌克兰邮政 · '+place+'全张'
  });
}
issue('ua','2025','第 215 号小全张 · M',festivals.map(([name,place,area,original],i)=>
  [2142+i,place+' · '+name,'M',place,area,original]),{
    ...scan,reference:ukrposhta+'blok-ukrayinskyj-narodnyj-odyag-2025',referenceTitle:'乌克兰邮政 · 乌克兰民间服装小全张'
  });

// Country is the issuing postal territory, independent of the depicted place.
// Series spanning multiple issues use explicit ranges of the catalogued selections.
const seriesKeys={
  lv150:'LV-2023-SONG-FESTIVAL',
  ...Object.fromEntries(anniversaries.map(({group:g})=>[g.id,'CN-'+g.code])),
  cn:'CN-1999-11-J',dance:'CN-S49-S53-S55',xz47:'CN-S47',nx29:'CN-J29',gx33:'CN-J33',xj119:'CN-J119',
  by:'BY-1995-COSTUMES',by4:'BY-DEFINITIVE-4',by01:'BY-419TO420',ru:'RU-1356TO1359',ua:'UA-2139TO2147',
  fo:'FO-835TO836-870TO871-894TO895',us:'US-2022-MARIACHI',sg:'SG-2025-KEBAYA',
  hk:'HK-2013-WEDDING',pe:'PE-2018-DANZAS',dz:'DZ-2025-GRAND-EST'
};
const nationalNumbers={
  'by-kopyl':160,'by-davyd':161,'by-kobryn':162,
  'by-dzisna':233,'by-navahrudak':234,'by-bykhaw':235,
  'by-malaryta':893,'by-kalinkavichy':894,
  'ru-mos':1356,'ru-niz':1357,'ru-yar':1358,'ru-tve':1359
};
// Explicit, provisional design keys only where a single-stamp number is not verified.
// Never treat a retail SKU, face value or website record ID as an issue number.
const provisional={
  'lv150-song':'DZIESMA','lv150-dance':'DEJA',
  'dz-2086':'MELEHFA','dz-2087':'CAFTAN','dz-2088':'GANDOURA','dz-2089':'SHEET',
  'hk-140':'CEREMONY','hk-240':'BETROTHAL','hk-300':'DOUBLE-HAPPINESS','hk-1000':'SHEET',
  'sg-panjang':'PANJANG','sg-kotabaru':'KOTABARU','sg-sulam':'SULAM','sg-pendek':'PENDEK',
  'pe-pallas':'PALLAS','pe-shacshas':'SHACSHAS',
  'us-guitar':'GUITAR','us-vihuela':'VIHUELA','us-violin':'VIOLIN','us-bass':'GUITARRON','us-trumpet':'TRUMPET'
};
// A WNS selection is grouped by issuing territory. Never derive depicted places
// from the issuer, a joint issue partner or an ethnic name.
const regions={HK:'810000',MO:'820000'};
for(const [prefix,code,country,entries] of selections){
  const id='wns-'+prefix.toLowerCase();
  selectionsById.set(id,{id,country,code,region:regions[prefix]||'world-'+code,prefix});
  for(const [number,date,translation,original,value,issuer,depicted,place] of entries){
    const zone=depicted&&'world-'+depicted;
    const url='https://www.wnsstamps.post/Home/GetStamp?wnsNumber='+number+'&lang=en';
    issue(id,date,date+' 发行',[[number.slice(2).replace('.','-'),translation,value,place,[],original]],{
      issuer,depicts:zone,wns:[number],number,wnsOnly:true,source:url,credit:'万国邮联 WNS',
      cover:'/library/stamps/wns-'+number+'.webp',names:names('en',original.replaceAll('&amp;','&')),registeredTitle:original
    });
  }
}
const armenianScans={
  'AM008.2006':'2006_-_Colnect_210445_-_Traditional_CostumesRegion_Sassun.jpeg',
  'AM009.2006':'2006_-_Colnect_84632_-_Traditional_CostumesRegion_Shatakh.jpeg',
  'AM012.2007':'2007_-_Colnect_212887_-_National_CostumesRegion_Taron.jpeg',
  'AM013.2007':'2007_-_Colnect_84661_-_National_CostumesRegion_Shirak.jpeg',
  'AM043.2014':'Yerevan',
  'AM044.2014':'Gyumri'
};
const postalCodes=new Map();
for(const group of series){
  group.postalKey=seriesKeys[group.id];
  postalCodes.set('WW-POST-SERIES-'+group.id.toUpperCase(),'WW-POST-SERIES-'+group.postalKey);
}
for(const stamp of stamps){
  const {group,id,date}=stamp;
  const country=group.postalKey?.slice(0,2)||(group.prefix==='XJ'?'BA':group.prefix);
  const year=date.slice(0,4);
  if(existingRegistrations[id])stamp.wns=[existingRegistrations[id]];
  const scan=armenianScans[stamp.number];
  if(scan){
    stamp.wnsCover=stamp.cover;
    stamp.cover=stamp.cover.replace('.webp','-scan.webp');
    stamp.scanSource=scan.endsWith('.jpeg')
      ?{title:'票图 · Colnect / Wikimedia Commons '+stamp.number,url:'https://commons.wikimedia.org/wiki/File:Stamp_of_Armenia_-_'+scan}
      :{title:'票图 · HayPost · '+scan,url:'https://www.haypost.am/en/Philatelia/Stamps-by-years/2014'};
  }
  if(group.id==='wns-vn'&&!stamp.depicts){stamp.depicts='world-704';stamp.place='越南';}
  if(id==='wns-fj-009-2020'){stamp.ethnic='ethnic-01';stamp.ethnicName='汉族';}
  if(id==='bydance-1542')stamp.depicts='world-051';
  if(id==='bydance-1541')stamp.depicts='world-112';
  if(id==='wns-my-064-2015')stamp.places=[['world-458','马来西亚'],['world-764','泰国'],['world-360','印度尼西亚'],['world-702','新加坡']];
  if(id==='bydance-953-954')stamp.places=[['world-112','白俄罗斯'],['world-031','阿塞拜疆']];
  if(id==='wns-mn-011-2018'){stamp.ethnic='ethnic-buryat';stamp.ethnicName='布里亚特蒙古族';}
  if(nationalNumbers[id])stamp.number='№ '+nationalNumbers[id];
  if(country==='BY'){
    const number=stamp.number.slice(2);
    stamp.wns=registrations[number];
    if(group.id==='by'){
      stamp.garmentTitle=stamp.title;
      stamp.garmentNames=stamp.names;
    }
    Object.assign(stamp,belarusTitle(number));
    if(byScans.has(id)){
      stamp.source='https://www.wnsstamps.post/images/O/'+stamp.wns[0]+'.jpg';
      stamp.credit='万国邮联 WNS · 原始扫描';
    }
    if(byPostalImages.has(id)){
      stamp.source=number==='409'?'https://belpost.by/ru/philately/catalog/1382':stamp.numberSource.url;
      stamp.credit='白俄罗斯邮政 · 电子目录';
    }
    if(number==='409')stamp.catalogNote='官网第408号页面所附票图为500卢布舞蹈票，第409号页面所附票图为200卢布市政厅票。按目录题名和面值对应。';
    if(number==='455')stamp.catalogNote='邮政目录日期为2002-02-12，WNS登记为2002-02-01。';
    if(number==='506'){
      stamp.date='2003-06-02';
      stamp.catalogNote='发行说明第127号与WNS均载2003-06-02，官网目录页载2003-06-03。';
    }
    if(id.startsWith('bygames-')){
      stamp.artist='Виктор Чайчук、Евгения Бедоник';
      stamp.size='56 × 40 毫米';
      stamp.volume=4.8;
      stamp.catalogNote='票面及发行说明第986号均为M，WNS登记为P。';
    }
    stamp.names=names('ru',stamp.original);
    if(stamp.garmentNames?.[0]?.lang==='be')stamp.names.push(...stamp.garmentNames);
  }
  if(!stamp.title)throw Error('缺少邮票题名 '+id);
  if(group.id==='ru')stamp.numberSource={title:'Марка · 俄罗斯民族文化遗产集邮册，第 5–8 项',url:'https://rusmarka.ru/catalog/filprod/naborygod/suvalbom/position/40725.aspx'};
  if(group.id==='xz47')stamp.numberSource={title:'中国邮票目录 · 特47，第 81 页',url:'https://dai.mun.ca/PDFs/radical/PostageStampsofthePeoplesInRepublicofChina.pdf#page=81'};
  if(group.id==='fo')stamp.number='FO '+id.slice(3);
  if(group.id==='ua')stamp.number='№ '+id.slice(3);
  const serial=stamp.number?.replace(/^特/,'S').replace(/^(№|FO) +/,'').replace(/[^A-Z0-9]+/g,'-').replace(/-$/,'');
  if(!serial&&!provisional[id])throw Error('缺少单枚邮票编号或待核项 '+id);
  stamp.postalKey=country+'-'+(stamp.wnsOnly?'WNS-':'')+(serial||'TEMP-'+date.replaceAll('-','')+'-'+provisional[id]);
  postalCodes.set('WW-POST-STAMP-'+id.toUpperCase(),'WW-POST-STAMP-'+stamp.postalKey);
}
// Membership comes only from WNS StampSetW. A set key is not a series title.
// The garment index spans several issues. The documented Ramaniuk series
// covers 1995–1997 only (see the series reading).
const belarus=stamps.filter(s=>s.group.id==='by');
// Link repeated festival subjects across different issues without merging the sets.
for(const ids of [
  ['byfest-368','byfest-393','byfest-460','byfest-1418'],
  ['byfest-392','byfest-458'],
  ['bydance-327','bydance-409','bydance-506','bydance-1541'],
  ['bycraft-816-818','bycraft-1009']
]){
  for(const id of ids)stamps.find(s=>s.id===id).relatedIds=ids.filter(other=>other!==id);
}
const byRegistration=new Map();
for(const s of stamps){
  if(s.group.code==='112'&&(/^(bydance|byfest)-/.test(s.id)&&s.date<'2004'||['by-419','by-420'].includes(s.id))){
    const fourth=s.group.id!=='by';
    s.group=series.find(g=>g.id===(fourth?'by4':'by01'));
    if(fourth)s.title=s.id==='bydance-327'?'白俄罗斯民间舞蹈《利亚沃尼哈》':s.title.replace(/^第四套普通邮票·/,'');
    s.edition=s.date.slice(0,4)+' 年组';
    continue;
  }
  if(s.group.id==='by'){
    if(s.date<'1998'){
      s.reading=s.group.reading;
      continue;
    }
  }else if(!selectionsById.has(s.group.id))continue;
  const {country,region,code,prefix,issuer}=s.group;
  s.group={country,region,code,prefix,issuer,single:true};
  s.edition='';
  if(s.wns?.length===1)byRegistration.set(s.wns[0],s);
}
for(const [setKey,setSize,numbers,title,original] of wnsSets){
  const members=numbers.map(n=>byRegistration.get(n)).filter(Boolean);
  if(members.length!==numbers.length||members.length<2)throw Error('WNS 套票成员缺失 '+setKey);
  const first=members[0];
  const {country,region,code,prefix,issuer}=first.group;
  if(members.some(s=>!s.group.single||s.group.region!==region)||members.length>setSize)throw Error('WNS 套票成员冲突 '+setKey);
  const id='set-'+setKey.toLowerCase().replace('.','-');
  const postalKey=first.postalKey.slice(0,2)+'-WNS-'+setKey.replace('.','-');
  const group={id,country,region,code,prefix,issuer,setKey,setSize,postalKey,
    title,original,names:names('en',original),href:topic+'&series='+id,
    source:'https://www.wnsstamps.post/Home/Index?setw='+setKey+'&lang=en'};
  if(setKey==='BY058.2023'){
    group.seriesTitle='白俄罗斯与亚美尼亚联合发行';
    group.seriesOriginal='Совместный выпуск Беларуси и Армении';
    group.theme='民间舞蹈';
    group.reading={title:'白俄罗斯邮政 · 联合发行系列与民间舞蹈主题',url:'https://t.me/BelpostNews/9234'};
  }
  series.push(group);
  postalCodes.set('WW-POST-SERIES-'+id.toUpperCase(),'WW-POST-SET-'+postalKey);
  for(const s of members)s.group=group;
}
for(const district of sheetRegions){
  const s=byRegistration.get(district.code);
  s.district=district;
  s.group.href=coverHref;
  s.group.onCover=true;
  s.motif=district.name+' · '+district.lt;
  s.scanSource={url:'https://www.wnsstamps.post/images/O/'+district.code+'.jpg',title:'WNS · '+district.code+' 票图'};
  s.artist='R. Auškalnytė';
  s.size='25 × 35 mm';
  s.format='小全张 № 707（5 枚，发行 5 万张）';
  s.reading={title:'立陶宛邮政 · Ekspresinformacija № 94 · № 707',url:'https://www.post.lt/sites/default/files/2018-08/expresinformacija/lt94_pdf_internet1.pdf#page=9'};
}
// Only the two costume views from the four-design Lithuanian centenary sheet.
for(const code of ['LT016.2014','LT011.2024','LT012.2024','LV016.2013','LV017.2013']){
  const s=byRegistration.get(code);
  s.scanSource={url:'https://www.wnsstamps.post/images/O/'+code+'.jpg',title:'万国邮联 WNS · '+code+' 原始票图'};
  if(code==='LT016.2014'){
    s.names.push({lang:'lt',text:'Pirmajai Dainų šventei Lietuvoje – 90 metų'});
    Object.assign(s,{
      holding:'VDKM S 25636',localNumber:'681',artist:'A. Ratkevičienė',size:'30 × 35.5 mm',volume:'8',format:'50 枚（10 × 5）',
      printing:'维尔纽斯 · Garsų pasaulis · 铜版纸，胶印',
      museum:{id:'vdkm',title:'维陶塔斯大帝战争博物馆（考纳斯）'},portal:'limis',
      reference:'https://www.limis.lt/valuables/e/805446/190000003860897',
      referenceTitle:'LIMIS · Vytauto Didžiojo karo muziejus · VDKM S 25636 · VDKM GEK 23833/1',
      reading:{title:'立陶宛邮政 · Ekspresinformacija 第 90 期，第 681 号邮票',url:'https://www.post.lt/sites/default/files/2018-08/expresinformacija/ekspresinformacija-90.pdf#page=11'}
    });
  }else if(code.startsWith('LT')){
    s.names.push({lang:'lt',text:'Lietuvos dainų šventei – 100 metų'});
    s.size='37.5 × 30 mm';
    s.format='四枚小全张';
    s.reading={title:'立陶宛邮政 · Lietuvos dainų šventei – 100 metų · 整张图版',url:'https://eparduotuve.post.lt/products/2024-06-28-lietuvos-dainu-sventei-100-metu'};
  }else{
    s.names.push({lang:'lv',text:'XXV Vispārējie latviešu Dziesmu un XV Deju svētki'});
    s.size='30 × 37 mm';
    s.format='双枚小全张';
    s.catalogNote='WNS 英文题名将两项庆典的届次对调。中文按当届活动名称标示，第 25 届歌唱节、第 15 届舞蹈节。';
    s.reading={title:'Latvijas Avīze · Dziesmu svētkiem – markas · 歌舞节届次与发行报道',url:'https://www.la.lv/dziesmu-svetkiem-markas-2'};
    s.group.titleBasis='WNS 登记题名节译，按当届活动名称校正歌唱节与舞蹈节届次';
  }
}
const communities=lithuanianIssues(byRegistration,topic);
series.push(communities);
postalCodes.set('WW-POST-SERIES-LT-COMMUNITIES','WW-POST-SERIES-'+communities.postalKey);
export const postalCode=old=>postalCodes.get(old)||old;

// Keep the historical issuing authority distinct from the depicted region.
stamps.push({
  id:'su-2527',postalKey:'SU-2527',title:'俄罗斯民间服饰',names:names('ru','Русские народные костюмы'),
  group:{single:true,region:'world-810',country:'苏联',prefix:'SU',issuer:'Почта СССР',issuerHref:topic+'&issuer=world-810'},
  depicts:'world-643',place:'俄罗斯',date:'1961-01-07',number:'ЦФА 2527',value:'6 коп.',artist:'В. Пименов',
  href:topic+'&stamp=su-2527',cover:'/assets/research/sarafan/stamp.jpg',
  source:'https://commons.wikimedia.org/wiki/File:1961_CPA_2527.jpg',
  numberSource:{url:'https://stamps.v4ka.com/stamps/967',title:'Русские народные костюмы · ЦФА 2527'},
  subject:'衣饰细节',description:'画面中央的女子穿白袖衬衫，红裙前身有两道金色纵饰。票图可对照节庆服装的色彩分区，背面的裁片不可见。'
});
for(const s of nmpStamps){
  stamps.push({...s,href:topic+'&stamp='+s.id});
  postalCodes.set('WW-POST-STAMP-'+s.id.toUpperCase(),'WW-POST-STAMP-'+s.postalKey);
}
export const stampById=new Map(stamps.map(s=>[s.id,s]));
export const clothing=[];
const nativeNames={
  sarafan:names('ru','Сарафан'),
  kebaya:names('ms','Kebaya'),charro:names('es','Traje de charro'),
  'dz-2086':names('fr','Melehfa'),'dz-2087':names('fr','Caftan'),'dz-2088':names('fr','Gandoura'),
  'ru-mos':names('ru','Девичья повязка'),'ru-tve':names('ru','Мужская шляпа'),'ru-niz':names('ru','Свадебный венец'),
  'ru-yar':names('ru','Кокошник'),
  'hk-chinese':names('zh-Hant','中式傳統袍褂裙褂'),
  'hk-kwa':names('zh-Hant','新娘裙褂'),'hk-robe':names('zh-Hant','新郎袍褂')
};
function garment(id,parent,title,ids,note='',focus='50% 50%'){
  const examples=ids.split(' ').map(key=>stampById.get(key));
  const first=examples[0];
  const variants=nativeNames[id]??(id===first.id?(first.garmentNames||first.names):!parent&&first.group.title===title?first.group.names:[]);
  clothing.push({id,parent,title,names:variants,examples,note,focus,cover:examples[0].cover,href:topic+'&dress='+id});
}
const weddingExamples='hk-140 hk-1000';
garment('hk-wedding',null,'香港婚礼服饰',weddingExamples,'香港邮政《中西婚嫁习俗》以拜堂时的新人展示中式婚服。新娘裙褂上的龙凤纹，也见于小型张左下方成对的手镯。');
garment('hk-chinese','hk-wedding','中式传统袍褂裙褂',weddingExamples,'新娘穿裙褂，新郎穿袍褂。一元四角邮票以两人相向拜堂的姿态展示衣袖和前襟，十元小型张则从正面画出整套婚服。');
garment('hk-kwa','hk-chinese','新娘裙褂',weddingExamples,'新娘上穿对襟褂，下穿长裙。红地上的龙凤纹从上褂延续到裙身，寓意尊贵吉祥、百年好合。');
garment('hk-robe','hk-chinese','新郎袍褂',weddingExamples,'新郎在长袍外罩深色短褂，胸前系红色大花。小型张上，短褂下缘露出的红色袍身一直垂至脚面。');
garment('fo-costume',null,'法罗群岛民族服装','fo-894 fo-895 fo-835 fo-836 fo-870 fo-871','三组邮票把同一套服装分成上装、下装和帽饰。每组各有一枚女装和一枚男装。');
garment('fo-women','fo-costume','法罗群岛女装','fo-894 fo-835 fo-870');
garment('fo-men','fo-costume','法罗群岛男装','fo-895 fo-836 fo-871');
garment('fo-bib','fo-women','可拆卸胸片','fo-835','前开襟的短针织衫内衬着一块可取下的胸片。票面上，银链在深色胸片前交叉，连接两侧的银扣。');
garment('fo-skirt','fo-women','条纹长裙','fo-870','蓝色围裙下露出的黑红竖条纹属于长裙。邮政画册还记录了以绿色或黄色替代红色的搭配。','50% 64%');
garment('fo-apron','fo-women','条纹围裙','fo-870','蓝色横条纹围裙覆在长裙前面，裙摆仍露在围裙下方。','50% 5%');
garment('fo-bonnet','fo-women','系带女帽','fo-894','帽身包住后脑与颈背，前额露在外面。票面用鲜红的系带衬出黑色帽身。','50% 18%');
garment('fo-vest','fo-men','刺绣背心','fo-836','蓝色针织外套敞开，露出红背心。两列花枝沿着银扣排列，领口处的短链连接外套两襟。');
garment('fo-jacket','fo-men','开襟针织外套','fo-836','外套前襟两侧各有一排银扣，票图选用了带深蓝色花纹的蓝色款。','50% 8%');
garment('fo-breeches','fo-men','及膝裤','fo-871','裤脚收在膝下，侧边列着纽扣，下缘用方形扣固定。','50% 0%');
garment('fo-stockings','fo-men','蓝色长袜','fo-871','蓝袜从黑色裤脚延伸到鞋口，膝下可见一小束彩色流苏。','50% 75%');
garment('fo-hat','fo-men','男式折帽','fo-895','深红色帽身上宽下窄，侧面能看到沿帽口折起的深色边。','50% 5%');
garment('ru-headwear',null,'俄罗斯民族头饰','ru-yar ru-mos ru-tve ru-niz','四枚邮票在人物侧像旁另绘头饰，便于对照佩戴时的轮廓和头饰本身的构造。');
for(const s of stamps.filter(s=>s.group.id==='ru'))garment(s.id,'ru-headwear',s.id==='ru-yar'?'科科什尼克头冠':s.garmentTitle,s.id,s.place+'，19 世纪'+(s.id==='ru-tve'?'后半叶':'中期')+'。');
garment('by-sashes',null,'斯卢茨克腰带','bycraft-816-818 bycraft-1009');
garment('by-dance',null,'民间舞服','bydance-327 bydance-357 bydance-367 bydance-389 bydance-409 bydance-455 bydance-506 bydance-953-954 bydance-1541 bydance-1542');
garment('by-costume',null,'白俄罗斯地方服饰',['by-malaryta',...belarus.map(s=>s.id).filter(id=>id!=='by-malaryta')].join(' '));
for(const s of belarus)garment(s.id,'by-costume',s.garmentTitle,s.id);
garment('ua-costume',null,'乌克兰节庆服饰','ua-2140 ua-2139 ua-2141 ua-2142 ua-2143 ua-2144 ua-2145 ua-2146 ua-2147');
garment('ua-kursk','ua-costume','库尔斯克节庆服饰','ua-2139 ua-2142 ua-2143');
garment('ua-belgorod','ua-costume','别尔哥罗德节庆服饰','ua-2140 ua-2144 ua-2145');
garment('ua-kuban','ua-costume','库班节庆服饰','ua-2141 ua-2146 ua-2147');

garment('kebaya',null,'可峇雅','sg-sulam sg-panjang sg-kotabaru sg-pendek','衣领从后颈沿两侧前襟一直延伸至下摆。穿着者可用纽扣、别针或胸针固定前襟，搭配纱笼、围布或长裤。');
const garmentNotes={
  'sg-panjang':'长衣从前方开襟，传统上用胸针、别针或纽扣固定。票面以两身长衣对照，能看到衣摆与下裙的比例。',
  'sg-kotabaru':'前襟之间有一块长方形的连接片。票上两位穿着者的前胸都能看到这块布片。',
  'sg-sulam':'绣纹沿领缘、袖口或下摆展开。票面绿色上衣的前襟和下缘连成一片花枝。',
  'sg-pendek':'衣身收腰，衣摆及臀。票面右侧的人物以侧身展示上衣与裙腰的衔接。',
  'dz-2086':'传统穿法用两枚银质胸针把布料固定在肩头，多余的布从胸前向后折叠，腰间再系彩色羊毛绳带或银带。',
  'dz-2087':'君士坦丁的这款长袍以刺绣著称。沿前襟向下延伸的金色绣纹与袖口的纹样相呼应。',
  'dz-2088':'长裙以缎或天鹅绒制成，常绣花卉和动物。搭配的锥形头饰也可用金线刺绣装饰。'
};
for(const [id,note] of Object.entries(garmentNotes)){
  const s=stampById.get(id);
  const kebaya=s.group.id==='sg';
  garment(id,kebaya?'kebaya':null,kebaya?s.title:s.motif,kebaya?id:id+' dz-2089',note);
}
garment('charro',null,'查罗礼服','us-violin us-guitar us-vihuela us-bass us-trumpet','五位乐手穿着短上衣，领口系着醒目的蝴蝶结。袖口和裤侧排列着银色装饰，宽檐帽的帽沿也缀有花纹。');

// The research directory highlights named garments at any depth. The album keeps the full tree.
garment('sarafan',null,'萨拉凡','su-2527');
clothing.at(-1).cover='/assets/node-styles/sarafan.webp';
for(const [id,title,ru] of [['rubakha','鲁巴哈','Рубаха'],['povoynik','波沃伊尼克','Повойник']]){
  clothing.push({id,title,names:names('ru',ru),parent:null,examples:[],region:'world-643',
    cover:'/assets/node-styles/'+id+'.webp',href:topic+'&dress='+id});
}
const featured=['hk-chinese','sarafan','rubakha','povoynik','ru-yar','kebaya','dz-2086','dz-2087','dz-2088','charro'];
export const directoryClothing=featured.map(id=>clothing.find(d=>d.id===id));

export function regionalStamps(id){
  const local=stamps.filter(s=>(s.group.single&&s.group.region===id)||s.depicts===id||(id==='china'&&s.depicts==='world-156')||s.places?.some(([key])=>key===id)||s.ethnic===id||s.area?.some(code=>id==='world-'+(code.startsWith('by')?'112':'643')+'-'+code));
  const groups=series.filter(g=>id===g.region).map(g=>({...g,publication:'stamp',category:g.setKey?'邮票套票':'邮票系列',cover:stamps.find(s=>s.group===g).cover}));
  const dresses=clothing.filter(d=>d.region?d.region===id:d.parent?d.examples.every(s=>local.includes(s)):(d.examples[0].depicts||d.examples[0].group.region)===id);
  return [...groups,...dresses.map(d=>({...d,category:'服饰类别'})),...local.map(s=>({...s,publication:'stamp',year:s.date.slice(0,4)}))];
}
