// EKGT topic URLs and paragraph numbers refer to the Lithuanian text, excluding photo credits.
const topics={
  name:['regiono-vardas','Regiono vardas'],
  centres:['regiono-centrai','Regiono centrai'],
  centre:['regiono-centras','Regiono centras'],
  arms:['herbas-ir-veliava','Herbas ir vėliava'],
  land:['krastovaizdis','Kraštovaizdis'],
  houses:['tradicine-architektura','Tradicinė architektūra'],
  dialect:['patarmes','Patarmės'],
  song:['tradicine-muzika','Tradicinė muzika'],
  dress:['tautinis-kostiumas','Tautinis kostiumas'],
  food:['kulinarinis-paveldas','Kulinarinis paveldas'],
  customs:['kitos-savitos-tradicijos','Kitos savitos tradicijos']
};
const sections=[
  ['description','地区概况',['name','centres','centre','land','houses']],
  ['dress','传统服饰',['dress']],
  ['customs','方言与生活习俗',['dialect','song','customs','food']],
  ['arms','地区徽章',['arms']]
];

export const lithuaniaProfiles={
  AUKSTAITIJA:{
    name:'奥克施泰蒂亚',native:'Aukštaitija',slug:'aukstaitija',
    intro:'奥克施泰蒂亚是立陶宛东北部的高地，湖泊密布，有“立陶宛湖区”之称。当地至今还保留着古老的酿酒传统。',
    rows:[
      ['name','1–3','《普鲁士编年史》在记述约 1294 年的战事时提到了奥克施泰蒂亚，但这部书到 1326 年才写成。1323-10-03，格迪米纳斯与大公会议订立的和平通商条约已经把奥克施泰蒂亚与萨莫吉希亚并列。维陶塔斯在 1420 年的一封信里解释了两地名称的关系，前者地势比后者高。'],
      ['centres','1','乌田纳和帕涅韦日斯长期都有地区中心之称。乌田纳自 14 世纪起便是地方行政中心。帕涅韦日斯见于文献要晚近两个半世纪，后来成为立陶宛北部的商贸、文化与教育中心。2003 年出版的立陶宛民族志区域地图将它标为本区首府。'],
      ['land','1','东部的湖群从扎拉赛经伊格纳利纳、莫莱泰一直延伸到杜宾盖。湖泊之间隆起的奥克施泰蒂亚高地是冰川留下的地貌，丘陵上还分布着古堡丘和圣山。'],
      ['houses','1','早期居民沿河聚居，沼泽与其他水域中也发现过桩上聚落的遗迹。16 世纪开始推行土地丈量改革，居民被迁往按统一规划沿街排列、耕地划成长条的村庄。'],
      ['dress','1','女装中大片的白亚麻布和已婚妇女缠裹的长头巾（nuometai）格外醒目。直到 20 世纪中叶，一些地方仍保留这种裹头习惯。东部的亚麻衣物直到 20 世纪初还常用红线（žičkai）织入几何纹。背心多用购来的织锦、丝绸或天鹅绒裁制，较少用家织布。'],
      ['dress','1','姑娘戴小冠或饰带，带端在脑后交叉，宽幅花纹丝带从背后垂下。库皮什基斯一带的伴娘戴一种称为 kalpokai 的小冠。当地妇女喜戴银珠项链，腰带有编结和挑织两类。'],
      ['dress','2','男子节日穿白亚麻衬衫，外面罩一件羊毛外衣（sermėga），衬衫几乎全被遮住。长裤多用深色家织毛料或半毛料。东部的 magierka 帽檐紧贴帽身，西部则流行高帽顶、宽平檐。彩色领巾、帽羽、系靴筒的织带和束外衣的腰带给整套深色衣服添了亮色。'],
      ['dialect','1','按方言分区，本区绝大部分地方使用东奥克施泰蒂亚次方言。'],
      ['song','1','东北部直到 20 世纪初仍流传多声部歌唱 sutartinės。有些曲子边唱边舞，有些伴随游戏。当地人也用号角、长号、排管、笛子和拨弦乐器 kanklės 演奏复调音乐。'],
      ['customs','1','在伊格纳利纳区的梅罗尼斯村，圣灵降临节还有一项水上放牧习俗。村民给牛戴上花环，赶它们游到湖中的小岛吃草。'],
      ['food','1','当地的 paliepsniai 煎饼架在火边的余烬上，上下两面同时受热。另一种发酵煎饼从前一晚就要开始调面糊。'],
      ['arms','1–2','罗兰达斯·里姆库纳斯（Rolandas Rimkūnas）设计的大徽稿于 2006-07-05 经立陶宛纹章委员会审议。银盾上是举剑的红色披甲骑士，两侧的银色天使立在绶带上。绶带上的拉丁文意为“视祖国为整个世界”。民族文化保护委员会注明，尚未另行设计小徽，大徽标准图也尚未获总统令批准。']
    ]
  },
  ZEMAITIJA:{
    name:'萨莫吉希亚',native:'Žemaitija',slug:'zemaitija',
    intro:'萨莫吉希亚（Samogitia）位于立陶宛西部。当地的方言与其他地区差别很大，一些语言学家将它视作一门独立的语言。',
    rows:[
      ['name','1','《伊帕季编年史》记述 1219 年立陶宛与加利奇、沃里尼亚诸公缔结和约时，提到两位萨莫吉希亚公爵。直到 20 世纪初，地方上仍多用 Žemaičiai 称呼这片土地。维陶塔斯以地势低于奥克施泰蒂亚解释其名，也有语言学家把地名追溯到 žemė（土地）一词。'],
      ['centres','1','今天的地区中心是特尔希艾。历史上，梅迪宁凯（今瓦尔尼艾）、克拉日艾和拉塞尼艾也曾是当地的中心。'],
      ['houses','1','丘陵地带保留了占地宽广的旧式农庄。各幢房屋散布在院内，大住宅盖着厚重的茅草屋顶，轮廓像一座草垛。当地称为 numai 的老式房屋还带有敞开的前廊和明火塘。'],
      ['dress','1–2','19 世纪的记述常提到萨莫吉希亚妇女成套的披巾和珠链。到 19 世纪中叶仍有人披长方形的 gūnios，以半毛料织成彩色横条。后来流行方形羊毛披巾，颜色依然浓艳。'],
      ['dress','2','夏天，北部妇女常把红格亚麻巾或棉巾沿对角线折起披在身上，南部则把两端织有红纹的白麻披巾沿长边对折。系红格头巾时，额上打结的两个巾角像一对“小犄角”。白棉头巾上，两个相对的巾角分别绣着不同的镂空纹样。'],
      ['dress','3','男子的毛呢外衣有深绿、深蓝、深褐色，后来也穿黑色。长礼服逐渐取代旧式外衣时，男装里又添了鲜艳的背心。宽檐深色毡帽上常插孔雀羽，腰间束皮带。领巾可以是家织红格布，也有买来的花卉纹或东方纹样领巾。'],
      ['dialect','1','北部和南部的萨莫吉希亚次方言各有俗称，分别为 dounininkai 和 dūnininkai。'],
      ['song','1','割草歌有一段辨识度很高的副歌。歌者把“Valioj”几个音节按自由的节奏拖长，歌声能传到田野的另一头。'],
      ['customs','1','封斋前的狂欢节（Užgavėnės），人们戴上熊、狼、鹤或山羊面具走访邻居，观察天气预测收成。入夜后，大家烧掉象征冬日种种艰辛的草偶 Morė。'],
      ['food','1','早饭通常从一碗粥开始。在斯库奥达斯一带，过去问人吃过早饭没有，常会直接问“喝过粥了吗？”'],
      ['arms','1–2','阿尔吉斯·克利舍维丘斯（Algis Kliševičius）的设计分小、中、大三种。小徽红盾上是一头颈带银链、后足直立的黑熊。中徽在盾上加公爵冠，大徽再添倚锚的女神与武士扶盾。小徽和中徽的设计于 1994 年通过纹章委员会审议，大徽于 1999 年通过。委员会资料仍将它们列作设计稿。']
    ]
  },
  SUVALKIJA:{
    name:'苏瓦尔基亚',native:'Suvalkija (Sūduva)',slug:'suvalkija-suduva',
    intro:'苏瓦尔基亚位于立陶宛南部，英语资料中也称 Sudovia。当地饮食中有许多以马铃薯为主料的菜肴。',
    rows:[
      ['name','1','苏瓦尔基亚有两个沿用至今的名字。Sūduva 追溯到古代苏杜瓦人，Suvalkija 则从 1867 年这片土地划入苏瓦乌基省后开始使用。当地人对该用哪个名字一直有不同意见，立陶宛的民族文化保护法因而并列两名。按地理位置，这里也叫 Užnemunė，即涅曼河彼岸。'],
      ['centre','1','马里扬泊列是本区的文化和经济中心。城内发现了距今近四千年的聚落遗迹，城郊的库梅利奥尼斯古堡丘上曾建有基梅纳瓦地区的中心城堡。'],
      ['land','1','西南边缘的维什蒂蒂斯湖四周丘陵高耸。从附近的高地望去，平原向维尔卡维什基斯方向铺开。'],
      ['houses','1–2','16 世纪丈量土地时形成了沿街聚居的村庄。1795 年这一带划归普鲁士，此地的农奴制比立陶宛其他许多地方更早废除，居民陆续迁到自家的独立农庄。红砖墙、陶瓦屋顶和规整的院落布局都受邻近小立陶宛影响。'],
      ['dress','1','19 世纪，卡普赛人（kapsai）与扎纳维凯人（zanavykai）的节日女装都以挑花围裙引人注目。织工用多色纱线织出变形的百合、豌豆花和其他花卉。一个人可以备有十几条这样的围裙。'],
      ['dress','2','两地背心的长度很容易分辨。扎纳维凯妇女偏爱短款，卡普赛妇女偏爱长款。前者的姑娘戴 karolinės，后者戴 galionai。已婚妇女抱着婴儿出门时，常披极薄的白亚麻披巾，布面织满细密复杂的纹样。女衬衫还用白线绣出镂空花纹。'],
      ['dress','3','男子夏季穿白色或彩色的亚麻长外衣（trinyčiai），剪裁讲究。毛呢外衣多为浅色，腰间用挑织花带或皮带束起。'],
      ['dialect','1','卡普赛人和扎纳维凯人说的地方话都归入西奥克施泰蒂亚方言的考纳斯支。'],
      ['song','1','牧歌里有一类称为 oliavimai 的歌，和牧童庆祝圣灵降临节的习俗密切相关。节日清晨睡过头的牧童，会被同伴唱歌打趣，叫作 spirgutis。'],
      ['customs','1','织布也是筹备婚事的一部分。当地姑娘亲手织好陪嫁用的布匹装进嫁妆箱，委员会的记述特别提到箱中织物数量之多、纹样之繁。'],
      ['food','1','面包象征家境殷实，家里人总希望桌上有面包。当地厨房也用黑麦粉做其他食物。'],
      ['arms','1–2','小徽在银盾上画一头红色原牛，眼睛和牙齿为银色。大徽用结着橡子的银色栎枝环抱盾牌，枝下系有绶带。两款徽章均由 Rolandas Rimkūnas 设计，于 2021-06-21 经总统令 1K-655 批准。']
    ]
  },
  DZUKIJA:{
    name:'祖基亚',native:'Dzūkija (Dainava)',slug:'dzukija-dainava',
    intro:'祖基亚位于立陶宛东南部，森林和湿地广布。当地人至今还进林采集食物，沿用传统方法烹制。',
    rows:[
      ['name','1','祖基亚（Dzūkija）一名到 19 世纪才开始使用，来自当地人把某些 t、d 音读成 c、dz 的方音特点。另一个名字 Dainava 与铁器时代晚期居住在涅曼河右岸和梅尔基斯河流域的戴纳瓦人有关。1253 年明道加斯国王的赠地文书中已见这一地名。'],
      ['centres','1','今天人们常称阿利图斯为祖基亚首府。梅尔基内也曾长期承担这一带的行政、经济和文化职能。'],
      ['land','1','冰川在这一带留下沙地和丘陵间的湖群。从拉兹迪亚伊、韦谢亚伊一带，经杜夏湖、梅泰利艾湖和道盖湖区，湖泊一路延伸到特拉凯。梅尔基斯河以南的沙质平原上生长着大片森林。'],
      ['houses','1','平原沙土贫瘠，林区农户的收成有限，用来存放谷物、圈养家畜的房子也小。在偏远的林间和沼泽边缘，新迁来的居民择地势方便处建宅。'],
      ['dress','1','19 世纪的祖基亚妇女常给格纹裙配一条有花色的围裙。有的在深浅格纹或条纹的下缘挑织花纹，有的横织一道道彩色的 dimučiai 纹带，还有的在满幅方格里散布小星。到 19 世纪末、20 世纪初，又流行在深色底布下缘绣鲜艳的花朵。'],
      ['dress','2','妇女用花边、白布或彩布缝制小帽，后来也用钩针编帽。帽外再蒙家织的白头巾、格纹巾或买来的头巾。额饰用缎带、窄织带和珠子制成，颈间常戴数排串法讲究的红珊瑚珠。'],
      ['dress','3','腰带是男女装共同的配件。委员会特别提到，祖基亚的腰带无论数量还是式样都格外丰富，整套服饰的色彩也很大程度上来自这些织带。'],
      ['dialect','1','按方言分区，祖基亚大部分地方使用南奥克施泰蒂亚次方言。'],
      ['song','2','收燕麦和拔荞麦时唱的歌音域很窄。到了割黑麦的时候，歌声却要放得响亮而悠长。'],
      ['customs','1','当地仍能见到在松树洞里养蜂的古老做法。养蜂人借助一种叫 geinys 的攀树器具，靠绳索和木钩沿树干爬到蜂巢旁。'],
      ['food','1','轻薄贫瘠的土壤使荞麦成为当地最普遍的粮食作物。祖基亚人用荞麦粉烤制一种叫 babkos 的糕饼。'],
      ['arms','1–2','Arvydas Každailis 设计的小徽稿以蓝色为盾底，银色披甲武士右手执金刃银柄的戟，左手扶盾。大徽稿两侧各有一只回头的银色猞猁。两稿于 2003-02-25 经纹章委员会审议，民族文化保护委员会注明标准图尚未获总统令批准。']
    ]
  },
  MINOR:{
    name:'小立陶宛',native:'Mažoji Lietuva',slug:'mazoji-lietuva',
    intro:'小立陶宛（Lithuania Minor）是立陶宛西部沿海的民族志区域，库尔斯沙嘴是其中一部分。当地文化深受海上生活和日耳曼文化的影响。',
    rows:[
      ['name','1','从 17 世纪起，欧洲地图已并用“小立陶宛”和“普鲁士立陶宛”两名。1919 年出现的“克莱佩达地区”原指小立陶宛北部沿涅曼河下游和波罗的海的行政区。历史上的小立陶宛范围更广。当地立陶宛人自称 lietuvininkai，也称 šišioniškiai。'],
      ['centres','1','历史上的中心是蒂尔西特（Tilžė，今属俄罗斯）。两次世界大战之间，克莱佩达作为行政中心的地位上升。今天说起立陶宛境内这个民族志区域的首府，人们多指希卢泰。'],
      ['land','1','库尔斯沙嘴一面是波罗的海的沙滩，另一面是潟湖边的老村庄，沙丘间长着松林。涅曼河三角洲每年涨水，分汊的河道、芦苇荡和鲁斯内周围的村落连成一片。'],
      ['houses','1–2','沙嘴和潟湖沿岸多渔村，三角洲则有河上捕鱼人和经营草场人家的农庄。沙地上的渔民早先用零碎原木和旧船构件盖房，后来有些人家以木雕和玻璃廊招徕度假客。'],
      ['dress','1','19 世纪上半叶，妇女穿领口密密抽褶、带刺绣的衬衫和短背心。格纹或纵条纹的抽褶裙外，系白底织红纹的亚麻围裙。腰上束宽幅挑织带，另挂一只绣花布袋（delmonas）。天冷时，深蓝面料的皮衣在肩部和袖子上镶金色饰带或毛皮。'],
      ['dress','1','姑娘把辫子盘在头上，星期日梳好的发式能保持一周。18 世纪至 19 世纪初，新娘戴黑丝绒或毡制的高筒头饰。新婚妇人的小帽把编结花边绷在特制的骨架上，外覆薄纱。'],
      ['dress','2','男子长裤、短裤都穿。18 世纪至 19 世纪上半叶，深蓝和黑色毛呢外衣的两侧常缝入打褶的裁片。除织带外，男子也系彩绣腰带或皮带。'],
      ['dress','3','到 19 世纪下半叶，女装转向深蓝、绿、棕、黑等色，女裙压出密褶，丝质披巾和围裙渐受欢迎。窄织带在深底上织出多种纹样，腰间的 delmonas 仍绣得五彩斑斓。当地还以编织花纹手套闻名。'],
      ['dialect','1','过去，西部以西萨莫吉希亚次方言为主，东部帕盖吉艾一带则通行西奥克施泰蒂亚方言的考纳斯支。库尔斯沙嘴还曾有说拉脱维亚语方言的居民。'],
      ['song','1','当地歌唱以单声部为主。19 世纪采录出版的歌曲以抒情歌居多，古老的自然调式与后来的大小调常在旋律中交织。'],
      ['food','1','港口城市克莱佩达在 17 世纪已有一种特别的咖啡喝法。先把蛋黄和糖粉打发，再与浓黑咖啡调在一起。'],
      ['arms','1–2','银盾上，红色驼鹿以前足执矛，红色盾首上有一座发光的银色灯塔。大徽两侧以当地称作 kurėnai 的船扶盾。Arvydas Každailis 设计的大小两徽于 2024-07-08 经总统令 1K-1676 批准。']
    ]
  }
};

export function profileFor(id){
  return id?.startsWith('WW-4DC-LT-')?lithuaniaProfiles[id.slice('WW-4DC-LT-'.length)]:null;
}

export function profileSections(record,renderText,escape){
  const profile=profileFor(record.id);
  if(!profile)return '';
  const url='https://ekgt.lt/etnografiniai-regionai/'+profile.slug+'/';
  // Preserve any local notes alongside the edited account.
  const additions=[record.notes,...(record.observations||[])].filter(line=>line&&line!==profile.intro);
  const paragraphHTML=(text,source)=>'<p>'+renderText(text)+'<sup data-section-cite="'+escape(JSON.stringify(source))+'" data-fragment="'+escape(text)+'"></sup></p>';
  return sections.map(([key,heading,keys])=>{
    let body='';
    if(key==='description'){
      body=paragraphHTML(profile.intro,{id:record.id+'-regions',title:'Keliauk Lietuvoje · Lithuania Travel · Regions',
        url:'https://lithuania.travel/en/where-to-visit/regions',locator:profile.native+' · 导言第 2–3 段 · 访问于 2026-12-30'});
    }
    for(const [index,[topic,paragraph,text]] of profile.rows.entries()){
      if(!keys.includes(topic))continue;
      const [page,label]=topics[topic];
      const source={id:record.id+'-ekgt-'+topic+'-'+index,
        title:'立陶宛民族文化保护委员会 · '+profile.native+' · '+label,
        url:url+page+'.html',locator:'第 '+paragraph+' 段 · 中文编译 · 访问于 2026-12-30'};
      body+=paragraphHTML(text,source);
    }
    if(key==='description'){
      body+=additions.map(line=>'<p>'+renderText(line)+'</p>').join('');
      body='<div class="lt-profile-source">据<a href="#/research/institutions/entries/ekgt">立陶宛民族文化保护委员会</a>与 Lithuania Travel 资料编译 · <a lang="lt" href="'+url+'" target="_blank" rel="noopener">'+profile.native+' ↗</a></div>'+body;
    }
    return '<section class="ap-detail-section lt-profile" data-content-origin="translation" data-origin-url="'+url+'" data-ai-section="'+record.id+':'+key+'"><h2>'+heading+'</h2>'+body+'</section>';
  }).join('');
}
