import plates from './fourdculture-europe-plates.json' with {type:'json'};
import contexts from './fourdculture-europe-context.json' with {type:'json'};
import {plateCredits} from './fourdculture-plate-credits.mjs';

const topics = [
  {
    "key": "BG-BELI-MEL",
    "country": "bulgaria",
    "title": "双围裙女装 · Beli Mel",
    "category": "服装",
    "section": "Bulgarian Women’s Folk Costumes",
    "text": "由前、后两幅独立围裙分别系束腰间的保加利亚西北部传统女装，后围裙腰际可压制细密褶裥。Beli Mel 村位于奇普罗夫齐（Chiprovtsi）山麓一带，保留这一典型双围裙搭配结构。",
    "figure": "图 1",
    "related": [
      "BG-ZLATOGRAD"
    ]
  },
  {
    "key": "BG-ZLATOGRAD",
    "country": "bulgaria",
    "title": "单围裙女装 · Zlatograd",
    "category": "服装",
    "section": "Bulgarian Women’s Folk Costumes",
    "text": "长袖亚麻长衬衫外仅在身前系一幅装饰围裙的保加利亚传统女装体系，代表地区为南部罗多彼山脉的兹拉托格勒（Zlatograd）。",
    "figure": "图 2",
    "related": [
      "BG-BELI-MEL"
    ]
  },
  {
    "key": "BG-SUKMAN",
    "country": "bulgaria",
    "title": "套穿式女装 sukman",
    "category": "服装",
    "section": "Bulgarian Women’s Folk Costumes",
    "text": "连身套穿式长罩裙 sukman 领口多开低领，常见无袖款及少数带袖变体；扬博尔（Yambol）所辖村落的标本集中展现领口镶饰与裙摆滚边的工艺差异。",
    "figure": "图 3、图 4",
    "related": [
      "BG-TRONSKA",
      "BG-YAMBOL"
    ]
  },
  {
    "key": "BG-SAYA",
    "country": "bulgaria",
    "title": "前开襟外衣 saya",
    "category": "服装",
    "section": "Bulgarian Women’s Folk Costumes",
    "text": "外披于亚麻长衬衫上的长身前开襟外衣 saya，前襟自然敞开，袖长与彩带镶边随各地支系变动；此件标本出自今北马其顿德巴尔（Debar）附近的加利奇尼克（Galichnik）村。",
    "figure": "图 5"
  },
  {
    "key": "BG-BELODRESHNA",
    "country": "bulgaria",
    "title": "浅色毛织男装 Belodreshna",
    "category": "服装",
    "section": "Bulgarian Men’s Folk Costumes",
    "text": "以厚实白色羊毛粗呢制作上衣与长裤的保加利亚传统男装体系（Belodreshna，意为“白衣装”）；裤型细分为贴腿窄长的 benevretsi 与及膝宽裆的 dimii 两种。",
    "figure": "图 6",
    "related": [
      "BG-CHERNODRESHNA"
    ]
  },
  {
    "key": "BG-CHERNODRESHNA",
    "country": "bulgaria",
    "title": "深色毛织男装 Chernodreshna",
    "category": "服装",
    "section": "Bulgarian Men’s Folk Costumes",
    "text": "外衣与宽裆长裤（poturi）皆采用深褐色或黑色厚羊毛呢料制成的保加利亚男装体系（Chernodreshna，意为“黑衣装”），在旧扎戈拉（Stara Zagora）等中南部平原尤为通行。",
    "figure": "图 7",
    "related": [
      "BG-BELODRESHNA"
    ]
  },
  {
    "key": "BG-PAFTI",
    "country": "bulgaria",
    "title": "金属腰带扣 pafti",
    "category": "饰品",
    "section": "Pafts (Pafti)",
    "text": "成对扣合于女装彩带腰带正中的铸造及锻打金属腰带扣 pafti，常见圆形、叶形与长方形制，扣面錾刻植物卷草、双鸟、几何纹并多嵌饰贝母片。",
    "figure": "图 10"
  },
  {
    "key": "BG-TRONSKA",
    "country": "bulgaria",
    "title": "Tronska（Elhovska）女装",
    "category": "服装",
    "section": "Tronska (Elhovska) women’s national costume",
    "text": "保加利亚东南部艾尔霍沃（Elhovo）周边村寨通行的 Tronska（又名 Elhovska）女式 sukman 盛装，主体为上窄下宽的梯形黑毛呢套裙，内配短衬衫、羊毛腰带、彩条围裙与银亮饰片。",
    "figure": "图 13、图 17",
    "related": [
      "BG-SUKMAN",
      "BG-YAMBOL"
    ]
  },
  {
    "key": "BG-YAMBOL",
    "country": "bulgaria",
    "title": "扬博尔地区 Yambol",
    "category": "地区",
    "section": "Tronska (Elhovska) women’s national costume",
    "text": "保加利亚东南部扬博尔（Yambol）传统服饰核心产区，囊括 Golyamo Krushevo、Kamenets、Malomir 与 Melnitsa 等村落的女装套裙及领口（Gaze）绣饰地方微差。",
    "figure": "图 19",
    "related": [
      "BG-SUKMAN",
      "BG-TRONSKA"
    ]
  },
  {
    "key": "DE-LUSATIA",
    "country": "germany",
    "title": "卢萨蒂亚 Lusatia",
    "category": "地区",
    "section": "General Info",
    "text": "德国东部上、下卢萨蒂亚（Lusatia）的西斯拉夫索布人（Sorbs）聚居区；当地传统服饰面貌同时随村落水系以及天主教、新教教区社群而明显分化。",
    "figure": "图 5",
    "related": [
      "DE-CHURCH",
      "DE-HEADWEAR"
    ]
  },
  {
    "key": "DE-CHURCH",
    "country": "germany",
    "title": "索布天主教社群的教堂礼服",
    "category": "服装",
    "section": "General Info",
    "text": "卢萨蒂亚索布天主教社群专供周日弥撒与宗教节日穿用的传统教堂礼服，保存较早的双排扣束胸与高折领、蕾丝围肩样式，以及后续在排扣数目与领缘幅宽上的局部演变。",
    "figure": "图 7、图 8",
    "related": [
      "DE-LUSATIA",
      "DE-HEADWEAR"
    ]
  },
  {
    "key": "DE-HEADWEAR",
    "country": "germany",
    "title": "索布天主教女性的头饰",
    "category": "饰品",
    "section": "General Info",
    "text": "卢萨蒂亚索布天主教女性服饰中的头饰体系：日常缠裹黑色宽布发带，礼仪与岁时场合则配戴多层次浆硬白头巾、绣花高冠与白麻素面丧服披巾。",
    "figure": "图 9、图 10",
    "related": [
      "DE-LUSATIA",
      "DE-CHURCH"
    ]
  },
  {
    "key": "DE-LEDERHOSEN",
    "country": "germany",
    "title": "慕尼黑男装与皮裤 Lederhosen",
    "category": "服装",
    "section": "General Info",
    "text": "慕尼黑及巴伐利亚周边经典男装组合，以翻折门襟鞣制皮短裤（Lederhosen）搭配齐膝羊毛长袜、厚底皮鞋、亚麻白衬衫、立领马甲及镶绿滚边毛呢短外衣。",
    "figure": "图 3"
  },
  {
    "key": "GR-FUSTANELA",
    "country": "greece",
    "title": "白色褶裙 Fustanela",
    "category": "服装",
    "section": "General Info",
    "text": "希腊山地及总统卫队（Evzones）最具标志性的男装礼服主件，以多片白棉布细褶拼接而成，全套配宽松亚麻衬衫 poukamiso、刺绣坎肩、织带腰带 zonari 及缀大毛绒球皮鞋 tsarouhia。",
    "figure": "图 1",
    "related": [
      "GR-VRAKA"
    ]
  },
  {
    "key": "GR-VRAKA",
    "country": "greece",
    "title": "岛屿宽裤男装 Vraka",
    "category": "服装",
    "section": "General Info",
    "text": "爱琴海及萨罗尼克湾岛屿通行的男式宽松褶裆深色灯笼裤（vraka），整套配白亚麻衬衫、刺绣背心、长幅红或黑腰带及长流苏红毡帽（fesi），代表样本采自斯佩察岛（Spetses）。",
    "figure": "图 2",
    "related": [
      "GR-FUSTANELA"
    ]
  },
  {
    "key": "GR-SIGOUNI",
    "country": "greece",
    "title": "无袖女式外衣 Sigouni",
    "category": "服装",
    "section": "General Info",
    "text": "希腊本土尤其是伊庇鲁斯（Epirus）山地女装所穿的厚羊毛缩绒无袖长外衣 sigouni，衣缘与袖窿周围施以浓密的红绿几何毛线刺绣与盘带装饰。",
    "figure": "图 3",
    "related": [
      "GR-KAVADI",
      "GR-AMALIA"
    ]
  },
  {
    "key": "GR-KAVADI",
    "country": "greece",
    "title": "带袖女式外衣 Kavadi",
    "category": "服装",
    "section": "General Info",
    "text": "希腊海岛及小亚细亚传统带袖长外衣 kavadi（亦称 foustani），前襟双层交叠并以密排金属扣或织带系合，卡利姆诺斯岛（Kalymnos）礼装标本通体饰重工锦缎镶边。",
    "figure": "图 4",
    "related": [
      "GR-SIGOUNI",
      "GR-AMALIA"
    ]
  },
  {
    "key": "GR-AMALIA",
    "country": "greece",
    "title": "阿玛利亚女装 Amalia",
    "category": "服装",
    "section": "Greek traditional amalia costume",
    "text": "十九世纪希腊王后阿玛利亚（Amalia）整合本土乡土风格与浪漫主义宫廷剪裁定型的国民礼服，整套含百褶丝缎长裙、阔袖蕾丝衬衣、金线绒面短夹克及金丝流苏红毡小帽。",
    "figure": "图 5、图 6、图 7",
    "related": [
      "GR-SIGOUNI",
      "GR-KAVADI"
    ]
  },
  {
    "key": "PT-ABELHEIRA",
    "country": "portugal",
    "title": "Emigdio Freitas 摄《Lavradeiras da Abelheira》",
    "previousTitle": "《Lavradeiras da Abelheira》刊载照片",
    "category": "图像",
    "section": "Meaning and use of clothing/clothes",
    "text": "图注将照片归于波尔图的 Emigdio Freitas，并注明刊载于《Ilustração Portuguesa》第 709 期。1919 年 9 月 22 日是期刊日期，原页没有给出另一个拍摄日期。",
    "figure": "无编号照片",
    "related": [
      "PT-MINHO",
      "PT-VIANA"
    ]
  },
  {
    "key": "PT-MINHO",
    "country": "portugal",
    "title": "上米尼奥 Alto Minho 与 Viana do Castelo",
    "category": "地区",
    "section": "Components of men and women folk costume",
    "text": "上米尼奥（Alto Minho）地区传统服饰中心维亚纳堡（Viana do Castelo），当地盛装以鲜红或靛蓝手工织花长裙、心形金坠链饰与刺绣亚麻头巾闻名。",
    "figure": "图 6",
    "related": [
      "PT-ABELHEIRA",
      "PT-VIANA"
    ]
  },
  {
    "key": "PT-MIRANDA",
    "country": "portugal",
    "title": "Miranda do Douro 的礼仪斗篷",
    "category": "服装",
    "section": "Peculiarities of folk clothes cut",
    "text": "葡萄牙东北高地杜罗河畔米兰达（Miranda do Douro）传统棕色厚羊毛礼仪斗篷（capa de honras），整片硬挺斗篷仅设颈口套穿并垂覆带花边的方头兜帽，结构棱角分明如石砌檐廊。",
    "figure": "图 13"
  },
  {
    "key": "PT-VIANA",
    "country": "portugal",
    "title": "Viana do Castelo 长裙",
    "category": "服装",
    "section": "Peculiarities of folk clothes cut",
    "text": "维亚纳堡（Viana do Castelo）节庆女装宽大及踝的红蓝条纹羊毛长裙，配绣花亚麻短衬衫、束胸背心以及斜搭双肩、花纹与裙面相呼应的流苏披巾。",
    "figure": "图 14",
    "related": [
      "PT-ABELHEIRA",
      "PT-MINHO"
    ]
  },
  {
    "key": "PT-JEWELLERY",
    "country": "portugal",
    "title": "葡萄牙北部的垂饰与耳饰",
    "category": "饰品",
    "section": "Accessories of folk costume",
    "text": "葡萄牙北部盛装必不可少的纯金掐丝首饰体系，包括大尺寸心形垂坠胸饰（coração de Viana）、多层金链与呈弦月形镂空的“王后耳坠”（brincos à rainha）。",
    "figure": "图 15、图 16"
  }
];

// Each indexed source file has one independent figure record. Groups retain their
// former images so saved links to a specific view of a garment continue to work.
const figures=plates.map(plate=>({
  key:plate.key, country:plate.country, title:plate.title, category:'图像',
  text:plate.media.label, section:plate.section, figure:plate.figure,
  countryMap:plate.countryMap, regions:plate.regions,
  related:[...(plate.subjects||[]),...(plate.regions||[])],
  images:[{...plate.media,title:plate.title}], citations:plateCredits(plate.key),
  previousMedia:plate.previousMedia ? {[plate.media.originalUrl]:plate.previousMedia} : {}
}));
const figureByKey=new Map(figures.map(figure=>[figure.key,figure]));

// In these two figures the article discusses a related costume, but the image
// itself shows a different costume (Kariotski) or a geographical map.
function illustrationsFor(entry){
  return plates.filter(plate=>{
    // A source can classify an object culturally across a present-day border.
    if(entry.illustrations?.includes(plate.key))return true;
    if(plate.regions?.includes(entry.key))return true;
    if(plate.key==='BG-FIG-14' && entry.key==='BG-TRONSKA')return false;
    if(plate.key==='DE-FIG-05' && entry.key==='DE-SORBIAN-DRESS')return false;
    return plate.subjects.includes(entry.key);
  }).map(plate=>plate.key);
}

export const europeEntries=[
  ...topics.map(topic=>{
    const figure=figureByKey.get(topic.key);
    // The opening Portuguese photograph already had a record and its own title.
    if(figure)return {...topic,...figure,previousText:topic.text,previousTitle:topic.previousTitle};
    const group=plates.filter(plate=>plate.formerGroup===topic.key).map(plate=>figureByKey.get(plate.key));
    const images=group.map(figure=>figure.images[0]);
    const previousMedia=Object.assign({},...group.map(figure=>figure.previousMedia));
    const entry={...topic,images,previousMedia,illustrations:illustrationsFor(topic)};
    if(topic.key==='BG-SAYA')return {...entry,countryMap:'807',regions:['BG-GALICHNIK']};
    return entry;
  }),
  ...contexts.map(context=>{
    // A place or subject links back to the first passage that documents it.
    const example=plates.find(plate=>plate.subjects?.includes(context.key)||plate.regions?.includes(context.key));
    const subjects=plates.filter(plate=>plate.regions?.includes(context.key)).flatMap(plate=>plate.subjects||[]);
    return {...context,country:example.country,section:example.section,passage:example.media.passage,
      related:[...new Set(subjects)],illustrations:illustrationsFor(context)};
  }),
  ...figures.filter(figure=>!topics.some(topic=>topic.key===figure.key))
];
