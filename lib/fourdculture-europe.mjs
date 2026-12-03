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
    "text": "两块围裙分别系在腰前、腰后，后裙可打褶。Beli Mel 村位于保加利亚西北部 Chiprovtsi 一带，图中是双围裙穿法的一个当地实例。",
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
    "text": "长衬衫外系一幅围裙，是这一类女装的基本穿法。4DCulture 选用南部城镇 Zlatograd 的服饰作例。",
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
    "text": "sukman 的领口较低，常见无袖款，也有带袖款。扬博尔地区两个村庄的实例可以对照领口和裙身装饰。",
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
    "text": "saya 套在长衬衫外，前襟敞开，袖长随款式而变。图例出自今日北马其顿 Debar 附近的 Galichnik 村。",
    "figure": "图 5"
  },
  {
    "key": "BG-BELODRESHNA",
    "country": "bulgaria",
    "title": "浅色毛织男装 Belodreshna",
    "category": "服装",
    "section": "Bulgarian Men’s Folk Costumes",
    "text": "这一类男装用厚实的白色毛织物制裤子和外衣。长而窄的裤型称 benevretsi，较短、裤管较宽的称 dimii。",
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
    "text": "外衣和裤子采用深色羊毛织物，宽裤称 poturi。图例来自 Stara Zagora 地区。",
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
    "text": "腰间的金属扣件有圆形和长方形等形状。原文提到的装饰包括植物、禽鸟、几何图形和嵌入的贝母片。",
    "figure": "图 10"
  },
  {
    "key": "BG-TRONSKA",
    "country": "bulgaria",
    "title": "Tronska（Elhovska）女装",
    "category": "服装",
    "section": "Tronska (Elhovska) women’s national costume",
    "text": "保加利亚东南部的 sukman 地方款式。梯形轮廓的裙装与短衬衫、腰带、围裙搭配；另一名称 Elhovska 与当地城镇 Elhovo 有关。",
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
    "text": "文章按村庄展示扬博尔的女装。Golyamo Krushevo、Kamenets 和 Malomir 都有具名实例，领口合图还收录了 Melnitsa。",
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
    "text": "德国篇把服饰考察范围收窄到东部卢萨蒂亚的索布人聚居地。当地服饰差异既与村落有关，也与穿着者的宗教生活有关。",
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
    "text": "部分礼服专在教堂内穿用，因受到爱惜而保存了较早的剪裁。文章举出双排扣与高领的上衣，以及扣列和领口后来发生的变化。",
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
    "text": "日常可见宽黑头带缠在头部。文章另以合图展示头巾、帽子以及服丧时佩戴的帽子，并给出图像的文献出处。",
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
    "text": "慕尼黑及周边的男装实例把皮裤和长袜、皮鞋、衬衫、背心、外套搭配在一起。原文提醒，这些部件在其他地方也有不同的剪裁与配色。",
    "figure": "图 3"
  },
  {
    "key": "GR-FUSTANELA",
    "country": "greece",
    "title": "白色褶裙 Fustanela",
    "category": "服装",
    "section": "General Info",
    "text": "白色褶裙是这套男装的主要部件，穿着实例涉及希腊山地以及总统卫队 Evzones。原文还列出衬衫 poukamiso、腰带 zonari 和鞋 tsarouhia。",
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
    "text": "这类岛屿男装以宽松的深色裤子 vraka 为主要部件，搭配白衬衫、腰带和带流苏的红帽。配图的地点为 Spetses 岛。",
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
    "text": "希腊篇按外衣是否带袖介绍两类女装，Sigouni 属于无袖外衣。图例来自 Epirus。",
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
    "text": "文章用 Kavadi 或 Foustani 称呼这一类带袖外衣，图 4 选用 Kalymnos 岛的实例。",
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
    "text": "王后 Amalia 设计的女装包括长裙、刺绣衬衣、丝绒短上衣和红帽。馆藏服饰、人物画与国庆游行照片分别记录了衣物本身、绘画中的穿着及后来的仪式使用。",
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
    "text": "在上米尼奥地区，文章选用 Viana do Castelo 的女性服饰作为地方实例，图注同时标明地域和城市名称。",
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
    "text": "斗篷衣身封闭，仅为头部留出开口。作者把硬挺的几何剪裁和兜帽轮廓与当地教堂建筑相比较。",
    "figure": "图 13"
  },
  {
    "key": "PT-VIANA",
    "country": "portugal",
    "title": "Viana do Castelo 长裙",
    "category": "服装",
    "section": "Peculiarities of folk clothes cut",
    "text": "宽大的裙身一直垂到脚踝，配贴身上装；文章还描述了与裙面纹样呼应的披巾。",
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
    "text": "文章介绍了北部服饰与金饰的搭配，心形图案可见于耳饰和项链。两幅配图分别展示心形挂坠和称作“王后”的耳饰。",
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
