import {catalogRoute,catalogText} from './catalog-links.js';
import {supportsLinks,valueChoices} from './catalog-options.js';
import {sortable} from './catalog-rows.js';

function control(cls,label){
  const b=document.createElement('button');
  b.type='button';b.className=cls;b.title=label;b.setAttribute('aria-label',label);
  return b;
}

// 已选条目和检索词分开。检索过程不会把半个词写进原值或覆盖已选条目。
export function editLinks(row,input,name,menu,shortcut){
  const host=document.createElement('span'),list=document.createElement('span');
  host.className='catalog-link-editor';
  const search=document.createElement('input');
  search.className='catalog-add-link';search.placeholder='＋ 添加关联';
  search.onkeydown=shortcut;
  host.append(list,search);
  row.value.append(host);
  const text=()=>input?.value??input?.textContent??'';
  let field=name();
  function write(value){
    if(!input||text()===value)return;
    if(input.matches('textarea'))input.value=value;
    else input.textContent=value;
    input.dispatchEvent(new Event('input'));
    menu.close();
  }
  function choices(query){
    const used=new Set(row.links.map(l=>catalogRoute(l.href)));
    return valueChoices(name(),query,location.hash,used);
  }
  function add(choice){
    if(!choice.href){write(choice.text);return;}
    if(row.links.some(l=>catalogRoute(l.href)===catalogRoute(choice.href)))return;
    row.links.push(choice);
    search.value='';
    sync();
    search.focus();menu.close();
  }
  menu.bind(search,()=>choices(search.value).filter(v=>v.href),add,'添加关联');
  if(input)menu.bind(input,()=>row.links.length?[]:choices(text()),add,'候选内容');
  function visibility(){
    const linked=row.links.length>0;
    if(input)input.hidden=linked;
    host.hidden=!linked&&(!!input||!supportsLinks(name()));
    row.value.classList.toggle('catalog-multiple',!host.hidden);
    search.setAttribute('aria-label','添加关联 · '+name());
  }
  function sync(){
    if(row.links.length)write(catalogText(row.links));
    visibility();
    list.replaceChildren();
    const items=row.links.map(link=>{
      const term=document.createElement('span');
      term.className='catalog-linked-item';term.dataset.target=link.href;
      const grip=control('catalog-link-grip','移动关联 · '+link.text);
      const label=document.createElement('span');label.textContent=link.text;label.title=link.href;
      if(row.links.some(other=>other!==link&&other.text===link.text)){
        label.append(' · '+decodeURIComponent(link.href.split('/').pop()));
      }
      const unlink=control('catalog-unlink','解除关联 · '+link.text);
      unlink.onclick=()=>{
        row.links.splice(row.links.indexOf(link),1);
        search.value='';sync();
        // 最后一个解除后保留原文字，仍可手改或重新选择。
        if(!row.links.length)input?.focus();
        menu.close();
      };
      term.append(grip,label,unlink);list.append(term);
      return {term,values:[],link,grip};
    });
    function move(item,before){
      const [moved]=items.splice(items.indexOf(item),1);
      items.splice(before?items.findIndex(i=>i.term===before):items.length,0,moved);
      list.insertBefore(item.term,before||null);
      row.links=items.map(i=>i.link);
      write(catalogText(row.links));
    }
    for(const item of items){
      item.grip.disabled=items.length<2;
      sortable(item.grip,list,item,()=>items,move);
    }
  }
  row.update=()=>{
    if(field!==name()){
      field=name();search.value='';
      if(row.links.length){row.links=[];sync();}
    }
    visibility();
  };
  sync();
}
