import {routeCode,primaryCode} from './archive-identity.js';
import {authority} from './authority.js';
import {patternCode} from './pattern-code.js';
import {researchCode} from './research-routes.js';
import world from './world-m49.json' with {type:'json'};
import countries from './country-names.json' with {type:'json'};
import {bookLinkTitle} from './book-link-title.js';

const byCode=new Map(world.countries.flatMap(c=>c.m49Codes.map(code=>[code,c])));
const byName=new Map(world.countries.map(c=>[c.name,c]));
for(const [label,code] of [['中国','156'],['阿联酋','784']])byName.set(label,byCode.get(code));
const countryOf=n=>{
  const id=n.href.replace(/^#\/(?:atlas\/)?region\//,'');
  if(/^\d{6}$/.test(id)||n.kind==='ethnoRegion')return byCode.get('156');
  const code=id.match(/^world-(\d{3})\b/)?.[1];
  return code?byCode.get(code):['ichCountry','region'].includes(n.kind)?byName.get(n.label):undefined;
};
const title=c=>c.m49Code==='156'?'中国':c.name;
const normalize=s=>s.normalize('NFKC').toLowerCase().trim();

export function searchIndex(graph,nodes,kind){
  const people=new Map(),places=new Map();
  for(const n of graph.values()){
    if(n.kind==='ethnic')people.set(n.href,n.label);
    const c=countryOf(n);
    if(c)places.set(n.href,c);
  }
  const rows=nodes.map(n=>{
    const tags=new Set(),names=[n.label,n.href,...(n.alternateNames||[])];
    const record=/^#\/asset\/(?:images-)?(WW-[\w-]+)/.exec(n.href);
    const resource=/^#\/research\/(institutions|websites|exhibitions)\/entries\/([\w-]+)/.exec(n.href);
    const row=authority(n.href);
    const old=record?patternCode(record[1]):resource?researchCode({kind:resource[1],id:resource[2]}):routeCode(n.href);
    names.push(old,primaryCode(old),row?.code,row?.legacy);
    const group=n.motifOf&&graph.get(n.motifOf);
    const refs=[n.href,...n.edges.map(e=>e.href),...(group?.edges||[]).map(e=>e.href)];
    for(const ref of refs){
      if(people.has(ref))tags.add('e:'+ref);
      const c=places.get(ref);
      if(c)tags.add('c:'+c.m49Code);
    }
    const country=places.get(n.href);
    if(country&&(n.kind==='ichCountry'||/^#\/region\/world-\d{3}$/.test(n.href))){
      const entry=countries[country.isoAlpha2];
      names.push(entry?.en,...Object.values(entry?.local||{}));
    }
    return {n,tags,type:kind(n),text:normalize(names.join(' '))};
  });
  const groups=new Map([['国别',new Map()],['民族',new Map()]]);
  const used=new Set(rows.flatMap(r=>[...r.tags]));
  function add(key,group,id,label){
    if(!used.has(id))return;
    const parent=groups.get(key);
    if(!parent.has(group))parent.set(group,new Map());
    parent.get(group).set(id,label);
  }
  for(const c of new Set(places.values()))add('国别',c.regionName||'其他','c:'+c.m49Code,title(c));
  for(const [href,name] of people){
    const n=graph.get(href);
    const regions=new Set(n.edges.map(e=>places.get(e.href)).filter(Boolean).map(title));
    if(!regions.size)regions.add('未标注地区');
    for(const region of regions)add('民族',region,'e:'+href,name);
  }
  const types=[...new Set(rows.map(r=>r.type))].sort((a,b)=>a.localeCompare(b,'zh'));
  function match(type,q,filters){
    const term=normalize(q);
    return rows.filter(r=>(!type||r.type===type)&&r.text.includes(term)&&filters.every(f=>r.tags.has(f)));
  }
  return {groups,types,match};
}

export function graphFinder(el,graph,nodes,kind,href){
  let index;
  function prepare(){
    if(index)return index;
    index=searchIndex(graph,nodes,kind);
    for(const t of index.types)type.add(new Option(t,t));
    return index;
  }
  const type=el('select',{'aria-label':'节点类型'});
  type.add(new Option('全部类型',''));
  type.onfocus=prepare;
  const input=el('input',{type:'search','aria-label':'查找图中条目',placeholder:'搜索名称或档案编号'});
  const tags=el('div',{class:'kg-tags'}),menu=el('div',{class:'kg-cascade'});
  const results=el('ul',{class:'rel-results'});
  const selected=new Map();
  function button(label,action){
    const b=el('button',{type:'button',text:label});
    b.onclick=action;
    return b;
  }
  function render(){
    tags.replaceChildren(...[...selected].map(([key,{label}])=>button(label+' ×',()=>{
      selected.delete(key);render();input.focus();
    })));
    results.replaceChildren();
    if(!type.value&&!selected.size&&!input.value.trim())return;
    const matches=prepare().match(type.value,input.value,[...selected.values()].map(t=>t.id));
    if(!matches.length)results.append(el('li',{text:'没有匹配的条目'}));
    let offset=0;
    const more=button('显示更多',append);
    function append(){
      more.remove();
      for(const {n,type} of matches.slice(offset,offset+50)){
        const text=n.kind==='book'?bookLinkTitle(n.label):n.label;
        results.append(el('li',{},[el('a',{href:href(n)},[el('small',{text:type}),document.createTextNode(text)])]));
      }
      offset+=50;
      if(offset<matches.length)results.append(more);
    }
    append();
  }
  function column(level,items,key){
    while(menu.children.length>level)menu.lastChild.remove();
    const list=el('div');
    const entries=[...items];
    if(level)entries.sort((a,b)=>(level===2?a[1]:a[0]).localeCompare(level===2?b[1]:b[0],'zh'));
    for(const [id,value] of entries){
      const leaf=level===2;
      const b=button(leaf?value:id,()=>{
        if(leaf){
          selected.set(key,{id,label:value});
          menu.hidden=true;render();
          return;
        }
        for(const item of list.children)item.setAttribute('aria-expanded',String(item===b));
        column(level+1,value,key||id);
      });
      if(!leaf)b.setAttribute('aria-expanded','false');
      else b.setAttribute('aria-pressed',String(selected.get(key)?.id===id));
      list.append(b);
    }
    menu.append(list);
  }
  function open(){menu.hidden=false;column(0,prepare().groups)}
  input.onfocus=input.onclick=open;
  input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();input.closest('[popover]')?.hidePopover()}};
  input.oninput=()=>{menu.hidden=!!input.value;render()};
  type.onchange=()=>{menu.hidden=true;render()};
  menu.hidden=true;
  return el('div',{class:'kg-finder'},[el('div',{class:'kg-query'},[type,input]),tags,menu,results]);
}
