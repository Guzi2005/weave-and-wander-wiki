import {managed} from './catalog-options.js';
import {validLink} from './catalog-links.js';

// 保持每个 dt 与其所有 dd 同行移动。用栏名及同名次序定位原栏，保留旧文本槽位。
export function catalogRows(list,state){
  const base=[],seen=new Map();
  for(const term of list.querySelectorAll(':scope > dt')){
    const field=term.textContent.trim(),count=seen.get(field)||0,values=[];
    seen.set(field,count+1);
    for(let el=term.nextElementSibling;el&&!el.matches('dt');el=el.nextElementSibling)if(el.matches('dd'))values.push(el);
    if(!values.length||managed(field))continue;
    const value=values[0],anchor=value.querySelector(':scope > a:only-child');
    const original=values.length===1&&anchor?.getAttribute('href')?.startsWith('#/')&&
      anchor.textContent.trim()===value.textContent.trim()&&!anchor.querySelector('img,svg,button')?anchor:null;
    base.push({key:count+':'+field,field,term,values,value,original});
  }
  const anchor=[...list.children].find(el=>el.matches('dt')&&el.textContent.trim()==='档案编号');
  const rows=new Map();
  const ordered=()=>[...list.querySelectorAll(':scope > dt')].map(t=>rows.get(t)).filter(Boolean);
  const move=(row,before=anchor||null)=>{
    if(before!==row.term)for(const el of [row.term,...row.values])list.insertBefore(el,before);
  };
  function register(row,id){
    row.key=id;row.values??=[row.value];
    row.link=state.extra.links?.find(link=>validLink(link)&&link.key===id);
    rows.set(row.term,row);
  }
  function remove(row){
    row.term.remove();
    for(const dd of row.values)dd.remove();
    rows.delete(row.term);
  }
  function reset(){
    for(const row of rows.values())if(!row.field)remove(row);
    rows.clear();
    for(const row of base){
      row.term.querySelector('.catalog-grip')?.remove();
      row.value.querySelector('.catalog-remove')?.remove();
      row.value.removeAttribute('data-linked');
      if(row.original)row.value.replaceChildren(row.original);
      for(const el of [row.term,...row.values])el.inert=false;
      if(state.extra.removed?.includes(row.key))remove(row);
      else register(row,row.key);
    }
  }
  function arrange(editing){
    const order=new Map(state.extra.order?.map((id,i)=>[id,i]));
    const rank=row=>order.get(row.key)??Infinity;
    const sorted=[...rows.values()].sort((a,b)=>rank(a)-rank(b)),current=ordered();
    const rearrange=sorted.some((row,i)=>row!==current[i]);
    for(const row of sorted){
      if(rearrange)move(row);
      if(editing)continue;
      const {link,value}=row;
      if(row.original){
        const override=state.extra.overrides?.find(([id])=>id===row.key);
        if(override||link)value.textContent=link?.text??override[1];
      }
      if(!link||value.textContent.trim()!==link.text||value.querySelector('a,button'))continue;
      const a=document.createElement('a');
      a.href=link.href;a.dataset.catalogLink='';
      a.append(...value.childNodes);value.append(a);
    }
  }
  function unwrap(){
    for(const a of list.querySelectorAll('a[data-catalog-link]'))a.replaceWith(...a.childNodes);
  }
  function controls(row){
    const {term,value}=row;
    function button(cls,label,host){
      const b=document.createElement('button');
      b.type='button';b.className=cls;b.title=label;b.setAttribute('aria-label',label);
      host.prepend(b);return b;
    }
    const grip=button('catalog-grip','拖动排序，上下方向键移动',term);
    const del=button('catalog-remove','删除栏位',value);
    del.onclick=()=>remove(row);
    grip.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const items=ordered(),i=items.indexOf(row),down=e.key==='ArrowDown';
      if(items[i+(down?1:-1)]){
        move(row,items[down?i+2:i-1]?.term);grip.focus();
      }
    };
    grip.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      const items=ordered().filter(item=>item!==row);
      let before;
      const highlight=(item,cls,yes)=>{
        if(item)for(const el of [item.term,...item.values])el.classList.toggle(cls,yes);
      };
      highlight(row,'catalog-dragging',true);
      let dragged=false;
      grip.onpointermove=event=>{
        if(!dragged&&Math.abs(event.clientY-e.clientY)<4)return;
        dragged=true;
        const scroll=list.closest('.rm-toc-body')||document.scrollingElement;
        const rect=scroll===document.scrollingElement?{top:0,bottom:innerHeight}:scroll.getBoundingClientRect();
        if(event.clientY<rect.top+28)scroll.scrollTop-=16;
        if(event.clientY>rect.bottom-28)scroll.scrollTop+=16;
        highlight(before,'catalog-before',false);
        before=items.find(item=>{
          const top=item.term.getBoundingClientRect().top;
          const bottom=item.values.at(-1).getBoundingClientRect().bottom;
          return event.clientY<(top+bottom)/2;
        });
        highlight(before,'catalog-before',true);
        highlight(items.at(-1),'catalog-after',!before);
      };
      grip.onpointerup=event=>{
        grip.onpointermove(event);finish();
        if(dragged)move(row,before?.term);
      };
      function finish(){
        highlight(row,'catalog-dragging',false);
        highlight(before,'catalog-before',false);
        highlight(items.at(-1),'catalog-after',false);
        grip.onpointermove=grip.onpointerup=grip.onlostpointercapture=null;
      }
      grip.onlostpointercapture=finish;
    };
  }
  function serialize(readCustom){
    const additions=[],order=[],links=[],overrides=[],removed=new Set(state.extra.removed);
    for(const row of base)if(!rows.has(row.term))removed.add(row.key);
    for(const row of ordered()){
      let id=row.key,field=row.field;
      if(!field){
        const values=readCustom(row);
        if(!values)continue;
        id='+'+additions.length;field=values[0];
        additions.push(values);
      }
      order.push(id);
      if(row.original&&!row.link&&row.override.value.trim()!==row.original.textContent.trim()){
        overrides.push([id,row.override.value.trim()]);
      }
      if(row.link){
        const {text,href,kind}=row.link;
        links.push({key:id,field,text,href,kind});
      }
    }
    const plain=[...base.filter(r=>!removed.has(r.key)).map(r=>r.key),...additions.map((_,i)=>'+'+i)];
    const changed=order.some((id,i)=>id!==plain[i]);
    const title=document.querySelector('#view h1')?.innerText.trim().split('\n')[0]||state.extra.title||document.title.split(' · ')[0];
    return {rows:additions,...(changed&&{order}),...(removed.size&&{removed:[...removed]}),
      ...(overrides.length&&{overrides}),...(links.length&&{links,title})};
  }
  return {reset,register,arrange,unwrap,serialize,controls,rows};
}
