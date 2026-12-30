import plates from './fourdculture-lithuania-figures.json' with {type:'json'};
import {lithuaniaProfiles} from '../public/library/lithuania-profiles.js';

const namesReference = {
  author:'Etninės kultūros globos taryba',title:'Etnografiniai regionai. Bendra informacija',language:'lt',
  accessed:'2026-12-04',passage:'Lietuvoje yra penki etnografiniai regionai',
  url:'https://ekgt.lt/etnografiniai-regionai/bendra-informacija/'
};
const geographyReference = {
  author:'Viešoji įstaiga Keliauk Lietuvoje',authorLanguage:'lt',site:'Lithuania Travel',title:'Regions',language:'en',
  accessed:'2026-12-04',passage:'Traditionally, Lithuania has been divided',
  url:'https://lithuania.travel/en/where-to-visit/regions'
};
const regions = [
  ['AUKSTAITIJA','奥克施泰蒂亚（Aukštaitija）','立陶宛东北部传统民族志区域。十九世纪至二十世纪初当地服饰体系涵盖亚麻长袖衬衫、多幅拼接格纹裙、收腰背心、白亚麻围裙、drobulė 与格纹毛披巾、缠头巾、陪嫁头饰与编织鞋履。'],
  ['ZEMAITIJA','萨莫吉希亚（Žemaitija）','立陶宛西部及西北部的传统民族志区域（英文资料亦作 Samogitia），保有独特地方方言与色彩浓烈的条纹、格纹毛织裙及肩披织物传统。'],
  ['SUVALKIJA','苏瓦尔基亚（Suvalkija／Sūduva）','立陶宛西南部及南部传统民族志区域，立陶宛民族文化保护委员会同时以 Sūduva 著录，以多色缎带刺绣、百合纹围裙与盛装头饰闻名。'],
  ['DZUKIJA','祖基亚（Dzūkija／Dainava）','立陶宛东南部多森林湿地地带的民族志区域，立陶宛民族文化保护委员会并列 Dainava 之名，常见细格纹背心与多层短围裙。'],
  ['MINOR','小立陶宛（Mažoji Lietuva）','立陶宛沿海及西部历史民族志区域（英文亦称 Lithuania Minor），服饰常见黑红素雅绒绣围兜、细褶深色裙与绣花腰带荷包。']
];
const garments = [
  ['SHIRT','亚麻衬衫','服装','Shirts in Aukštaitija','领口、袖口与开襟外露于外衣之外，常见红色织纹装饰；形制分前后整幅连裁、肩部加贴布及带肩育克裁剪三种基本样式。',[1]],
  ['SKIRT','格纹裙与裙料','服装','Skirts in Aukštaitija','裙身由多幅格纹布拼接、腰间打细褶而成，常见四综与八综等不同织法；部分标本于裙脚缝缀黑色天鹅绒饰条护边。',[2,3,4]],
  ['VEST','收腰背心','服装','Vests in Aukštaitija','背心依领口深浅与下摆贴腰褶片分化出多种裁剪，面料兼用农家自织羊毛或毛棉混纺织物，以及外购丝绸、天鹅绒与提花锦缎。',[5]],
  ['APRON','白色围裙','服装','Aprons in Aukštaitija','白色亚麻长围裙多于下缘织入红色 žičkai 经纬色线，并按工艺结合提花织纹、流苏边饰与镂空嵌条。',[6]],
  ['DROBULE','亚麻披巾（drobulė）','服装','Shoulders’ coatings in Aukštaitija','夏季礼常穿用的白色亚麻肩披，多由两幅亚麻布中缝拼接，中间嵌钩织或刺绣接条，错开中线对折披搭以显露中央花边。',[7]],
  ['WOOL-SHAWL','格纹毛披巾','服装','Shoulders’ coatings in Aukštaitija','冬季御寒所披羊毛或毛亚麻混纺方格大披巾，主体以粗细相间的彩线及窄条边带勾勒格纹层次。',[8]],
  ['TROUSERS','夏季长裤','服装','Trousers in Aukštaitija','男女盛夏日常与节庆多穿素白麻布长裤，腰部结构或用穿带抽绳束紧，或另行接缝独立腰头并设前门襟。',[9]],
  ['TRINYCIAI','厚亚麻外衣（trinyčiai）','服装','Upper clothes in Aukštaitija','以斜纹厚实亚麻布制成的直身外衣，本色或漂白为主，前襟双排扣对齐合拢，衣长视场合及膝盖或小腿中段。',[10]],
  ['SERMEGA','羊毛外衣（sermėga）','服装','Upper clothes in Aukštaitija','以致密缩绒的厚实羊毛毡布（milas）裁剪而成，套穿于亚麻衬衫之外；领口、袖口与门襟多嵌彩色滚边织带。',[11]],
  ['KALPOKAS','伴娘头饰（kalpokas）','头饰','Headdresses in Aukštaitija','婚礼伴娘佩戴的高耸圆柱或冠形硬质头饰（kalpokai），以硬纸板为胎骨外裹彩带，顶端缀饰纸花或绢花；标本群居中高冠式样标为 kalpokas。',[12]],
  ['ANTKAKTIS','额饰（antkaktis）','头饰','Headdresses in Aukštaitija','节庆佩戴时配合头巾围束前额的装饰额带，主体以丝带、花边并缀串珠或金属亮片构成。',[13]],
  ['WIMPLE','已婚妇女缠头巾（palmetis）','头饰','Headdresses in Aukštaitija','已婚妇女盘绕覆盖发髻与肩颈的传统白色缠头巾，部分村镇延用至二十世纪中叶；日常款多取平纹白麻，节庆款则加入挑织几何花纹。',[14]],
  ['FELT-HAT','男式毡帽','头饰','Headdresses in Aukštaitija','奥克施泰蒂亚男子传统羊毛毡帽兼有平檐高冠与带硬帽舌的半球形两类款式，帽身常围系编织饰带并插戴野花与禽羽。',[15]],
  ['SASH','编结腰带与挑织腰带','饰品','Sashes in Aukštaitija','传统腰带依制作技法分为徒手编结（pinikė）与综框挑织（rinktinė）两类，几何菱纹与植物条纹常见，多系于外衣或衬裙腰间。',[16]],
  ['VYZOS','树皮编鞋（vyžos）','鞋履','Shoes in Aukštaitija','以椴树或柳树内皮斜编而成的无跟低帮草鞋，配麻布裹腿绕系，十九世纪在当地农业劳作与特定节庆场合普遍穿着。',[17]],
  ['NAGINES','皮鞋（naginės）','鞋履','Shoes in Aukštaitija','整张鞣制牛猪皮革褶边收口缝制的软底系带皮鞋，日常劳作与节日均可穿着；冬季冰雪期亦常将它或树皮鞋直接套于毡靴之外护鞋防潮。',[18]],
  ['MEDPADZIAI','木底皮面鞋（medpadžiai）','鞋履','Shoes in Aukštaitija','整块雕凿成型的木底钉合黑色皮革鞋面的硬底套鞋，鞋口加横带、后跟敞口便于随穿随脱，适于湿滑泥泞地面劳作。',[]]
];

const regionKey = 'LT-AUKSTAITIJA';
const plateKey = number => 'LT-FIG-' + String(number).padStart(2,'0');
// Keep the contemporary KEM credit from 2023; the museum records its 2025 name change here.
const museumReferences = {
  KEM:{author:'Kupiškio muziejus',title:'Apie mus',section:'Muziejaus istorija',language:'lt',
    quote:'pakeitė muziejaus pavadinimą iš „Kupiškio etnografijos muziejus“ į „Kupiškio muziejus“',
    url:'https://kupiskiomuziejus.lt/apie-mus/',passage:'2025 m. birželio 26 d. Kupiškio rajono taryba',accessed:'2026-12-04'},
  BKM:{author:'Biržų krašto muziejus „Sėla“',title:'Struktūra ir kontaktai',language:'lt',
    url:'https://www.birzumuziejus.lt/kontaktai/',passage:'Biržų krašto muziejus „Sėla“',accessed:'2026-12-04'}
};
export const lithuaniaEntries = [
  ...regions.map(([slug,title,previousText]) => ({
    key:'LT-'+slug, country:'lithuania', title, previousText, text:lithuaniaProfiles[slug].intro, category:'地区', section:'General Info',
    citations:[namesReference,geographyReference],
    illustrations:slug==='AUKSTAITIJA'?plates.map(plate=>plateKey(plate.number)):[]
  })),
  ...garments.map(([slug,title,category,section,text,numbers]) => ({
    key:'LT-'+slug, country:'lithuania', title, category, section, text,
    related:[regionKey,...numbers.map(plateKey)],
    illustrations:slug==='MEDPADZIAI'?['WW-LIMIS-ZM-E-1819']:numbers.map(plateKey),
    ...(slug==='TROUSERS'?{citations:[{author:'Oxford University Press',title:'trousers, noun',
      site:'Oxford Advanced Learner’s Dictionary',language:'en',accessed:'2026-12-04',
      url:'https://www.oxfordlearnersdictionaries.com/us/definition/english/trousers',passage:'North American English usually pants'}]}:{})
  })),
  ...plates.map(plate => ({
    key:plateKey(plate.number), country:'lithuania', category:'图像',
    title:plate.title, previousTitles:plate.previousTitles, section:garments.find(garment=>garment[5].includes(plate.number))[3],
    figure:'图 '+plate.number, text:plate.caption, previousTexts:plate.previousCaptions,
    citations:Object.entries(museumReferences).filter(([code])=>plate.caption.includes(code)).map(([,reference])=>reference),
    images:[{path:plate.path, title:plate.title, label:plate.caption, passage:plate.passage, originalUrl:plate.originalUrl, width:plate.width, height:plate.height}]
  }))
];
