import {displayDollLabel} from './doll-labels.js';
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

export const dollFields={line:'系列',style:'款式',variant:'选项',year:'发行年',region:'服饰国家或地区',ethnicity:'民族与社群',culture:'所属文化区',tag:'服饰与主题'};

export const dollLine=value=>value==='Dolls'?'Doll':value;
export const dollLabel=(key,value)=>displayDollLabel(key,key==='line'?dollLine(value):value);
export function dollNodeLabel(node){
  return node.dimension==='doll'||node.dimension==='ip'?dollLabel(node.filter,node.label):node.label;
}

export function dollValues(record){
  const c=record.museumObject?.catalog;
  return {
    line:[c?.series,c?.line].filter(Boolean).map(dollLine),
    style:[dollStyle(record)].filter(Boolean),
    variant:c&&record.museumObject.variant?[record.museumObject.variant]:[],
    year:c?.year?[c.year]:[],
    region:c?.regions||record.museumObject?.regions||[],
    ethnicity:c?.ethnicities||[],
    culture:c?.culturePath||record.museumObject?.culturePath||record.museumObject?.cultures|| (record.culture?.text?[record.culture.text]:[]),
    tag:dollSubjects([...(c?.tags||[]),...(record.museumObject?.dressTags||[])])
  };
}


const aliases=new Map([['随刊赠品','随刊人偶'],['文化人型','文化人形'],['壺装束','壶装束'],['Eisa 舞','エイサー'],['Мотанка','莫坦卡']]);
export const dollSubject=name=>aliases.get(name)||name;
export const dollSubjects=labels=>[...new Set(labels.map(dollSubject).filter(Boolean))];

// A multi-country gift set is a list, not a chain of administrative divisions.
const localities=new Map([
  ['日本',['冲绳','和歌山','德岛']],['中国',['贵州']],['俄罗斯',['乌德穆尔特','巴什科尔托斯坦']]
]);
export function dollRegionPath(regions){
  return regions.length===2&&!!localities.get(regions[0])?.includes(regions[1]);
}

function tagId(key,label){
  return 'doll-'+key+'-'+Array.from(label,ch=>ch.codePointAt(0).toString(36)).join('-');
}

// A style name may occur under multiple IPs. Keep those branches independent.
export function dollTags(record){
  const tags=[],c=record.museumObject?.catalog,style=dollStyle(record);
  const scope=c?.ip?{ip:c.ip}:{};
  const styleId=tagId('style',c?.ip?c.ip+'/'+style:style);
  for(const [key,labels] of Object.entries(dollValues(record))){
    for(const label of new Set(labels)){
      const tag={id:tagId(key,label),label,dimension:'doll',parentId:'doll-'+key,filter:key};
      if(key==='line'&&label==='Doll'){
        tag.value=label;
        tag.label=dollLabel(key,label);
        tag.aliases=['Doll','Dolls'];
      }
      // 同一文化区跨国时，保留各自的上级和筛选范围。
      if(key==='culture'&&(['拉普兰','斯洛伐克','朝鲜半岛','哥萨克'].includes(label)||c?.regions?.[0]==='苏联')&&c?.regions?.length){
        tag.scope={region:c.regions[0]};
        tag.id=tagId(key,tag.scope.region+'/'+label);
      }
      if(key==='style'&&c?.ip){
        tag.id=styleId;
        tag.parentId='ip-'+c.ip;
        tag.scope=scope;
      }
      if(key==='variant'&&style){
        tag.id=tagId(key,[c.ip||'',style,label].join('/'));
        tag.parentId=styleId;
        tag.scope={...scope,style};
      }
      tags.push(tag);
    }
  }
  return tags;
}

// 分期只共享所附人偶的地域、民族与文化区，不接收人偶的款式、发行年等标签。
export function issueTags(geo){
  const {regions,culturePath,ethnicities}=geo;
  return dollTags({museumObject:{catalog:{regions,culturePath,ethnicities}}});
}

export function seedDollTags(records){
  const nodes=new Map(),parents=new Map();
  const group=(id,label,parentId)=>nodes.set(id,{id,label,dimension:'group',parentId,recordIds:[]});
  for(const record of records){
    const geo=record.journal?.key==='KNK'&&record.journal.geography;
    if(!geo&&!record.museumObject?.catalog&&!record.museumObject?.dressTags)continue;
    const tags=geo?issueTags(geo):dollTags(record);
    const regions=tags.filter(t=>t.filter==='region');
    const chain=geo?.culturePath||record.museumObject.catalog?.culturePath||record.museumObject.culturePath;
    const nested=dollRegionPath(regions.map(t=>t.label));
    const soviet=regions[0]?.label==='苏联';
    for(const tag of tags){
      if(!nodes.has('doll-root'))group('doll-root','人偶',null);
      if(tag.parentId==='doll-'+tag.filter&&!nodes.has(tag.parentId))group(tag.parentId,dollFields[tag.filter],'doll-root');
      if(!nodes.has(tag.id))nodes.set(tag.id,{...tag,recordIds:[]});
      nodes.get(tag.id).recordIds.push(record.id);
      // A shared region or culture is nested only if all records give the same path.
      const previous=tag.filter==='culture'&&chain?.[chain.indexOf(tag.label)-1];
      const parent=previous?tags.find(t=>t.filter==='culture'&&t.label===previous):tag.filter==='region'&&nested&&tag===regions[1]?regions[0]:
        tag.filter==='culture'&&soviet?regions[0]:tag.filter==='culture'&&(nested||regions.length===1)?regions.at(-1):null;
      if(tag.filter==='region'||tag.filter==='culture'){
        if(!parents.has(tag.id))parents.set(tag.id,parent?.id);
        else if(parents.get(tag.id)!==parent?.id)parents.set(tag.id,null);
      }
    }
  }
  for(const [id,parent] of parents)if(parent)nodes.get(id).parentId=parent;
  return [...nodes.values()];
}

export function dollTagHref(node){
  if(node.dimension!=='doll')return '';
  const key=node.filter||node.parentId?.slice(5);
  return Object.hasOwn(dollFields,key)?dollsHref+'&'+new URLSearchParams({...node.scope,[key]:node.value||node.label}):'';
}
