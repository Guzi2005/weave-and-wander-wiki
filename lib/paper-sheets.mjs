import {periodPlates} from './paper-plates.mjs';
import groups from './paper-sheets.json' with {type:'json'};

const accessed='2026-12-27';
const pinUrl=id=>'https://jp.pinterest.com/pin/'+id+'/';

// A Pin identifies a save. Different saves can use one file, and several
// scans can reproduce the same sheet. Preserve all three identities.
export function paperSheets(){
  const issuePins=new Map();
  const standalone=groups.flatMap(group=>group.sheets.flatMap(sheet=>{
    const {images,title,original,plate,reference}=sheet;
    const pins=images.flatMap(image=>image.pins);
    const artist=sheet.artist||group.artist;
    const scene=group.name==='纸模型与布景';
    const source={site:'Pinterest',title:original||title,url:pinUrl(pins[0]),accessed,
      author:artist,record_id:sheet.book||group.book,figure:plate?'图版 '+plate:undefined};
    const citations=pins.slice(1).map((pin,i)=>({
      title:'同页收藏 '+(i+2),site:'Pinterest',url:pinUrl(pin),accessed
    }));
    if(reference)citations.unshift({title:reference[0],url:reference[1],accessed});
    const media=images.map(({key,width,height,size='originals'},i)=>{
      const originalUrl='https://i.pinimg.com/'+size+'/'+key.slice(0,6).match(/../g).join('/')+'/'+key+'.jpg';
      citations.push({title:images.length>1?'原图 '+(i+1):'查看原图',site:'Pinterest',url:originalUrl,accessed});
      return {role:'source',title,label:source.figure||(images.length>1?'图像 '+(i+1):'图像'),width,height,originalUrl,
        path:'/assets/research/paper-dolls/'+key.slice(0,12)+'.webp'};
    });
    const pinSheet={
      id:'WW-PD-'+images[0].key.slice(0,12).toUpperCase(),title,
      record_type:'object',category:'图像',collection_id:'paper-sheets',tagIds:['representation-2'],
      status:'已整理',revision:1,source,media,citations,
      museumObject:{topic:'dolls',dollKind:'paper',type:scene?'纸偶布景':'纸偶图版',
        paperIp:group.ip,figure:plate?'图版 '+plate:undefined,original:plate?original:undefined,
        maker:artist,mark:!plate?original:undefined},
      names:[{text:group.name},...(original?[{text:original}]:[])]
    };
    if(!sheet.book)return [pinSheet];
    issuePins.set(sheet.book,pinSheet);
    return [];
  }));
  return standalone.concat(periodPlates(issuePins));
}
