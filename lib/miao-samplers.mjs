import {nmpPhotos} from './nmp-sampler-photos.mjs';

const museum='國立臺灣史前文化博物館';
const catalog='https://collections.culture.tw/nmp_collectionsweb/';
const accessed='2026-12-27';
const taijiang={regionHref:'#/region/522630',regionLabel:'台江县'};
const shidong='贵州省台江县施洞镇';

// The catalogue uses a single title. Keep its transcriptions separate from provenance.
const title='刺繡樣本';
const pieces=[
  [18,'原坯棉布','37.5 × 22','平数纱绣','Ad普(50多多)的媽，80多歲，龍頸','约十多种花样，馆方记为平数纱绣。'],
  [19,'米色原坯棉布','37 × 17.5','数纱绣','Ad普的媽，80多歲，龍頸','馆方记录了十多种花样，针法为数纱绣。'],
  [20,'原坯棉布','24 × 13.5','数纱绣','妹冬花，巴拉河，50多歲','馆录所列花样有蝴蝶、飞鸟和人像。'],
  [21,'米色底布','45 × 30','数纱绣','wud 剛岩，平陽，48歲','馆方记录了十九种花样。'],
  [22,'米色麻布','18.2 × 18','平绣、十字挑','楊家寨，Ad 少离，40多歲','馆方记录了十多种花样，部分纹饰兼用十字挑。'],
  [23,'棕色麻布','13 × 10.5','平绣','偏寨，mais sob，50多歲','馆方记录了二十多种花样，区分竖平、横平、斜平三种针法。'],
  [24,'棕色棉布','10.5 × 6','平绣','偏寨，mais sob，50多歲','馆方记录了二十多种花样，题记在背面左上角。'],
  [25,'原坯棉布','14 × 8.3','平绣','偏寨，wud sob，50多歲，可能是M的','馆录保留了题记中对归属存疑的原话。'],
  [26,'麻布','16.8 × 15.2','平绣','mais sob，偏寨，50多歲','馆方记录了近五十种花样。'],
  [27,'麻布','14.5 × 9','平绣','mais sob，偏寨，50多歲','馆方记录了二十多种花样，题记沿背面布边书写。'],
  [28,'原坯棉布','24 × 16.5','平绣','wud 新，78歲，三灣對門河','馆方记录了五十多种花样，列有竖平、横平两种针法。'],
  [29,'原坯棉布','14.5 × 12.5','平绣','ob ma，南哨，78歲','馆方记录了四十多种花样。'],
  [30,'原坯棉布','16 × 14.5','平绣','wud gangb，76歲，黃泡','馆方记录了三十多种花样，采集地点具体到黄泡苗寨。']
];

const sets=[
  [31,'原坯棉布',['16 × 10.5','14 × 8','9.5 × 8']],
  [32,'暗褐色原坯棉布',['45.2 × 18.5','46 × 19']],
  [33,'暗褐色原坯棉布',['45.8 × 18.5','46 × 18.7']],
  [34,'暗褐色原坯棉布',['39 × 21','38.2 × 21']],
  [35,'暗褐色原坯棉布',['49 × 22.5','48.5 × 23.5']],
  [36,'暗褐色亮布',['37.5 × 17.2','38.5 × 17.2']],
  [37,'暗褐色亮布',['42 × 19.2','42 × 18.5']]
];

const details={
  19:['局部 1','局部 2','局部 3'],21:['局部 1','局部 2','局部 3'],22:['局部'],
  30:['局部 1','局部 2'],31:['A 片','B 片','C 片'],
  32:['A 片','A 片局部','B 片','B 片局部'],35:['A 片','A 片局部','B 片','B 片局部']
};
function nmpRecord(n,material,dimensions,stitch,inscription,description,citations=[]){
  const {gid,photos}=nmpPhotos[n],accession='200708000'+n;
  const groups=['',...(details[n]||(n>=32?['A 片','B 片']:[]))];
  const acquisitionPlace=n>=36?'贵州一带（馆方推测）':n>=32?'贵州省台江县施洞一带（馆方推测）':
    n===30?'贵州省台江县施洞一带黄泡苗寨':n>=29?'贵州省台江县施洞':shidong;
  return {
    id:'WW-NMP-'+accession,title,record_type:'object',category:'布艺',collection_id:'miao-samplers',
    revision:1,status:'已整理',ethnicities:['ethnic-06'],
    // The catalogue and component records document motif storage and reuse.
    // The two dark cloth sets 36 and 37 only describe the stitches and motifs.
    museumObject:{topic:'textile-samples',patternModel:patternModels.has(n),people:'苗族',type:'苗族刺绣样本',original:title,accession,acquisitionPlace,
      material,dimensions:'约 '+dimensions+' cm',stitch,inscription,heading:'馆藏著录',imageCredit:museum},
    observations:[description],citations,
    source:{site_id:'nmp-taiwan',site:museum,author:museum,language:'zh',title,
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

const patternModels=new Set([18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35]);
function setRecord([n,material,sizes]){
  const citations=sizes.map((size,i)=>{
    const code='200708000'+n+'00'+(i+1);
    return {author:museum,title:'分件 '+code+'（约 '+size+' cm）',language:'zh',accessed,
      url:'https://icloud.nmp.gov.tw/Collection/CollectionContent?Type=3&a=182&id='+code+'&p=1572'};
  });
  return nmpRecord(n,material,sizes.join('、'),'平绣',n===31?'第一片「wud，泡，三灣，70歲」':undefined,
    n===31?'馆方分录三件，分件著录又称“花样本”。':'馆方分录两件，分件著录将采集地列为推测。',citations);
}

const center='輔仁大學織品服裝學系中華服飾文化中心';
const fju=[
  ['0077780000','51.5 × 27','馆录列出十二种花样，主要用于围腰设计。其中“圍腰面”有龙纹和水车纹，“圍腰地”的边条可用连续鱼纹。'],
  ['0079340000','13.4 × 16.6','馆录列出三十一种花样，使用部位包括衣袖和围腰。'],
  ['0062270000','39 × 33','馆录列出三十九种花样，以连续几何纹为主。施洞妇女用这类样本学习挑花。']
];
function fjuRecord([accession,size,description]){
  const title='刺繡花樣本';
  return {
    id:'WW-FJU-'+accession,title,record_type:'object',category:'布艺',collection_id:'miao-samplers',
    revision:1,status:'已整理',ethnicities:['ethnic-06'],place:'贵州省台江县施洞地区',
    museumObject:{topic:'textile-samples',patternModel:true,people:'苗族',type:'苗族刺绣样本',original:title,accession,
      placeRole:'著录地区',material:'原坯棉布',dimensions:size+' cm',heading:'馆藏著录'},
    observations:[description],media:[],
    source:{site_id:'fju-chinese-costume-culture-center',site:center,author:center,language:'zh',accessed,...taijiang,
      title,url:'https://ctccc.tc.fju.edu.tw/index.php?ch=view&fm=tcdm02&no='+accession}
  };
}

function teachingSample(){
  const title="Embroidered weaver's sample, Miao, China";
  return {
    id:'WW-TRC-2018-2084',title,record_type:'object',category:'布艺',collection_id:'miao-samplers',
    revision:1,status:'已整理',ethnicities:['ethnic-06'],date_text:'20 世纪晚期',place:'中国南方',
    museumObject:{topic:'textile-samples',patternModel:true,people:'苗族',placeRole:'著录地区',type:'织花教学绣样',original:title,accession:'TRC 2018.2084',
      repository:'莱顿纺织研究中心',imageCredit:'Textile Research Centre, Leiden / Modemuze',material:'棉布、丝线',dimensions:'38 × 24 cm',stitch:'织补针、缎面绣',heading:'从绣样学织花'},
    observations:['这块绣样用丝线在棉布上绣出花纹。莱顿纺织研究中心记载，苗族女孩用这种样布学习怎样在织物上用附加纬线织花，偶尔也照着它绣花。'],
    media:[{role:'source',label:'全貌',title:title+' · 全貌',width:355,height:231,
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
