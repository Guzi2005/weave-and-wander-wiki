import {album} from './wopc-albums.js';

const ranks=(suit,values)=>values.split(' ').map(v=>suit+v);
const kaunas=['world-440','city-lt-kaunas'],riga=['world-428','city-lv-riga'];
const vienna=['world-040','at-9'],usa=['world-840'],uspcc='United States Playing Card Co.';
const state=code=>['world-840','us-'+code,'us-'+code+'-local'];
const baltic='Albinas Borisevičius',lev='Lev Golinkin',rex='Rex Pitts';
const piatnik={publisher:'Piatnik',publisherPlaces:vienna};
const casino=['amerindian','casino','ethnic','gemaco'];

// Keep positions tied to the source sheet even when sorting by rank or edition.
function matrix(windows,sheet,x,y,w,h){
  return windows(sheet,y.flatMap(top=>x.map(left=>[left,top,w,h])));
}

const lithuanian=album({
  id:'lithuanian',title:'Lithuanian Playing Cards',source:'austria/lithuanian',
  locations:['world-440'],topics:['ethnic'],year:'1995 年、2004 年重印',...piatnik,
  makers:[['原版发行',kaunas,'Spindulys']],keywords:'立陶宛 城堡 Pilys',radius:.07,columns:4,
  excerptBy:baltic,excerpt:'The four Aces depict Lithuanian national monuments.',
  context:['城堡牌的重印本','考纳斯的 Spindulys 约在 1930 年出版了 Pilys（城堡）。Piatnik 重印时在红心 4 中间留下了厂标。人物牌中线倾斜，两端可以看到人物不同的动作。'],
  featured:['1-11','1-2','1-6','1-14']
},({windows,faces,plate})=>{
  const cells=matrix(windows,1,[39,335,630,927],[30,441,856,1271],237,367);
  [...'♠♥♣♦'].forEach((s,i)=>faces('人物与纪念建筑',cells.slice(i*4,i*4+4),ranks(s,'K M B T'),{turnable:true}));
  const tail=matrix(windows,2,[27,260,492,727],[18],187,285);
  faces('厂标与点数牌',tail.slice(0,3),['♥4　Piatnik 厂标','Joker','♦10']);
  plate('back','蓝色格纹背',tail[3]);
});

const dukes=album({
  id:'kunigaiksciai',title:'Kunigaikščiai',source:'lithuania/spindulys/kunigaiksciai',
  locations:['world-440'],topics:[],year:'约 1920 年、约 1930 年',publisher:'Spindulys',publisherPlaces:kaunas,
  pack:'52 张正牌、1 张 Joker，胶印',keywords:'Kunigaiksciai 立陶宛大公 Dukes',radius:.065,columns:4,
  excerptBy:baltic,excerpt:'This deck was printed in two editions, as you can see according to the different aces.',
  context:['两版花饰','梅花 K 画的是立陶宛大公维陶塔斯。人物牌的两端是大公、伴侣和随从。原图下方是较早的版本。对照两版梅花和方块 A，可以看到下方一组向外放射的尖角换成了卷曲的线条。两色牌背与各版的对应关系未注明。'],
  featured:['1-1','1-3','1-6','1-2']
},({windows,faces,plate})=>{
  const c=matrix(windows,1,[35,332,629,926],[20,435,860,1276],246,378);
  faces('大公、伴侣与随从',[c[0],c[1],c[2],c[4],c[5],c[6]],['♣K　Vytautas','♣M','♣B','♦K','♦M','♦B'],{turnable:true});
  faces('约 1920 年　初版花饰',c.slice(12,14),['♣T','♦T']);
  faces('约 1930 年　再版花饰',[c[3],c[7]],['♣T','♦T']);
  faces('黑桃、红心与 Joker',[c[8],c[9],c[10],c[14]],['♠T','♥T','♥10','Joker']);
  plate('back-red','红背',c[11]);plate('back-green','绿背',c[15]);
});

const bercs=album({
  id:'bercs',title:'Stefans Bercs',source:'latvia/bercs',locations:['world-428'],
  topics:['folklore'],designer:'Stefans Bercs',year:'1923 年首发，1959 年瑞典重印',
  publisher:'Ernst Platesa Lithography',publisherPlaces:riga,publisherRole:'图示版印制',
  makers:[['后版印制',riga,'Latvijas Vertspapiru Spiestuve'],['1959 年重印',['world-752'],'']],number:'No.5（全副）、No.6（32 或 36 张）',
  excerptBy:baltic,excerpt:'The designs have echoes of Livonian history and folklore.',
  context:['红心 1 上的印记','银匠 Stefans Bercs 的设计在 1923 年的征集中胜出。人物衣装上有卍形纹。1922 至 1943 年间，拉脱维亚红十字会从纸牌销售中分成。红心 1 上既画有红十字，也加盖了税印。对照三张红心 1 底部的厂名和印记，可以分辨里加两家印厂和瑞典重印本。'],
  columns:4,radius:.065,featured:['1-2','1-11','1-8','1-7']
},({windows,faces,plate,scan})=>{
  const c=matrix(windows,1,[27,265,502,740,984],[14,345,674,1005],192,301);
  for(const [i,s] of [...'♠♥♣♦'].entries())faces('拉脱维亚民族式样',c.slice(5*i,5*i+4),ranks(s,'K D S 1'),{backIds:['back-riga'],turnable:true});
  faces('点数牌与 Joker',[c[9],c[14],c[19]],['♥9','♣10','Joker'],{backIds:['back-riga']});
  faces('红心 1　不同印本',[scan(2,[619,23,543,849],2),scan(3)],['Latvijas Vertspapiru Spiestuve','瑞典重印本']);
  plate('back-riga','里加版菱格背',c[4]);plate('ace','Ernst Platesa　红心 1 细图',scan(2,[33,20,543,849]));
  plate('tax','拉脱维亚红十字会税印',4);
});

const bohemia=album({
  id:'czech-suits',title:'Czech Bohemian style playing cards',source:'czech/czech-playing-cards-with-german-suits',
  locations:['world-203'],topics:['folklore'],publisher:'Obchodní Tiskárny',publisherPlaces:['cs-historic'],publisherRole:'印制',
  year:'约 1950 年（法国国家图书馆著录）',pack:'32 张，无角标，彩色石印',keywords:'捷克 波希米亚 德式花色',
  excerptBy:'Simon Wintle',excerpt:'The back design resembles embroidery.',
  context:['乡间乐手与德式花色','看花色符号在人物上方还是下方，可以区分上侍和下侍。画中人手持弦乐器和管乐器，叶 8 上的大象垂着鼻子，铃 9 画成木马。原文指出橡实 7 背面有 A 1984 73432 字样，是否代表 1984 年印制尚不能确定。'],
  references:[['馆藏','法国国家图书馆','https://gallica.bnf.fr/ark:/12148/btv1b105110679']],
  columns:4,radius:.08,featured:['0-7','0-2','1-3','1-2']
},({grid,faces,plate})=>{
  const c=[0,1,2].map(i=>grid(i,[300,600,900],[480],6));
  ['红心','橡实','叶','铃'].forEach((name,i)=>{
    const j=i%2*4;
    faces('德式花色',c[Math.floor(i/2)].slice(j,j+4),['二点牌','国王','上侍','下侍'].map(t=>name+'　'+t));
  });
  const last=c[2];
  faces('点数牌上的小景',[...last.slice(0,4),...last.slice(5)],['橡实 7','橡实 8','红心 9','红心 10','叶 8','铃 9','铃 10']);
  plate('back','蓝色绣纹背',last[4]);
});

const ibusz=album({
  id:'ibusz',title:'IBUSZ folklore playing cards',source:'hungary/ibusz',locations:['world-348'],topics:['folklore'],
  publisher:'IBUSZ',publisherPlaces:['world-348'],year:'约 1965 年',pack:'52 张正牌、2 张 Joker，四角标',
  excerptBy:'Peter Burnett',excerpt:'The aces and courts present attractive coloured drawings of characters dressed in Hungarian traditional dress.',
  context:['旅行社的民俗牌','匈牙利旅行社 IBUSZ 把狩猎、音乐、捕鱼和农事分配给四张 A。弓箭、乐器、渔网和成串的葡萄围住花色符号，四角都印有点数。'],
  columns:4,radius:.06,featured:['1-4','2-6','1-7','2-3']
},({grid,faces,plate})=>{
  for(const [i,suits] of ['♠♥','♣♦'].entries()){
    const c=grid(i+1,[300,600,900],[i?416:427],5);
    [...suits].forEach((s,j)=>faces('匈牙利民间服饰',c.slice(j*4,j*4+4),ranks(s,'A K Q J')));
  }
  const [joker,back]=grid(3,[398],[],5);
  faces('舞者',[joker],['Joker']);plate('back','IBUSZ 红纹背',back);plate('detail','乐手图案',0);
});

// Preserve WOPC plate IDs when replacing overlapping courts with linked scans.
const numberPhoto='https://playingcarddecks.com/cdn/shop/products/0cd0790515859cd5f098317d73b52079_original_aab9ecd2-1b6c-42e4-956f-c696c1c74bc0.png?v=1576806363';
function artcolScan(code,height){
  const base=/^[sch][kqj]$/.test(code)?'images/g01899/g01899':'components/com_jshopping/files/img_products/full_g01899';
  const url='https://artcol.ru/'+base+code+'.jpg';
  return {original:url,cover:url,originalUrl:url,credit:'Artcol g01899',linked:true,localEdit:true,
    width:270,height,rect:[0,0,270,height]};
}
const warriors=album({
  id:'warriors',title:'Native American Warriors',source:'ukraine/native-american-warriors',
  locations:usa,subject:'北美原住民',topics:['americana','ethnic','kickstarter'],publisher:'SPCC',publisherRole:'设计、制造与发行',publisherPlaces:['world-804'],
  seriesName:'Wild West Series',year:'2018 年',pack:'盒装 55 张',keywords:'美国原住民 阿帕奇 特拉华 苏族 纳瓦霍',
  excerptBy:'Simon Wintle',excerpt:'Pips are inspired by Navajo designs.',
  context:['四种几何花色','图录列举阿帕奇、特拉华、苏族和纳瓦霍四个名称，未逐张指定族属。两张 Joker 分别画着与鸟和狼相伴的人。'],
  references:[['复刻版补图','Artcol g01899 ／ Alexander Lutkovsky（♠ ♣ ♥ 人物牌、牌背、说明卡与牌盒）','https://artcol.ru/en/cards/classic/g01899'],
    ['♦10','PlayingCardDecks 宣传图','https://playingcarddecks.com/products/wild-west-playing-cards-spcc']],
  plateCredits:true,columns:3,featured:['3-8','3-10','3-11']
},({grid,windows,faces,plate})=>{
  const [title,back]=grid(1,[400],[],4);
  plate('title','系列与制作说明牌',{...title,backIds:['back']});
  plate('back','猫头鹰与交叉长矛',back);
  const heights=[387,368,381,382,378,381,380,377,380];
  const people=heights.map((h,i)=>({
    ...artcolScan('sch'[Math.floor(i/3)]+'kqj'[i%3],h),id:'3-'+(i+1),backIds:['back-artcol']
  }));
  const diamonds=windows(3,[[7,874,389,549],[404,871,389,552],[802,865,390,553]])
    .map((p,i)=>({...p,slot:i+10}));
  faces('人物牌',[...people,...diamonds],[...'♠♣♥♦'].flatMap(s=>ranks(s,'K Q J')),{radius:.055});
  const c=grid(2,[400,800],[560],5);
  faces('羽饰、兵器与 Joker',[c[1],c[2],c[4],c[5],c[0],c[3]],['♠A','♣A','♥A','♦A','Joker　飞鸟','Joker　狼']);
  // Rotate the foreground card about its centre before cropping the fan.
  faces('点数牌',[{id:'diamond-10',original:numberPhoto,cover:numberPhoto,originalUrl:numberPhoto,
    credit:'PlayingCardDecks',linked:true,width:680,height:680,rect:[325,77,284,401],rotation:8.75,radius:.053}],['♦10']);
  plate('courts','十二张人物牌叠放原图',3);
  plate('box','牌盒正面',{...artcolScan('b01',372),backIds:['back-case']});
  plate('back-case','牌盒背面',{...artcolScan('b02',383),pairedWith:'box'});
  plate('title-artcol','复刻版说明卡',{...artcolScan('a01',384),backIds:['back-artcol']});
  plate('back-artcol','复刻版牌背',artcolScan('ar',386));
});

const gothic=album({
  id:'gothic',title:'Gothic Playing Cards',source:'estonia/gothic-playing-cards',
  locations:['world-233'],subjectPlaces:['world-428','world-440'],topics:['architecture','medieval','souvenir'],
  publisher:'laTabula OÜ',publisherPlaces:['world-233','city-ee-tallinn'],year:'2011 年',pack:'52 张正牌、3 张 Joker',
  excerptBy:lev,excerpt:'The same building is repeated on every card of that rank.',
  context:['从点数辨认三座城','同一点数的四个花色共用一幅建筑图。塔林、里加和维尔纽斯各占三个点数，牌边印着地名和建筑名。红心 6 上的里加圣彼得教堂被牌面误称为主教座堂。四张 A 的盾徽以花色为中心，与三城的市徽不同。'],
  columns:4,radius:.07,featured:['1-5','0-2','0-7','1-6']
},({grid,faces,plate})=>{
  for(const [i,suits] of ['♠♥','♣♦'].entries()){
    const c=grid(i,[300,600,900],[449],7);
    faces('中世纪人物与花色盾徽',c,[...suits].flatMap(s=>ranks(s,'J Q K A')),{depicted:[]});
  }
  const c=grid(2,[300,600,900],[449],7),[two,joker,back]=grid(3,[400,800],[],8);
  faces('塔林',[two,c[6],c[1]],['♥2　长赫尔曼塔','♥5　三姐妹楼','♥8　市政厅'],{depicted:['world-233','city-ee-tallinn']});
  faces('里加',[c[4],c[7],c[2]],['♥3　火药塔','♥6　圣彼得教堂','♥9　黑头宫'],{depicted:riga});
  faces('维尔纽斯',[c[5],c[0],c[3]],['♥4　格迪米纳斯塔','♥7　圣安妮教堂','♥10　主教座堂与钟楼'],{depicted:['world-440','city-lt-vilnius']});
  faces('弄臣',[joker],['Joker'],{depicted:[]});plate('back','彩窗背',back);plate('town','塔林老城',4);
});

const korea=album({
  id:'korea-trump',title:'Korea Trump playing cards',source:'korea/korea-trump-playing-cards',
  locations:['world-410'],topics:['costume','royalty','souvenir'],keywords:'韩服 朝鲜王朝 长鼓舞 飞天 韩国',
  pack:'88 × 59 mm',excerptBy:lev,excerpt:'Both jokers show female musicians: the two are vastly different, however.',
  context:['长鼓舞与飞天','一张 Joker 画腰系长鼓起舞的女子，另一张是衣带飘举、横笛在手的飞天。图录转引卖家的说法，将人物的礼服和胸背纹章与朝鲜王朝联系起来。图录索引标作 2015，正文则明确说未署年代，设计者和制作商也未确定。'],
  columns:4,radius:.055,featured:['0-3','1-5','0-2']
},({grid,faces,plate})=>{
  const a=grid(0,[296,594,893],[453],8),b=grid(1,[294,586,877],[454],7);
  for(const [i,s] of [...'♠♥♣♦'].entries()){
    const start=(i%2)*4;
    faces('人物牌',(i<2?a:b).slice(start,start+3),ranks(s,'J Q K'));
  }
  faces('黑桃 A 与两位乐人',[a[3],a[7],b[3]],['♠A','Joker　长鼓舞','Joker　吹笛飞天']);
  plate('back','绿色花纹背',b[7]);plate('box','牌盒',2);
});

const seasons=album({
  id:'four-seasons',title:'Russian Four Seasons',source:'russia/four-seasons',locations:['world-643'],topics:['design'],
  designer:'U. P. Ivanov',publisher:'Colour Printing Plant',publisherPlaces:['world-643','city-ru-st-petersburg'],
  year:'1971 年初版，约 1992 年已有再版',pack:'52 张正牌、2 张 Joker',
  excerptBy:rex,excerpt:'Each suit is allegorical of one of the four seasons of Winter, Spring, Summer & Autumn.',
  context:['从格纹到猫头鹰','黑桃的雪花、方块的花枝、红心的日轮和梅花的果实分别点出冬、春、夏、秋。Roddy Somerville 指出，再版角标变大，点数牌添了灰色小景，Joker 去掉黑框，格纹背换成猫头鹰。末组点数由 Lev Golinkin 补图，合照另见黑底人物图，单列供比对。'],
  columns:4,radius:.055,featured:['1-10','2-7','1-6','1-14']
},({grid,faces,plate,scan})=>{
  const early={backIds:['back-check']},late={backIds:['back-owl']};
  const [joker,back]=grid(0,[302],[],5);
  const a=grid(1,[300,600,900],[450,900,1353],8);
  const groups=['初版　黑桃与冬','初版　方块与春','初版　梅花与秋','初版　红心与夏'];
  [...'♠♦♣♥'].forEach((s,i)=>faces(groups[i],a.slice(i*4,i*4+4),ranks(s,i===3?'К Д В Т':'В Д К Т'),early));
  faces('初版　面具',[joker],['Joker'],early);
  plate('back-check','初版格纹背',back);
  const b=grid(2,[301,600,900],[450],20),c=grid(3,[301,600,900],[450],20);
  faces('再版　人物与 A',b,['♠В','♠Д','♠К','♠Т','♥В','♥Д','♥К','♥Т'],late);
  faces('再版　点数小景与面具',c.slice(0,7),['♠9','♦7','♣6','♥5','♣4','♥2','Joker'],late);
  plate('back-owl','再版猫头鹰背',c[7]);
  const p=[4,5,6,7].flatMap(i=>grid(i,[300,600,900],[457],6));
  const titles=['♠6','♠7','♠8','♠10','♠2','♠3','♠4','♠5','♥7','♥8','♥9','♥10','♣10','♥3','♥4','♥6',
    '♣5','♣7','♣8','♣9','♦9','♦10','♣2','♣3','♦4','♦5','♦6','♦8','♦2','♦3'];
  for(const suit of '♠♥♣♦'){
    const ordered=titles.map((t,i)=>[t,p[i]]).filter(([t])=>t.startsWith(suit)).sort(([a],[b])=>Number(a.slice(1))-Number(b.slice(1)));
    faces('点数补图　Lev Golinkin',ordered.map(row=>row[1]),ordered.map(row=>row[0]));
  }
  plate('figure','补图黑底人物图',p[30]);plate('supplement','末组点数与人物图合照',scan(7));
});

const romania=album({
  id:'romania',title:'Romania playing cards',source:'austria/piatnik/romania-playing-cards',
  locations:['world-642'],topics:['historical'],...piatnik,year:'2000 年',number:'217548',
  pack:'双副装，2 × 52 张正牌，另有 3 张 Joker，58 × 89 mm',
  excerptBy:'Roddy Somerville',excerpt:'Voivode is a title of Slavic origin indicating a military leader or warlord.',
  context:['统治者与印玺','盒盖将人物标为十四至十五世纪，Roddy Somerville 根据人名订正为十五至十六世纪。红心 K 是弗拉德三世，黑桃 K 是勇敢的米哈伊。两款牌背都画了米哈伊统治瓦拉几亚、摩尔达维亚和特兰西瓦尼亚时期的印玺。'],
  columns:4,radius:.08,featured:['1-5','0-1','0-2']
},({windows,faces,plate,scan})=>{
  const opt={backIds:['back-red','back-black']};
  const names=[
    ['Vlad Țepeș','Doamna Florica','Alexandru Aldea'],
    ['Mihai Viteazu','Doamna Elena','Radu II'],
    ['Ștefan cel Mare','Doamna Stanca','Dan II'],
    ['Iancu de Hunedoara','Doamna Bogdan Voda','Mihai I']
  ];
  const sheets=[matrix(windows,0,[23,318,614,911],[26,470],264,405),matrix(windows,1,[28,323,619,913],[20,461],260,403)];
  [...'♥♠♦♣'].forEach((s,i)=>{
    const j=i%2*4;
    faces('人物与花环',sheets[Math.floor(i/2)].slice(j,j+4),[...names[i].map((n,k)=>s+'KQJ'[k]+'　'+n),s+'A'],opt);
  });
  const last=matrix(windows,2,[24,321,618,915],[16],260,405);
  faces('Jolly Joker',last.slice(0,3),['黑星','红星','红字'],opt);
  plate('back-red','红印玺背',last[3]);plate('back-black','黑印玺背',scan(3,[12,12,371,564]));plate('box','牌盒',4);
});

const japan=album({
  id:'piatnik-japan',title:'Japan',source:'austria/piatnik/japan',locations:['world-392'],continent:'area-142',
  topics:['design','historical','orientalism'],...piatnik,number:'2143',
  designer:'Hermann Bauch Jr',year:'1975 年，另见于 1990 年代和 2000 年代',reading:['brochure','附册'],
  excerptBy:lev,excerpt:'The brochure lays out a timeline of Japanese history, with signs for the court cards inserted throughout.',
  context:['附册中的花色标记','图录展示附册第 6 至 9 页。第 6 页在平安时代旁标方块 Q，第 7 页的桃山时代旁标黑桃 K。第 8 页在歌舞伎旁标 Joker，牌上画的是手持扇子的白发演员。年表没有逐一写出人物姓名。'],
  columns:4,radius:.055,featured:['0-1','1-3','1-2']
},({grid,faces,plate})=>{
  for(const [i,suits] of ['♠♥','♣♦'].entries())
    faces('日本历史人物与花饰',grid(i,[300,600,900],[451],6),[...suits].flatMap(s=>ranks(s,'J Q K A')));
  const [joker,back]=grid(2,[300],[],5);
  faces('歌舞伎',[joker],['Joker　白发演员']);plate('back','朱地金花背',back);plate('box','牌盒',3);
  plate('brochure','附册　日本史年表（第 6 至 9 页）',4);
  grid(4,[802],[607]).forEach((p,i)=>plate('page-'+(i+6),'附册　第 '+(i+6)+' 页',p));
});

const armenian=album({
  id:'armenian',title:'Armenian Dynasties',source:'usa/armenian',locations:['world-051'],continent:'area-142',
  topics:['nationalism','royalty','bicycle'],publisher:uspcc,publisherPlaces:usa,
  excerptBy:lev,excerpt:'Four Armenian dynasties – the Artaxiad (spades), Bagratid (hearts), Arsacid (clubs), and Rubenid (diamonds) – are portrayed on the cards.',
  context:['王朝与两种角标','附牌以亚美尼亚语、英语和俄语介绍四个王朝，只点出国王的姓名。亚美尼亚字母版的牌边有装饰纹带。换成国际角标后，边饰消失，牌背也由红地几何纹换成蓝白纹。'],
  reading:['info-en','说明牌'],columns:4,radius:.05,featured:['0-2','1-3','1-6','0-6']
},({grid,faces,plate})=>{
  const local={backIds:['back-red']},alt={backIds:['back-blue']};
  const dynasties=['阿尔塔克西亚王朝','巴格拉图尼王朝','阿尔沙克王朝','鲁本王朝'];
  const kings=['Tigranes II','Ashot I','Tiridates III','Leo I'];
  for(const [i,s] of [...'♠♥♣♦'].entries()){
    const c=grid(i<2?0:1,[300,600,900],[415],7),start=i%2*4;
    faces(dynasties[i],c.slice(start,start+4),['侍从','王后','国王　'+kings[i],'A'].map(t=>s+t),local);
  }
  const c=grid(2,[300,600,900],[416],6);
  faces('亚美尼亚角标',c.slice(0,5),['♠3','♥3','♣3','♦3','Joker　手持十字圣球的国王'],local);
  faces('国际角标',grid(3,[300,600,900],[],6),ranks('♠','J Q K A'),alt);
  plate('back-red','红色几何纹背',4);plate('back-blue','蓝白纹背',5);
  plate('info-hy','王朝说明牌　亚美尼亚语',c[5]);plate('info-en','王朝说明牌　英语',c[6]);plate('info-ru','王朝说明牌　俄语',c[7]);
});

// Several decks share the same two-sheet arrangement. Keep each scan's
// actual sequence, including the reversed club row on the Arrowhead deck.
function courts({grid,faces,plate},groups,jokers,ace='♠A',reverse=false){
  const c=grid(0,[300,600,900],[409],6),d=grid(1,[300,600,900],[411],6);
  const two=jokers.length===2;
  const rows=[c.slice(0,3),c.slice(4,7),d.slice(0,3),d.slice(4,7)];
  if(reverse)rows[2].reverse();
  rows.forEach((row,i)=>faces(groups[i][0],row,groups[i][1].map((name,j)=>'♠♥♣♦'[i]+'JQK'[j]+(name?'　'+name:''))));
  faces('黑桃 A 与 Joker',[c[3],c[7],...(two?[d[3]]:[])],[ace,...jokers]);
  plate('back','牌背',two?d[7]:d[3]);
}
const casinoGroups=['黑桃','红心','梅花','方块'].map(name=>[name,['','','']]);

const meskwaki=album({
  id:'meskwaki',title:'Meskwaki Casino',source:'usa/the-united-states-playing-card-company/meskwaki-casino-playing-cards',
  locations:state('ia'),topics:[...casino,'aristocrat'],publisher:'Gemaco',publisherPlaces:usa,makers:[['图录所列厂商',usa,uspcc]],
  excerptBy:lev,excerpt:'The jokers are dream catchers, famous symbols of Native American culture.',
  context:['剪角的纪念牌','这副 Aristocrat 牌来自艾奥瓦州塔马的 Meskwaki Casino。人物用鲜明色块平涂，衣装没有明确的族属说明。牌角的斜切口是退役标记。这家赌场也用过另一种 Arrowhead 人物图案。'],
  columns:3,radius:.05,featured:['0-2','0-5','1-3','1-2']
},io=>courts(io,casinoGroups,['Joker　捕梦网']));

const felipe=album({
  id:'san-felipe',title:'Arrowhead Playing Cards from San Felipe’s Casino Hollywood',
  source:'usa/paulson/gemaco/arrowhead-playing-cards-san-felipe-casino-hollywood',
  locations:state('nm'),topics:casino,year:'1995 年',publisher:'Gemaco',publisherPlaces:usa,publisherRole:'印制',
  makers:[['授权',[],'Benjamin Greenfield Corporation'],['附牌版权署名',[],'Carol Hines']],
  excerptBy:lev,excerpt:'Each suit has traditional Native American courts from various regions of the country (see extra card).',
  context:['附牌上的四个区域','附牌把四种花色分别对应到北美四片区域，提示读者比较贝珠饰、护符、发式、织纹和武器。Joker 的轮廓融合了郊狼、狐狸和狼。牌边缺口和斜黑线都是赌场停用这副牌时留下的标记。'],
  columns:3,radius:.045,reading:['info','说明牌'],featured:['1-3','0-6','1-7','0-2']
},io=>{
  courts(io,['黑桃　东北部阿尔冈昆诸族','红心　西南地区','梅花　西北与大盆地','方块　大平原'].map(s=>[s,['','','']]),
    ['Joker　黄绿','Joker　红褐'],'♠A　箭头',true);
  io.plate('info','Arrowhead　花色与区域说明牌',2);
});

const plains=album({
  id:'northern-plains',title:'Authentic American Indian Playing Cards (Northern Plains Collection I)',
  source:'usa/northern-plains-collection-i',locations:state('nd'),topics:casino.slice(0,3),year:'1991 年',
  designer:'John Beheler',publisher:'American Creative Endeavors',publisherPlaces:['world-840','us-nd'],makers:[['创意',[],'Sandy Erikson'],['图形制作',[],'Douglas Yellow Bird']],
  references:[['附卡原文','创作说明与图案解说（第 1 至 6 页）','https://www.wopc.co.uk/images/countries/usa/anonymous/northern-plains-1-explanatory.jpg']],
  excerptBy:lev,excerpt:'The extra cards explain the illustrations’ carefully chosen symbolism.',
  context:['衣饰、器物与身份','按 John Beheler 等人的附卡，J、Q、K 分别称为战士、公主和首领。画家综合北部平原的服饰与器物来设计形象，未画特定个人、家族或部落。例如红心 K 的水鸟寓意水与生命，方块 K 的熊纹表达对自然的敬重。黑桃 A 的鹰担任信使，Joker 是吹笛的郊狼。'],
  columns:3,radius:.05,featured:['1-5','0-3','0-6','1-2']
},io=>courts(io,[
  ['黑桃',['战士　弓箭与盾','公主　白鹿皮衣与羽扇','首领　白鼬皮头饰']],
  ['红心',['战士　羽扇与野牛纹珠饰','公主　流苏鹿皮衣','首领　水鸟纹与鹿角杖']],
  ['梅花',['战士　长矛与珠饰','公主　星纹披肩','首领　星纹衫与手杖']],
  ['方块',['战士　鹰饰战功杖','公主　雷鸟纹披肩','首领　熊纹与熊爪项链']]
],['Joker　郊狼 Trickster'],'♠A　鹰'));

const nationalities=album({
  id:'nationalities',title:'Game of Nationalities',source:'games/nationalities',locations:[],subject:'各洲人物',
  topics:['education','ethnic','games'],publisher:'Fireside Game Co.',publisherPlaces:state('oh'),
  makers:[['所属公司',usa,uspcc]],pack:'4 组，每组 12 张人物牌、1 张地图牌',year:'约 1897 年',number:'1116',
  excerptBy:rex,excerpt:'The educational “Game of Nationalities”, with beautiful illustrations of the people of many nations, published by the Fireside Game Co., Cincinnati, Ohio, c.1897.',
  context:['字母、编号和地图','A 至 D 分别标示美洲、欧洲、亚洲、非洲，每组第 13 张画地图。牌上把国别、族群、地域和职业混作分类。下列中文按图意著录，原件中的历史称谓可在牌面查阅。附牌列出同系列游戏，并收有对教育纸牌的评语。'],
  columns:4,reading:['extra-1','附牌'],radius:.05,featured:['0-1','4-5','1-2']
},({grid,faces,plate})=>{
  const sheet=i=>grid(i,[294,596,899],i===6?[]:[392],5);
  const [a,b,c,d,e,f,g]=[0,1,2,3,4,5,6].map(sheet);
  const groups=[
    ['美洲','area-019',[...a,...f.slice(0,5)],'亚马孙女子 巴西人 古巴士兵 阿兹特克人 墨西哥人 西部牛仔 美国南方黑人女子 美洲原住民 美国北方人 阿拉斯加人 加拿大渔夫 北极地区居民'],
    ['欧洲','area-150',[...f.slice(5),...b,...d.slice(0,2)],'希腊人 罗马尼亚人 瑞士山民 意大利船夫 西班牙舞者 法国人 德国人 俄罗斯人 挪威渔夫 苏格兰人 爱尔兰人 英格兰人'],
    ['亚洲','area-142',[...d.slice(2),...e.slice(0,7)],'朝鲜人 阿富汗人 西伯利亚卫兵 印度舞者 暹罗人 波斯人 土耳其人 阿拉伯人 孟加拉人 西伯利亚囚徒 日本人 中国人'],
    ['非洲','area-002',[e[7],...c,...g],'埃及人 阿尔及利亚人 摩洛哥女子 贝都因人 阿比西尼亚人 苏丹居民 利比里亚人 刚果居民 祖鲁战士 努比亚人 塞内冈比亚人 尼罗河船夫']
  ];
  groups.forEach(([name,place,cells,labels],i)=>{
    const letter='ABCD'[i];
    faces(name,cells,[...labels.split(' '),name+'地图'].map((t,j)=>letter+(j+1)+'　'+t),{depicted:[place]});
  });
  const [back,box]=grid(7,[399],[],8);
  plate('back','地球与四角人物背',back);plate('box','题名牌盒',box);
  const names=['Educational Games','Fireside Games','Kind Words','Game of In Dixie-Land'];
  grid(8,[500,1000,1500],[],7).forEach((cell,i)=>plate('extra-'+(i+1),names[i],cell));
});

const manuel=album({
  id:'san-manuel',title:'San Manuel Casino',source:'usa/paulson/gemaco/san-manuel-casino-playing-cards',
  locations:state('ca'),topics:casino,publisher:'Gemaco',publisherPlaces:usa,
  excerptBy:lev,excerpt:'Black lines in the corners of the aces, tens, and court cards void the deck after it has been used.',
  context:['角上的黑线','这副牌来自加利福尼亚州海兰的 San Manuel Casino。衣饰以青绿和红色为主。两张 Joker 上的犬科动物一左一右，原作者没有断定是郊狼还是狼。牌角的斜黑线是退役标记，扫描中照原样保留。'],
  columns:3,radius:.045,featured:['0-5','1-1','1-6','0-2']
},io=>courts(io,casinoGroups,['Joker　朝右','Joker　朝左']));

const robes=album({
  id:'dragon-robes',title:'龙袍',source:'china/dragon-robes',locations:['world-156','cn-bj'],continent:'area-142',
  topics:['costume','folklore','imperial'],publisher:'Gugong World',publisherPlaces:['world-156'],publisherRole:'经销',seriesName:'紫禁城系列扑克',
  pack:'桥牌尺寸，全副 54 张，图录可辨认 24 个不同牌面',keywords:'Chinese Dragon Robes 故宫博物院 朝服 清代 明代',
  excerptBy:'Matt Probert',excerpt:'[…] 54 different images of Chinese Dragon Robes from the collections of the Palace Museum in the Forbidden City in Beijing […]',
  context:['牌上的中文题名','黑桃 A 标明万历皇帝的十二章衮服为复制件，黑桃 3 是清晚期的夏朝袍小样。两张 Joker 分别展示大阅盔甲与女夏朝袍。牌名保留印刷题注中的圈码。红心 Q、红心 K 和红色 Joker 有两种扫描尺寸，这里选用较清楚的一组。'],
  columns:4,radius:.055,featured:['5-4','2-1','2-2','1-1']
},({windows,faces,plate})=>{
  const a=windows(1,[[30,18,355,555],[419,23,358,554],[814,23,358,554]]);
  const b=windows(2,[[13,12,377,581],[411,12,372,580],[815,10,373,580]]);
  const c=windows(3,[[22,22,359,555],[420,23,356,554],[822,27,354,555]]);
  const d=windows(4,[[26,20,358,555],[421,21,356,554],[812,31,349,548]]);
  const p=windows(5,[[9,14,268,413],[318,15,265,413],[625,14,265,412],[926,10,265,412],
    [17,459,266,412],[325,460,264,412],[626,459,264,411],[928,454,263,410],
    [14,901,266,409],[323,903,265,410],[635,900,260,410],[927,896,264,412],
    [14,1347,265,409],[325,1345,262,410],[627,1340,262,408],[921,1340,265,411]]);
  faces('黑桃',[p[3],...c,p[0],p[1],p[2]],[
    '♠A　明万历皇帝十二章衮服复制件','♠3　清晚期皇帝十二章夏朝袍小样','♠4　清雍正宝蓝地织金妆花缎祥云金龙寿山福海纹龙袍',
    '♠5　清嘉庆金龙十二章朝袍','♠J　清乾隆大红地刺绣金龙祥云十二章海水江崖纹②式冬朝服',
    '♠Q　清嘉庆云龙海水江崖女朝褂','♠K　清康熙石青地织金妆花纱柿蒂四正龙祥云海水江崖龙襕夏朝服'
  ]);
  faces('红心',[...d,p[4],b[0],b[1]],[
    '♥6　清道光石青纱地刺绣金龙八吉祥洪福齐天海水江崖纹朝袍','♥7　清道光大红缎地刺绣金龙祥云洪福暗八仙海水江崖纹龙袍',
    '♥8　清光绪明黄缎地刺绣金龙十二章皇帝夏朝袍','♥J　清乾隆明黄缎地彩绣金龙十二章祥云海水江崖纹夏朝袍',
    '♥Q　清雍正刺绣云龙寿字海水江崖纹④式皇后朝褂','♥K　清康熙明黄色织金妆花纱柿蒂四正龙祥云海水江崖龙襕夏朝服'
  ]);
  faces('梅花',[a[1],a[2],p[8],p[9],p[10]],[
    '♣7　清道光早期石青地缂丝金龙祥云红蝠八吉祥牡丹海水江崖纹龙袍','♣8　清光绪刺绣石青地云龙八吉祥红蝠圆卍喜字海水山崖纹裘皮出锋冬龙袍',
    '♣J　清乾隆红江绸地平金绣十二章龙袍','♣Q　清道光五品白鹇补刺绣霞帔','♣K　清康熙金黄色妆花缎夏朝袍'
  ]);
  faces('方块',[a[0],p[12],p[13],p[14]],[
    '♦10　清乾隆朝服画像','♦J　清乾隆月白缎绣十二章云龙夹朝袍','♦Q　清道光龙凤雉海水江崖纹女朝褂','♦K　清康熙皇帝②式冬朝服'
  ]);
  faces('紫禁城系列扑克',[b[2],p[11]],['红 Joker　清康熙明黄缎绣平金云龙纹大阅盔甲','黑 Joker　清乾隆至嘉庆期间③式女夏朝袍']);
  plate('back','龙纹拼图背',p[15]);plate('sun','日章局部',0);
});

const costumes=album({
  id:'chinese-costumes',title:'Chinese Costumes',source:'spain/fournier/chinese-costumes',continent:'area-142',
  locations:['world-156'],topics:['costume'],publisher:'Fournier',publisherPlaces:['world-724'],
  year:'1984 年',pack:'双副盒装',reading:['info','说明卡'],keywords:'中国宫廷服饰 温特图尔博物馆 漆屏 Winterthur',
  excerptBy:rex,excerpt:'The designs for the backs of the cards were taken from a Chinese lacquered screen made between 1800 and 1850.',
  context:['两副牌之间的接续文字','第一段末尾提示翻看另一副牌的说明卡。三段文字依次谈纹样和十二章、补子与冠饰、女装与图像来源。末段列出温特图尔博物馆所藏的两部同名图书《The Costume of China》，分别为 George Henry Mason 的 1800 年版和 William Alexander 的 1805 年版，还提到约 1800 年的纸本水彩。两种牌背分别截取同一件中国漆屏上的人物和庭院。'],
  columns:3,radius:.065,featured:['1-3','2-6','2-2']
},({grid,faces,plate,scan})=>{
  const opt={backIds:['back-red','back-black']};
  for(const [i,suits] of ['♣♥','♠♦'].entries())
    faces('宫廷人物',grid(i+1,[400,800],[i?616:608],10),[...suits].flatMap(s=>ranks(s,'J Q K')),opt);
  const [red,black]=grid(3,[300],[],6);
  plate('box','Winterthur　牌盒',0);plate('back-red','红漆屏背',red);plate('back-black','黑漆屏背',black);
  plate('info','Info Card　说明卡全图',4);
  ['图案与龙袍','十二章、补子与冠饰','女装与图像来源'].forEach((t,i)=>plate('info-'+(i+1),'说明卡　'+t,scan(4,[i*600+8,12,580,896])));
});

const okinawa=album({
  id:'okinawa',title:'Okinawa Playing Cards',source:'usa/the-united-states-playing-card-company/okinawa',
  locations:['world-392','world-392-47'],continent:'area-142',topics:['ethnic','bicycle'],
  publisher:uspcc,publisherPlaces:usa,year:'2019 年（图录标年）',keywords:'冲绳 琉球 琉装 シーサー Ryūsō shīsā',
  excerptBy:lev,excerpt:'The international pattern courts are dressed in Ryūsō – colourful traditional clothing from the Ryūkyū Kingdom.',
  context:['琉装与守护狮','黑桃 J 执扇，方块 J 捧书。红心和方块改用黄色，黑桃和梅花改用紫红色。黑桃 A 和牌背都换上冲绳人物。两张 Joker 上成对出现的是冲绳守护狮 shīsā，另一张仍是 Bicycle 的骑车人。'],
  columns:4,radius:.045,featured:['2-1','1-1','2-7','1-6']
},({grid,faces,plate})=>{
  const a=grid(1,[295,596,900],[407],6),b=grid(2,[297,600,900],[421],6);
  faces('琉装人物',[...a.slice(0,3),...a.slice(4,7),...b.slice(0,3),...b.slice(4,7)],
    ['♠J　扇','♠Q','♠K','♥J','♥Q','♥K','♣J','♣Q','♣K','♦J　书','♦Q','♦K']);
  faces('黑桃 A 与三张 Joker',[a[3],a[7],b[3],b[7]],['♠A　冲绳人物','Joker　黄色守护狮','Joker　紫红守护狮','Joker　骑车人']);
  plate('back','冲绳人物骑车纹背',0);plate('shisa','冲绳守护狮实物对照',3);
});

export const wopcEditions=[lithuanian,dukes,bercs,bohemia,ibusz,warriors,gothic,korea,seasons,romania,japan,
  armenian,meskwaki,felipe,plains,nationalities,manuel,robes,costumes,okinawa];
