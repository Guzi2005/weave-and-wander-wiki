import {spinningData} from './lnm-spinning-data.js';
import {imageTopics} from './image-navigation.js';

const folder='/assets/research/limis/';
const url='https://www.limis.lt/v-exhibition/exhibitions/slides/805191/230000007427109';
const accessed='2026-12-31',author='Laima Lapėnaitė',name='A wolf, silk, or a sparrow’s head?';
const ref=section=>({title:name,url,author,section,language:'en',accessed});
const topic=imageTopics.find(t=>t.id==='tools');
const shelf=topic.href+'&category=textile-tools';
const attachment=id=>'https://www.limis.lt/api/attachments/'+id+'/get';
const institution='national-museum-of-lithuania',museumName='立陶宛国家博物馆';
export const spinningTools=spinningData.map(({slide,title,caption,city,area,tags,record})=>{
  const {id,inventoryNo:accession,attachment:plate}=record;
  const source=plate?url:'https://www.limis.lt/valuables/e/805191/'+id;
  const views=plate?[{
    member:record,source:attachment(plate.attachment.id),width:plate.size[0],height:plate.size[1],
    obj:{id:plate.attachment.id,licence:plate.licence},src:folder+'lnm-spinning-'+slide+'.jpg'
  }]:record.digitalObjectDataList.map(obj=>{
    const [width,height]=obj.media.highestQualityImage.resolution.split('x').map(Number);
    return {member:record,source:source+'?digitalObjectId='+obj.id,width,height,obj,src:folder+'image-'+obj.id+'.jpg'};
  });
  const role=({3:'出土地',26:'工匠所在地',28:'使用地',29:'购藏地',33:'原藏者所在地'})[slide]||'展签地名';
  const place=city?{role,city,address:city,href:'#/region/world-440'+(area?'/adm1/'+area:'')}:null;
  return {record,topic,accessed,members:[record],views,title,type:tags[2],institution,museumName,tags,place,accession,
    postcard:false,shelf,href:shelf+'&item='+id,source,titlePath:['工具','纺织工具',tags[2]],cover:views[0].src,
    year:record.creationDateStr||record.manufactureDateStr||'',slide,caption,reference:ref('第 '+slide+' 页 · '+(accession||record.title))};
});
const section=(key,title,text,from,to,media)=>({
  key,title,text,reference:ref('第 '+from+'–'+to+' 页'),origin:'original-edited',directory:shelf,media,
  tools:spinningTools.filter(t=>t.slide>=from&&t.slide<=to).map(t=>({href:t.href,slide:t.slide,label:t.title,accession:t.accession}))
});
export const spinningShow={
  id:'limis-spinning',kind:'exhibitions',online:true,posterCover:true,curated:true,title:'狼、丝，还是麻雀头？立陶宛的纺纱工具',
  names:[{lang:'en',text:name}],country:'立陶宛',place:'立陶宛',regionId:'world-440',nodeRefs:['#/region/world-440'],
  host:museumName,curator:author,subject:'纺纱 · 民族志 · 木雕',cover:folder+'lnm-spinning-1.jpg',url,
  relatedResources:[institution,'limis'],summaryOrigin:'original-edited',summaryLanguage:'lt',summaryHeading:'展览导读',
  summaryQuote:'“Kur vilkas, kur šilkas, kur žvirblio galva”',summarySourceUrl:url,summaryReference:ref('导言第 1–3 段'),
  summary:'立陶宛人曾用这句俗语打趣粗细不匀的纱线。直到 20 世纪中叶，村里的妇女和女孩仍要纺纱，织成衣料、寝具和毛巾。展览选取民族志与人类学部的藏品，讲述手纺锤和纺车怎样使用，也记录了家人或恋人互赠雕花纺杆的故事。',
  sections:[
    section('spindles','第 1 单元 · 手纺锤与纺轮','1949 年，93 岁的 Elena Nevarauskienė 在 Gervelė 村用手纺锤纺纱。纺纱人可以用三根手指捻转锤杆，也可以用双掌搓转后放手，让纺锤自行旋转，另一只手抽出、理顺纤维。',1,9,
      {photo:folder+'lnm-spinning-1.jpg',credit:'第 1 页 · LNM ENeg 2650 · 立陶宛国家博物馆 · CC BY 4.0',photoUrl:attachment(230000007427111),video:attachment(230000007427203),page:9}),
    section('distaffs','第 2 单元 · 坐式纺杆与固定簪','坐式纺杆的杆脚插进底板，纺纱人坐在板上，便能一边稳住纺杆，一边从杆头的纤维束中抽线。杆头上的刻年可能是赠送日期，也可能纪念制作或其他事件。',10,24),
    section('wheels','第 3 单元 · 脚踏纺车','1953 年，Marija Krušinskaitė 在 Ąžuolų Būda 村使用卧式脚踏纺车。脚踏驱动使双手都能用来纺纱。卧式和立式纺车的区别在于轮和线轴是横向排列还是上下排列。',25,31,
      {photo:folder+'lnm-spinning-25.jpg',credit:'第 25 页 · LNM ENeg 7301 · Vacys Milius · 立陶宛国家博物馆 · CC BY-NC-ND 4.0',photoUrl:attachment(230000007427635),video:attachment(230000007427940),page:31}),
    section('mounted','第 4 单元 · 车载纺杆与支臂','车载纺杆装在纺车的支臂上，形似缩小的坐式纺杆头，同样用来固定待纺纤维。展品中有刻着受赠人姓名首字母的礼物，也有用来卷起亚麻或大麻纤维的笼式纺杆。',32,51)
  ],
  sources:[ref('导言与第 1–51 页'),{...ref('第 9、31 页 · Daiva Ona Šopienė 演示 · 立陶宛国家博物馆纺织品修复工作室 · CC BY-NC-ND 4.0'),author:'Silvestras Samsonas'},
    {...ref('第 1 页 · 封面及展图 · LNM ENeg 2650 · CC BY 4.0'),author:museumName}]
};
