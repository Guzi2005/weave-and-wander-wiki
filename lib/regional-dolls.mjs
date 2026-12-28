import rows from './regional-dolls.json' with {type:'json'};
import {dollTags} from '../public/library/doll-tags.js';

const names={licca:'莉卡 リカちゃん',sanrio:'三丽鸥 Sanrio',snoopy:'史努比 Snoopy',nobishiba:'のびしば'};
const accessed='2026-12-28';

function record(row){
  const {key,title,culture,regions,tags,ip,year,site,url,series,variant,model,dimensions,scope,ref}=row;
  const language=row.language||'ja',postcard=language==='ru';
  const folk=row.catalog.startsWith('folk-');
  const catalog={id:folk?row.catalog+'-'+new URL(url).hostname:row.catalog,country:row.country||regions[0],regions,tags,year,series,style:row.style,family:folk?series:undefined,ip,ipName:names[ip],
    line:ip==='sanrio'?'Hello Kitty':undefined,publisher:row.publisher||site,
    sourceLabel:site+' · '+(postcard?'明信片图录':row.catalog==='mercari'||row.catalog==='kurupaya'?'实拍页':'商品页')};
  const base='/assets/research/travel-dolls/catalog-set-'+key;
  const media=row.photos.map(([originalUrl,width,height],i)=>({role:'source',title,originalUrl,width,height,
    path:base+(i?'-'+(i+1):'')+'.webp'}));
  if(key==='mataro-8116'){
    media.unshift({...media[0],title:title+' · 透明底',path:base+'-cut.webp'});
  }
  const result={
    id:'WW-CAT-SET-'+key.toUpperCase(),title,record_type:'object',category:'图像',collection_id:'doll-catalogs',
    status:'已整理',revision:1,observations:[],culture:{text:culture},date_text:year,
    source:{site,title:row.original||title,url,language,accessed},
    citations:ref?[{title:ref[0],url:ref[1],accessed}]:[],
    museumObject:{topic:'dolls',dollKind:'costume',type:folk?series:postcard?'人偶明信片':'服饰人偶',catalog,
      model,variant,dimensions,distribution:scope,cultureBasis:row.basis},media
  };
  result.tagIds=['representation-2',...(ip?['ip-'+ip]:[]),...dollTags(result).map(t=>t.id)];
  return result;
}

export function regionalDolls(){
  const items=rows.map(record);
  const cards=items.filter(r=>r.museumObject.catalog.id==='soviet-postcards');
  for(const item of cards)item.related_ids=cards.filter(r=>r!==item).map(r=>r.id);
  return items;
}
