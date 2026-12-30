import {dollsHref} from './image-navigation.js';
import {esc} from './region-entry-cards.js';
import {dollFields,dollValues,dollSubject,dollLine,dollLabel} from './doll-tags.js';

export function catalogFacets(record){
  const c=record.museumObject.catalog;
  return {
    catalog:c&&[c.id,c.publisher||record.source.site],
    ip:c?.ip&&[c.ip,dollLabel('ip',c.ipName)],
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
    const values={kind:[[kind.id,kind.name]]};
    for(const [key,pair] of Object.entries(catalogFacets(record)))if(pair)values[key]=[pair];
    for(const [key,labels] of Object.entries(dollValues(record)))values[key]=labels.map(label=>[label,dollLabel(key,label)]);
    return {record,values};
  });
  const choices={kind:'分类',catalog:'目录',ip:'IP',country:'目录国别',...dollFields};
  const selected={},options={};
  for(const key of Object.keys(choices)){
    const available=['style','variant'].includes(key)?entries.filter(({values})=>
      (!selected.ip||values.ip?.[0][0]===selected.ip)&&
      (key!=='variant'||!selected.style||values.style?.[0]?.[0]===selected.style)):entries;
    const list=new Map(available.flatMap(e=>e.values[key]||[]));
    if(key==='ip')for(const group of books)list.set(group.id,dollLabel('ip',group.name));
    options[key]=[...list].sort((a,b)=>a[1].localeCompare(b[1],'zh'));
    const value=key==='tag'?dollSubject(params.get(key)):key==='line'?dollLine(params.get(key)):params.get(key);
    if(list.has(value))selected[key]=value;
  }
  const match=values=>Object.entries(selected).every(([key,id])=>values[key]?.some(pair=>pair[0]===id));
  const visible=entries.filter(e=>match(e.values)).map(e=>e.record);
  const volumes=books.filter(group=>match({ip:[[group.id]]}));
  function field([key,label]){
    if(!options[key].length||key==='variant'&&!selected.style&&!selected.variant)return '';
    const rest={...selected};
    delete rest[key];
    if(key==='ip')delete rest.style;
    if(key==='ip'||key==='style')delete rest.variant;
    const option=([id,name])=>{
      const href=filterHref({...rest,[key]:id});
      return '<option value="'+esc(href)+'"'+(selected[key]===id?' selected':'')+'>'+esc(name)+'</option>';
    };
    return '<label>'+label+'<select data-doll-filter="'+key+'"><option value="'+esc(filterHref(rest))+'">全部</option>'+
      options[key].map(option).join('')+'</select></label>';
  }
  const fields=Object.entries(choices);
  const empty='<p class="doll-empty">没有符合这些条件的人偶。<a href="'+dollsHref+'">查看全部人偶</a></p>';
  if(selected.kind==='souvenir'){
    const primary=([key])=>['kind','catalog','region','culture'].includes(key);
    const more=fields.filter(pair=>!primary(pair));
    const open=more.some(([key])=>selected[key]);
    const filters=fields.filter(primary).map(field).join('')+
      '<div class="doll-tools"><a href="'+dollsHref+'">重置</a><details class="doll-more"'+(open?' open':'')+'><summary>更多筛选</summary><div>'+
      more.map(field).join('')+'</div></details></div>';
    return {visible,volumes,filters,empty};
  }
  const filters=fields.map(field).join('');
  const links=[];
  for(const [key,label] of [['region','冲绳'],['tag','冲绳限定']]){
    if(!options[key].some(([id])=>id===label))continue;
    const active=selected[key]===label?' aria-current="true"':'';
    links.push('<a href="'+esc(filterHref({[key]:label}))+'"'+active+'>'+label+'</a>');
  }
  if(Object.keys(selected).length)links.push('<a href="'+dollsHref+'">重置</a>');
  const shortcuts=links.length?'<span class="doll-shortcuts">'+links.join('')+'</span>':'';
  return {visible,volumes,filters:filters+shortcuts,empty};
}
