import {systems,relations,systemHref} from './authority-systems.js';
import {authority,gbPath,wnsPath,applyRevisions} from './authority.js';
import {register} from './authority-register.js';
import {GB_ETHNIC} from '../tag-presets.js';
import {stamps} from './stamps/catalog.js';
import {codeColor} from './archive-badge.js';

const fold=s=>s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const gb='GB/T 3304-1991';
export function dictionary(){
  const entries=[];
  function add(system,badge,value,name,href,uses,terms=''){
    const search=fold([system,value,name,terms,...uses.map(r=>r.name)].join(' '));
    entries.push({system,badge,value,name,href,uses,search});
  }
  for(const [num,alpha,name] of GB_ETHNIC){
    add(gb,'GBT3304',num+' '+alpha,name,'#'+gbPath+'?code='+num,[{name,href:authority('ethnic-'+num).href,detail:'民族'}]);
  }
  const postal=new Map();
  for(const stamp of stamps)for(const code of stamp.wns||[]){
    if(!postal.has(code))postal.set(code,[]);
    postal.get(code).push({name:stamp.title,href:stamp.href,detail:stamp.date});
  }
  for(const [code,uses] of [...postal].sort())add('WNS','WNS',code,uses[0].name,'#'+wnsPath+'?code='+code,uses);
  for(const [key,scheme] of Object.entries(systems)){
    for(const item of register(key,true)){
      const uses=item.uses.map(({row,ref})=>({
        name:row.name,href:row.href,pending:ref.status!=='verified',
        detail:[row.kind,ref.role,relations[ref.relation],ref.edition,ref.date].filter(Boolean).join('　')
      }));
      const href=uses.some(u=>!u.pending)?item.href:systemHref(key);
      add(scheme.label,scheme.badge,item.value,item.original,href,uses,item.text);
    }
  }
  return entries;
}

const element=(tag,text,cls)=>{
  const e=document.createElement(tag);
  if(text)e.textContent=text;
  if(cls)e.className=cls;
  return e;
};
function link(href,text){
  const a=element('a',text);
  a.href='/'+href;
  return a;
}
function article(item){
  const row=element('details'),summary=element('summary');
  const code=element('bdi',item.value,'archive-badge '+codeColor(item.value,item.badge));
  const pending=item.uses.some(u=>u.pending);
  summary.append(element('small',item.system),code,element('span',item.name),
    element('small',pending?'含待核':item.uses.length+' 条关联'));
  row.append(summary);
  row.ontoggle=()=>{
    if(!row.open||row.children.length>1)return;
    const detail=element('div');
    detail.append(link(item.href,'查看标准条目 ↗'));
    for(const use of item.uses){
      const line=element('div');
      line.append(link(use.href,use.name),element('small',(use.pending?'待核　':'')+use.detail));
      detail.append(line);
    }
    row.append(detail);
  };
  return row;
}

export async function mountStandards(container,badge,current){
  const response=await fetch('/api/section-edits',{cache:'no-store'}).catch(()=>null);
  const revisions=response?.ok?await response.json().catch(()=>null):null;
  if(!current())return;
  const warnings=applyRevisions(Array.isArray(revisions)?revisions:[]);
  const entries=dictionary();
  badge.textContent=entries.length;
  const groups=element('div',null,'dict-groups'),bar=element('div',null,'dict-tools');
  const search=element('input'),count=element('span'),list=element('div',null,'dict-entries');
  search.type='search';search.placeholder='编码、原名、别称或关联条目';
  search.setAttribute('aria-label','检索标准词典');count.setAttribute('aria-live','polite');
  const more=element('button','显示更多','btn btn-quiet');
  let system='',matches=[],offset;
  function append(){
    const batch=matches.slice(offset,offset+30);
    list.append(...batch.map(article));offset+=batch.length;
    more.hidden=offset===matches.length;
    count.textContent=matches.length?offset+' / '+matches.length+' 项':'无匹配项';
  }
  function filter(){
    const words=fold(search.value.trim()).split(/\s+/);
    matches=entries.filter(r=>(!system||r.system===system)&&words.every(w=>r.search.includes(w)));
    offset=0;list.replaceChildren();append();
  }
  for(const key of ['',...new Set(entries.map(e=>e.system))]){
    const btn=element('button',key||'全部');
    btn.type='button';btn.setAttribute('aria-pressed',String(!key));
    btn.onclick=()=>{
      system=key;
      for(const b of groups.children)b.setAttribute('aria-pressed',String(b===btn));
      filter();
    };
    groups.append(btn);
  }
  search.oninput=filter;more.onclick=append;
  bar.append(search,count);
  container.replaceChildren(groups,bar,list,more);
  if(!Array.isArray(revisions)||warnings.length){
    const status=element('p',warnings.length?'部分修订未能读取，请核对修订记录。':'修订未载入，当前仅显示内置词典。');
    status.setAttribute('role','alert');container.prepend(status);
  }
  filter();
}
