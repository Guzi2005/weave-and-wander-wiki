import {dollsHref} from './image-navigation.js';

export function dollStyle(record){
  const c=record.museumObject?.catalog;
  if(!c)return '';
  if(c.style)return c.style;
  if(c.id==='asahi'&&c.line)return c.line;
  if(c.ip==='miffy'&&c.series)return c.series;
  if(!record.title)return '';
  if(c.id==='usaburo')return record.title.replace(/（[^）]+）$/,'').replace(/　[男女]$/,'');
  if(c.ip==='sanrio'&&record.culture?.text==='冲绳·琉球'&&record.title==='琉装キティ')return '琉装';
  return record.title;
}

export const dollFields={line:'系列',style:'款式',year:'发行年',region:'服饰国家或地区',culture:'所属文化区',tag:'服饰与主题'};

export function dollValues(record){
  const c=record.museumObject?.catalog;
  return {
    line:[c?.series,c?.line].filter(Boolean),
    style:[dollStyle(record)].filter(Boolean),
    year:c?.year?[c.year]:[],
    region:c?.regions||[],
    culture:record.culture?.text?[record.culture.text]:[],
    tag:c?.tags||record.museumObject?.dressTags||[]
  };
}

// Stable keys do not depend on where a catalogue entry appears in the list.
export function dollTags(record){
  const tags=[];
  for(const [key,labels] of Object.entries(dollValues(record))){
    for(const label of labels){
      const suffix=Array.from(label,ch=>ch.codePointAt(0).toString(36)).join('-');
      tags.push({id:'doll-'+key+'-'+suffix,label,dimension:'doll',parentId:'doll-'+key,filter:key});
    }
  }
  return tags;
}

export function seedDollTags(records){
  const nodes=new Map();
  for(const record of records){
    if(!record.museumObject?.catalog&&!record.museumObject?.dressTags)continue;
    for(const tag of dollTags(record)){
      if(!nodes.has(tag.parentId))nodes.set(tag.parentId,{id:tag.parentId,label:dollFields[tag.filter],dimension:'group',parentId:null,recordIds:[]});
      if(!nodes.has(tag.id))nodes.set(tag.id,{...tag,recordIds:[]});
      nodes.get(tag.id).recordIds.push(record.id);
    }
  }
  return [...nodes.values()];
}

export function dollTagHref(node){
  if(node.dimension!=='doll')return '';
  const key=node.parentId?.slice(5);
  return Object.hasOwn(dollFields,key)?dollsHref+'&'+new URLSearchParams({[key]:node.label}):'';
}
