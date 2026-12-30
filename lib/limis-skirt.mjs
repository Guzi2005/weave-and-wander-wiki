import {readFileSync} from 'node:fs';
import {lemOrigin} from '../public/library/lem-origins.js';
import {lemExhibition} from '../public/library/lem-exhibition.js';

// Titles describe the exhibited views. Preserve original field order and uncertain
// or conflicting measurements in the accompanying LIMIS entries.
const entries={
  1395:['黑绒镶边棕色六片裙','19 世纪末','棉线、丝光毛线（šilkvilnė）','家庭织造、缝制','总高 91 cm，总宽 115 cm，腰长 42 cm',
    '家织裙料以棉线作经，纬线用买来的 šilkvilnė。馆方将它解释为带有丝样光泽的毛线。裙身分六片，裙摆饰黑色天鹅绒带，底边另缝一条刷状黑带。'],
  1506:['彩色格纹系带裙','1910','亚麻线、棉线','手缝、机缝、染色、纺纱、织造','裙长 80 cm，上宽 32 cm，下宽 90 cm',
    '三幅布在腰间抽褶。白、酒红、紫、黄、绿各色条纹交织成格。双层绿色亚麻腰头的开口处缝有亚麻系绳，裙摆里侧另缝灰色和苔绿色棉布条。馆方材料栏列亚麻线和棉线，制作说明另提到裙身用毛线作纬。两处原文均予保留。',
    '尚可，织物略有磨损和褪色'],
  1062:['彩毛线点纹亚麻裙','19 世纪末','亚麻线、彩色毛线（skaistgijos）','家庭织造、缝制','95 × 304 × 80 cm',
    '亚麻底布用平纹织成，织入蓬松鲜亮的毛线，留出一簇簇彩色线束。四片裙身用手工缝合，裙摆饰黑色天鹅绒带。'],
  1247:['交叠波纹饰带绿裙','20 世纪初','毛线','家庭织造、缝制','长 99 cm，宽 34 cm',
    '家织毛料在腰间密密抽褶。裙摆内面贴缝棉布条，外面以黑色饰带排成交叠的波纹。','尚可，见磨损，部分饰带脱线'],
  1138:['金色丝线绣边抽褶裙','1922','棉线、毛线（棉经毛纬）','家庭织造','裙长 90 cm，裙幅总宽 250 cm，腰长 76 cm',
    'Kananvičienė Kotryna 在家用棉线作经、毛线作纬织成裙料。她去教堂时穿这条裙子。裙子沿用传统做法，褶量集中在后腰。裙摆里侧缝了一圈平纹布，外侧用黄色丝线缝出装饰线。'],
  1246:['三道黑带六片礼裙','1900','混纺毛织物','匠人织造、缝制','长 80 cm，宽 240 cm',
    '这条六片裙供外出或去教堂时穿用，后腰抽褶，前片一道拼缝内藏有口袋。裙脚衬平纹布，底边包刷状黑带，上方另缀三道窄黑带。','尚可，部分接缝开线'],
  1045:['绿色花纹五片裙','20 世纪初','棉线、毛线','家庭织造、缝制','80 × 86 × 250 cm（末项为裙摆长度）',
    '裙料在家织成，棉线作经，毛线作纬。裙身由五片布缝合，裙脚内侧贴缝亚麻布。'],
  1245:['双道黑绒带七片裙','20 世纪初','混纺毛织物','缝制','长 100 cm，宽 40 cm',
    '七片混纺毛料从腰向下逐渐展宽。裙摆内面以棉布贴边，外面缝两道宽窄不同的绒带。'],
  1392:['绿地彩条密褶裙','约 1850 年','棉线、毛线','dimas 织法','裙高 92 cm，腰宽 40 cm，裙摆长 103 cm',
    '裙料用 dimas 织法织成，横用布幅，腰间密抽褶。据提供者讲述，Morta Karakapavičienė 曾穿过这条裙子。馆方在制作地 Dzūkija 后标了问号。'],
  6893:['镂空绣白棉衬裙','20 世纪前三分之一','棉布','裁剪、机缝、机绣','长 96 cm，裙摆宽 127 cm，腰宽 42 cm',
    '六幅薄白棉布纵向相接，上端抽褶并装双层腰头。侧缝上端留开口，用双层布带系合。裙摆接一道抽褶布，上面缝四道细横折，下缘接镂空绣布。馆方将 Elena Maciunskienė 列为制作者，并记载她曾穿用此裙。','良好，未见明显变化'],
  1065:['双黑缎带格纹毛裙','20 世纪初','毛线、缎子','家庭织造、缝制','高 80 cm，总宽 260 cm，腰长 75 cm',
    '毛线在家中织成平纹布，三片拼成裙身。裙脚内侧贴布并缝刷状黑带，下段用两道黑缎带装饰。'],
  6083:['克莱佩达毛料细褶裙','约 1920 年','毛织物','缝制、压褶','长 82 cm，宽 38 cm',
    '馆方将这件毛料褶裙归入 20 世纪初克莱佩达地区立陶宛女性的服饰。Ertmė Gerulienė 外出时穿这条裙子，穿到 1925 年。','良好'],
  910:['萨莫吉希亚厚毛料四片裙','约 1930 年','羊毛','家庭织造、机缝','长 166 cm，宽 84 cm（依馆录顺序）',
    '裙身用厚实的家织毛料分四片缝成，来自萨莫吉希亚的 Pesčiai 村。据提供者讲述，她丈夫的母亲约在 1930 年外出时穿这条裙子。','尚可，织物局部受损']
};
// Only use features documented in the record. Include the existing parent
// tags for 花纹 (2) and 褶裥 (3) so both filtering and bookmarks follow the tree.
const gathers=['3','gathers'],velvet=['ribbons','velvet-trim'];
const features={
  1395:['panel-skirt',...velvet],1506:[...gathers,'2','checks','ties'],
  1062:['panel-skirt','plain-weave',...velvet],1247:[...gathers,'ribbons'],
  1138:[...gathers,'silk-stitches'],1246:[...gathers,'ribbons','inset-pocket'],
  1045:['panel-skirt','hem-facing'],1245:['panel-skirt',...velvet],1392:gathers,
  6893:[...gathers,'ties','openwork'],1065:['panel-skirt','plain-weave','ribbons','satin-trim'],
  6083:['3','pressed-pleats'],910:['panel-skirt']
};
const folder='/assets/research/limis/';
const objects=lemExhibition.exhibits.map(({recordId})=>{
  const n=Number(recordId.split('-').at(-1));
  const origin=lemOrigin(recordId);
  const places=[{label:'立陶宛',href:'#/region/world-440'}];
  if(origin.county)places.push({label:origin.county,href:origin.href});
  const file=folder+'lem-ad-'+n+'.json';
  const v=JSON.parse(readFileSync(new URL('../public'+file,import.meta.url),'utf8'));
  const [title,date_text,material,technique,dimensions,description,condition='尚可，有磨损痕迹']=entries[n];
  const museum=v.museum.title,accessed='2026-12-29',place=v.manufactureLocation.title;
  const media=v.digitalObjectDataList.map((photo,i)=>{
    const image=photo.media.highestQualityImage;
    const [width,height]=image.resolution.split('x').map(Number);
    const side=n===1138?(i?'正面 · 纵缝与丝线装饰':'背面 · 后腰抽褶'):v.inventoryNo+' · 馆图 '+(i+1);
    const author=photo.descriptionMetadata.descriptionInfo.authors?.map(a=>a.title).join('、');
    return {role:'source',title:side,label:[side,museum,author,photo.licence.abbreviation+' 4.0'].filter(Boolean).join(' · '),
      path:folder+'lem-ad-'+n+'-'+(i+1)+'.jpg',width,height,
      originalUrl:'https://www.limis.lt/api/media/image/'+v.id+'/'+image.id+'/false'};
  });
  const first=v.digitalObjectDataList[0],license=first.licence.abbreviation+' 4.0';
  return {
    id:recordId,title,names:[{lang:'lt',text:v.title}],category:'服装',record_type:'object',collection_id:'limis',
    tagIds:[...origin.tagIds,'object-type-1-2',...(n===6893?['object-type-petticoat']:[]),...features[n].map(key=>'feature-'+key)],
    revision:1,status:'已整理',place,date_text,media,
    museumObject:{type:n===6893?'衬裙':'裙',original:v.title,accession:v.inventoryNo,department:v.set,objectId:String(v.id),
      dimensions,material,technique,condition,heading:n===1138?'织造与穿着':'面料与形制',
      maker:n===1138?'Kananvičienė Kotryna':v.manufacturers?.map(m=>m.title).join('、'),
      ...(n===1045?{detailViews:[
        [1267435111,'四点花心与绿线束',1093/2279,979/1839,8],
        [1267435111,'斜向错行与底组织',.492,.389,5.6],
        [1267435111,'黑带端部与结饰',.263,.66,5],
        [1267435111,'裙摆内侧格纹贴边',.54,.924,4.8],
        [1267435124,'后腰褶内花位',.55,.193,4],
        [1267435124,'后片花纹与双道黑带',.47,.739,3.8]
      ].map(([objectId,title,x,y,zoom])=>({objectId,title,x,y,zoom}))}:{}),
      ...(n===1062?{detailViews:[
        // Normalized coordinates on the unmodified LIMIS images, never derived image files.
        [1267420027,'格纹腰边与针脚',.505,.063,5.5],
        [1267420014,'腰口收褶',.558,.121,4.3],
        [1267420014,'红白毛线束',.521,.453,6],
        [1267420014,'黄色线束与横线',.306,.122,5.8],
        [1267420014,'平纹与纵向细条',.337,.575,6],
        [1267420027,'裙身拼缝',.432,.69,5],
        [1267420014,'黑天鹅绒底边',.513,.926,5.5],
        [1267420027,'绒带接头',.426,.948,6]
      ].map(([objectId,title,x,y,zoom])=>({objectId,title,x,y,zoom}))}:{}),
      limis:v,metadataPath:file},
    observations:[description],
    source:{site_id:'lem-lithuania',website_id:'limis',author:museum,title:v.title,
      site:'Lietuvos muziejų kolekcijos · LIMIS',language:'lt',documentType:'DB/OL',section:v.inventoryNo,
      regionLabel:'立陶宛',regionHref:'#/region/world-440',country:'立陶宛',place,places,
      date:v.inventoryInfo.publicationDateTime.slice(0,10),modified:v.inventoryInfo.updateDateTime.slice(0,10),
      accessed,url:'https://www.limis.lt/valuables/e/'+v.museum.id+'/'+v.id+'?menuIndex=0&digitalObjectId='+first.id,license},
    citations:[{author:'Creative Commons',title:license,url:first.licence.link,accessed}]
  };
});

export function addLimisSkirts(db){
  const existing=new Set(db.records.map(r=>r.id));
  for(const record of objects)if(!existing.has(record.id))db.records.push(structuredClone(record));
}
