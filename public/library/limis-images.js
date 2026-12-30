import {records} from './limis-image-records.js';
import {cardCategories,looseHref} from './image-navigation.js';

const titles={
  1309732419:['家庭合影','银盐照片'],
  227008432:['凯代尼艾德国教区学校学生，1928年','照片明信片'],
  1318204531:['木屋旁纺纱的女子','照片组'],
  336816294:['贴有邮票的明信片','明信片'],
  82677773:['安塔纳斯·茹考斯卡斯－维埃努奥利斯的葬礼','照片'],
  1315702683:['安塔纳斯·波维莱蒂斯的婚礼，宾客送行','照片']
};
const postcardShelf=cardCategories.find(c=>c.id==='postcards').href;
const postcardTypes=new Set(['fotoatvirukas','atvirlaiškis']);
export const limisImages=records.map(record=>{
  const {id,museum,inventoryNo:accession}=record;
  const [title,type]=titles[id];
  const postcard=postcardTypes.has(record.type.title);
  const shelf=postcard?postcardShelf:looseHref;
  const href=shelf+(postcard?'&set=limis-':'&item=')+id;
  const source='https://www.limis.lt/valuables/e/'+museum.id+'/'+id;
  const views=record.digitalObjectDataList.map(obj=>{
    const {media,licence}=obj;
    const local=['PD','CC BY-NC-ND','CC BY-NC'].includes(licence.abbreviation);
    const file=licence.allowDownload?media.highestQualityImage:media.lowQualityImage;
    const [width,height]=file.resolution.split('x').map(Number);
    return {obj,width,height,source:source+'?digitalObjectId='+obj.id,
      src:local?'/assets/research/limis/image-'+obj.id+'.jpg':
        'https://www.limis.lt/api/media/image/'+id+'/'+file.id+'/false'};
  });
  const titlePath=postcard?['卡片','明信片']:['散张'];
  return {record,views,title,type,accession,postcard,shelf,href,source,titlePath,cover:views[0].src,
    year:record.creationDateStr||record.manufactureDateStr||''};
});
export const looseImages=limisImages.filter(r=>!r.postcard);
export const museumPostcards=limisImages.filter(r=>r.postcard);
