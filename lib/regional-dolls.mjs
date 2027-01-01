import rows from './regional-dolls.json' with {type:'json'};
import {dollTags,dollSubjects} from '../public/library/doll-tags.js';

const names={tangdoll:'唐娃娃',licca:'莉卡 リカちゃん',sanrio:'三丽鸥 Sanrio',snoopy:'史努比 Snoopy',nobishiba:'のびしば'};
const accessed='2026-12-28';

function record(row){
  const {key,title,culture,regions,tags,ip,year,site,url,series,variant,model,dimensions,scope,ref}=row;
  const language=row.language||'ja',postcard=row.catalog==='soviet-postcards';
  const folk=row.catalog.startsWith('folk-');
  const catalog={id:folk?row.catalog+'-'+new URL(url).hostname:row.catalog,country:row.country||regions[0],regions,tags,year,series,style:row.style,family:folk?series:undefined,ip,ipName:names[ip],
    line:ip==='sanrio'?'Hello Kitty':undefined,publisher:row.publisher||site,
    sourceLabel:row.label||site+' · '+(postcard?'明信片图录':row.catalog==='mercari'||row.catalog==='kurupaya'?'实拍页':'商品页')};
  const base='/assets/research/travel-dolls/catalog-set-'+key;
  const media=row.photos.map(([originalUrl,width,height],i)=>({role:'source',title,originalUrl,width,height,
    path:base+(i?'-'+(i+1):'')+'.webp'}));
  if(key==='mataro-8116'){
    media.unshift({...media[0],title:title+' · 透明底',path:base+'-cut.webp'});
  }
  const result={
    id:'WW-CAT-SET-'+key.toUpperCase(),title,record_type:'object',category:'图像',collection_id:'doll-catalogs',
    status:'已整理',revision:1,observations:[],culture:{text:culture},date_text:year,
    source:{site,title:row.original||title,url,language,accessed:row.accessed||accessed,
      ...(row.websiteId?{website_id:row.websiteId,institution_id:row.institutionId,country:row.country}:{})},
    citations:[ref,...(row.refs||[])].filter(Boolean).map(([title,url])=>({title,url,accessed:row.accessed||accessed})),
    museumObject:{topic:'dolls',dollKind:'costume',type:folk?series:postcard?'人偶明信片':'服饰人偶',catalog,
      model,variant,dimensions,maker:row.maker,material:row.material,distribution:scope,cultureBasis:row.basis,
      repository:row.repository,costumeCredit:row.costumeCredit,cultures:row.cultures},media
  };
  catalog.tags=dollSubjects(catalog.tags);
  result.tagIds=['representation-2',...(ip?['ip-'+ip]:[]),...dollTags(result).map(t=>t.id)];
  return result;
}

export function regionalDolls(){
  const items=rows.map(record);
  const linkedSeries=new Set(['Traditional Latvian Dolls','Traditional Lithuanian Dolls']);
  const groups=new Map();
  for(const item of items){
    const {id,series,ip}=item.museumObject.catalog;
    const group=ip==='tangdoll'?ip:linkedSeries.has(series)?series:
      ['soviet-postcards','agate','balzekas','babog','tev'].includes(id)?id:null;
    if(!group)continue;
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(item);
  }
  for(const group of groups.values()){
    for(const item of group)item.related_ids=group.filter(r=>r!==item).map(r=>r.id);
  }
  return items;
}
