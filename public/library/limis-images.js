import {records} from './limis-image-records.js';
import {cardCategories,looseHref} from './image-navigation.js';

const titles={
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
const postcardTypes=new Set(['fotoatvirukas','atvirlaiškis']);
// Explicitly curated sequence. A matching title alone cannot identify a series.
const rally=[1301050546,1301291169,1302772270];
const group=rally.map(id=>records.find(r=>r.id===id));
const collections={
  805633:['kkm-lt','凯代尼艾地方博物馆'],
  805984:['tkm-lt','陶拉格“桑塔卡”地方博物馆'],
  805488:['vzm-lt','巴拉瑙斯卡斯与维埃努奥利斯－茹考斯卡斯纪念博物馆']
};
const subjects={
  212019457:['家庭','照片明信片','复制件','两次世界大战之间'],
  1301050546:['萨尤季斯','集会','立陶宛三色旗','黑白摄影','Benjaminas Pocius'],
  80956049:['文学','教育','师生合影','黑白摄影']
};
const locations={
  212019457:['题名所指','凯代尼艾','Kėdainiai',2],
  1301050546:['拍摄地','陶拉格','J. Tumo-Vaižganto g. 1A, Tauragė',7],
  80956049:['拍摄地','阿尼克什奇艾','Anykščiai',9]
};
export const limisImages=records.filter(r=>!rally.slice(1).includes(r.id)).map(record=>{
  const {id,museum,inventoryNo:accession}=record;
  const [title,type]=titles[id];
  const postcard=postcardTypes.has(record.type.title);
  const shelf=postcard?postcardShelf:looseHref;
  const href=shelf+(postcard?'&set=limis-':'&item=')+id;
  const source='https://www.limis.lt/valuables/e/'+museum.id+'/'+id;
  const members=id===rally[0]?group:[record];
  const [institution,museumName]=collections[museum.id]||[];
  const tags=subjects[id]||[];
  const [role,city,address,area]=locations[id]||[];
  const place=area?{role,city,address,href:'#/region/world-440/adm1/'+area}:null;
  const views=members.flatMap(member=>member.digitalObjectDataList.map(obj=>{
    const {media,licence}=obj;
    const local=['PD','CC BY-NC-ND','CC BY-NC'].includes(licence.abbreviation);
    const file=licence.allowDownload?media.highestQualityImage:media.lowQualityImage;
    const [width,height]=file.resolution.split('x').map(Number);
    const itemUrl='https://www.limis.lt/valuables/e/'+member.museum.id+'/'+member.id;
    return {obj,member,width,height,source:itemUrl+'?digitalObjectId='+obj.id,
      src:local?'/assets/research/limis/image-'+obj.id+'.jpg':
        'https://www.limis.lt/api/media/image/'+member.id+'/'+file.id+'/false'};
  }));
  const titlePath=postcard?['卡片','明信片']:['散张'];
  return {record,members,views,title,type,institution,museumName,tags,place,accession:members.length>1?members.map(m=>m.inventoryNo).join('、'):accession,postcard,shelf,href,source,titlePath,cover:views[0].src,
    year:record.creationDateStr||record.manufactureDateStr||''};
});
export const looseImages=limisImages.filter(r=>!r.postcard);
export const museumPostcards=limisImages.filter(r=>r.postcard);
