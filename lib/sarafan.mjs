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
export function addSarafanRecords(db){
  for(const record of [photo,diagram('rubakha'),diagram('povoynik')]){
    if(!db.records.some(r=>r.id===record.id))db.records.push(structuredClone(record));
  }
}
