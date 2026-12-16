import sources from './sources.json' with {type:'json'};

export const topic='#/assets?type=images&topic=stamps';
export const series=[
  {id:'hk',title:'中西婚嫁习俗',original:'中西婚嫁習俗',issuer:'香港邮政',country:'中国香港',region:'810000'},
  {id:'fo',title:'法罗群岛民族服装',original:'Faroese National Costumes',issuer:'Posta',country:'法罗群岛',code:'234'},
  {id:'by',title:'白俄罗斯地方服饰',original:'Беларускія народныя строі',issuer:'Белпошта',country:'白俄罗斯',code:'112'},
  {id:'ru',title:'俄罗斯民族头饰',original:'Культура народов России. Головные уборы',issuer:'Марка',country:'俄罗斯',code:'643'},
  {id:'ua',title:'乌克兰民间服装',original:'Український народний одяг',issuer:'Укрпошта',country:'乌克兰',code:'804'}
].map(row=>({...row,region:row.region||'world-'+row.code,href:topic+'&series='+row.id}));

// Place codes point to current geographic indexes. Historic names stay on the issue.
export const stamps=[];
function issue(key,date,edition,rows,extra={}){
  const group=series.find(s=>s.id===key);
  for(const [slug,title,value,place,area,original] of rows){
    const id=key+'-'+slug;
    stamps.push({id,group,date,edition,title,value,place,area,original,source:sources[id],
      cover:'/library/stamps/'+id+'.webp',href:topic+'&stamp='+id,...extra});
  }
}
issue('hk','2013-07-23','婚服选录 · 全套六枚',[
  [140,'中式裙褂与袍褂','1.40 HKD'],[180,'西式婚纱与礼服','1.80 HKD']
],{source:'https://stamps.hongkongpost.hk/filemanager/newsletter/tc/2013/6/20130626a.pdf#page=1',
  credit:'香港邮政 · 发行通告第 1 页（预览图）'});
issue('fo','2016-09-26','Ⅰ · 上装',[
  [835,'女装胸片与银链','17 DKK'],[836,'男装背心与针织外套','20 DKK']
],{source:'https://en.stamps.fo/ShopItem/FAROEISLANDS/0/PPA000916',credit:'Posta · 官方电子票图'});
issue('fo','2017-10-02','Ⅱ · 下装',[
  [870,'条纹裙与围裙','9.50 DKK'],[871,'及膝裤与长袜','17 DKK']
],{source:'https://en.stamps.fo/media/1535/posta-stamps-nr-32-uk.pdf#page=12',credit:'Posta · Stamps 第 32 期，第 12 页（试样）'});
issue('fo','2018-09-24','Ⅲ · 帽饰',[
  [894,'女式系带帽','18 DKK'],[895,'男式折帽','20 DKK']
],{source:'https://en.stamps.fo/media/1742/posta-stamps-nr-36-uk_web.pdf#page=10',credit:'Posta · Stamps 第 36 期，第 10 页（试样）'});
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
issue('ru','2009-09-23','19 世纪头饰',[
  ['mos','少女额带','9 ₽','莫斯科省',['ru-mos'],'Девичья повязка'],
  ['yar','科科什尼克女冠','9 ₽','雅罗斯拉夫尔省',['ru-yar'],'Женский кокошник'],
  ['tve','男式宽檐帽','9 ₽','特维尔省',['ru-tve'],'Мужская шляпа'],
  ['niz','婚礼花冠','9 ₽','下诺夫哥罗德省',['ru-niz'],'Свадебный венец']
]);
const festivals=[
  ['亚夫多哈节','库尔斯克',['ru-krs'],'Курщина. Свято Явдохи'],
  ['普罗科皮节','库尔斯克',['ru-krs'],'Курщина. Свято Прокопія'],
  ['复活节','别尔哥罗德',['ru-bel'],'Білгородщина. Великдень'],
  ['科洛季节','别尔哥罗德',['ru-bel'],'Білгородщина. Колодій'],
  ['罗德节','库班',[],'Кубань. Свято Роду'],
  ['圣乔治节','库班',[],'Кубань. Свято Георгія']
];
const scan={credit:'Roysma 扫描 · Wikimedia Commons'};
issue('ua','2025-01-22','全张版 · U', [0,2,4].map((index,i)=>{
  const [name,place,area,original]=festivals[index];
  return [2139+i,place+' · '+name,'U',place,area,original];
}),{...scan,reference:'https://postmark.ukrposhta.ua/poshtovi-marky/hudozhni/arkush-ukrayinskyj-narodnyj-odyag-kurshchyna'});
issue('ua','2025','第 215 号小全张 · M',festivals.map(([name,place,area,original],i)=>
  [2142+i,place+' · '+name,'M',place,area,original]),scan);

export const stampById=new Map(stamps.map(s=>[s.id,s]));
export const clothing=[];
function garment(id,parent,title,ids,note='',focus='50% 50%'){
  const examples=ids.split(' ').map(key=>stampById.get(key));
  clothing.push({id,parent,title,examples,note,focus,cover:examples[0].cover,href:topic+'&dress='+id});
}
garment('hk-wedding',null,'香港婚礼服饰','hk-140 hk-180','香港邮政在同一组邮票中画出两种婚礼场景。拜堂的新人身穿裙褂和袍褂，交换戒指的新人则穿着婚纱和西式礼服。');
garment('hk-chinese','hk-wedding','中式婚服','hk-140');
garment('hk-kwa','hk-chinese','新娘裙褂','hk-140','新娘的裙褂以红色为底，饰有金色龙凤纹。香港邮政在发行通告中将龙凤与吉祥、百年好合的祝愿联系起来。');
garment('hk-robe','hk-chinese','新郎袍褂','hk-140','新郎身着深色袍褂，红色绸带在胸前结成大花。');
garment('hk-western','hk-wedding','西式婚服','hk-180','新娘身穿白色婚纱，手持捧花。新郎的白色礼服配有灰色领结。');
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
for(const s of stamps.filter(s=>s.group.id==='ru'))garment(s.id,'ru-headwear',s.title,s.id,s.place+'，19 世纪'+(s.id==='ru-tve'?'后半叶':'中期')+'。'+s.original+'。');
const belarus=stamps.filter(s=>s.group.id==='by');
garment('by-costume',null,'白俄罗斯地方服饰',['by-malaryta',...belarus.map(s=>s.id).filter(id=>id!=='by-malaryta')].join(' '));
for(const s of belarus)garment(s.id,'by-costume',s.title,s.id);
garment('ua-costume',null,'乌克兰节庆服饰','ua-2140 ua-2139 ua-2141 ua-2142 ua-2143 ua-2144 ua-2145 ua-2146 ua-2147');
garment('ua-kursk','ua-costume','库尔斯克节庆服饰','ua-2139 ua-2142 ua-2143');
garment('ua-belgorod','ua-costume','别尔哥罗德节庆服饰','ua-2140 ua-2144 ua-2145');
garment('ua-kuban','ua-costume','库班节庆服饰','ua-2141 ua-2146 ua-2147');

export function regionalStamps(id){
  const local=stamps.filter(s=>s.area?.some(code=>id==='world-'+(code.startsWith('by')?'112':'643')+'-'+code));
  const groups=series.filter(g=>id===g.region).map(g=>({...g,category:'邮票系列',cover:stamps.find(s=>s.group===g).cover}));
  const dresses=clothing.filter(d=>d.parent?d.examples.every(s=>local.includes(s)):d.examples[0].group.region===id);
  return [...groups,...dresses.map(d=>({...d,category:'服饰类别'})),...local.map(s=>({...s,category:'邮票 · '+s.value}))];
}
