import {nmpPhotos} from './nmp-sampler-photos.mjs';

const museum='國立臺灣史前文化博物館';
const catalog='https://collections.culture.tw/nmp_collectionsweb/';
const accessed='2026-12-27';
const taijiang={regionHref:'#/region/522630',regionLabel:'台江县'};
const shidong='贵州省台江县施洞镇';

// Titles describe what distinguishes each sample. Inscriptions are catalogue
// transcriptions and are not evidence of authorship or a date of manufacture.
const pieces=[
  [30,'黄泡菱心彩绣样本','原坯棉布','16 × 14.5','平绣','wud gangb，76歲，黃泡',
    '上半幅一枚深蓝大菱形，周围散着小花。下半幅的红、粉、绿线排成短带。三十多种花样绣在同一方布上，针脚转向和疏密的变化在局部图里看得最清楚。'],
  [18,'套菱点红数纱绣样本','原坯棉布','37.5 × 22','平数纱绣','Ad普(50多多)的媽，80多歲，龍頸',
    '一圈圈黑线围出大菱形，紧挨菱心的小纹样里夹有红线和桃红线。左下角缺去一块，斜边贴着外圈的轮廓。'],
  [20,'人蝶与飞鸟数纱绣样本','原坯棉布','24 × 13.5','数纱绣','妹冬花，巴拉河，50多歲',
    '上宽下窄的两行花样都用深蓝线起纹，间杂红、绿两色。馆方在绣片中辨出人身配蝶翼、人首配蝶身的两种组合。'],
  [21,'平阳十九式数纱绣样本','米色底布','45 × 30','数纱绣','wud 剛岩，平陽，48歲',
    '十九种花样散排在一幅锁边的长方布上。中间的斜带和菱形连在一起，斜带中有一小块红色。两侧窄条各自成段，彼此留出空隙。'],
  [19,'斜带分三区数纱绣样本','米色原坯棉布','37 × 17.5','数纱绣','Ad普的媽，80多歲，龍頸',
    '十多种黑线花样分在两大一小三个区域。顺着斜线看，中段的花带一层压着一层，细线伸到花纹以外。布边另有一枚独立小花。'],
  [22,'杨家寨彩线菱格绣样','米色麻布','18.2 × 18','平绣、十字挑','楊家寨，Ad 少离，40多歲',
    '近方形的布上留有大片空白，十多组彩纹集中在一角。放大能看出深蓝色菱格、折线与小横带，带内穿插绿、桃红和浅蓝线。'],
  [23,'偏寨转角条花绣样','棕色麻布','13 × 10.5','平绣','偏寨，mais sob，50多歲',
    '二十多种花样多数横排，左侧一条折线纹竖着绣，和横带围成一个角。馆方区分了竖平、横平、斜平三种行针方向。'],
  [24,'偏寨桃红缝边绣样','棕色棉布','10.5 × 6','平绣','偏寨，mais sob，50多歲',
    '四边向背面折入，桃红线走平针缝成一道细框。框内排着二十多种花样，短横带之间还能找到单独绣出的小纹样。'],
  [25,'偏寨蝶纹与折线绣样','原坯棉布','14 × 8.3','平绣','偏寨，wud sob，50多歲，可能是M的',
    '左下角缺损。上部的小蝶、竖纹各自独立，下部几条转折的花带紧挨在一起，同一个折角里能看到多种颜色。'],
  [26,'偏寨多行条花绣样','麻布','16.8 × 15.2','平绣','mais sob，偏寨，50多歲',
    '方布左上角破损，布上绣了约五十种花样。长条纹与短条纹并排，空隙里插入小菱形和单独的花。'],
  [27,'偏寨三角形绣样','麻布','14.5 × 9','平绣','mais sob，偏寨，50多歲',
    '残片呈三角形，上边和右边还看得到折边的平针。宽处密排短花带，沿着渐窄的布边延伸出一条较长的折线纹。'],
  [28,'三湾对门河折布绣样','原坯棉布','24 × 16.5','平绣','wud 新，78歲，三灣對門河',
    '棉布先对折，再把上下边缝住。五十多种花样布满长方形的布面，两端的直条和中间的横纹相交，针脚也随着纹样转向。'],
  [29,'南哨彩线平绣样本','原坯棉布','14.5 × 12.5','平绣','ob ma，南哨，78歲',
    '方布上有四十多种花样。长短花带之间穿插着单个小纹样，横、竖、斜三种方向的针脚把花带分成深浅不同的小段。']
];

// The cloud catalogue describes individual pieces under the parent accession.
// Keep the stated degree of certainty for each location.
const sets=[
  [31,'三片花鸟平绣样本','原坯棉布',['16 × 10.5','14 × 8','9.5 × 8'],
    '三片布从大到小排开。第一片的边缘有平针和毛边缝，另两片把花、鸟、蝴蝶绣成条状。最小的一片四边都向内折，留着一圈细线。'],
  [32,'深蓝竖带双片绣样','暗褐色原坯棉布',['45.2 × 18.5','46 × 19'],
    '两片布的中央都用深蓝线绣出成排的竖带，长带上方有一列方格。对照分片局部，可以沿着同一条竖带看正反两面的线迹。'],
  [33,'蓝紫花鸟双片绣样','暗褐色原坯棉布',['45.8 × 18.5','46 × 18.7'],
    '两片长布的花样都集中在中央。深蓝和紫线绣成一条条窄带，馆方从中辨出蝶、花、鸟三类纹样。'],
  [34,'上缘横栏双片绣样','暗褐色原坯棉布',['39 × 21','38.2 × 21'],
    '两片布的纹样都略偏上。深蓝线在上端连成横栏，栏下垂着并排的细条，下面留出一段素地。'],
  [35,'错位花带双片绣样','暗褐色原坯棉布',['49 × 22.5','48.5 × 23.5'],
    '两片布使用相同的蝶、花、鸟纹。第一片的花带在中央偏上，第二片还向左移了一段。翻面能看见穿过暗色底布的彩线。'],
  [36,'亮布六格花卉绣样','暗褐色亮布',['37.5 × 17.2','38.5 × 17.2'],
    '上下两道锯齿纹之间，鱼纹和直线分出六格。每格一朵花，四角各有一点。下方的蝶纹带与长方格带相间，排得像流苏。'],
  [37,'亮布六格侧蝶绣样','暗褐色亮布',['42 × 19.2','42 × 18.5'],
    '上方两道蝶纹横带间分成六格，每格中央和四角各绣侧蝶。紫、红、白线点出蝶翼和触角。下方竖向的蝶纹带与方格带交替排列。']
];

const details={
  19:['中央斜带','下缘花带','独立纹组'],21:['窄条纹','中央菱形','并列纹组'],22:['彩色条花'],
  30:['上部菱形','下部花带'],31:['A 片','B 片','C 片'],
  32:['A 片','A 片局部','B 片','B 片局部'],35:['A 片','A 片局部','B 片','B 片局部']
};
function nmpRecord(n,title,material,dimensions,stitch,inscription,description,citations=[]){
  const {gid,photos}=nmpPhotos[n],accession='200708000'+n;
  const groups=['',...(details[n]||(n>=32?['A 片','B 片']:[]))];
  const acquisitionPlace=n>=36?'贵州一带（馆方推测）':n>=32?'贵州省台江县施洞一带（馆方推测）':
    n===30?'贵州省台江县施洞一带黄泡苗寨':n>=29?'贵州省台江县施洞':shidong;
  return {
    id:'WW-NMP-'+accession,title,record_type:'object',category:'布艺',collection_id:'miao-samplers',
    revision:1,status:'已整理',ethnicities:['ethnic-06'],
    museumObject:{topic:'samplers',type:'苗族刺绣样本',original:'刺繡樣本',accession,acquisitionPlace,
      material,dimensions:'约 '+dimensions+' cm',stitch,inscription,heading:'花样与针法',imageCredit:museum},
    observations:[description],citations,
    source:{site_id:'nmp-taiwan',site:museum,author:museum,language:'zh',title:'刺繡樣本 · '+accession,
      url:catalog+'Collection?GID='+gid,accessed,license:'CC BY-NC',
      ...(n<32?taijiang:{regionHref:'#/region/520000',regionLabel:'贵州省'})},
    media:photos.map(([file,width,height],index)=>{
      const label=[groups[Math.floor(index/2)],index%2?'背面':'正面'].filter(Boolean).join(' · ');
      return {role:'source',label,title:title+' · '+label,width,height,
        path:'/assets/research/samplers/nmp/'+accession+'-'+(index+1)+'.jpg',
        originalUrl:catalog+'Image?FileName='+file+'&Size=1024'};
    })
  };
}

function setRecord([n,title,material,sizes,text]){
  const citations=sizes.map((size,i)=>{
    const code='200708000'+n+'00'+(i+1);
    return {author:museum,title:'分件 '+code+'（约 '+size+' cm）',language:'zh',accessed,
      url:'https://icloud.nmp.gov.tw/Collection/CollectionContent?Type=3&a=182&id='+code+'&p=1572'};
  });
  return nmpRecord(n,title,material,sizes.join('、'),'平绣',n===31?'第一片「wud，泡，三灣，70歲」':undefined,text,citations);
}

const center='輔仁大學織品服裝學系中華服飾文化中心';
const fju=[
  ['0077780000','围腰龙纹、水车纹与鱼纹绣样','51.5 × 27',
    '绣片上有十二种花样。围腰面的大菱格里可放龙纹或水车纹，连续的鱼纹则绣成窄边，夹在围腰地的横带之间。'],
  ['0079340000','衣袖支柱花与围腰边条绣样','13.4 × 16.6',
    '三十一种花样里，窄边纹可用在围腰上，竖长的纹样可放在衣袖上端。馆方把后者比作支撑屋架的柱子。'],
  ['0062270000','三十九式连续几何纹绣样','39 × 33',
    '这块原坯棉布上收有三十九种花样，以接续排列的几何纹为主。施洞妇女学习挑花时，可以从样布上选取花样，再用在衣饰上。']
];
function fjuRecord([accession,title,size,description]){
  return {
    id:'WW-FJU-'+accession,title,record_type:'object',category:'布艺',collection_id:'miao-samplers',
    revision:1,status:'已整理',ethnicities:['ethnic-06'],place:'贵州省台江县施洞地区',
    museumObject:{topic:'samplers',type:'苗族刺绣样本',original:'刺繡花樣本',accession,
      material:'原坯棉布',dimensions:size+' cm',heading:'花样与用途'},
    observations:[description],media:[],
    source:{site_id:'fju-chinese-costume-culture-center',site:center,author:center,language:'zh',accessed,...taijiang,
      title:'刺繡花樣本 · '+accession,url:'https://ctccc.tc.fju.edu.tw/index.php?ch=view&fm=tcdm02&no='+accession}
  };
}

function teachingSample(){
  const title="Embroidered weaver's sample, Miao, China";
  return {
    id:'WW-TRC-2018-2084',title:'苗族织花教学绣样',record_type:'object',category:'布艺',collection_id:'miao-samplers',
    revision:1,status:'已整理',ethnicities:['ethnic-06'],date_text:'20 世纪晚期',place:'中国南方',
    museumObject:{topic:'samplers',type:'织花教学绣样',original:title,accession:'TRC 2018.2084',
      repository:'莱顿纺织研究中心',imageCredit:'Textile Research Centre, Leiden / Modemuze',material:'棉布、丝线',dimensions:'38 × 24 cm',stitch:'织补针、缎面绣',heading:'从绣样学织花'},
    observations:['这块绣样用丝线在棉布上绣出花纹。莱顿纺织研究中心记载，苗族女孩用这种样布学习怎样在织物上用附加纬线织花，偶尔也照着它绣花。'],
    media:[{role:'source',label:'全貌',title:'苗族织花教学绣样 · 全貌',width:355,height:231,
      path:'/assets/research/samplers/trc-2018-2084.jpg',
      originalUrl:'https://modemuze.nl/sites/default/files/styles/ful/public/images/collection/6af366a68bb1f6.69073046.jpg?itok=nayE7QzR'}],
    citations:[{author:'Modemuze',title:'Embroidered sample · TRC 2018.2084（图像与许可）',accessed,
      url:'https://modemuze.nl/collecties/embroidered-sample-273'}],
    source:{site:'TRC Needles',license:'CC0 1.0',author:'Textile Research Centre, Leiden',title,language:'en',accessed,
      url:'https://www.trc-leiden.nl/trc-needles/textile/individual-textiles-and-textile-types/samplers/embroidered-weavers-sample-miao-china'}
  };
}

export function addMiaoSamplerRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  const rows=[...pieces.map(row=>nmpRecord(...row)),...sets.map(setRecord),...fju.map(fjuRecord),teachingSample()];
  for(const row of rows)if(!ids.has(row.id))db.records.push(row);
}
