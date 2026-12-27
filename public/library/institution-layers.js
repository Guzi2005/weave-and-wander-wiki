import {layerOrder,maskStyle} from './institution-composition.js';
import {lineIcon} from './line-icons.js';

// The array indices identify the artwork. Only the display order changes.
export function compositionLayers(el,names,sources,select,reorder){
  const list=el('ol',{'aria-label':'封面图层，从上到下'});
  const panel=el('div',{class:'composition-layers'},[
    el('div',{class:'composition-layer-heading'},[el('strong',{text:'图层'}),el('small',{text:'拖动排序'})]),list
  ]);
  const rows=names.map((name,index)=>{
    const thumb=el('img',{alt:'',draggable:'false'});
    const rank=el('small');
    const pick=el('button',{type:'button',class:'composition-layer-pick','aria-label':name+'图层'},[
      el('span',{class:'composition-grip','aria-hidden':'true'}),
      el('span',{class:'composition-thumbnail'},[thumb]),el('span',{text:name}),rank
    ]);
    const move=el('button',{type:'button',class:'composition-layer-move'});
    move.innerHTML=lineIcon('chevron-right');
    const row=el('li',{'data-composition-layer':index},[pick,move]);
    list.append(row);
    pick.onclick=()=>select(index);
    move.onclick=()=>reorder(index);
    let drag;
    pick.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      const other=row.nextElementSibling||row.previousElementSibling;
      drag={id:e.pointerId,y:e.clientY,other,step:other.offsetTop-row.offsetTop,swap:false};
      pick.setPointerCapture(e.pointerId);
    };
    pick.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dy=e.clientY-drag.y;
      if(Math.abs(dy)<4&&!row.classList.contains('is-dragging'))return;
      row.classList.add('is-dragging');
      const fraction=Math.min(1,Math.max(0,dy/drag.step));
      drag.swap=fraction>=.5;
      row.style.transform='translateY('+fraction*drag.step+'px)';
      drag.other.style.transform=drag.swap?'translateY('+-drag.step+'px)':'';
    };
    pick.onpointerup=pick.onpointercancel=pick.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      const swap=drag.swap&&e.type==='pointerup';
      row.classList.remove('is-dragging');
      row.style.transform=drag.other.style.transform='';
      drag=null;
      if(swap)reorder(index);
    };
    return {row,pick,move,thumb,rank};
  });

  function update(state,selected){
    const [top]=layerOrder(state);
    const first=rows[top].row;
    if(list.firstElementChild!==first){
      const focus=document.activeElement;
      list.prepend(first);
      if(first.contains(focus))focus.focus({preventScroll:true});
    }
    rows.forEach(({row,pick,move,thumb,rank},i)=>{
      const active=i===selected;
      row.classList.toggle('is-selected',active);
      pick.setAttribute('aria-pressed',active);
      const src=state.processed[i]||sources[i];
      if(thumb.getAttribute('src')!==src)thumb.src=src;
      thumb.style.clipPath=maskStyle(state.masks[i]);
      const position=i===top?'上层':'下层';
      if(rank.textContent===position)return;
      rank.textContent=position;
      move.title=(i===top?'下移':'上移')+names[i]+'图层';
      move.setAttribute('aria-label',move.title);
    });
  }
  return {panel,update};
}
