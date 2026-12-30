import {costume} from '../public/library/russian-costume.js';
const accessed='2026-12-27';
const title='基里洛夫的三位农家姑娘';
const author='Сергей Михайлович Прокудин-Горский';
const url='https://hdl.loc.gov/loc.pnp/ppmsc.03954';
const photo={
  id:'WW-LOC-03954',title,names:[{lang:'ru',text:'Крестьянские девушки'}],
  category:'图像',record_type:'object',collection_id:'kirillov',status:'已整理',revision:1,
  date_text:'1909',place:'基里洛夫',culture:{text:'俄罗斯'},
  museumObject:{repository:'美国国会图书馆',accession:'ppmsc.03954',type:'彩色摄影',photographer:author,
    credit:'Prokudin-Gorskii Collection · 公有领域',heading:'衬衫与萨拉凡'},
  observations:['中间的姑娘穿浅色衬衫，窄肩带在胸前接入紫色印花裙。右边的姑娘穿红衫，裙身有间距不一的纵条，下摆缀横向绿边。左侧的白围裙遮住了大部分裙身。','照片可供比较服饰的层次和配色。腰带遮挡了部分接缝，不能仅凭正面判断楔片数。'],
  source:{site:'Library of Congress',author,title:'Peasant girls, Kirillov',url,date:'1909',language:'en',accessed,
    country:'俄罗斯',regionLabel:'俄罗斯',regionHref:'#/region/world-643'},
  citations:[{author:'Library of Congress',title:'Peasant girls · LC-DIG-ppmsc-03954',url:'https://www.loc.gov/pictures/item/2018678943/',accessed:'2026-12-31'}],
  references:[{site:'Library of Congress',author,title:'Peasant girls, Kirillov',url,date:'1909',accessed}],
  media:[{role:'source',title,label:title,path:'/assets/research/sarafan/kirillov.webp',width:1960,height:1696,
    originalUrl:'https://upload.wikimedia.org/wikipedia/commons/7/77/Russian_peasant_girls_in_front_of_a_traditional_wooden_house_in_Kirillov.jpg'}]
};
function diagram(id){
  const {label,ru,period,size,number,materials,source:url,tags}=costume[id];
  const title=label+' · 复原示意',site='虚拟俄罗斯博物馆';
  const citation={site,title:ru+' · '+number,url,accessed};
  return {
    id:'WW-FIT-'+id.toUpperCase(),title,category:'图像',record_type:'object',collection_id:'sarafan-fit',
    status:'已整理',revision:1,culture:{text:'俄罗斯'},tags,date_text:period,
    museumObject:{type:'数字复原示意',heading:'复原依据',credit:'W&W Wiki · 模型渲染'},
    observations:['本图为本站单件复原示意。原件藏于俄罗斯博物馆，馆藏号 '+number+'，尺寸 '+size+'。原件用料与技法包括'+materials+'。',
      id==='rubakha'?'长衫的拼片与袖口参照基日博物馆图册图 40，省略双面绣。':'帽顶花饰与后颈系带按馆藏照片简化，未逐针复原。'],
    source:{...citation,site_id:'state-russian-museum',website_id:'virtual-russian-museum',language:'ru',
      country:'俄罗斯',regionLabel:'俄罗斯',regionHref:'#/region/world-643',
      coordinates:{lat:59.93872,lng:30.33231,label:'俄罗斯博物馆 · 米哈伊洛夫宫'}},
    references:[citation],citations:[citation],
    media:[{role:'source',title,label:title,path:'/assets/research/sarafan/'+id+'.webp',width:800,height:800}]
  };
}
// Keep the catalogue photograph and our illustration distinct. The original
// is opened on the museum's domain, never copied into the public media tree.
function museumImage({id,title,ru,accession,folder,file,width,preview,object,tags,observations}){
  const base='https://rusmuseumvrm.ru/data/collections/folk_art/'+folder+'/';
  const citation={title:ru,site:'虚拟俄罗斯博物馆',author:'Государственный Русский музей',
    url:base+'index.php',language:'ru',accessed};
  return {id,title,names:[{lang:'ru',text:ru}],category:'图像',record_type:'object',collection_id:'grm-costume',
    revision:1,status:'已整理',culture:{text:'俄罗斯族'},date_text:'18 世纪',tags,
    museumObject:{repository:'俄罗斯博物馆',accession,credit:'МЦУБШ',original:ru,
      originalPixels:width+' × 1200 px',imageRights:'© Государственный Русский музей',...object},
    source:{...citation,site_id:'state-russian-museum',website_id:'virtual-russian-museum',
      regionHref:'#/region/world-643',regionLabel:'俄罗斯',country:'俄罗斯',
      coordinates:{lat:59.93872,lng:30.33231,label:'俄罗斯博物馆 · 米哈伊洛夫宫'}},
    observations,references:[citation],
    citations:[{site:citation.site,title:'图像使用与出版条件',url:'https://rusmuseumvrm.ru/terms/index.php',accessed}],
    media:[{role:'source',path:'/assets/research/sarafan/'+preview.file,originalUrl:base+file+'_mainfoto_04.jpg',
      title,label:preview.label,width:preview.width,height:preview.height}]
  };
}
const povoynik=museumImage({
  id:'WW-GRM-V-2990',title:'红丝绒金绣波沃伊尼克',ru:'Головной убор — повойник',accession:'В-2990',
  folder:'v-2990',file:'36126',width:1059,tags:costume.povoynik.tags,
  object:{type:'女帽',material:costume.povoynik.materials,dimensions:'7 × 19 cm',heading:'帽顶的金绣'},
  preview:{file:'povoynik.webp',width:800,height:800,label:'В-2990 · 本站三维复原示意'},
  observations:[
    '四朵大花各以一枚玻璃作花心。上方三朵沿弧线排列，中央一枚呈深蓝色。下方的大花向上伸出网格状绣面，卷叶从两侧散开。小花沿帽顶边缘排列，空隙间缀有亮片。',
    '馆方题名为 Повойник。该页引自 2015 年节庆服饰图录第 40 页的文字概述科科什尼克的多种形制，不能用来替换本件的馆藏名称。'
  ]
});
const festive=museumImage({
  id:'WW-GRM-V-2823-TK-557',title:'女子节庆服饰 · 科科什尼克与锦缎萨拉凡',ru:'Женский праздничный костюм',
  accession:'В-2823、Тк-557',folder:'v-2823_tk-557',file:'36056',width:598,
  tags:['俄罗斯','俄罗斯族','女装','节庆服饰','科科什尼克','鲁巴哈','萨拉凡','金线刺绣','锦缎'],
  object:{type:'节庆服饰组合',material:'丝绒、金属织带、金线刺绣、锦缎',
    dimensions:'头饰 24 × 20 × 17 cm，萨拉凡 113 × 480 cm',heading:'两件藏品与一件现代复原衫'},
  preview:{file:'v-2823-tk-557.webp',width:1200,height:1800,label:'В-2823、Тк-557 · 本站分件图解，花纹简绘'},
  observations:[
    '科科什尼克（Кокошник，В-2823）以丝绒为地，配金属织带与金线刺绣。馆方引述的服饰图录提到，城镇平民女子与富裕人家的乳母都曾佩戴这类头饰。',
    '萨拉凡（Сарафан，Тк-557）用锦缎制成。织物上的厂印“Ф:К:С:И:Л:Л:В:С:Ф”指向弗里亚诺沃村伊万·拉扎列维奇·拉扎列夫的工厂。馆方将该印记的使用年代标至 1801 年以前。',
    '白色鲁巴哈（Рубаха）是馆方参照同类服饰制作的现代复原件。页面所列的两组藏品号分别属于头饰和外裙。'
  ]
});
export function addSarafanRecords(db){
  for(const record of [photo,diagram('rubakha'),diagram('povoynik'),povoynik,festive]){
    if(!db.records.some(r=>r.id===record.id))db.records.push(structuredClone(record));
  }
}
