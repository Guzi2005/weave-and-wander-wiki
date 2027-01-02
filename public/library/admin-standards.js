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
export function dictionaryGroups(entries,system,query){
  const words=fold(query.trim()).split(/\s+/);
  const groups=new Map();
  for(const item of entries){
    if((system&&system!==item.system)||!words.every(w=>item.search.includes(w)))continue;
    if(!groups.has(item.system))groups.set(item.system,[]);
    groups.get(item.system).push(item);
  }
  return groups;
}

function button(text,cls){
  const btn=element('button',text,cls);
  btn.type='button';
  return btn;
}

function usage(use){
  const li=element('li'),info=element('div',null,'dict-use');
  li.append(info);
  info.append(link(use.href,use.name),element('small',(use.pending?'待核　':'')+use.detail));
  return li;
}

// Keep a single set of nodes for both views so expanded links and batches survive switching.
function branch(toggle,items,render,opened,first){
  const row=element('li'),children=element('ul');
  row.append(toggle,children);
  let offset=0;
  const next=element('li'),more=button('','dict-more');
  next.append(more);
  function append(){
    const batch=items.slice(offset,offset+12);
    next.remove();
    for(const item of batch)children.append(render(item));
    offset+=batch.length;
    if(offset<items.length){
      more.textContent='显示更多（余 '+(items.length-offset)+'）';
      children.append(next);
    }
  }
  function expand(value){
    toggle.setAttribute('aria-expanded',String(value));
    children.hidden=!value;
    if(!value||offset)return;
    if(first)children.append(first);
    append();
  }
  more.onclick=()=>{
    const last=next.previousElementSibling;
    append();
    const added=last.nextElementSibling.querySelector('button,a');
    added.focus({preventScroll:true});
    added.scrollIntoView({block:'nearest',inline:'nearest'});
  };
  toggle.onclick=()=>{
    const map=row.closest('.dict-map');
    const top=toggle.getBoundingClientRect().top;
    expand(children.hidden);
    if(map){
      map.scrollTop+=toggle.getBoundingClientRect().top-top;
      const node=children.hidden?toggle:children.firstElementChild.firstElementChild;
      const overflow=node.getBoundingClientRect().right-map.getBoundingClientRect().right+20;
      if(overflow>0)map.scrollLeft+=overflow;
    }
  };
  expand(opened);
  return row;
}

function article(item){
  const toggle=button('','dict-code');
  const pending=item.uses.some(u=>u.pending);
  toggle.append(element('bdi',item.value,'archive-badge '+codeColor(item.value,item.badge)),
    element('span',item.name),element('small',(pending?'含待核　':'')+item.uses.length+' 条关联'));
  const ref=element('li',null,'dict-ref');
  ref.append(link(item.href,'查看标准条目 ↗'));
  return branch(toggle,item.uses,usage,false,ref);
}

function panMap(view){
  let drag;
  view.onpointerdown=e=>{
    if(e.button||e.pointerType!=='mouse'||e.target.closest('a,button')||!view.classList.contains('dict-map'))return;
    e.preventDefault();
    view.setPointerCapture(e.pointerId);
    drag={x:e.clientX+view.scrollLeft,y:e.clientY+view.scrollTop};
  };
  view.onpointermove=e=>{
    if(!drag||!view.hasPointerCapture(e.pointerId))return;
    view.scrollTo(drag.x-e.clientX,drag.y-e.clientY);
  };
  view.onlostpointercapture=()=>{drag=null;};
}

export async function mountStandards(container,badge,current){
  const response=await fetch('/api/section-edits',{cache:'no-store'}).catch(()=>null);
  const revisions=response?.ok?await response.json().catch(()=>null):null;
  if(!current())return;
  const warnings=applyRevisions(Array.isArray(revisions)?revisions:[]);
  const entries=dictionary();
  badge.textContent=entries.length;
  const groups=element('div',null,'dict-groups'),bar=element('div',null,'dict-tools');
  const search=element('input'),count=element('span'),view=element('div',null,'dict-entries');
  search.type='search';search.placeholder='编码、原名、别称或关联条目';
  search.setAttribute('aria-label','检索标准词典');count.setAttribute('aria-live','polite');
  view.setAttribute('role','region');
  panMap(view);
  const modes=element('div',null,'dict-modes'),list=button('列表'),tree=button('树形导图');
  modes.setAttribute('role','group');modes.setAttribute('aria-label','词典视图');
  modes.append(list,tree);
  const root=element('div',null,'dict-root'),title=element('div','标准词典','dict-title'),systems=element('ul');
  root.append(title,systems);
  const reset=button('收起全部','dict-reset');
  let system='',mapping=false,initial=true;
  view.addEventListener('click',()=>{initial=false;});
  const scale=element('div',null,'dict-modes dict-scale');
  const minus=button('−'),normal=button('100%'),plus=button('＋');
  minus.setAttribute('aria-label','缩小导图');
  normal.setAttribute('aria-label','还原导图大小');
  plus.setAttribute('aria-label','放大导图');
  scale.append(minus,normal,plus);
  let zoom=100;
  function resize(value){
    const ratio=value/zoom;
    const x=(view.scrollLeft+view.clientWidth/2)*ratio-view.clientWidth/2;
    const y=(view.scrollTop+view.clientHeight/2)*ratio-view.clientHeight/2;
    zoom=value;
    root.style.zoom=zoom+'%';
    normal.textContent=zoom+'%';
    minus.disabled=zoom<=50;plus.disabled=zoom>=150;
    view.scrollTo(x,y);
  }
  minus.onclick=()=>resize(zoom-10);
  plus.onclick=()=>resize(zoom+10);
  normal.onclick=()=>resize(100);
  function position(){
    view.scrollTo(0,0);
    if(!mapping)return;
    const code=view.querySelector('.dict-code');
    if(!code)return;
    const edge=code.getBoundingClientRect().right-view.getBoundingClientRect().right;
    if(edge>0)view.scrollLeft=edge+14;
  }
  function layout(map){
    mapping=map;
    scale.hidden=!map;
    root.style.zoom=map?zoom+'%':'';
    list.setAttribute('aria-pressed',String(!map));
    tree.setAttribute('aria-pressed',String(map));
    view.classList.toggle('dict-map',map);
    view.setAttribute('aria-label',map?'标准词典树形导图':'标准词典列表');
    view.tabIndex=map?0:-1;
    position();
  }
  function filter(collapse=false){
    const matches=dictionaryGroups(entries,system,search.value);
    const size=[...matches.values()].reduce((sum,items)=>sum+items.length,0);
    count.textContent=size?size+' 项':'无匹配项';
    reset.disabled=!size;
    view.replaceChildren();
    systems.replaceChildren();
    if(!size)return;
    for(const [name,items] of matches){
      const toggle=button(name,'dict-system');
      toggle.append(element('small',items.length+' 项'));
      const opened=!collapse&&(matches.size===1||size<=30||(!mapping&&(!!search.value.trim()||!systems.children.length)));
      systems.append(branch(toggle,items,article,opened));
    }
    view.append(root);
    position();
  }
  for(const key of ['',...new Set(entries.map(e=>e.system))]){
    const btn=button(key||'全部');
    btn.setAttribute('aria-pressed',String(!key));
    btn.onclick=()=>{
      initial=false;system=key;
      for(const b of groups.children)b.setAttribute('aria-pressed',String(b===btn));
      filter();
    };
    groups.append(btn);
  }
  list.onclick=()=>layout(false);
  tree.onclick=()=>{layout(true);if(initial)filter(true);initial=false;};
  search.oninput=()=>{initial=false;filter();};
  reset.onclick=()=>filter(true);
  bar.append(search,count,scale,reset,modes);
  container.replaceChildren(groups,bar,view);
  if(!Array.isArray(revisions)||warnings.length){
    const status=element('p',warnings.length?'部分修订未能读取，请核对修订记录。':'修订未载入，当前仅显示内置词典。');
    status.setAttribute('role','alert');container.prepend(status);
  }
  layout(false);
  filter();
}
