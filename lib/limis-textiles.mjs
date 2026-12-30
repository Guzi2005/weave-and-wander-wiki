import {addSamCostume} from './sam-costume.mjs';
import {readFileSync} from 'node:fs';
import {geography} from '../public/library/geography.js';
import {lemOrigin} from '../public/library/lem-origins.js';

const accessed='2026-12-31',folder='/assets/research/limis/';
const catalogue=key=>JSON.parse(readFileSync(new URL('../public'+folder+key+'.json',import.meta.url),'utf8'));
const definitions=[
  ['lem-ad-937','菱纹格子床罩','创作 1900 年，制作栏记 20 世纪初至 30 年代','亚麻短纤维','纺纱、染色、斜纹织造、手缝','183 × 148 cm','E. Vaškelienė',
    'bedspread flax-tow spinning dyeing twill diamond-grid hand-sewn',[
    ['说明及尺寸栏（1979 年测量）','两幅布沿长边缝合。细菱纹地上，浅褐和深灰宽条约宽 7 厘米，黄、浅绿、白三色窄条成组排列，各宽约 1.5 厘米。两端折两道后缝牢。']]],
  ['lem-ad-933','亚麻短纤维拼幅床罩','20 世纪初至 30 年代','亚麻短纤维','纺纱、染色、织造、手缝','210 × 160 cm','E. Vaškelienė',
    'bedspread flax-tow spinning dyeing hand-sewn',[
    ['制作过程与尺寸栏（1979 年测量）','用纺车把亚麻纤维纺成线，染色后整经、上机，穿筘、穿综。织好后把布幅缝合，两端翻折缝牢。']]],
  ['lem-ad-4768','立领节庆女衬衫','1885 年','亚麻布、棉布','机缝、织造','长 98 cm，宽 66 cm，袖长 52 cm','Monika Tylaitė',
    'shirt linen-cloth cotton-cloth machine-sewn womenswear festive stand-collar',[
    ['馆藏说明与制作栏','这件节庆衬衫由提供者 Birutė Kasperavičienė 的祖母 Monika Tylaitė 织造、缝制。肩片和袖端用薄棉布，长袖织有红蓝缎纹装饰。胸前开衩较深，腋下嵌入矩形布片以留出活动余量。']]],
  ['lem-ad-938','黑褐宽格拼幅床罩','创作 1928 年，制作栏另记 1900 年','亚麻短纤维','纺纱、染色、斜纹织造、手缝','175 × 136 cm','M. Utorka',
    'bedspread flax-tow spinning dyeing twill diamond-grid hand-sewn',[
    ['馆藏说明与尺寸栏（1978 年测量）','两幅厚布沿长边拼合。菱纹地上浅褐和黑色宽条各宽 12 厘米，白、浅粉、深粉、绿、黄窄条合成一组，宽度也是 12 厘米。两端双折缝合。']]],
  ['lem-ad-940','家织格纹裙料','20 世纪初','亚麻短纤维纱','家庭织造、双综织造','153 × 72 cm','',
    'skirt-cloth flax-tow checks home-weaving',[
    ['馆藏说明','这块格纹布用双综织成，预备用来做裙子。']]],
  ['lem-ad-3042','立领牧童衬衫','1914 年','亚麻布','机缝','长 75 cm，宽 56 cm，袖长 45 cm','A. Kondratavičiūtė',
    'shirt linen-cloth machine-sewn stand-collar',[
    ['馆藏说明','A. Kondratavičiūtė 缝制的长袖衬衫带后肩片和袖口，腋下嵌矩形布片。胸前的深开衩缝有门襟，用两颗纽扣扣合。']]],
  ['lem-ad-356','酒红地彩条床罩','20 世纪 20 年代','亚麻纤维','纺纱、染色、平纹织造、手缝','177 × 135 cm','Ona Gaidienė',
    'bedspread flax-fibre spinning dyeing plain-weave horizontal-stripes hand-sewn',[
    ['说明及尺寸栏（1977 年测量）','经线深灰。酒红底色上，白、黄、橙、绿、蓝、红褐、粉红、深紫和浅绿的纬线组成宽窄不同、成组重复的横条。两侧留有纬线头，两端翻折缝合。'],
    ['制作过程与地点栏','亚麻纤维用纺车纺成线，染色后将经线卷上织机，稀穿筘，再穿综，按平纹织造并用力打纬。创作地记为 Kmelninkai 村，制作地记为 Dieveniškės。']]],

  ['lndm-la-3079','“kryžinė”菱纹编带','1914 年','自纺羊毛线','编结','201 × 7 cm','Antanina Vaitiekūnienė',
    'braided-band wool-yarn braiding diamond-grid fringe',[
    ['说明第 1 段，Dalia Bernotaitė-Beliauskienė 撰','这条带子称作“kryžinė”，用绿、蓝、红、橙四色线编出菱形纹。两端的流苏称作“spurgeliai”。']]],
  ['lndm-la-2325','“eglinė”羊毛编带','19 世纪末至 20 世纪初','自纺羊毛线','编结','255 × 4.5 cm','Karolina Meiliūnienė',
    'braided-band wool-yarn braiding fringe',[
    ['说明第 1 段，Dalia Bernotaitė-Beliauskienė 撰','这条“eglinė”编带用紫、黄、绿三色自纺羊毛线编成。带子两端的流苏也用这三种颜色，当地方言称为“spurgais”。'],
    ['创作地点与发现记录','创作地为 Skverbai 村。1970 年，Aldona Stravinskienė 在库皮什基斯区的 Puponys 村发现了这条带子。']]],
  ['lndm-la-1748','六十七条织带拼成的毯子','19 世纪','棉线、亚麻线、羊毛线、skaistgijos','挑织、缝合','177 × 198 cm','织工不详',
    'strip-rug wool-yarn linen-yarn cotton-yarn skaistgijos pickup-weaving warp-fringe',[
    ['说明首段，Dalia Bernotaitė-Beliauskienė 撰','这件称为“divonas”的毯子由 67 条颜色和纹样各异的挑织带缝合而成。上、下边各缝一条窄带，底边保留经线作穗。'],
    ['说明中的旧藏与征集记录','毯子原属 Ona Damijonaitienė 的一位祖母辈亲属。她住在 Griškabūdis 一带，卒于 19 世纪末。馆方于 1968 年在沙基艾区 Katiliai 村购藏此毯。']]],
  ['lem-ad-2688','家织床罩布','1923 年','麻短纤维（pakulos）','纺纱、染色、家庭织造','340 × 75 cm（馆录整件尺寸）','制作者不详',
    'bedspread-cloth spinning dyeing home-weaving',[
    ['制作过程','用纺车纺亚麻，给纱线染色后整经。把经线卷到织机上，穿筘、穿综，再织成布。'],
    ['附注与尺寸栏','20 世纪 20 至 30 年代，这件织物用于 Veršiai 村一座占地 20 公顷的农场。馆方在 1984 年量取的尺寸标为整件床罩的长和宽。']]],
  ['lem-ad-1398','奥克施泰蒂亚深绿天鹅绒女马甲','19 世纪末','天鹅绒','缝制、金线饰带镶边','42 × 29 cm','',
    'vest velvet ribbons womenswear',[
    ['馆藏说明','馆方将这件立陶宛传统服装中的马甲归入奥克施泰蒂亚地区。马甲用深绿色天鹅绒缝成，边缘饰以金线织成的窄带。']]],
  ['lem-ad-1232','节庆男马甲','19 世纪末','棉布','机缝','52 × 45 cm','Sakalauskas',
    'vest cotton-cloth machine-sewn menswear festive',[
    ['馆藏说明与制作栏','这件节庆马甲由维尔卡维什基斯区 Lankeliškiai 村的裁缝 Sakalauskas 用买来的布料缝制。穿用者 Jonas Žiurys 住在同区的 Vaičlaukis 村。'],
    ['说明第 3 句，编目校注','原文将穿用者的出生年记作“19883 m.”，年份有误，实际生年待考。']]],
  ['lem-ad-2137','红绿宽条纹拼幅床罩（复制件）','20 世纪最初十年','棉经、亚麻线、羊毛纬线','染色、家庭织造、手缝','187 × 137 cm','Agota Pilypaitė',
    'bedspread wool-yarn linen-yarn cotton-yarn plain-weave home-weaving horizontal-stripes hand-sewn dyeing',[
    ['说明首段与原件属性','馆方将这件床罩登记为复制件。两幅织物沿长边拼接，棉经为黑色，另用褐色亚麻线和绿、深红、紫、白四色羊毛纬线。黑色平纹地上有等宽的深红和绿色横带，间以紫、白两色的窄条纹。'],
    ['创作地点、制作地点及说明末句','馆方说明记载，Agota Pilypaitė 于 20 世纪最初十年在陶拉格区 Kalpokai 村织造床罩。创作地点栏也记作 Kalpokai，制作地点栏另列克雷廷加区 Laukžemė 村。']]]
];
export const textileEntries=definitions.map(([key,title,date,material,technique,dimensions,maker,terms,passages])=>{
  const id='WW-LIMIS-'+key.toUpperCase(),origin=lemOrigin(id)??{place:'未载',role:'制作地',locations:[],tagIds:['world-440']},v=catalogue(key),files=v.digitalObjectDataList;
  const [type,...features]=terms.split(' '),garment=['vest','shirt'].includes(type);
  const site_id=v.museum.id===805180?'lndm':'lem-lithuania';
  const license=files[0].licence.abbreviation==='PD'?'公有领域':files[0].licence.abbreviation+' 4.0';
  const media=files.map((file,i)=>{
    const image=file.media.highestQualityImage,[width,height]=image.resolution.split('x').map(Number);
    const label=files.length===1?'全貌':garment?['正面','背面'][i]:['馆图一','馆图二'][i];
    return {role:'source',title:label,label:[v.inventoryNo,label,v.museum.title,license].join(' · '),
      width,height,path:folder+'limis-'+file.id+'.jpg',originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
  });
  const places=[{label:'立陶宛',href:'#/region/world-440'} ];
  if(origin.href)places.push({label:origin.place,href:origin.href});
  for(const location of origin.locations.slice(1)){
    const {href}=geography('WW-LT-COUNTY-'+location.county);
    if(href!==origin.href)places.push({href,label:location.place});
  }
  if(origin.ethnic)places.push({label:origin.ethnic.place,href:origin.ethnic.href});
  return {id,title,category:garment?'服装':'布艺',record_type:'object',collection_id:'limis',revision:1,status:'已整理',
    names:[{lang:'lt',text:v.title}],date_text:date,place:origin.place,media,
    tagIds:[...origin.tagIds,...(garment?['object-type-1-1']:[]),'object-type-'+type,...features.map(k=>'feature-'+k)],
    observations:passages.map(([,text])=>text),
    museumObject:{original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),maker,material,technique,dimensions,
      placeRole:origin.role,limis:v,metadataPath:folder+key+'.json',passageRefs:passages.map(([section])=>section)},
    source:{site_id,website_id:'limis',author:v.museum.title,title:v.title,site:'LIMIS',language:'lt',documentType:'DB/OL',
      section:v.inventoryNo,regionLabel:'立陶宛',regionHref:places[0].href,country:'立陶宛',place:origin.place,places,
      date:v.inventoryInfo.publicationDateTime?.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),accessed,license,
      url:'https://www.limis.lt/valuables/e/'+v.museum.id+'/'+v.id+'?digitalObjectId='+files[0].id},
    citations:[{author:'Creative Commons',title:license,url:files[0].licence.link,accessed}]};
});
export function addLimisTextiles(db){
  addSamCostume(db);
  for(const entry of [...textileEntries,...publications]){
    if(!db.records.some(r=>r.id===entry.id||r.source?.url===entry.source.url||
      (entry.museumObject&&r.museumObject?.accession===entry.museumObject.accession)))db.records.push(structuredClone(entry));
  }
}


const issue=catalogue('kmm-ltmm-rp-2467'),scan=issue.digitalObjectDataList[0];
const periodical='https://www.limis.lt/valuables/e/48941776/804852283';
const show='https://www.limis.lt/v-exhibition/exhibitions/linear/805191/230000007260632';
const book={record_type:'object',collection_id:'costume_books',category:'其他',status:'已整理',revision:1,place:'立陶宛'};
const region={country:'立陶宛',regionLabel:'立陶宛',regionHref:'#/region/world-440',website_id:'limis',accessed};
export const publications=[{
  ...book,periodical:{key:'baltica',name:'Baltica’93',label:'KMM LTMM RP 2467',inventory:'KMM LTMM RP 2467',registration:'KMM LTMM P 3235',subject:'民间音乐'},id:'WW-BIB-BALTICA-93',title:'Baltica’93',bookTitles:{foreign:'Baltica’93'},
  source:{...region,title:issue.title,site_id:'kmm-lt-city',site:issue.museum.title,section:issue.inventoryNo,
    documentType:'J',url:periodical,license:'CC BY-NC 4.0',modified:issue.inventoryInfo.updateDateTime.slice(0,10)},
  catalogUrl:periodical,coverSource:periodical,coverNote:issue.museum.title+' · '+issue.inventoryNo+' · CC BY-NC 4.0',
  notes:'',
  media:[{path:folder+'limis-'+scan.id+'.jpg',role:'source',label:'封面',originalUrl:'https://www.limis.lt/api/media/image/804852283/'+scan.media.highestQualityImage.id+'/false'}],
  citations:[{author:issue.museum.title,title:issue.title,section:issue.inventoryNo,url:periodical,accessed},
    {title:'CC BY-NC 4.0',url:scan.licence.link,accessed}]
},{
  ...book,periodical:{key:'etnografija',name:'Etnografija',label:'第 18–19 期',issn:'1648-4835',exhibition:'limis-pinikai'},id:'WW-BIB-ETNOGRAFIJA-18-19',title:'民族志年鉴 2008—2009（第 18–19 期）',
  bookTitles:{foreign:'Etnografija 18–19. Metraštis 2008–2009',chinese:'民族志年鉴 2008—2009（第 18–19 期）',language:'lt'},
  source:{...region,site_id:'national-museum-of-lithuania',title:'Etnografija 18–19, Metraštis 2008–2009',language:'lt',
    author:'Živilė Paipulaitė；Marytė Slušinskaitė',year:'2018',documentType:'J',url:show,section:'展览末尾书目'},
  notes:['编者：Živilė Paipulaitė；Marytė Slušinskaitė','出版地：Vilnius','出版社：Lietuvos nacionalinis muziejus',
    '出版年：2018','ISSN：1648-4835','页数：232','语言：立陶宛语，英文摘要'].join('\n'),
  catalogUrl:show,coverSource:show,coverNote:'Lietuvos nacionalinis muziejus · CC BY 4.0',
  media:[{path:folder+'etnografija-18-19.jpg',role:'source',label:'封面'}],
  citations:[{author:'Živilė Paipulaitė',title:'Pynių pinklės',section:'末尾书目及书影',url:show,accessed},
    {title:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/',accessed}]
}];
