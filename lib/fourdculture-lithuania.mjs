import plates from './fourdculture-lithuania-figures.json' with {type:'json'};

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
  ['AUKSTAITIJA','奥克施泰蒂亚（Aukštaitija）','立陶宛东北部的民族志区域。4DCulture 在这里集中介绍十九世纪至二十世纪初的穿着，从衬衫、围裙、腰带一直写到头饰与鞋履。'],
  ['ZEMAITIJA','萨莫吉希亚（Žemaitija）','4DCulture 将 Žemaitija 列为立陶宛的五个民族志区域之一。英文资料也使用 Samogitia；立陶宛旅游局在地区介绍中特别提到其地方语言。'],
  ['SUVALKIJA','苏瓦尔基亚（Suvalkija／Sūduva）','立陶宛南部的民族志区域。4DCulture 总览采用 Suvalkija，立陶宛民族文化保护委员会同时收录 Sūduva。'],
  ['DZUKIJA','祖基亚（Dzūkija／Dainava）','立陶宛东南部的民族志区域，境内多森林和湿地。4DCulture 采用 Dzūkija，立陶宛民族文化保护委员会并列 Dainava。'],
  ['MINOR','小立陶宛（Mažoji Lietuva）','立陶宛西部的民族志区域。4DCulture 总览使用英文 Lithuania Minor，立陶宛民族文化保护委员会以 Mažoji Lietuva 著录。']
];
const garments = [
  ['SHIRT','亚麻衬衫','服装','Shirts in Aukštaitija','领口、袖口和开襟露在外衣之外，常能看到红色织纹。文中分别讨论了前后连裁、肩部加布和带肩育克的衬衫。',[1]],
  ['SKIRT','格纹裙与裙料','服装','Skirts in Aukštaitija','裙身由数幅布拼接，腰部收褶。文中以格纹裙料对照不同织法，并用另一件实例说明裙脚缝黑色天鹅绒饰条的做法。',[2,3,4]],
  ['VEST','收腰背心','服装','Vests in Aukštaitija','背心有不同的领口和下摆剪裁。自织的羊毛或混纺面料与买来的丝绸、天鹅绒、锦缎都见于记述。',[5]],
  ['APRON','白色围裙','服装','Aprons in Aukštaitija','白色亚麻围裙的下缘可织入红色 žičkai 线。文中也记有织花、流苏等装饰。',[6]],
  ['DROBULE','亚麻披巾（drobulė）','服装','Shoulders’ coatings in Aukštaitija','夏日披肩可由两片白色亚麻布拼成，中间加入钩织或刺绣的接条。披巾错开中心折叠时，接条仍露在外面。',[7]],
  ['WOOL-SHAWL','格纹毛披巾','服装','Shoulders’ coatings in Aukštaitija','冷天可披羊毛或混纺方格披巾。少量彩线或窄条带勾出格子的轮廓。',[8]],
  ['TROUSERS','夏季长裤','服装','Trousers in Aukštaitija','夏季日常与节庆穿着都可见白裤。文中分别记述了用绳收腰和另缝腰头的做法。',[9]],
  ['TRINYCIAI','厚亚麻外衣（trinyčiai）','服装','Upper clothes in Aukštaitija','这种外衣以密实的厚亚麻布制作，常为白色，前襟双排扣。衣长可到膝间或小腿中部。',[10]],
  ['SERMEGA','羊毛外衣（sermėga）','服装','Upper clothes in Aukštaitija','以称为 milas 的厚毡化羊毛织物制成，穿在衬衫外。领子、袖口和开襟可见彩色饰带。',[11]],
  ['KALPOKAS','伴娘头饰（kalpokas）','头饰','Headdresses in Aukštaitija','文中用 kalpokai 称一类伴娘头饰，用纸板和彩带构成，上方饰人造花。图 12 中间的一件在图注中记作 kalpokas。',[12]],
  ['ANTKAKTIS','额饰（antkaktis）','头饰','Headdresses in Aukštaitija','节庆时与头巾一起佩戴，饰带覆在前额，可用丝带、花边与珠子装饰。',[13]],
  ['WIMPLE','已婚妇女缠头巾（palmetis）','头饰','Headdresses in Aukštaitija','文中记述这种缠头巾在当地部分地方一直使用到二十世纪中叶。日常使用的多为平纹布，节庆用品还可见织纹。',[14]],
  ['FELT-HAT','男式毡帽','头饰','Headdresses in Aukštaitija','作者列举窄檐毡帽和有帽舌的半球形毡帽，并提到用花、羽毛和饰带装饰帽身。',[15]],
  ['SASH','编结腰带与挑织腰带','饰品','Sashes in Aukštaitija','文中按制作方式比较腰带。图 16 把两条编结腰带与两条挑织腰带放在同一图内，四件各有馆藏号。',[16]],
  ['VYZOS','树皮编鞋（vyžos）','鞋履','Shoes in Aukštaitija','用树皮编成，无鞋跟。文章记载十九世纪人们在不同季节和场合穿用这种鞋。',[17]],
  ['NAGINES','皮鞋（naginės）','鞋履','Shoes in Aukštaitija','当地日常与节庆均可穿用。文中还提到冬天把它或树皮编鞋套在毡靴外，减少靴面沾湿。',[18]],
  ['MEDPADZIAI','木底皮面鞋（medpadžiai）','鞋履','Shoes in Aukštaitija','鞋底为木，鞋面用皮革。原文在皮鞋图 18 之后另行介绍这种做法，没有为它单列图号。',[]]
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
  ...regions.map(([slug,title,text]) => ({
    key:'LT-'+slug, country:'lithuania', title, text, category:'地区', section:'General Info',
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
