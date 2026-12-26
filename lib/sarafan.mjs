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
export function addSarafanRecords(db){
  if(!db.records.some(r=>r.id===photo.id))db.records.push(structuredClone(photo));
}
