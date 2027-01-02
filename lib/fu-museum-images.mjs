import {isNeprajzDollImage} from './neprajz-dolls.mjs';
// Only the ten image pairs published in the museum's NM 97015 catalogue.
const labels=['正面','背面','侧面一','侧面二','侧后方一','侧后方二','袋口与衣褶','衣褶与袋边','衣领','纽扣与吊牌'];
const urls=labels.map((label,i)=>{
  const base='https://gyujtemeny.neprajz.hu/multimedia/'+i+'/multimedia-73401072'+i;
  return {path:base+'.large.jpg',thumb:base+'.small.jpg',label,
    width:i===8?1200:900,height:i===8?900:1200};
});
// Exact preview URLs only. Objects without an open licence remain on LIMIS.
import {galleryData} from '../public/library/limis-gallery-data.js';
import {sashGallery} from '../public/library/tumenas-sashes.js';
const galleryPreviews=galleryData.concat(sashGallery).flatMap(({record})=>record.digitalObjectDataList
  .filter(o=>!o.licence.abbreviation)
  .map(o=>'https://www.limis.lt/api/media/image/'+record.id+'/'+o.media.lowQualityImage.id+'/false'));
const limisPreviews=[
  'https://www.limis.lt/api/media/image/542492690/600970836/false',
  'https://www.limis.lt/api/media/image/1301050546/1301050577/false',
  'https://www.limis.lt/api/media/image/1301291169/1301291199/false',
  'https://www.limis.lt/api/media/image/1302772270/1302772300/false'
];
export const museumImageSources=['https://gyujtemeny.neprajz.hu/multimedia/',...urls.flatMap(({path,thumb})=>[path,thumb]),...limisPreviews,...galleryPreviews];
export function isMuseumPair(id,m){
  return isNeprajzDollImage(id,m)||id==='WW-FU-NM-97015'&&urls.some(u=>u.path===m.path&&u.thumb===m.thumb&&m.originalUrl===u.path);
}
export function museumImages(id){
  return id==='WW-FU-NM-97015'?urls.map(u=>({...u,originalUrl:u.path,
    credit:'© Néprajzi Múzeum, Budapest · NM 97015',license:'原馆外链 · 图片使用说明',
    licenseUrl:'https://neprajz.hu/gyujtemenyek/reprodukcios-szolgaltatasok.html'})):[];
}
