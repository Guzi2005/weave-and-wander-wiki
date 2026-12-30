// Coordinates refer to the unmodified WOPC sheets. Slot numbers stay stable
// even when a group is reordered or a back is moved to the supplementary tray.
const site='https://www.wopc.co.uk/';
export const playingIntro={
  source:site+'explore/theme/ethnic/',title:'Ethnic, Indigenous & Tribal decks',
  text:'Playing cards have long pictured peoples and traditions from around the world.',
  translation:'长久以来，纸牌上就描绘着世界各地的民族与传统习俗。'
};

export function roundCard([,,w,h],fraction){
  const r=Math.round(w*fraction);
  return `M${r} 0 H${w-r} Q${w} 0 ${w} ${r} V${h-r} Q${w} ${h} ${w-r} ${h} H${r} Q0 ${h} 0 ${h-r} V${r} Q0 0 ${r} 0 Z`;
}
function scan(sheet,width,height,rect,path){
  return {sheet,width,height,rect,path};
}
function grid(sheet,width,height,x,y){
  const cols=[0,...x,width],rows=[0,...y,height];
  return rows.slice(1).flatMap((bottom,r)=>cols.slice(1).map((right,c)=>
    ({...scan(sheet,width,height,[cols[c],rows[r],right-cols[c],bottom-rows[r]]),slot:r*(cols.length-1)+c+1})));
}
const plate=(id,title,pic)=>[id,title,pic];
const box=pic=>plate('box','牌盒',pic);
const back=pic=>plate('back','牌背',pic);
const group=(label,pairs)=>({label,pairs});
const row=(label,pics,titles)=>group(label,pics.map((pic,i)=>[pic,titles[i]]));
const ranks=(suit,sequence)=>[...sequence].map(rank=>suit+rank);
const mongolia=['world-496'],vienna=['world-040','at-9'];
const mongol=grid(0,1200,2211,[300,600,895],[442,878,1327,1766]);
const photo=(rect,path)=>scan(0,1500,1284,rect,path);
const scenes=Array.from({length:9},(_,n)=>grid(n,1200,404,[600],[]));
const portraits=grid(9,1200,1200,[400,800],[600]);
const masks=grid(6,1200,2178,[401,800],[545,1089,1634]);
const maskCourts=[1,2,3,4,5].map(n=>grid(n,1200,564,n===4?[405,801]:[400,800],[]));
const africa=[...grid(2,1200,841,[305,602,901],[421]),...grid(3,1200,829,[308,604,903],[414])];
const pips=[7,309,606,904].map((x,i)=>({...scan(4,1200,834,[x,8,286,401]),slot:i+1}));
const arab=[...grid(1,1200,903,[300,600,900],[452]),...grid(2,1200,882,[300,600,900],[441])];
const arabExtras=grid(3,900,443,[300,600],[]);
const breton=grid(2,1200,1341,[300,600,900],[310,617,894]);
const [korrigan,celtic]=grid(0,600,461,[302],[]);
const galicia=grid(2,1200,2145,[299,594,894],[425,858,1292,1716]);
const whisky=grid(0,1200,1716,[295,600,900],[429,858,1287]);

// Independent source facets stay distinct, including Galicia as both place and theme.
const facets={
  imperial:['Imperial','帝制','theme/imperial'],royalty:['Royalty','王室','theme/royalty'],
  medieval:['Medieval','中世纪','theme/medieval'],historical:['Historical','历史','theme/historical'],
  americana:['Americana','美国文化','theme/americana'],kickstarter:['Kickstarter','Kickstarter','theme/kickstarter'],
  amerindian:['Amerindian','美洲原住民','theme/amerindian'],casino:['Casino','赌场','theme/casino'],
  education:['Education','教育','theme/education'],bicycle:['Bicycle','Bicycle','brand/bicycle'],
  aristocrat:['Aristocrat','Aristocrat','brand/aristocrat'],gemaco:['Gemaco','Gemaco','brand/gemaco'],
  ethnic:['Ethnic & Indigenous','民族与原住民','theme/ethnic'],religion:['Religion','宗教','theme/religion'],
  health:['Health','健康','theme/health'],suits:['Suits','花色','suit/suits'],
  arabic:['Arabic','阿拉伯语','theme/arabic'],orientalism:['Orientalism','东方主义','theme/orientalism'],
  celtic:['Celtic','凯尔特','theme/celtic'],brittany:['Brittany','布列塔尼','theme/brittany'],
  galicia:['Galicia','加利西亚','theme/galicia'],folklore:['Folklore','民俗','theme/folklore'],
  advertising:['Advertising','广告','theme/advertising'],distillery:['Distillery','蒸馏厂','theme/distillery'],
  whisky:['Whisky','威士忌','theme/whisky'],
  costume:['Fashion & Costume','时装与服饰','theme/costume'],nationalism:['Nationalism','民族主义','theme/nationalism'],
  souvenir:['Souvenir','纪念品','theme/souvenir'],maori:['Maori','毛利','theme/maori'],
  cossack:['Cossack','哥萨克','theme/cossack'],aviation:['Aviation','航空','theme/aviation'],
  architecture:['Architecture','建筑','theme/architecture'],design:['Art & Design','艺术与设计','theme/design'],
  games:['Card Games','纸牌游戏','game/games'],quartet:['Quartet','四联牌','game/quartet'],historic:['Historic','历史','theme/historic'],
  gaucho:['Gaucho','高乔人','theme/gaucho']
};
const authorityTags=new Map([
  ['Stefans Bercs','designer/stefans-bercs'],['Ernst Platesa Lithography','manufacturer/ernst-platesa-lithography'],
  ['Latvijas Vertspapiru Spiestuve','manufacturer/latvijas-vertspapiru-spiestuve'],
  ['Obchodní Tiskárny','manufacturer/obchodni-tiskarny'],['IBUSZ','manufacturer/ibusz'],
  ['SPCC','manufacturer/spcc'],['laTabula OÜ','manufacturer/latabula'],['U. P. Ivanov','designer/u.-p.-ivanov'],
  ['Hermann Bauch Jr','designer/hermann-bauch-jr'],['Gemaco','brand/gemaco'],
  ['United States Playing Card Co.','manufacturer/united-states-playing-card-co'],
  ['Douglas Yellow Bird','designer/douglas-yellow-bird'],['John Beheler','designer/john-beheler'],
  ['American Creative Endeavors','manufacturer/american-creative-endeavors'],
  ['Fireside Game Co.','manufacturer/fireside-game-co'],['Gugong World','manufacturer/gugong-world'],
  ['Fournier','manufacturer/heraclio-fournier'],
  ['Gerard Huijg','designer/gerard-huijg'],['Ferd Piatnik & Söhne','manufacturer/ferd-piatnik-and-sons'],
  ['Michèle Feltrin','designer/michele-feltrin'],['Héron','manufacturer/heron'],
  ['Vladislav Erko','designer/vladislav-erko'],['GMgroup','manufacturer/gmgroup'],
  ['KZWP-Trefl','manufacturer/kzwp-trefl'],['Vagrius','manufacturer/vagrius'],
  ['O. Panchenko','designer/o.-panchenko'],['Colour Printing Plant','manufacturer/the-colour-printing-plant'],
  ['Russian Playing Card Society','designer/russian-playing-cards-society'],['Nage Cards','manufacturer/nage-cards'],
  ['Franciszek Bunsch','designer/franciszek-bunsch'],['Krystyna Gruchalska-Bunsch','designer/krystyna-gruchalska-bunsch'],
  ['Krakowskie Zakłady Wyrobów Papierowych (KZWP)','manufacturer/kzwp-trefl'],
  ['Dondorf','manufacturer/dondorf'],['Castell Bros','manufacturer/castell-brothers-ltd'],['Pepys Games','brand/pepys'],
  ['Spindulys','manufacturer/spindulys-printing-house'],
  ['Piatnik & Söhne AG','manufacturer/ferd-piatnik-and-sons'],['Piatnik','manufacturer/ferd-piatnik-and-sons'],
  ['Sherson Publishing House Pte Ltd','manufacturer/sherson-publishing-house'],['Tul Co Ltd','manufacturer/tul-co-ltd'],
  ['AWC','manufacturer/awc'],['Cartamundi','manufacturer/cartamundi'],['Mesmaekers','manufacturer/mesmaekers-freres'],
  ['Imprenta Comercial Imprent S.A.','manufacturer/imprenta-comercial-imprent-s.a'],
  ['Nintendo Playing Cards Co Ltd','manufacturer/nintendo-playing-cards-co'],
  ['Matéja（Marie-Therese Jallon）','designer/mateja'],['X. Cobas','designer/x-cobas']
]);
export function wopcAuthority(name){
  const path=authorityTags.get(name);
  return path?site+'explore/'+path+'/':'';
}

export function facet(key){
  const [name,label,path]=facets[key];
  const role=path.startsWith('brand/')?'品牌':key==='kickstarter'?'众筹':undefined;
  return {name,label,role,href:site+'explore/'+path+'/'};
}

export const wopcCards=[
  {id:'mongol',featured:['0-2','0-11','0-6'],title:'Mongol Playing Cards',locations:mongolia,continent:'area-142',topics:['ethnic'],year:'1973 年',
    publisher:'Piatnik & Söhne AG',publisherRole:'制作',publisherPlaces:vienna,source:'mongolia/mongol',
    excerptBy:'Rex Pitts',excerpt:'Each ethnic group living in Mongolia has its own deel design distinguished by cut, colour, and trimming.',
    context:['蒙古袍与腰带','蒙古袍（deel）用整片衣料裁成，领高、身宽，前襟相叠，再用腰带束起。比较四组人物的衣襟、衣缘和配色，可以看到同一袍式的变化。Rex Pitts 还提到游牧生活、佛教，以及西藏、中国和苏联时期的文化影响。'],
    groups:['♠','♦','♣','♥'].map((s,i)=>row('',mongol.slice(4*i,4*i+4),ranks(s,'JQKA'))).concat(
      row('',mongol.slice(16,18),['Joker（白衣）','Joker（红衣）'])),
    plates:[box(scan(0,1200,2211,[897,1768,285,440])),back(scan(0,1200,2211,[602,1774,275,420]))]},
  {id:'mongolian-playing-cards',title:'Mongolian Playing Cards',locations:mongolia,continent:'area-142',topics:['ethnic'],
    source:'mongolia/mongolian-playing-cards',pack:'52 张正牌、2 张 Joker',keywords:'Mongolian Cards 法式花色 BANK',
    excerptBy:'Simon Wintle',excerpt:'‘Mongolian Cards’ with French style suit symbols, possibly manufactured in mainland China.',
    context:['盒装实物','绿色纸盒上绘有一只鹰。盒角与蓝色几何纹牌背上都有黄色标记。Simon Wintle 推测这副法式花色牌可能在中国大陆制造，未确认印厂。合照中部分牌互相遮挡。只露出牌角的梅花 Q 和黑桃 3 可在附图中查看。'],
    groups:[group('',[
      [photo([467,94,307,576],'M0 60 L220 0 L222 501 Q222 528 252 527 L306 527 L127 576 Q108 575 105 558 Z'),'♠K（局部）'],
      [photo([766,87,293,541],'M0 32 Q0 0 29 0 L256 0 L280 512 L293 538 L30 541 Q8 541 7 510 Z'),'♥Q（局部）'],
      [photo([83,676,301,546],'M0 30 Q0 0 25 0 H301 L293 30 L300 546 H28 Q0 546 0 518 Z'),'♠A（局部）'],
      [photo([376,676,259,553],'M0 29 Q0 0 30 0 L259 22 Q226 29 229 69 L256 549 L32 553 Q6 551 6 528 Z'),'Joker（黑，局部）'],
      [photo([604,684,284,562],'M1 50 Q2 15 34 12 L284 0 L203 498 Q203 518 239 524 L279 547 L56 562 Q28 562 27 531 Z'),'Joker（红，局部）'],
      [photo([807,665,210,570],'M81 18 Q85 0 111 0 L210 24 L191 44 L202 570 L24 541 Q0 538 0 513 Z'),'♣3（局部）'],
      [photo([1029,680,405,563],'M0 37 Q0 9 29 9 L353 0 Q380 1 382 30 L404 511 Q405 542 376 544 L45 563 Q17 563 17 534 Z'),'♥3']])],
    featured:['0-1','0-4','0-2'],
    plates:[box(photo([46,26,444,597],'M3 23 L398 0 L417 27 L444 578 L14 597 L0 50 Z')),
      back(photo([1021,69,444,558],'M0 43 Q0 13 32 12 L351 0 Q381 0 408 51 L444 497 Q444 536 394 545 L67 558 Q27 558 26 522 Z')),
      plate('overview','牌盒、牌背与牌面合照',scan(0,1500,1284,[0,0,1500,1284]))]},
  {id:'nomadic-life',title:'Traditional Nomadic Life of Mongolia',locations:mongolia,continent:'area-142',topics:['ethnic'],
    source:'mongolia/traditional-nomadic-life-of-mongolia',pack:'52 张正牌、2 张 Joker',keywords:'游牧生活 蒙古包 放牧',
    excerptBy:'Peter Burnett',excerpt:'A 54-card pack of gently-coloured miniature paintings each illustrating aspects of Mongolian nomadic life.',
    context:['草原上的日常','横幅小画把牧群、劳作、歌舞和游戏放进草原景色中。人物牌和两张骑射的 Joker 换作竖幅。盒上题作 Mongolian Cards，未记出版者和年代。'],
    // Sheets 0 and 5 show the same two cards.
    groups:[
      group('牧群与骑手',[[scenes[0][0],'♥2  马群'],[scenes[2][0],'♣3  骑牛'],[scenes[4][1],'♠2  骆驼'],[scenes[7][0],'♣9  夜牧'],[scenes[7][1],'♥6  放牧'],[scenes[8][1],'♣K  骑手']]),
      group('毡房与劳作',[[scenes[0][1],'♠8  毡房外'],[scenes[3][0],'♥9  毡房旁'],[scenes[3][1],'♠7  暮色'],[scenes[6][1],'♥10  围栏'],[scenes[8][0],'♦9  田间劳作']]),
      group('歌舞、游戏与射艺',[[scenes[1][0],'♠A  射箭'],[scenes[1][1],'♠J  马背竞技'],[scenes[2][1],'♠5  游戏'],[scenes[4][0],'♠4  牵手舞'],[scenes[6][0],'♦5  乐舞']]),
      row('竖幅',[portraits[0],portraits[1],portraits[4],portraits[2],portraits[5]],['♣5  毡房内','♥K','♥Q','Joker（黑）','Joker（红）'])],
    featured:['9-5','9-1','9-6','9-2'],plates:[back(portraits[3])]},
  {id:'mask-dancing',featured:['6-9','6-2','1-2'],title:'Mongolian Mask Dancing',locations:mongolia,continent:'area-142',topics:['ethnic','religion'],
    source:'mongolia/mongolian-religious-mask-dancing',year:'约 2010 年',keywords:'Mongolian Religious Mask Dancing 佛教 查玛 面具舞',
    publisher:'Sherson Publishing House Pte Ltd',publisherPlaces:['world-702'],
    makers:[['印制',['world-496','city-mn-ulaanbaatar'],'Tul Co Ltd']],
    excerptBy:'Rex Pitts',excerpt:'The art of Mongolian Mask Dancing is called "Tsam" and is one of the significant religious rituals reflecting buddhist teaching.',
    context:['查玛舞（Tsam）','舞者戴上面具、穿上戏服，在佛教仪式中扮演护法、鬼神、动物或历史人物。牌下缘印着角色名。黑桃 3 和方块 3 都印着 SHANAG，舞者的姿态却不同。盒面另绘执剑的 BEGZE。'],
    groups:[
      ...['♠','♦','♣','♥'].map((s,i)=>{
        const names=['MAHAKALA|DARMA PALA|SHANAG|SITHI PATHI|ZAMANDI|AZAR – BLACK','VAJRAPANI|WHITE ELDER|SHANAG|BOY|SHRI DEVI|AZAR – BROWN','DAMDIN CHOIJOO|YAMANTAKA|SAWA|DETEG JAD|EREVGII LKHAM|BUUWEI','KUBERA|TSAMBA|GARUDI|BOY – LAMA|WHITE TARA|GESER'][i].split('|');
        return row(['黑桃','方块','梅花','红心'][i],[...masks.slice(3*i,3*i+3),...maskCourts[[0,1,3,2][i]]],ranks(s,'A23JQK').map((rank,j)=>rank+'  '+names[j]));
      }),
      row('Joker',maskCourts[4].slice(0,2),['KHASH KHAGAN','BLUE ELDER'])],
    plates:[box(scan(0,918,1190,[43,37,840,1119])),back(maskCourts[4][2])]},
  {id:'african-renaissance',featured:['2-6','3-3','3-7'],title:'African Renaissance Deck',locations:['world-710'],continent:'area-002',topics:['ethnic','health','suits'],
    source:'south-africa/african-renaissance-deck',year:'2000 年',publisher:'AWC',publisherPlaces:['world-710'],
    excerptBy:'Peter Burnett',excerpt:'For every pack sold the sum of 50c was donated to the charity.',
    context:['四种花色与 Nkosi’s Haven','这副牌每售出一盒，便有 50 南非分捐给约翰内斯堡的 Nkosi’s Haven，为受 HIV／艾滋病影响的母亲和孩子提供住所与照护。机构以儿童权益倡导者 Nkosi Johnson 命名。茅屋、盾牌、球体和别针上的非洲旗分别代替黑桃、方块、梅花和红心。两张说明牌介绍四个族群，第三张附卡印着 Nkosi 的照片和致谢。茅屋组在说明牌上印作 Xhosa，图录正文作 Khosa。'],
    groups:['茅屋','盾牌','球体','别针与非洲旗'].map((name,i)=>row(name+'　'+['科萨人 Xhosa','斯威士人 Swazi','恩德贝莱人 Ndebele','祖鲁人 Zulu'][i],
      [...africa.slice(4*i,4*i+4),pips[[1,2,3,0][i]]],['A','K','Q','J',['9','7','6','5'][i]].map(r=>name+' '+r))),
    plates:[box(scan(0,771,1068,[0,0,771,1068])),back(scan(4,1200,834,[4,424,291,405])),
      plate('zulu-ndebele','祖鲁人与恩德贝莱人',scan(1,2000,940,[6,6,652,925])),
      plate('swazi-xhosa','斯威士人与科萨人',scan(1,2000,940,[672,13,654,916])),
      plate('nkosi','Nkosi’s Haven 致谢卡',scan(1,2000,940,[1340,18,652,913]))]},
  {id:'arab-2141',featured:['1-2','2-7','1-5'],title:'Arab No. 2141',locations:[],topics:['arabic','ethnic','orientalism'],
    subjectPlaces:['world-012','area-142','world-818','world-504','world-788','world-792'],
    source:'austria/piatnik/arab-no-2141',year:'1976 年',publisher:'Piatnik',publisherRole:'制作',publisherPlaces:vienna,number:'2141',
    excerptBy:'Lev Golinkin',excerpt:'The rank names are written in Arabic as well as English.',
    context:['套名与四组人物','Lev Golinkin 指出，盒上用模仿阿拉伯书法的拉丁字母写着 Arab，四组人物中却只有贝都因一组是阿拉伯人。图阿雷格人属于北非阿马齐格人（柏柏尔人）的一支。黑桃人物印作 OLD TURK。将这些人群并置在同一套名下，反映出设计者的东方主义视角。红心 A 上的厂名也采用仿书法字体，牌背则仿地毯纹样。'],
    groups:['黑桃　土耳其人 Old Turk','红心　贝都因人 Bedouin','梅花　图阿雷格人 Toureg','方块　柏柏尔人 Berber'].map((label,i)=>
      row(label,[...arab.slice(i*4,i*4+4),...(i?[]:[arabExtras[0]])],ranks('♠♥♣♦'[i],i?'JQKA':'JQKA3'))).concat(row('Joker',[arabExtras[1]],['Joker'])),
    plates:[box(scan(0,686,531,[0,0,686,531])),back(arabExtras[2])]},
  {id:'bretagne',featured:['2-5','2-10','2-7','2-6'],title:'Bretagne',locations:['world-250','fr-bretagne'],topics:['brittany','celtic','ethnic'],
    source:'france/bretagne',year:'1960 年（图录标签）',designer:'Matéja（Marie-Therese Jallon）',
    publisher:'Cartamundi',publisherRole:'制作',publisherPlaces:['world-056','city-be-turnhout'],
    makers:[['早期版发行',['world-056','city-be-turnhout'],'Mesmaekers']],
    excerptBy:'Rex Pitts',excerpt:'The courts wear idealised traditional costumes from different parts of Brittany to convey their cultural identity.',
    context:['城徽、头饰与海上职业','随牌法文说明把 A 对应到城市纹章，R 和 D 对应到各地服饰与女帽，V 则以海军、盐工和渔民为原型。原图叠放的三排人物牌仅露出上半部分。Joker 上的 Korrigan 是布列塔尼传说中会施魔法的小精灵，牌背饰凯尔特纹样。布列塔尼语与康沃尔语、威尔士语同属布立吞语支。图录以 1960 年标记此设计，所示版本由 Cartamundi 制作，早期版由比利时 Mesmaekers 发行。'],
    // The source shows overlapping courts. Only the visible part is reproduced.
    groups:[row('V　职业',breton.slice(0,4),['♣V  少年渔工','♥V  海军水手','♠V  渔船船长','♦V  盐工（Batz）']),
      row('D　服饰与头饰',breton.slice(4,8),['♣D  Bigoudène（Pont-l’Abbé）','♥D  Pont-Aven','♠D  Locmaria','♦D  Le Fouesnant']),
      row('R　地方服饰',breton.slice(8,12),['♣R  Pont-l’Abbé','♥R  Pont-Aven','♠R  Quimper','♦R  Bannalec']),
      row('A　城徽',breton.slice(12),['♣A  Brest','♥A  Saint-Malo','♠A  Saint-Brieuc','♦A  Nantes']),
      row('民间传说',[korrigan],['Joker  Korrigan'])],
    plates:[back(celtic),plate('guide','花色、地名与职业对照（法文）',scan(1,697,1064,[21,22,660,1020])),
      plate('overview','人物牌与城徽叠放原图',scan(2,1200,1341,[0,0,1200,1341]))]},
  {id:'baralla-galega',featured:['2-12','2-6','2-10','2-8'],title:'Baralla Galega',locations:['world-724','es-ga'],topics:['ethnic','folklore','galicia'],
    source:'spain/baralla-galega',year:'1983 年',designer:'X. Cobas',publisher:'Imprenta Comercial Imprent S.A.',
    publisherPlaces:['world-724','es-ga','city-es-coruna'],pack:'40 张',
    excerptBy:'Simon Wintle',excerpt:'The scallop shell, or concha de vieira in the Galician language, became associated with the pilgrimage to Santiago.',
    context:['加利西亚的四种花色','西班牙西北部的加利西亚有自己的语言。X. Cobas 把圣地亚哥朝圣者的扇贝、当地的篮子、圣雅各十字和手杖画成四种花色。每组的 10 是身穿地方服饰的女子，11 用马首代替骑士，12 是坐在金色椅子上的长者。手杖 1 下方有设计者签名，背面印着乳业合作社的 LEYMA 广告。'],
    groups:['扇贝','篮子','圣雅各十字','手杖'].map((name,i)=>{
      const extra=[[18,19],[17],[],[]][i];
      return row(name,[...galicia.slice(i*4,i*4+4),...extra.map(k=>galicia[k])],['1','10','11','12','2','4'].map(r=>name+' '+r));
    }),
    plates:[back(scan(2,1200,2145,[4,1719,296,422])),plate('detail','扇贝 10  局部',scan(0,300,268,[0,0,300,268])),
      plate('signature','X. Cobas 签名',scan(1,160,68,[0,0,160,68]))]},
  {id:'black-white-whisky',featured:['0-2','0-7','0-12','0-15'],title:'Black & White Whisky by Nintendo',locations:[],subject:'威士忌广告',topics:['advertising','distillery','ethnic','whisky'],
    source:'japan/nintendo-black-and-white-whisky',year:'1960 年代',publisher:'Nintendo Playing Cards Co Ltd',publisherRole:'制作',
    publisherPlaces:['world-392','city-jp-kyoto'],makers:[['委托方',[],'Dodwell & Co.']],keywords:'任天堂 黑白 苏格兰威士忌',
    excerptBy:'Rex Pitts',excerpt:'The Dodwell & Co flag appears on the Joker.',
    context:['商旗与黑白双犬','这套日本广告牌由任天堂为英商 Dodwell & Co. 制作。Joker 上画着委托方的商旗，广告图上的黑色苏格兰梗和白色西高地白梗则是威士忌品牌的标志，由 James Buchanan 在 1890 年代构思。黑桃 A 下方印着「任天堂」。'],
    groups:[row('',whisky.slice(0,4),ranks('♠','AJQK')),row('',whisky.slice(5,8),ranks('♦','JQK')),
      row('',whisky.slice(8,12),['Joker  Dodwell 商旗',...ranks('♣','JQK')]),row('',whisky.slice(12),ranks('♥','6JQK'))],
    plates:[plate('advert','Black & White 双犬广告图',whisky[4])]}
].map(({groups,source,topics,...set})=>{
  const slots=new Map();
  const scansByFace=groups.flatMap(({label,pairs})=>pairs.map(([pic,title])=>{
    const slot=pic.slot??(slots.get(pic.sheet)||0)+1;
    slots.set(pic.sheet,slot);
    return {...pic,slot,title,group:label,depicted:set.subjectPlaces?[]:set.locations};
  }));
  return {...set,source:site+source,credit:'The World of Playing Cards',category:'playing',topics:topics.map(facet),scansByFace};
});
