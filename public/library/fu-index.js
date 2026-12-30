export const fuTitle='利沃尼亚与塞托服饰影像';
export const fuHref='#/assets?type=images&topic=fu';
export const fuOrigin='https://reprexbase.eu/fu/';
export const fuCurators='Ieva Pīgozne、Daniel Antal、Asmah Federico';
export const fuDirectory=(key,label)=>fuHref+'&'+new URLSearchParams({[key]:label});
export const isFu=r=>r?.collection_id==='fu-clothing';
export const fuFacets={group:'专题',room:'展厅',kind:'类型',repository:'关联机构',place:'地点',actor:'采集与摄影',materials:'材质',techniques:'技法',uses:'穿着与场合',date:'记录年份',image:'图像'};
export const roomNames={l0:'利沃尼亚 · 导言',l1:'主要服装',l2:'头饰',l3:'袜与鞋履',l4:'手套',l5:'其他服饰配件',l6:'新娘装束',l7:'历史照片',s1:'塞托 · 导言',s2:'塞托民族志摄影',s3:'布达佩斯民族志博物馆',s4:'海克尔的田野采集',s5:'连指手套比较',s6:'塞托马博物馆之旅',s7:'塞托服饰与首饰'};
export const fuMuseums={'skm-fi':'芬兰国家博物馆','erm-ee':'爱沙尼亚国家博物馆',neprajz:'布达佩斯民族志博物馆',varska:'韦尔斯卡农庄博物馆',obinitsa:'奥比尼察博物馆',saatse:'萨采博物馆',moniste:'默尼斯泰乡村生活博物馆',lebm:'拉脱维亚民族志露天博物馆'};
export function fuTags(record){
  const o=record.museumObject;
  const values={group:[o.group],room:o.links.map(([k])=>roomNames[k]),kind:[o.kind],repository:[o.repository],
    place:o.places,actor:[o.actor],materials:o.materials,techniques:o.techniques,uses:o.uses,date:[o.date],
    image:[record.media.some(m=>m.path.startsWith('https://'))?'原馆外链':record.media.length?'站内有图':'待补图']};
  return Object.entries(values).flatMap(([key,list])=>[...new Set(list.filter(Boolean))].map(label=>({
    key,label,href:fuDirectory(key,label),id:'fu-'+key+'-'+Array.from(label,c=>c.codePointAt(0).toString(36)).join('-')
  })));
}
export function seedFuTags(records){
  const tree=new Map();
  for(const r of records.filter(isFu)){
    for(const {id,key,label,href} of fuTags(r)){
      const parentId='fu-'+key;
      if(!tree.has(parentId))tree.set(parentId,{id:parentId,label:fuFacets[key],dimension:'group',parentId:'fu-root',recordIds:[]});
      if(!tree.has(id))tree.set(id,{id,label,href,dimension:'garment',parentId,recordIds:[]});
      tree.get(id).recordIds.push(r.id);
    }
  }
  return tree.size?[{id:'fu-root',label:fuTitle,dimension:'group',parentId:null,recordIds:[]},...tree.values()]:[];
}
