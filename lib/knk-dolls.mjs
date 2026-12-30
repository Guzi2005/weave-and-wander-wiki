import {issues,sourceIndex,dollBookId} from '../public/library/knk.js';
import {plates} from '../public/library/mudragel-plates.js';
import {dollTags} from '../public/library/doll-tags.js';

export function knkDolls(){
  const illustrated=new Set(plates.flatMap(p=>p.matches.map(m=>m.issue)));
  return [...issues.values()].map(({id,bookId,issue,name,label,year,title,url,path,photo,width,height})=>{
    const catalog={id:'knk',publisher:'De Agostini',country:'俄罗斯',year,style:name,
      numberLabel:'原刊期号',tags:['民族服饰'],regions:[],url:sourceIndex};
    const record={
      id,title:name,record_type:'object',category:'图像',collection_id:'doll-catalogs',
      revision:1,status:'已整理',tagIds:['representation-2'],observations:[],date_text:year,
      museumObject:{topic:'dolls',dollKind:'costume',catalog,model:label,type:'随刊人偶',material:'瓷、纺织品'},
      source:{record_id:bookId,site:'ToyByToy',title,url,language:'ru',year,country:'俄罗斯',accessed:'2026-12-30'},
      related_ids:illustrated.has(issue)?[dollBookId]:[],
      media:[{role:'source',title:name,width,height,path,originalUrl:photo,credit:'ToyByToy · '+title}]
    };
    record.tagIds.push(...dollTags(record).map(tag=>tag.id));
    return record;
  });
}
