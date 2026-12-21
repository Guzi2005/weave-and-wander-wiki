const id='WW-EST-001';
const url='https://www.pinterest.com/pin/556476097685607895/';
const accessed='2026-12-14';
export function addEstoniaRecords(db){
 if(!db.records.some(r=>r.id===id))
 db.records.push({id,title:'爱沙尼亚民间舞蹈中的条纹裙与系带皮鞋',category:'图像',record_type:'object',
 collection_id:'estonian-dance',status:'已整理',revision:1,culture:{text:'爱沙尼亚'},place:'爱沙尼亚',
 source:{site:'Pinterest',title:'Estonian folk dancers!',author:'Viiga（上传者）',date:'2015-09-02',accessed,url,
 site_id:'rahvaroivas',website_id:'rahvaroivad',country:'爱沙尼亚',regionHref:'#/region/world-233',regionLabel:'爱沙尼亚'},
 observations:[
 'Viiga 于 2015 年 9 月 2 日上传此图。上传记录没有提供站外原始链接，上传者身份不能确认为摄影者。摄影者、拍摄时间、地点及舞团名称尚待考证。爱沙尼亚服饰协会的资料用于形制对照。',
 '从左往右，前四条裙子以纵向色条为主，其中两条缀宽红底边。第五条以蓝色细格为底，裙身下半部分织有成组的红色横带。腰间收拢的布料自然展开，纵条随裙摆起伏。配方选色取自照片，无法据此判定具体教区或原织物的纱线色号。',
 '在 Keila 的服饰记录中，19 世纪中叶已有深底纵条裙，后来也出现格纹裙。各地的穿法并不完全相同。Rapla 的皮鞋（pastlad）在踝部系牢，Helme 的口述记录还描述了鞋带在脚跟和脚背交叉的过程。照片中可以看到深浅不同的皮鞋、浅色长袜和交叉绕踝的鞋带。'
 ],
 citations:[['Keila naine','pohja-eesti/keila/keila-naine'],['Rapla naine','pohja-eesti/rapla/rapla-naine'],['Helme naine','louna-eesti/helme/helme-naine']].map(([title,path])=>({title,site:'Eesti Rahvarõivad',language:'et',url:'https://rahvaroivad.ee/regioonid/'+path,accessed})),
 media:[{role:'source',label:'民间舞蹈中的裙摆与鞋履',width:960,height:640,path:'/assets/research/rahvaroivas/dancers.jpg'}]});
 if(db.records.some(r=>r.id==='WW-EST-002'))return;
 const page='https://rahvaroivad.ee/regioonid/pohja-eesti/simuna/simuna-naine';
 const title='Simuna naise rahvarõivad, 19. saj keskpaik';
 const photos=[[31025,'全身侧前方'],[31027,'领口与珠串'],[31031,'刺绣、袖口与围裙腰头'],[31033,'背面的帽带与条纹裙']];
 db.records.push({id:'WW-EST-002',title:'Simuna 教区女装 · 19 世纪中叶',category:'图像',record_type:'object',
   collection_id:'simuna',status:'已整理',revision:1,culture:{text:'爱沙尼亚'},place:'北爱沙尼亚 · Simuna 教区',
   source:{site:'Eesti Rahvarõivad',title,author:'Sandra Urvak（摄影） · Maris Kõrgemäe（制作）',accessed,url:page,
     site_id:'rahvaroivas',website_id:'rahvaroivad',country:'爱沙尼亚',regionHref:'#/region/world-233',regionLabel:'爱沙尼亚',
     parish:'simuna',coordinates:{lat:59.04778,lng:26.4025,label:'Simuna 聚落（教区定位参考，并非拍摄地点）'}},
   observations:['Maris Kõrgemäe 制作，Sandra Urvak 摄影。19 世纪中叶指这套服饰所表现的年代。照片由 Eesti Rahvarõivad 收录在北爱沙尼亚 Simuna 教区女装页。',
     '白色短衫的花带沿下摆延伸到背部，蕾丝边盖住红色织带上缘。蓝围裙在腰头收拢，后身露出橙红纵条裙。背面照可见粉色宽带在帽后打结，下垂至腰间。',
     '模型的珠序、圆扣材质和尺寸按图估算。宽带遮住后发，单辫作为搭配选项。'],
   citations:[{site:'Eesti Rahvarõivad',title:'Simuna naine ja neiu',language:'et',accessed,url:page},
     {site:'Wikipedia',title:'Simuna, Estonia · 聚落坐标',url:'https://en.wikipedia.org/wiki/Simuna,_Estonia',accessed},
     ...photos.map(([n,label])=>({site:'Eesti Rahvarõivad',title:label+' · '+n,author:'Sandra Urvak',accessed,url:'https://iip.rahvaroivad.ee/iiif/rahvaroivad/'+n+'.tif/full/1340,/0/default.webp'}))],
   media:photos.map(([n,label])=>({role:'source',label,width:1340,height:2010,path:'/assets/research/rahvaroivas/'+n+'.webp'}))});
}
