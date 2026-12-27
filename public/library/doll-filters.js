import {dollsHref} from './image-navigation.js';
import {esc} from './region-entry-cards.js';

export function catalogFacets(record){
  const c=record.museumObject.catalog;
  return {
    catalog:c&&[c.id,record.source.site],
    ip:c?.ip&&[c.ip,c.ipName],
    country:c&&[c.country,c.country],
    culture:record.culture?.text&&[record.culture.text,record.culture.text]
  };
}
export function filterHref(values){
  const params=new URLSearchParams(values);
  return dollsHref+(params.size?'&'+params:'');
}

export function filterDolls(params,records,books,kindOf){
  const entries=records.map(record=>{
    const kind=kindOf(record);
    return {record,values:{kind:[kind.id,kind.name],...catalogFacets(record)}};
  });
  const choices={kind:'分类',catalog:'目录',ip:'IP',country:'目录国别',culture:'所属文化区'};
  const selected={},options={};
  for(const key of Object.keys(choices)){
    const list=new Map(entries.map(e=>e.values[key]).filter(Boolean));
    if(key==='ip')for(const group of books)list.set(group.id,group.name);
    options[key]=[...list].sort((a,b)=>a[1].localeCompare(b[1],'zh'));
    if(list.has(params.get(key)))selected[key]=params.get(key);
  }
  const match=(values,except)=>Object.entries(selected).every(([key,id])=>key===except||values[key]?.[0]===id);
  const visible=entries.filter(e=>match(e.values)).map(e=>e.record);
  const volumes=books.filter(group=>match({ip:[group.id]}));
  const filters=Object.entries(choices).map(([key,label])=>{
    if(!options[key].length)return '';
    const rest={...selected};
    delete rest[key];
    const option=([id,name])=>{
      const href=filterHref({...rest,[key]:id});
      return '<option value="'+esc(href)+'"'+(selected[key]===id?' selected':'')+'>'+esc(name)+'</option>';
    };
    return '<label>'+label+'<select data-doll-filter="'+key+'"><option value="'+esc(filterHref(rest))+'">全部</option>'+
      options[key].map(option).join('')+'</select></label>';
  }).join('');
  const reset='<a href="'+dollsHref+'">重置</a>';
  return {visible,volumes,filters:filters+(Object.keys(selected).length?reset:''),
    empty:'<p class="doll-empty">没有符合这些条件的人偶。<a href="'+dollsHref+'">查看全部人偶</a></p>'};
}
