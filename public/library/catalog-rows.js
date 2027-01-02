import {managed,standardValue} from './catalog-options.js';
import {validLink,catalogText,rowLinks} from './catalog-links.js';

// 保持每个 dt 与其所有 dd 同行移动。用栏名及同名次序定位原栏，保留旧文本槽位。
export function catalogRows(list,state){
  const base=[],seen=new Map();
  for(const term of list.querySelectorAll(':scope > dt')){
    const field=term.textContent.trim(),count=seen.get(field)||0,values=[];
    seen.set(field,count+1);
    for(let el=term.nextElementSibling;el&&!el.matches('dt');el=el.nextElementSibling)if(el.matches('dd'))values.push(el);
    if(!values.length||managed(field)||values.some(standardValue))continue;
    const value=values[0],anchor=value.querySelector(':scope > a:only-child');
    const original=values.length===1&&anchor?.getAttribute('href')?.startsWith('#/')&&
      anchor.textContent.trim()===value.textContent.trim()&&!anchor.querySelector('svg,button')?anchor:null;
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
    row.links=rowLinks(state.extra,id);
    row.inherited=null;
    if(row.original&&!row.links.length&&!state.extra.overrides?.some(([key])=>key===id)){
      const href=row.original.getAttribute('href'),text=row.original.textContent.trim();
      const kind=/^#\/research\/(institutions|websites|exhibitions|books)\/entries\//.exec(href)?.[1]||
        (/^#\/region\//.test(href)?'region':/^#\/ethnic\//.test(href)?'ethnic':/^#\/culture\//.test(href)?'topic':null);
      const link={key:id,field:row.field,href,text,kind};
      if(validLink(link)){
        row.inherited=link;row.links.push(link);
      }
    }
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
      row.value.querySelector(':scope > .catalog-link-editor')?.remove();
      row.value.classList.remove('catalog-multiple');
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
      const {links,value}=row;
      if(row.inherited)continue;
      if(row.original){
        const override=state.extra.overrides?.find(([id])=>id===row.key);
        if(override||links.length)value.textContent=links.length?catalogText(links):override[1];
      }
      if(!links.length)continue;
      // 将原文本节点暂存，回到编辑模式时复用它们，避免改变旧标注的槽位。
      const group=document.createElement('span');
      group.className='catalog-linked-values';
      if(value.textContent.trim()===catalogText(links)&&!value.querySelector('a,button')){
        row.content=[...value.childNodes];value.replaceChildren();
      }else if(value.textContent.trim())group.append('、');
      links.forEach(({text,href},i)=>{
        if(i)group.append('、');
        const a=document.createElement('a');
        a.href=href;a.dataset.catalogLink='';
        if(row.content&&links.length===1)a.append(...row.content);
        else a.textContent=text;
        group.append(a);
      });
      value.append(group);
    }
  }
  function unwrap(){
    for(const row of rows.values()){
      row.value.querySelector(':scope > .catalog-linked-values')?.remove();
      if(row.content){row.value.append(...row.content);row.content=null;}
    }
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
    sortable(grip,list,row,ordered,move);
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
      if(row.original&&!row.links.length&&
        (row.override.value.trim()!==row.original.textContent.trim()||row.inherited||
          state.extra.links?.some(link=>link.key===id)||state.extra.overrides?.some(([key])=>key===id))){
        overrides.push([id,row.override.value.trim()]);
      }
      if(row.links.length===1&&row.links[0]===row.inherited)continue;
      for(const {text,href,kind} of row.links)links.push({key:id,field,text,href,kind});
    }
    const plain=[...base.filter(r=>!removed.has(r.key)).map(r=>r.key),...additions.map((_,i)=>'+'+i)];
    const changed=order.some((id,i)=>id!==plain[i]);
    const title=document.querySelector('#view h1')?.innerText.trim().split('\n')[0]||state.extra.title||document.title.split(' · ')[0];
    return {rows:additions,...(changed&&{order}),...(removed.size&&{removed:[...removed]}),
      ...(overrides.length&&{overrides}),...(links.length&&{links,title})};
  }
  return {reset,register,arrange,unwrap,serialize,controls,rows};
}

// 整栏和栏内条目共用触控、鼠标与键盘操作，各自只在同级中移动。
export function sortable(grip,list,row,ordered,move){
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
        const bottom=(item.values.at(-1)||item.term).getBoundingClientRect().bottom;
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
