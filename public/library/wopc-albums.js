import {wopcScans} from './wopc-scans.js';
import {wopcSite} from './wopc-site.js';
import {facet,roundCard} from './wopc-cards.js';
import {dutchCostumes} from './card-places.js';

// Slot ids identify windows on a sheet, independent of the catalogue display order.
export function album(meta,describe){
  const scansByFace=[],plates=[];
  function scan(sheet,rect,slot=1){
    const [width,height,path]=wopcScans[meta.id][sheet];
    return {sheet,slot,width,height,rect:rect||[0,0,width,height],originalUrl:wopcSite.url+path};
  }
  // A sheet may have unequal gutters or a coloured scanner bed. These
  // windows follow the actual paper edges rather than the grid midpoints.
  function windows(sheet,rects){
    return rects.map((rect,i)=>scan(sheet,rect,i+1));
  }
  function grid(sheet,x=[],y=[],inset=0){
    const {width,height}=scan(sheet);
    const cols=[0,...x,width],rows=[0,...y,height];
    return rows.slice(1).flatMap((bottom,r)=>cols.slice(1).map((right,c)=>
      scan(sheet,[cols[c]+inset,rows[r]+inset,right-cols[c]-2*inset,bottom-rows[r]-2*inset],r*(cols.length-1)+c+1)));
  }
  function faces(group,cells,titles,options={}){
    if(cells.length!==titles.length)throw Error(meta.id+' 图版与牌名数量不符');
    cells.forEach((cell,i)=>scansByFace.push({...cell,title:titles[i],group,depicted:meta.locations,...options}));
  }
  const plate=(id,title,cell)=>plates.push([id,title,typeof cell==='number'?scan(cell):cell]);
  describe({scan,windows,grid,faces,plate});
  for(const cell of [...scansByFace,...plates.filter(([id])=>id.startsWith('back')).map(p=>p[2])]){
    const {sheet}=cell;
    const radius=cell.radius??meta.radius??({tahiti:.05,kazakh:.065,georgia:.05,istorines:.055,'schweizer-trachten':.052,'happy-families':.046,'kostuum-kwartet':.09})[meta.id];
    if(cell.path||!radius||meta.id==='schweizer-trachten'&&sheet===1&&cell.slot>16)continue;
    cell.path=roundCard(cell.rect,radius);
  }
  return {...meta,category:'playing',source:wopcSite.url+meta.source,credit:wopcSite.title,
    topics:meta.topics.map(facet),scansByFace,plates};
}
const ranks=(suit,names)=>names.split(' ').map(rank=>suit+rank);
const spb=['world-643','city-ru-st-petersburg'],krakow=['world-616','city-pl-krakow'];
const vienna=['world-040','at-9'];
const tahiti=album({
  id:'tahiti',title:'Jeu de Cartes de Tahiti',source:'france/france-cartes/jeu-de-cartes-de-tahiti',
  continent:'area-009',locations:['world-258','pf-tahiti'],topics:['ethnic'],keywords:'大溪地 法属波利尼西亚 法国',
  designer:'Michèle Feltrin',year:'约 1983 年',publisher:'Héron',publisherRole:'制作',publisherPlaces:['world-250','city-fr-bordeaux'],
  makers:[['委托方',[],'Les Editions du Lézard']],pack:'52 张正牌、2 张同图 Joker、1 张题名牌，57 × 87 mm',
  excerptBy:'Roddy Somerville',excerpt:'The designs on the court cards were all inspired by Polynesian history and culture.',
  context:['人物牌上的称谓','R、D、V 依次写着 Arii、Arii Vahine 和 Aito，分别指首领、首领之妻和战士。Michèle Feltrin 曾在法属波利尼西亚生活多年。梅花 A 下方有波尔多制牌厂 Héron 的标志。'],
  featured:['0-5','1-2','0-3','1-5']
},({windows,faces,plate})=>{
  const x=[[17,316,614,915,17,314,615,916],[18,314,613,909,16,315,616,913]];
  for(const [i,suits] of ['♥♠','♦♣'].entries()){
    const cells=windows(i,x[i].map((left,j)=>[left,j<4?18:460,269,410]));
    [...suits].forEach((s,j)=>faces('',cells.slice(4*j,4*j+4),['R  Arii','D  Arii Vahine','V  Aito','A'].map(v=>s+v)));
  }
  const last=windows(2,[15,312,612,912].map(x=>[x,16,271,412]));
  faces('',last.slice(0,2),['♥7','Joker']);
  plate('title','题名牌',last[2]);plate('back','牌背',last[3]);
});

const kazakh=album({
  id:'kazakh',title:'Kazakh Playing Cards',source:'kazakhstan/kazakh-playing-cards',continent:'area-142',locations:['world-398'],
  topics:['ethnic','costume','nationalism','souvenir'],keywords:'哈萨克汗国 冬不拉 阿肯',year:'2025 年',pack:'52 张正牌、2 张 Joker，89 × 63 mm',
  excerptBy:'Dmitriy Staroverov',excerpt:'In traditional Kazakh society, clothing indicated a person’s status, wealth and approximate age.',
  context:['草原动物与乐师','红心 A 的盘羊与皮帽、盾牌同框，梅花 A 画雪豹，方块 A 配马鞍与挽具，黑桃 A 的鹰与弓箭相伴。哈萨克斯坦国旗上也有鹰，国徽两侧是带翼神马 tulpar。两张 Joker 上的阿肯（akyn）抱着冬不拉弹唱。'],
  featured:['5-1','7-3','6-2']
},({grid,faces,plate})=>{
  const cuts=[[751,1492,2237],[743,1495,2247],[748,1500,2251],[748,1497,2247]];
  [...'♥♣♦♠'].forEach((s,i)=>faces(['盘羊','雪豹','马','鹰'][i],grid(i+4,cuts[i]),ranks(s,'J Q K A')));
  faces('阿肯与冬不拉',grid(3,[1494]),['Joker（蓝）','Joker（红）']);
  faces('点数牌',grid(8,[1495,3003,4491],[2094]),['♥7','♠8','♦9','♣10','♦2','♥4','♠5','♦6']);
  plate('box','牌盒',2);plate('back','牌背',9);plate('flag','哈萨克斯坦国旗',0);plate('emblem','哈萨克斯坦国徽',1);
});

const korchma=album({
  id:'korchma',title:'Korchma Taras Bulba',source:'ukraine/korchma-taras-bulba',locations:['world-804'],topics:['ethnic','costume'],
  keywords:'乌克兰 塔拉斯·布尔巴 果戈理 扎波罗热哥萨克',designer:'Vladislav Erko',year:'2005 年初版',
  makers:[['委托方',['world-643','city-ru-moscow'],'Korchma Taras Bulba'],['印制（2005、2011）',[],'GMgroup'],['重印（2006）',krakow,'KZWP-Trefl'],['再版（2011）',['world-804'],'Vagrius']],
  excerpt:'The cards feature figures based on authentic traditional Ukrainian costumes in exquisite detail, including traditional tools and musical instruments.',
  excerptBy:'Valentin Krasavin',context:['两版的花色','这家莫斯科乌克兰餐馆取名自果戈理笔下的哥萨克人塔拉斯·布尔巴。人物手里的麦束、镜子、纺锤和乐器与衣饰一起入画。2011 年版调整了花色，换用新的牌盒和背纹，并加入金色印刷。合图和单牌可对读两种花色标记。'],
  featured:['6-1','11-1','1-1','4-1']
},({scan,faces,plate})=>{
  for(const [s,w,q,k] of [['♦',6,1,10],['♣',8,2,12],['♥',5,3,9],['♠',7,4,11]])
    faces('',[w,q,k].map(i=>scan(i)),ranks(s,'В Д К'));
  plate('overview','另一版人物与花色合图',0);
});

const maori=album({
  id:'maori',title:'Maori',source:'new-zealand/maori',continent:'area-009',locations:['world-554'],topics:['ethnic','maori'],
  keywords:'毛利人 库克海峡',excerptBy:'Rex Pitts',excerpt:'Maori themed playing cards from New Zealand depicting Maori Kings, Queens and Chiefs with Maori artwork motifs.',
  context:['随牌的历史说明','说明牌讲述毛利国王运动及 1858 年的推举，并解释这套牌的角色安排。K 为 Ariki，Q 为 Ariki Tapairu，J 为 Rangatira。牌背的渡轮航线连接惠灵顿与皮克顿。'],
  featured:['0-3','0-9','0-6','0-2']
},({grid,faces,plate})=>{
  const cells=grid(0,[303,603,902],[439,878,1318],5);
  [...'♠♦♣♥'].forEach((s,i)=>faces('',cells.slice(4*i,4*i+4),[s+'J  Rangatira',s+'Q  Ariki Tapairu',s+'K  Ariki',i===1?'Joker':s+'A']));
  plate('back','牌背　库克海峡铁路渡轮',1);plate('note','Historical Note　历史说明牌',2);
});

const cossack=album({
  id:'cossack',title:'Cossack',source:'russia/cossack',locations:['world-643','ru-kuban'],topics:['cossack','ethnic'],
  keywords:'库班哥萨克 车尔克斯长衣',designer:'O. Panchenko',year:'1994 年',publisher:'Colour Printing Plant',publisherRole:'印制',publisherPlaces:spb,
  makers:[['发起方',['world-643'],'Bakay（Каневская）']],
  excerptBy:'Valentin Krasavin',excerpt:'Artwork by O. Panchenko dedicated to the revival of the traditions of the Kuban Cossacks or Kubanians, who live in the Kuban region of Russia.',
  context:['库班哥萨克的衣装与马具','据 E. Grigorenko 的说明，国王与侍从穿不同颜色的车尔克斯长衣和绗缝缎袍（beshmet），头戴高筒羔皮帽。四张 A 集中描绘马鞍、鞭和军刀，点数牌则把村庄日常和战事画进花色之间。随附年历印的是 1995 年。'],
  featured:['1-15','2-6','2-4']
},({grid,faces,plate})=>{
  const a=grid(1,[199,395,593,799,998],[149,298],5),b=grid(2,[300,597,898],[460,919],4);
  faces('人物牌（合图露出的上半部）',a.slice(0,12),[...'♣♥♠♦'].flatMap(s=>ranks(s,'К Д В')));
  faces('马具与骑手',[a[12],a[13],a[15],a[16],a[14]],['♣Т','♠Т','♥Т','♦Т','Joker']);
  faces('村庄与战事',b.slice(0,9),['♦10','♣9','♥8','♠7','♦6','♣5','♥4','♠3','♦2']);
  plate('box','牌盒',0);plate('calendar','1995 年历',b[10]);plate('back','牌背',b[11]);
});

const eastern=album({
  id:'eastern',title:'Eastern',source:'russia/eastern',locations:['world-643','ru-buryatia'],topics:['ethnic'],
  keywords:'布里亚特蒙古 贝加尔湖',year:'2015 年（修订第二版）',publisher:'Russian Playing Card Society',publisherPlaces:['world-643'],
  makers:[['印制',spb,'Nage Cards']],excerptBy:'Valentin Zadunaisky',excerpt:'This second edition, revised and improved, is dedicated to the ethnic Buryat culture.',
  context:['布里亚特蒙古的氏族记忆','原文从孩子讲述五代祖先的习俗说起，列出 Khongodor、Khori、Bulagat 和 Ekhirit 四个族群。合图每列同属一个花色，动物纹章下方依次露出三位人物的上半身，最下面是纹样组成的 10。两张 Joker 各画一名持鼓者。'],
  featured:['1-7','1-10','2-2']
},({grid,faces,plate})=>{
  const cells=grid(1,[301,598,903],[413,637,855,1083],3);
  [...'♦♥♣♠'].forEach((s,i)=>faces(['方块','红心','梅花','黑桃'][i],[0,4,8,12,16].map(j=>cells[j+i]),ranks(s,'A K Q J 10')));
  const last=grid(2,[399,794],[],3);
  faces('持鼓者',last.slice(0,2),['Joker（黑）','Joker（红）']);
  plate('box','牌盒',0);plate('back','牌背',last[2]);
});

const folk=album({
  id:'folk-cards',title:'Folk Cards',source:'poland/folk-cards',locations:['world-616'],topics:['aviation','ethnic','costume','folklore'],
  keywords:'波兰航空 LOT 民间服饰 收纳包',year:'1962 年',designer:'Krystyna Gruchalska-Bunsch',
  makers:[['合作设计',[],'Franciszek Bunsch'],['印制',krakow,'Krakowskie Zakłady Wyrobów Papierowych (KZWP)'],['委托方',['world-616'],'LOT Polish Airlines']],
  pack:'双副装，每副 52 张正牌、2 张 Joker、2 张附牌',excerptBy:'Marc Pavone',
  excerpt:'The court card designs refer to Polish folk art and costumes from four regions.',
  context:['收纳包里的两副牌','蓝色乙烯基收纳包上压有 LOT 标志，打开后左右两袋各放一副，分别露出红、蓝航空背纹。说明牌按花色列出各地服饰，W、D、K 分别为 Walet、Dama、Król。两张图上红心 K 与方块 K 的排位和同排另两张不同，以下按牌角花色归组。Joker 是冬至节庆中的山羊扮相。'],
  featured:['0-2','1-3','0-7','1-2']
},({grid,faces,plate})=>{
  const [sw,sd,sk,hw,hd,dk,cw,cd,ck]=grid(0,[408,798],[575,1156],3);
  const [dw,dd,hk,note,joker,blue,red,ace,note2]=grid(1,[405,797],[570,1148],3);
  const variants={backIds:['back-red','back-blue']};
  faces('红心　克拉科夫地区',[hw,hd,hk,ace],['♥W','♥D  Bronowice','♥K','♥A'],variants);
  faces('梅花　山地服饰',[cw,cd,ck],['♣W  Podhale','♣D  Podhale','♣K  Żywiec'],variants);
  faces('方块　地方服饰',[dw,dd,dk],['♦W  Opoczno','♦D  Sieradz','♦K  Kurpie'],variants);
  faces('黑桃　西里西亚',[sw,sd,sk],ranks('♠','W D K'),variants);
  faces('节庆面具',[joker],['Joker　山羊'],variants);
  plate('back-red','红背',red);plate('back-blue','蓝背',blue);
  plate('case','LOT 收纳包（合起）',2);plate('case-open','LOT 收纳包（打开）',3);
  plate('note','服饰说明牌（一）',note);plate('note-two','服饰说明牌（二）',note2);
});

const georgia=album({
  id:'georgia',title:'Georgia',source:'georgia/georgia',continent:'area-142',locations:['world-268'],subjectPlaces:['world-268','city-ge-tbilisi'],
  topics:['architecture','design','ethnic','costume'],keywords:'格鲁吉亚 第比利斯 chokha',year:'不早于 2010 年',pack:'52 张正牌、2 张 Joker、1 张附牌，87 × 57 mm',
  excerptBy:'Dmitriy Staroverov',excerpt:'Souvenir playing cards from Georgia feature eight landmark views on the aces and Georgian national costumes on all twelve court cards.',
  context:['从风景 A 辨认年代','四张 A 各有上下两幅第比利斯街景。红心 A 的和平桥于 2010 年启用，方块 A 上的木偶剧院钟楼也建于这一年。由此只能判断印制时间不早于 2010 年，原盒未署厂名或年份。全副共用的背纹取自格鲁吉亚五十字旗，橙白相间。'],
  featured:['4-1','2-3','5-2']
},({grid,faces,plate})=>{
  faces('第比利斯的八处景观',grid(1,[1340,2690,4036]),[
    '♠A  鲁斯塔韦利国家剧院 / 自由广场','♥A  总统府与里克公园音乐剧场 / 库拉河和平桥',
    '♣A  纳里卡拉要塞与老城 / 硫磺浴场区','♦A  加布里亚泽木偶剧院 / 国家歌剧芭蕾舞剧院'
  ],{turnable:true});
  const suits=[
    ['黑桃　礼服与头饰',[1341,2672],2050,['♠J  chokha、gazyrs 与 svanuri 帽','♠Q  chihtikopi 头饰','♠K  bohohi 羊皮帽','♠3','♠6','♠9']],
    ['红心　红袍与白色皮帽',[1322,2655],2046,['♥J  红色 chokha 与 barjgala 帽','♥Q  红色连帽袍','♥K  白色皮帽','♥2','♥5','♥10']],
    ['梅花　绣衣与盾牌',[1336,2665],2058,['♣J  talavari 绣衣','♣Q  katibi 外衣','♣K  圆盾与双匕首','♣2','♣5','♣8']],
    ['方块　kabalahi 头巾',[1339,2651],2042,['♦J','♦Q','♦K','♦4','♦7','♦10']]
  ];
  suits.forEach(([label,x,y,titles],i)=>faces(label,grid(i+2,x,[y]),titles));
  faces('Joker',grid(6,[1338]),['Joker（黑）','Joker（红）']);
  plate('box','牌盒',0);plate('back','牌背　五十字旗纹',7);
});

// Read the banners in both orientations of the Whist scan. The reversed
// scan is the same sheet rotated by 180 degrees, not a second set of backs.
const swissNames={
  '♦B':'Glarus / Glaris ↕ Uri','♠B':'Freiburg / Fribourg ↕ Zug / Zoug',
  '♥B':'Schwyz ↕ Zurich / Zürich','♣B':'Graubünden / Grisons ↕ Basel / Bâle',
  '♦D':'Unterwalden / Unterwald ↕ Solothurn / Soleure','♠D':'Appenzell ↕ Thurgau / Thurgovie',
  '♥D':'Luzern / Lucerne ↕ Tessin','♣D':'Bern / Berne ↕ Waadt / Vaud',
  '♦K':'Bâle ↕ Basel','♠K':'Genf ↕ Genève','♥K':'Berne ↕ Bern','♣K':'Zürich ↕ Zurich',
  '♦A':'Genf – Genève ↕ Luzern – Lucerne','♠A':'Mönch & Eiger ↕ Matterhorn',
  '♥A':'Rheinfall / Chute du Rhin ↕ Chillon','♣A':'Axenstrasse ↕ Luzerner Löwe / Lion de Lucerne'
};
function swissLabel(rank,reversed=false){
  const names=swissNames[rank].split(' ↕ ');
  return rank+'  '+(reversed?names.reverse():names).join(' ↕ ');
}
const swiss=album({
  id:'schweizer-trachten',title:'Schweizer Trachten',source:'germany/dondorf/schweizer-trachten',locations:['world-276'],subjectPlaces:['world-756'],
  topics:['design','costume'],keywords:'瑞士服饰 Costumes Suisses Whist Patience',year:'1906–1933 年间多版',
  number:'No.174、No.189、No.190',publisher:'Dondorf',publisherRole:'印制',publisherPlaces:['world-276','city-de-frankfurt'],
  excerptBy:'Barney Townshend',excerpt:'The jacks and queens show young men and women wearing costumes of individual cantons.',
  context:['绶带两端与小型版','人物牌以波形绶带标明两端的地名，A 的景名写在折角带上。↕ 分隔上下两端，斜线分隔同一地名的不同语言。四位 K 是巴塞尔、日内瓦、伯尔尼和苏黎世的官员。No.174 取自 Barney Townshend 藏品。Roddy Somerville 根据 43 × 65 mm 的尺寸，将 Matt Probert 的小型牌判为 No.189。另三种 No.190 分别有黑白 Joker、彩色 Joker 或无 Joker，最后一种盒侧却标为 WHIST-KARTEN，牌背没有白边。'],
  featured:['0-10','0-1','0-6','0-7'],columns:4
},({grid,faces,plate,scan,windows})=>{
  const opt={turnable:true,depicted:['world-756']};
  const large=grid(0,[301,600,900],[457,914,1371]);
  const ranks174=[...'BDKA'].flatMap(r=>[...'♦♠♥♣'].map(s=>s+r));
  faces('No.174　Whist',large,ranks174.map(rank=>swissLabel(rank)),opt);
  const small=grid(1,[306,609,905],[433,880,1313,1744],4);
  const ranks189=[...'♠♥♣♦'].flatMap(s=>[...'BDKA'].map(r=>s+r));
  const red={backIds:['back-189']};
  faces('No.189　Patience',small.slice(0,16),ranks189.map(rank=>swissLabel(rank,['♠B','♠A','♥A','♣K','♣A','♦B','♦D','♦A'].includes(rank))),{...opt,...red});
  faces('No.189　Patience',[small[16]],['Joker　鼓手'],red);
  plate('back-189','No.189 花卉背',scan(1,[622,1754,282,416]));
  plate('patience','No.189　小型牌与叠放的三张牌背',1);
  const v1=windows(2,[[21,22,233,351],[279,22,233,351],[538,22,233,351],[800,125,390,115]]);
  faces('No.190　第一种（黑白 Joker）',v1.slice(0,2),[swissLabel('♣B'),'Joker　鼓手'],{depicted:['world-756'],backIds:['back-190a']});
  plate('back-190a','第一种绿背',v1[2]);plate('edge-a','盒侧　No. 190 PATIENCE-KARTEN',v1[3]);
  const v2=windows(3,[23,317,613,910].map(x=>[x,18,265,410]));
  faces('No.190　第二种（彩色 Joker）',v2.slice(0,2),[swissLabel('♣B'),'Joker　鼓手'],{depicted:['world-756'],backIds:['back-pink','back-green']});
  plate('back-pink','第二种粉背',v2[2]);plate('back-green','第二种绿背',v2[3]);
  plate('edge-b','盒侧　PATIENCE-KARTEN No. 190',scan(3,[134,461,946,112]));
  plate('wrap','第二种　纸封与双副牌背',6);plate('leaflet','第二种　德文说明书',7);plate('case','第二种　双铰链盒及盒底编号',8);
  const v3=windows(4,[[47,46,576,886],[688,46,576,886],[1332,46,576,886],[1990,295,950,332]]);
  faces('No.190　第三种（盒侧标 Whist）',v3.slice(0,2),[swissLabel('♣B'),swissLabel('♥A',true)],{...opt,backIds:['back-190c']});
  plate('back-190c','第三种无边背',v3[2]);plate('edge-c','盒侧　No. 190 WHIST-KARTEN',v3[3]);
});

const families=album({
  id:'happy-families',title:'Happy Families of the Nations',source:'uk/pepys/happy-families-of-the-nations',locations:['world-826'],
  topics:['ethnic','costume','games'],keywords:'家庭配对 各国服饰',year:'1958 年',publisher:'Pepys Games',publisherPlaces:['world-826'],
  makers:[['厂商',['world-826'],'Castell Bros']],pack:'11 组，每组 4 张，共 44 张，另有规则册',columns:4,
  excerptBy:'Rex Pitts',excerpt:'This pack was issued in blue or pink boxes with corresponding back colours.',
  context:['一行一个家庭','新版沿用 Happy Families of the World 的玩法，家庭数从九组增至十一组。每组按 Mr.、Mrs.、Master、Miss 排列。下列英文沿用 1958 年牌面印字，其中 Eskimo 是当时的称谓。图录展示了两色牌盒和一种地球图案牌背。'],
  featured:['3-2','4-5','5-4']
},({grid,faces,plate})=>{
  const groups=[
    ['阿拉伯','Arabia'],['奥地利','Austria','040'],['北极地区','Eskimo'],['法国','France','250'],
    ['希腊','Greece','300'],['荷兰','Holland','528'],['印度','India','356'],['意大利','Italy','380'],
    ['日本','Japan','392'],['西班牙','Spain','724'],['瑞典','Sweden','752']
  ];
  const sheets=[448,453,448,453,446,441].map((y,i)=>grid(i,[300,600,900],[y],2));
  groups.forEach(([label,name,code],i)=>{
    const offset=i%2*4;
    faces(label+'　'+name,sheets[Math.floor(i/2)].slice(offset,offset+4),
      ['Mr.','Mrs.','Master','Miss'].map(role=>role+' '+name),{depicted:code?['world-'+code]:[]});
  });
  plate('rules','规则册封面',sheets[5][4]);
  plate('back','地球纹牌背',sheets[5][5]);plate('box-blue','蓝色牌盒',sheets[5][6]);plate('box','粉色牌盒',sheets[5][7]);
});

const istorines=album({
  id:'istorines',title:'Istorinės',source:'lithuania/spindulys/istorines',locations:['world-440'],topics:['ethnic','historic'],
  keywords:'立陶宛历史人物 历史牌',year:'约 1930 年代',publisher:'Spindulys',publisherRole:'制作',publisherPlaces:['world-440','city-lt-kaunas'],
  excerptBy:'Albinas Borisevičius',excerpt:'The beautifully designed court cards depict Lithuanian national heroes with their consorts and attendants in national costume, whist the four Aces illustrate important national monuments.',
  context:['历史人物与纪念建筑','每行前三张牌的角标依次为 K、M、B，画的是立陶宛历史人物、伴侣和随从。末张是以纪念建筑为主图的 A，牌角印作 T。设计者未署名。'],
  featured:['3-1','3-6','3-11','3-14']
},({windows,faces,plate})=>{
  const all=windows(3,[42,439,828,1228,43,435,829,1232,39,437,831,1227,38,433,829,1227]
    .map((x,i)=>[x,[32,582,1135,1683][Math.floor(i/4)],330,518]));
  [...'♠♥♣♦'].forEach((s,i)=>faces('',all.slice(i*4,i*4+4),ranks(s,'K M B T')));
  const tail=windows(2,[22,237,449,667].map(x=>[x,11,178,280]));
  faces('',tail.slice(0,3),['♠9','Joker','♣10']);plate('back','牌背',tail[3]);
});

const cardon=album({
  id:'cardon',title:'Naipes Cardón',source:'argentina/anonymous/cardon',locations:['world-032'],topics:['ethnic','folklore','gaucho'],
  keywords:'阿根廷 高乔人 民歌手',year:'2002 年',designer:'Mario Luis Rivero',pack:'48 张正牌、2 张 Joker，另附说明书',
  excerptBy:'Simon Wintle',excerpt:'Naipes Cardón designed by Mario Luis Rivero, depicting traditional Argentine culture and identity, published in 2002.',
  context:['高乔人与歌手','四组牌以花、仙人掌、臼和长矛为花色。10、11、12 上分别画着女子、骑手和站立的男子。两张 Joker 画的是自弹自唱的 payador，背面是骑马人物和印着 CARDÓN 的边框。'],
  featured:['1-1','2-3','1-7','2-10']
},({grid,faces,plate})=>{
  // The photographs overlap at different horizontal positions in each row.
  const a=grid(1,[247,494,744,991],[404]);
  const b=grid(1,[247,494,744,954],[404]);
  const c=grid(2,[252,501,752,962],[407]);
  const e=grid(2,[254,504,746,955],[407]);
  for(const [name,cells,values] of [
    ['花',a.slice(0,5),[12,11,10,4,1]],['仙人掌',b.slice(5),[12,11,10,1,2]],
    ['臼',c.slice(0,5),[1,4,10,11,12]],['长矛',e.slice(5),[1,9,10,11,12]]
  ])faces(name,cells,values.map(v=>name+' '+v));
  const last=grid(3,[400,800]);
  faces('吟唱者',last.slice(0,2),['Payador（一）','Payador（二）']);
  plate('back','牌背',last[2]);plate('title','Cardón 标志',0);plate('border','边饰与标志',4);
});

const folklore=album({
  id:'folklore-169',title:'Folklore No.169',source:'austria/piatnik/folklore-169',locations:['world-040'],topics:['ethnic','folklore','souvenir'],
  keywords:'奥地利 民俗服饰 克恩顿 婚礼 No.2169',year:'1934 年初版，1979 年双副版',publisher:'Piatnik',publisherPlaces:vienna,
  pack:'No.169 含 52 张正牌、2 张 Joker、1 张附牌',excerptBy:'Matt Probert',excerpt:'Austrian Folklore deck first published by Piatnik in 1934.',
  context:['两代服饰牌','早期 No.169 由 Carla Parker 提供图像。人物穿着萨尔茨堡、布尔根兰、齐勒河谷、林茨、厄茨河谷等地的服饰。A 和牌背都有花卉。Matt Probert 提供的 No.2169 是 1979 年双副版，采用英文角标，三张 Joker 画的都是克恩顿婚礼邀客人（Kärntner Hochzeitslader）。'],
  featured:['3-1','3-4','3-2']
},({grid,faces,plate,scan})=>{
  const early={backIds:['back-169']},late={backIds:['back-red','back-flowers']};
  faces('No.169　花卉 A',grid(2,[300,600,900]),['♥A','♠A','♦A','♣A'],early);
  faces('No.169　侍从与邀客人',grid(3,[300,600,900]),['♣B','♠B','♦B','♥B'],early);
  faces('No.169　侍从与邀客人',grid(14,[755]),['Joker（红）','Joker（黑）'],early);
  for(const [i,suits] of ['♣♦','♠♥'].entries())
    faces('No.2169　地方服饰',grid(i+4,[400,800],[597],6),[...suits].flatMap(s=>ranks(s,'J Q K')),late);
  faces('No.2169　婚礼邀客人',grid(6,[400,800],[],5),['Joker（红角标）','Joker（红圈）','Joker（黑圈）'],late);
  faces('No.2169　花卉 A',grid(7,[400,800],[],6),['♥A','♣A','♦A'],late);
  plate('box','No.169　开盒',0);plate('box-top','No.169　盒盖',11);
  plate('wrap','No.169　纸封正面',12);plate('edge','No.169　纸封侧面',1);plate('seal','No.169　一先令封签',10);
  plate('ace','No.169　红心 A 细图',13);
  plate('back-169','山景花卉背',scan(9,[16,38,702,982]));plate('pair-169','No.169　双副牌背合照',9);
  plate('box-2169','No.2169　牌盒',15);
  const backs=grid(8,[400]);plate('back-red','红花背',backs[0]);plate('back-flowers','花瓶背',backs[1]);
});

const kostuum=album({
  id:'kostuum-kwartet',title:'Netherlands Kostuum Kwartet',source:'netherlands/netherlands-kostuum-kwartet',
  locations:['world-528'],topics:['costume','folklore','games','quartet'],year:'1983 年',designer:'Gerard Huijg',
  publisher:'Stichting Nederlandse Folklore',publisherPlaces:['world-528','nl-nh','city-nl-amsterdam'],
  keywords:'Nederlands Kostuum Kwartet 荷兰 民族服饰 地方服饰 四联牌 荷兰民俗基金会',
  pack:'32 张（8 组，每组 4 张），120 × 80 mm，附四语折页',columns:4,
  excerptBy:'Simon Wintle',excerpt:'Dutch costumes quartet game designed by Gerard Huijg and published by Stichting Nederlandse Folklore (Dutch Folklore Foundation), Amsterdam, 1983.',
  reading:['leaflet','说明书'],
  context:['从八套服饰中认部件','1983 年，荷兰民俗基金会在随盒折页中写道，平日和星期日的穿着有别，服丧也分全丧与半丧。制作这些衣装要花许多针线工夫。随着外界影响加深，地方服饰渐渐淡出日常生活。基金会从中挑出八套，每套选取四个有代表性的部件入画。同组四张牌都列出这四个名称，蓝字标明本张所画的部件。牌名沿用蓝字原文，地域标签按今行政区划归类。'],
  featured:['3-2','1-3','6-1']
},({windows,faces,plate,scan})=>{
  // WOPC's sheets are in place-name order. Read the blue line on each
  // individual card, since the four lines do not follow the scan order.
  const terms=[
    ['Schortestrik','Vleugels','Overstoken kantje','Un tientje'],
    ['Rijglijf','Akertjes','Bauw','Gezondheid'],
    ['Turkse doek','Moppes','Schoormantel','Kesjak'],
    ['Brunjak','Stukkie','Kraplap','Boezeroen'],
    ['De nette','Toefmuts','Kaskijn','Hemdrok'],
    ['Boezel','Hartje','Dasje','Karpoets'],
    ['Kletje','Hul','Kaper','Blempie'],
    ['Beuk','Krullen','Zeug','Ondekotje']
  ];
  const origins=[
    [[14,14],[621,18],[21,890],[612,881]],[[22,21],[622,21],[26,891],[619,881]],
    [[24,23],[615,20],[27,881],[617,876]],[[21,29],[612,29],[25,885],[611,881]],
    [[22,29],[621,24],[29,883],[617,876]],[[26,28],[617,28],[32,886],[616,874]],
    [[22,19],[616,17],[30,885],[614,871]],[[25,32],[613,28],[27,888],[614,883]]
  ];
  dutchCostumes.forEach(({group,depicted},i)=>{
    const cells=windows(i,origins[i].map(([x,y])=>[x+5,y+5,553,824]));
    faces(group,cells,terms[i],{depicted});
  });
  plate('box','牌盒　Nederlands Kostuum Kwartet',scan(8,[730,52,644,945]));
  plate('back','牌背　蓝白舞伴图',scan(8,[44,68,617,932]));
  plate('pair','牌背与牌盒合照',8);
  plate('leaflet','说明书　四语折页全图',9);
  const panels=windows(9,[[0,5,605,936],[611,5,614,934],[1234,3,620,931],[1864,1,605,927]]);
  ['荷兰语','德语','英语','法语'].forEach((name,i)=>plate('leaflet-'+['nl','de','en','fr'][i],'说明书　'+name,panels[i]));
});

export const wopcAlbums=[tahiti,kazakh,korchma,maori,cossack,eastern,folk,georgia,swiss,families,istorines,cardon,folklore,kostuum];
