const id='WW-EST-001';
const url='https://www.pinterest.com/pin/556476097685607895/';
const accessed='2026-12-14';
export function addEstoniaRecords(db){
 if(db.records.some(r=>r.id===id))return;
 db.records.push({id,title:'爱沙尼亚民间舞蹈中的条纹裙与系带皮鞋',category:'图像',record_type:'object',
 collection_id:'estonian-dance',status:'已整理',revision:1,culture:{text:'爱沙尼亚'},place:'爱沙尼亚',
 source:{site:'Pinterest',title:'Estonian folk dancers!',author:'Viiga（上传者）',date:'2015-09-02',accessed,url,
 site_id:'rahvaroivas',website_id:'rahvaroivad',country:'爱沙尼亚',regionHref:'#/region/world-233',regionLabel:'爱沙尼亚'},
 observations:[
 'Viiga 于 2015 年 9 月 2 日将照片上传至 Pinterest 的 Estonia 收藏板。摄影者、拍摄时间、地点及舞团名称尚待考证。爱沙尼亚服饰协会的资料用于形制对照。',
 '从左往右，前四条裙子以纵向色条为主，其中两条缀宽红底边。第五条以蓝色细格为底，裙身下半部分织有成组的红色横带。腰间收拢的布料自然展开，纵条随裙摆起伏。配方选色取自照片，无法据此判定具体教区或原织物的纱线色号。',
 '在 Keila 的服饰记录中，19 世纪中叶已有深底纵条裙，后来也出现格纹裙。各地的穿法并不完全相同。Rapla 的皮鞋（pastlad）在踝部系牢，Helme 的口述记录还描述了鞋带在脚跟和脚背交叉的过程。照片中可以看到深浅不同的皮鞋、浅色长袜和交叉绕踝的鞋带。'
 ],
 citations:[['Keila naine','pohja-eesti/keila/keila-naine'],['Rapla naine','pohja-eesti/rapla/rapla-naine'],['Helme naine','louna-eesti/helme/helme-naine']].map(([title,path])=>({title,site:'Eesti Rahvarõivad',language:'et',url:'https://rahvaroivad.ee/regioonid/'+path,accessed})),
 media:[{role:'source',label:'民间舞蹈中的裙摆与鞋履',width:960,height:640,path:'/assets/research/rahvaroivas/dancers.jpg'}]});
}
