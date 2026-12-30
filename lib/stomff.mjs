const id='WW-RO-STOMFF-2065',accessed='2026-12-30',base='https://cartipostale.cimec.ro/';
const url=base+'Detaliu.php?id=2065',original='Prințul Nicolae',site='Cărți poștale. Colecția Andrei Ștomff';
const author='Institutul Național al Patrimoniului';
const front=base+'Colectia/27/STOMFF_CP_0858_a_4894.jpg',back=base+'Colectia/27/STOMFF_CP_0859_r_4894.jpg';
const item={
  id,category:'图像',record_type:'object',collection_id:'stomff',title:'尼古拉王子',
  names:[{lang:'ro',text:original}],revision:1,status:'已整理',place:'罗马尼亚',
  tagIds:['world-642','object-type-cusma','object-type-photo-postcard','feature-royal-romania'],
  media:[{role:'source',path:'/assets/research/stomff/photo.jpg',title:original,label:'用户提供的第 34 号明信片正面，左上未见题名',width:695,height:1024}],
  museumObject:{type:'摄影明信片',original,objectId:'2065',postcard:{
    subject:original,series:'Colecția A. Brand, Sinaia',publisher:'Edit. C. Sfetea',publicationPlace:'București',printNumber:'34',
    imageType:'monocrom',circulation:'Nu',country:'România',catalogCopy:{front,back},
    descriptors:['Familia Regală a României','Casa Regală a României','Principele Nicolae',original,'colecția Brand']}},
  source:{site_id:'inp-romania',website_id:'stomff',author,title:original,site,language:'ro',documentType:'DB/OL',
    regionHref:'#/region/world-642',country:'罗马尼亚',url,accessed,license:'用户供图，未核实再利用许可。目录正反面仅外链。'},
  citations:[
    {author,site,title:'第 34 号，正面左上题名与左下印记',url:front,accessed},
    {author,site,title:'目录本背面，左侧系列与复制声明',url:back,accessed},
    {author:'Postcardman',title:'Romania, Prince Nicholas in Peasant Costum, Real Photo',section:'13620',
      url:'https://www.postcardman.net/europe/13620-romania-prince-nicholas-in-peasant-costum-real-photo.html',accessed},
    {author:'dexonline',title:'cușmă',section:'DRAM 2015，词条释义',url:'https://dexonline.ro/definitie/cu%C8%99m%C4%83/950031',accessed}
  ]
};
export function addStomff(db){
  if(!db.records.some(r=>r.id===id||r.source?.url===url))db.records.push(structuredClone(item));
}
