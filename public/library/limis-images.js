import {sashGallery} from './tumenas-sashes.js';
import {galleryData} from './limis-gallery-data.js';
import {spinningTools} from './lnm-spinning.js';
import {greetingCard} from './lnm-spinning-data.js';
import {additions} from './limis-new-images.js';
import {records} from './limis-image-records.js';
import {cardCategories,looseHref,imageTopics} from './image-navigation.js';

const titles={
  363432024:['节日快乐贺年明信片','明信片'],
  20000006709394:['卧式纪念纺车','纺车'],
  1176562640:['佩珊瑚项链的特维尔布塔斯家族无名贵族女子','油画'],
  542492690:['谢杜瓦婚礼合影','照片'],
  212019457:['凯代尼艾一家人','照片明信片'],
  1301050546:['陶拉格夏季露天剧场的萨尤季斯集会','照片组'],
  80956049:['安塔纳斯·茹考斯卡斯－维埃努奥利斯与阿尼克什奇艾中学师生','照片'],
  1309732419:['家庭合影','银盐照片'],
  227008432:['凯代尼艾德国教区学校学生，1928年','照片明信片'],
  1318204531:['木屋旁纺纱的女子','照片组'],
  336816294:['贴有邮票的明信片','明信片'],
  82677773:['安塔纳斯·茹考斯卡斯－维埃努奥利斯的葬礼','照片'],
  1315702683:['安塔纳斯·波维莱蒂斯的婚礼，宾客送行','照片']
};
const postcardShelf=cardCategories.find(c=>c.id==='postcards').href;
const postcardTypes=new Set(['fotoatvirukas','atvirlaiškis','atvirukas']);
// Explicitly curated sequence. A matching title alone cannot identify a series.
const rally=[1301050546,1301291169,1302772270];
const group=rally.map(id=>records.find(r=>r.id===id));
const collections={
  805191:['national-museum-of-lithuania','立陶宛国家博物馆'],
  805391:['sam-lt','希奥利艾“晨曦”博物馆'],
  805272:['etnocosmos','立陶宛民族宇宙学博物馆'],
  805209:['cdm','M. K. 丘尔廖尼斯国家艺术博物馆'],
  805180:['lndm','立陶宛国家艺术博物馆'],
  805307:['lem-lithuania','立陶宛民族志博物馆'],
  805633:['kkm-lt','凯代尼艾地方博物馆'],
  805984:['tkm-lt','陶拉格“桑塔卡”地方博物馆'],
  805488:['vzm-lt','巴拉瑙斯卡斯与维埃努奥利斯－茹考斯卡斯纪念博物馆']
};
const subjects={
  363432024:['波兰','扎科帕内','彩色印刷','新年','1967年'],
  20000006709394:['纺车','纪念品','木雕','车木','1972年'],
  1176562640:['油画','肖像画','贵族','珊瑚项链','亚麻画布','19世纪中叶'],
  542492690:['婚礼','合影','谢杜瓦','1936年'],
  212019457:['家庭','照片明信片','复制件','两次世界大战之间'],
  1301050546:['萨尤季斯','集会','立陶宛三色旗','黑白摄影','Benjaminas Pocius'],
  80956049:['文学','教育','师生合影','黑白摄影']
};
const locations={
  542492690:['拍摄地','谢杜瓦','Šeduva, Radviliškis',6],
  1176562640:['家族庄园旧址所在地区','凯代尼艾区','Kėdainiai',2],
  212019457:['题名所指','凯代尼艾','Kėdainiai',2],
  1301050546:['拍摄地','陶拉格','J. Tumo-Vaižganto g. 1A, Tauragė',7],
  80956049:['拍摄地','阿尼克什奇艾','Anykščiai',9]
};
const estate=[50000014592710,50000014591730];
const galleryEntries=galleryData.concat(sashGallery);
export const galleryById=new Map(galleryEntries.map(item=>[item.record.id,item]));
export const limisImages=records.concat(additions,greetingCard,galleryEntries.map(item=>item.record)).filter(r=>!rally.slice(1).includes(r.id)&&r.id!==estate[1]).map(record=>{
  const {id,museum,inventoryNo:accession}=record;
  const gallery=galleryById.get(id);
  const [title,type]=gallery?[gallery.title,gallery.type]:titles[id];
  const postcard=postcardTypes.has(record.type.title);
  const topic=imageTopics.find(t=>gallery?.tool?t.id==='tools':t.label===type);
  const shelf=topic?topic.href+'&category='+(gallery?.tool?'textile-tools':topic.category):postcard?postcardShelf:looseHref;
  const href=shelf+(postcard?'&set=limis-':'&item=')+id;
  const source='https://www.limis.lt/valuables/e/'+museum.id+'/'+id;
  const members=id===rally[0]?group:id===estate[0]?estate.map(k=>galleryById.get(k).record):[record];
  const [institution,museumName]=collections[museum.id]||[];
  const tags=gallery?.tags||subjects[id]||[];
  const [role,city,address,area]=locations[id]||[];
  const place=gallery&&!gallery.sash?{role:gallery.role,city:gallery.city,address:gallery.address||gallery.city,href:'#/region/world-440'+(gallery.area?'/adm1/'+gallery.area:'')}:id===363432024?{role:'寄出地',city:'扎科帕内',address:'Zakopane',country:'Poland',href:'#/region/world-616'}:area?{role,city,address,href:'#/region/world-440/adm1/'+area}:null;
  const views=members.flatMap(member=>member.digitalObjectDataList.map(obj=>{
    const {media,licence}=obj;
    const local=['PD','CC BY-NC-ND','CC BY-NC'].includes(licence.abbreviation)||(gallery?.sash&&licence.abbreviation==='CC BY');
    const file=licence.allowDownload&&licence.abbreviation?media.highestQualityImage:media.lowQualityImage;
    const [width,height]=file.resolution.split('x').map(Number);
    const itemUrl='https://www.limis.lt/valuables/e/'+member.museum.id+'/'+member.id;
    return {obj,member,width,height,source:itemUrl+'?digitalObjectId='+obj.id,
      src:local?'/assets/research/limis/image-'+obj.id+'.jpg':
        'https://www.limis.lt/api/media/image/'+member.id+'/'+file.id+'/false'};
  }));
  const titlePath=gallery?.tool?[topic.name,'纺织工具',type]:topic?[topic.name,topic.label]:postcard?['卡片','明信片']:['散张'];
  const accessed=gallery?.accessed||(gallery||additions.includes(record)||record===greetingCard?'2026-12-31':'2026-12-30');
  return {record,topic,sash:gallery?.sash,tool:gallery?.tool,accessed,show:gallery?.show,page:gallery?.page,caption:gallery?.caption,members,views,title,type,institution,museumName,tags,place,accession:members.length>1?members.map(m=>m.inventoryNo).join('、'):accession||'',postcard,shelf,href,source,titlePath,cover:views[0].src,
    year:record.creationDateStr||record.manufactureDateStr||''};
}).concat(spinningTools);
export const looseImages=limisImages.filter(r=>!r.postcard&&!r.topic);
export const museumPostcards=limisImages.filter(r=>r.postcard);
