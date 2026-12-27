import {smmPhotos} from './smm-sampler-photos.mjs';
import {accessed,entry,photo,region} from './sampler-record.mjs';
import {catalogueSamplers} from './catalogue-samplers.mjs';
import {textileSamples} from './textile-samples.mjs';
import {patternModels} from './pattern-models.mjs';

const cnacsImage=file=>'https://cmsfiles.zhongkefu.com.cn/gongyimeishu/upload/gyms/weixin/'+file+'.jpg';
const figures=[
  ['GEYI','革一母花纹样','图 2 左图','贵州省台江县革一','522630','台江县',
    '谭晓宁、徐东升将革一与舟溪、剑河并举，记录了当地苗族用绣片保存纹样的做法。'],
  ['CHENGGONG','模子花纹样','图 2 右图','云南省呈贡地区','530114','呈贡区',
    '谭晓宁、徐东升记载，呈贡的“模子花”用刺绣记录纹样。文中列举了高家庄、马金铺村、小莒村和规化村，未指明图中绣片来自哪个村。']
];
function published([key,title,figure,place,code,name,description]){
  const miao=key==='GEYI';
  return entry('CNACS-'+key,title,{
    patternModel:true,figure,type:'文献图例',placeRole:'文献所记地区',...(miao?{people:'苗族'}:{})
  },{
    site:'中国工艺美术学会',author:'谭晓宁、徐东升',language:'zh',...region(code,name),
    title:'施洞苗族母花纹样的生成与转化研究（一） · '+figure,url:'https://www.cnacs.net.cn/14/202401/5644.html'
  },description,{place,...(miao?{ethnicities:['ethnic-06']}:{}),
    media:[photo('cnacs-'+key.toLowerCase()+'.png',miao?462:335,310,cnacsImage('d00687254b95f15b22796075773ac326'),figure)]
  });
}

// The caption is the title. In particular, the prose uses other spellings for
// the person in fig. 9.
const shidongFigures=[
  [1,'施洞苗族素色母花本','321bf6fd68dcb8098f14f7905951e0b7',578,335,
    '谭晓宁将这类母花本与施洞织锦围腰的主纹联系起来。绣娘依照绣片上每针所跨的经线数，在织机上挑经。'],
  [2,'施洞苗族彩色母花本','9e3bba3205de0718b7d639d39162a4c2',454,341,
    '谭晓宁记述，施洞绣娘把用于衣领、衣襟的小纹样集中绣在彩色母花本上，供日后取样。'],
  [6,'施洞母花本（狮子与人）','4683eb6e6326a875933c5e314728d1fa',801,761,
    '谭晓宁以这幅图为例，讨论人物与狮子在同一组纹样中的位置关系。'],
  [9,'施洞母花本（女英雄务么席）','27a08ba4652f591eb9b7a0b048b0fb9d',394,525,
    '题名依原文图注。作者援引当地苗歌解释人物，正文另有“务冒细”和“务冒席”的写法。']
];
function shidong([number,title,file,width,height,description]){
  const author='谭晓宁',figure='图 '+number;
  const article='纹的秩序与人的秩序——贵州施洞苗族母花本纹样造型文化研究';
  return entry('CNACS-SHIDONG-'+number,title,{
    patternModel:true,figure,type:'文献图例',people:'苗族',placeRole:'文献所记地区',sourceLabel:'查看原图'
  },{
    site:'中国工艺美术学会',author,language:'zh',...region('522630101','施洞镇'),
    title:article+' · '+figure,url:'https://www.cnacs.net.cn/14/202303/4712.html'
  },description,{
    place:'贵州省台江县施洞镇',ethnicities:['ethnic-06'],
    media:[photo('cnacs-shidong-'+number,width,height,cnacsImage(file),figure)],
    citations:[{author,accessed,title:figure+'　'+title,language:'zh',url:cnacsImage(file)}]
  });
}

const bulletin='https://www.hm.pref.hokkaido.lg.jp/wp-content/uploads/2025/01/bulletin_ACRC_vol6_06_p141_160.pdf';
const ainu=[
  ['185790','刺繍構図見本','图 2-6','津田命子的课程用这件衣背复制品讲解「一筆書きの文様」。配套解说页的馆藏号为 185792。'],
  ['185791','刺繍構図見本','图 2-5','这件教材单独复制了「一筆書きの文様」的一个构图单元，与 185790 和解说页 185792 配套使用。'],
  ['185784','刺繍技法見本',null,'津田命子捐赠的授课教材。六块附解说的技法样板合为一组，包括链式绣的示范。']
];
function hokkaido([accession,title,figure,description]){
  const author='亀丸由紀子、大坂拓';
  return entry('HM-'+accession,title,{
    accession,people:'阿伊努人',type:figure?'刺绣构图教学样本':'刺绣技法教学样本',
    repository:'北海道博物馆',placeRole:'文化地区',credit:'津田命子捐赠',sourceLabel:figure?'查看原图':'查看登记表'
  },{
    site:'北海道博物館',language:'ja',author,...region('world-392-01','北海道'),
    title:'2020年度新収蔵資料の紹介 · 第 156 页表 1',url:bulletin+'#page=16'
  },description,{
    place:'日本北海道',
    citations:figure?[{author,title:'2020年度新収蔵資料の紹介 · 第 146 页'+figure,language:'ja',accessed,url:bulletin+'#page=6'}]:[]
  });
}

const maori=[
  [1600214,'ME024281','Muka Sampler','2016 年','惠灵顿','Matthew McIntyre-Wilson',
    'muka、tānekaha、harakeke','whatu aho rua、编辫','披风织样','织者通过这件 650 × 430 毫米的织样练习馆藏披风的编织技法。馆录记载，他把本色线和用 tānekaha 染过的线合用，并示范了两种编辫收边。'],
  [65661,'ME000503','Tauira (Maori woven textile sampler)','约 1904 年','Whakarewarewa','Te Hikapuhi Wiremu Poihipi',
    'muka','手工编织','织纹样本','馆方记载，Te Hikapuhi Wiremu Poihipi 为 Augustus Hamilton 编织了两件 tauira，记录编袋 kete whakairo 的纹样。馆录列有 purapura whetū、poutama、niho taniwha 等原名。'],
  [1599602,'ME024282','Muka Sampler','2016 年','惠灵顿','Matthew McIntyre-Wilson',
    'muka、tānekaha、harakeke','whatu aho rua、编辫','披风织样','织者研究馆藏披风后，用 whatu aho rua 复练双对纬线绞编，并把这块织样留给其他织者学习。']
];
function tePapa([id,accession,title,date_text,town,maker,material,technique,type,description]){
  return entry('TEPAPA-'+id,title,{
    accession,type,people:'毛利人（Māori）',repository:'新西兰国家博物馆 Te Papa Tongarewa',
    maker,material,technique,objectId:String(id),sourceLabel:'查看馆录'
  },{
    site:'Museum of New Zealand Te Papa Tongarewa',url:'https://collections.tepapa.govt.nz/object/'+id,...region('world-554','新西兰')
  },description,{date_text,place:'新西兰 · '+town});
}

const andres='Larráinzar · San Andrés Larráinzar';
const maya=[
  ['A79:1:20','Aldama · Magdalenas','约 1920 年','棉、羊毛','织纹样片',
    '馆录称这件样片为 pattern sheet。织者取用 huipil 开领时剪下的布，记录当地称作 snake weave 的织纹。'],
  ['A79:1:47',andres,'1975 年','棉','织样袋',
    '馆方将其登记为已缝合的织样袋。馆录逐行列出纹名，其中包括 xpokok、be chon 和 puntax。'],
  ['A79:1:51',andres,'1975 年','棉、羊毛','织样片',
    '馆录把织纹记为 bolom，记载织者拉起织花用纱形成线圈。馆方的族群细分栏原拼作 Tzotal Maya。'],
  ['A79:1:52',andres,'1960 年','棉、羊毛、人造丝','织样袋',
    '馆方记载，织样取自 huipil 的中幅，后来缝成袋子。馆录从袋底往袋口依次列出 santo、be ch’ix、xanvil 和 p’ejel luch。'],
  ['A79:1:55',andres,'约 1950 年','棉','织样袋',
    '馆录称这件小织样后来缝成束口袋，并将织花所用的粗棉线与当地较新式的用线作了比较。'],
  ['A79:1:19','Aldama · Magdalenas','约 1930 年','棉、羊毛、靛蓝','试织样片',
    'Abrila 用 huipil 开领时剪下的布片试织袖纹的变化。馆录给出 k’analetik、sk’ob luch 和 be chon 三个纹名。','Abrila'],
  ['A79:1:21','Aldama · Magdalenas','约 1920 年','羊毛、棉、天然染料','织样片',
    "馆方记录的纹名包括 ch'ix、nichim、joy p'in、jochbil 和 xpokok。",'Margarita'],
  ['A79:1:2','Bochil','1976 年','棉','刺绣样本',
    '据馆录，这件绣样练习同一纹样的多种变体。该纹用于 huipil 的开合处时，称为 mak’ k’u’uil。'],
  ['A79:1:12','Chenalhó','1970 年','棉、羊毛、腈纶','织样片',
    '馆方记载这块样片取自女式 huipil，列举的纹名包括 yok’ tz’i’、ch’ix 和 be chon。'],
  ['A79:1:7',andres,'1978 年','棉、羊毛、天然染料','试织样片',
    "织者为仿制 Chamula 的一件旧 huipil 而练习。馆方记录的纹名包括 puntax、xalu' 和 chum。"],
  ['A79:1:43',andres,'1975 年','棉、腈纶','织样袋',
    "馆方将这件两侧尚未缝合的织物记为 sampler bag，列出的纹名包括 xanvil、sk'ob luch 和 xpokok。"],
  ['A79:1:44',andres,'1975 年','棉、腈纶、靛蓝','织样袋',
    "馆方记为尚未缝合的织样袋，纹名包括 ch'ix、paxak' luch 和 yok' xpokok。"],
  ['A79:1:45',andres,'约 1950 年','棉、羊毛','织样片',
    '据馆方记录，织者曾将这件织样的两侧缝起来，织布时用来收存零线。记录的纹名包括 lukol、be chon 和 nichim。'],
  ['A79:1:46',andres,'1965 年','棉','钱袋织样',
    "馆录分两面著录纹名，一面有 paxak' luch 和 nichim，另一面有 xpokok、xalu 和 puntax。"],
  ['A79:1:49',andres,'1965 年','棉、羊毛','织样片',
    '馆方记载这件织样取自 huipil 的衣袖，所列纹名有 santos 和 xanvil。'],
  ['A77:1:27','Zinacantán · Navenchauc',undefined,'棉、腈纶','编织练习袋',
    '馆方记载女孩用这件袋子练习织花、刺绣和收边。']
];
function chiapas([accession,town,date_text,material,type,description,maker]){
  const code=accession.replaceAll(':','-');
  // Only A79:1:12 explicitly names recto, verso and details in the museum filenames.
  const views=['正面','背面','正面局部','一端 · 正面','另一端 · 正面','背面局部','一端 · 背面','另一端 · 背面','布边'];
  const media=smmPhotos[accession].map(([name,w,h],i)=>photo(
    'smm-'+code.toLowerCase()+'-'+(i+1),w,h,'https://storage.googleapis.com/collections-data/images/00009/'+name,
    accession==='A79:1:12'?views[i]:'图 '+(i+1)
  ));
  const bag=accession==='A79:1:47'||accession==='A79:1:52';
  const people=accession==='A79:1:51'?'玛雅人（馆录 Tzotal Maya）':'玛雅人（Tzotzil Maya）';
  return entry('SMM-'+code,bag?'Bag, Carrying':'Needlework',{
    accession,people,type,maker,material,repository:'明尼苏达科学博物馆',
    imageCredit:'Courtesy of the Science Museum of Minnesota.'
  },{
    site:'Science Museum of Minnesota',license:'SMM Open Access',...region('world-484','墨西哥'),
    url:'https://collections.smm.org/object/'+(bag?'bag-carrying-':'needlework-')+code.toLowerCase()
  },description,{date_text,media,place:'墨西哥恰帕斯州 · '+town});
}

function lucknow(){
  const url='https://www.trc-leiden.nl/trc-needles/textile/individual-textiles-and-textile-types/samplers/';
  return entry('TRC-2018-2580','Embroidery sampler from Lucknow (India)',{
    accession:'TRC 2018.2580',type:'刺绣技法样本',repository:'莱顿纺织研究中心',
    imageCredit:'Textile Research Centre, Leiden / Modemuze'
  },{
    site:'TRC Needles',author:'Textile Research Centre, Leiden',url:url+'embroidery-sampler-from-lucknow-india',
    license:'CC0 1.0',...region('world-356','印度')
  },'莱顿纺织研究中心于 2017 年 8 月委托勒克瑙一家 zardozi 作坊制作这件样本，记录作坊使用的金属线绣、珠绣、抽剪和打结等技法。',{
    place:'印度勒克瑙',date_text:'2017 年',
    citations:[{author:'Modemuze',title:'Embroidery sampler · TRC 2018.2580（图像与许可）',accessed,
      url:'https://modemuze.nl/collecties/embroidery-sampler-2'}],
    media:[photo('trc-2018-2580',355,192,'https://modemuze.nl/sites/default/files/styles/ful/public/images/collection/6af414777b3a69.17021285.jpg?itok=By6KpGnS')]
  });
}

const morocco=[
  ['1929.841','Embroidery Sampler (Chelliga/Shelliga)','19 世纪','平均 81.9 × 79.4',860,900,
    '馆方说明，受过专业训练的年轻女性在结业时制作绣样，作为掌握技艺的证明。'],
  ['1929.842','Embroidery sampler (chelliga/shelliga)','19 世纪','104.1 × 81.3',900,715,
    '馆录列出双向平针、直针和长臂十字绣等技法，并记下 khamsa 和 resha 两个纹样名称。'],
  ['1929.831','Embroidery sampler (chelliga/shelliga)','约 18 世纪','58.4 × 59.1',900,897,
    '馆方记载，女师傅 mu’allima 在家授课，学生结业时用绣样展示学到的技法。']
];
function chelliga([accession,title,date_text,size,width,height,description]){
  const museum='The Cleveland Museum of Art';
  return entry('CMA-'+accession.replace('.','-'),title,{
    accession,type:'刺绣样本',placeRole:'著录地区',repository:'克利夫兰艺术博物馆',
    material:'棉、丝、染料',dimensions:size+' cm',imageCredit:museum
  },{
    site:museum,url:'https://www.clevelandart.org/art/'+accession,license:'CC0 1.0',...region('world-504','摩洛哥')
  },description,{
    date_text,place:accession==='1929.831'?'摩洛哥':'摩洛哥 · 萨累（Salé）',
    media:[photo('cma-'+accession.replace('.','-'),width,height,'https://openaccess-cdn.clevelandart.org/'+accession+'/'+accession+'_web.jpg')]
  });
}

function peru(){
  const site='The Metropolitan Museum of Art',base='https://images.metmuseum.org/CRDImages/ao/original/';
  const source=id=>({site,site_id:'met-museum',license:'Public Domain',...region('world-604','秘鲁'),
    url:'https://www.metmuseum.org/art/collection/search/'+id});
  const face=(side,width,height,label)=>photo('met/1979.206.889_'+side,width,height,base+'1979.206.889_'+side+'.jpg',label);
  const shared={type:'织样',placeRole:'著录地区',imageCredit:site};
  return [
    entry('MET-313093','Sampler',{
      ...shared,accession:'1979.206.889',objectId:'313093',dimensions:'72.1 × 105.7 cm',material:'棉、骆驼科动物毛纤维',
      credit:'The Michael C. Rockefeller Memorial Collection, Bequest of Nelson A. Rockefeller, 1979'
    },source(313093),'大都会艺术博物馆将此件归入织物类，文化栏标作 Nasca。',{
      culture:{text:'纳斯卡（Nasca）'},place:'秘鲁',date_text:'公元前 2 世纪',
      media:[face('front',599,464,'正面'),face('back',600,454,'背面')]
    }),
    entry('MET-308378','Unfinished Sampler Panel on Loom',{
      ...shared,accession:'63.97',objectId:'308378',dimensions:'36.83 × 13.67 cm',material:'棉、骆驼科动物毛纤维、木',credit:'Rogers Fund, 1963'
    },source(308378),'馆录题名指明这件织样尚在织机上，未完工。馆方对秘鲁中部沿海的具体归属保留问号。',{
      place:'秘鲁 · 中部沿海（存疑）',date_text:'10 至 15 世纪',
      media:[photo('met/178013',387,625,base+'178013.jpg')]
    })
  ];
}

export function addRegionalSamplerRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  const rows=[...figures.map(published),...shidongFigures.map(shidong),...patternModels(),...ainu.map(hokkaido),...maori.map(tePapa),...maya.map(chiapas),
    ...textileSamples(),lucknow(),...morocco.map(chelliga),...peru(),...catalogueSamplers()];
  for(const row of rows)if(!ids.has(row.id))db.records.push(row);
}
