import photos from './nmp-images.json' with {type:'json'};
import {nmpStamps} from '../public/library/stamps/nmp.js';
import {cloths} from '../public/experience/sansheng/masi.js';
const museum='國立臺灣史前文化博物館',base='https://collections.culture.tw/nmp_collectionsweb/';
const details={
 '20060300008':['赛德克族女子长袖短上衣','女子長袖短上衣','馆方原文节选「傳統上應為方衣，但本件已開圓領。」两长方布幅先缝后中线，再向前对折。腋下缝合，另接两片长方直袖，领口与前襟滚黑边。白布间有红、蓝、黑织线，宽红条和黑细线横穿细格。','图 1、2 为正背面，图 5、6 见翻开的衣襟及内侧，图 13–16 对照袖片，图 17–20 见织物细部。馆文还提到另有缀铜铃的短衣，本件未见。'],
 '20110800153001':['树皮腰带 · 长剪穗款','樹皮腰帶','浅米色树皮经捶展而成，带面仍可见打棒痕。边缘剪出细条，男女均可围用。图 1 是与裙并列的合照，尺寸仅指腰带。'],
 '20112300178':['头饰邮票发行说明折页','郵票發行說明小冊','说明纸折成三栏，图版分两排展示六款头饰邮票。按一件发行说明著录，保留两面馆图。'],
 '20051700036':['泰雅族女子长袖长衣','泰雅族女子長袖長衣','史前馆原文摘录「為2005年野桐工坊重製，為新製的北勢群女子結婚禮服。」',
 '衣身沿袭方衣结构，上窄下宽。肩部和接袖顺肩线裁出弧度，另做领口。领缘和对襟用黑棉布包边，缀连续白色小珠。领缘另悬黑白珠与铃铛。',
 '红与暗红为主色，间用白、黑、褐、橙和粉红。纬线另见黄、绿、紫蓝和青蓝。衣身平织间夹织菱纹，袖口用浮织挑花组成多种菱形。下摆的白色小塑料珠串末端悬纽扣。左右纹样相互对应。'],
 '20110800151001':['树皮腰带与同组树皮裙','樹皮腰帶','馆方把树皮裙与腰带合编为 20110800151，共两件。此分件号对应腰带。素白树皮经捶打成为薄而柔韧的带材，沿边裁出丝条。男女均可使用，可单独围腰，也可配草裙或树皮布裙。','图 2、8 可见裙背折裥、腰头和系带。图 3 是腰带剪穗，图 4–7 是裙身纹带。'],
 '20111800045':['双色小籽与深褐大籽项饰','種子項飾','两类植物种子串成项饰。大籽深褐，小籽每颗兼有红黑两色。大籽可见划痕、磨损和断裂。复原按完整种子表现，大小、数量和间距取图估值，未定植物种。']
};
const atayalViews={1:'正面',2:'背面',3:'正面黑底',4:'背面黑底',15:'领缘与铃串',16:'后领',18:'下摆反面',20:'领口系结',23:'袖部菱格',25:'袖端挑花',26:'领铃',38:'双孔纽扣串',39:'纽扣串背面',41:'双色线穗',42:'拼缝',43:'拼缝反面',44:'后中缝',45:'后中缝背面'};
export function addOceania(db){
 for(const [n,[gid,images]] of Object.entries(photos)){
  const id='WW-NMP-'+n;
  if(db.records.some(r=>r.id===id))continue;
  const stamp=nmpStamps.find(s=>s.accession===n),cloth=cloths.find(c=>c.id===n);
  const short=n==='20060300008',booklet=n==='20112300178',longBelt=n==='20110800153001',coat=n==='20051700036',belt=n==='20110800151001',seed=n==='20111800045';
  const [title,original,...observations]=details[n]||(stamp?['邮票 · '+stamp.title,'郵票',stamp.description]:['斐济树皮布 · '+cloth.name,'樹皮布',cloth.note]);
  const media=images.map(([file,width,height],i)=>{
   const label=(coat&&atayalViews[i+1])||(belt&&['套件正面','套件背面','腰带剪穗','裙身折裥','裙摆','裙腰下方','花纹与底边','裙腰背面'][i])||(i?'馆图 '+(i+1):'全貌');
   return {role:'source',label,title:title+' · '+label,width,height,path:'/assets/research/nmp-oceania/'+n+'-'+(i+1)+'.jpg',originalUrl:base+'Image?Size=1024&FileName='+file};
  });
  const region=stamp?.group.region||(cloth?'world-242':coat||short?'710000':booklet?'world-598':'');
  db.records.push({id,title,record_type:'object',revision:1,status:'已整理',category:stamp||booklet?'图像':seed?'饰品':'布艺',
   collection_id:short?'seediq':coat?'atayal':'nmp-oceania',ethnicities:coat||short?['ethnic-23']:[],date_text:stamp?.date||(coat?'2005':''),
   culture:{text:short?'台湾南岛民族 · 赛德克族':booklet?'巴布亚新几内亚':coat?'台湾南岛民族 · 泰雅族':cloth?'斐济':stamp?.group.country||'大洋洲南岛民族'},
   museumObject:{type:stamp?'邮票 · '+stamp.value:original,original,accession:n,material:short?'织布、黑色滚边':stamp||booklet?'纸':seed?'植物种子':coat?'织物、棉布包边、珠、铃铛、纽扣':'树皮',
     dimensions:cloth?cloth.w+' × '+cloth.h+' cm':longBelt?'腰带 276 × 23 cm':belt?'腰带 212.7 × 22.5 cm':'',heading:'馆藏说明与图像记录',imageCredit:museum},
   observations,media,citations:[{title:'藏品查询系统',author:museum,url:base+'Index',website_id:'nmp-collections'},...(belt?[{title:'樹皮裙與腰帶 · 总号 20110800151',url:'https://collections.culture.tw/Object?RNO=MjAxMTA4MDAxNTE%3D&SYSUID=16',author:museum}]:[])],
   source:{site_id:'nmp-taiwan',site:museum,author:museum,title:original+' · '+n,url:base+'Collection?GID='+gid,accessed:'2026-12-27',language:'zh-Hant',license:'图像 CC BY-NC · 描述 CC BY',
    ...(region?{regionHref:'#/region/'+region,regionLabel:cloth?'斐济':coat||short?'台湾':booklet?'巴布亚新几内亚':stamp.group.country}:{}),
    ...(short?{branchHref:'#/ethnic/ethnic-seediq',branchLabel:'赛德克族'}:coat?{branchHref:'#/ethnic/ethnic-atayal',branchLabel:'泰雅族'}:{})}
  });
 }
}
