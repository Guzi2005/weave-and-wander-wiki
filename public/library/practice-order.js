// Preserve the chosen prefix when restoring rounds saved by the old click UI.
export function initialOrder({order,options}){
  return [...order,...options.filter(value=>!order.includes(value))];
}

export function orderSteps(list,item,submit,save){
  list.classList.add('pr-order');
  list.setAttribute('aria-label','步骤顺序');
  item.order=initialOrder(item);
  let drag,frame;
  const rows=()=>Array.from(list.children);
  function number(){
    rows().forEach((row,i)=>{
      row.firstChild.textContent=i+1;
      row.setAttribute('aria-label','第 '+(i+1)+' 步，'+row.children[1].textContent);
    });
  }
  function commit(){
    item.order=rows().map(row=>row.children[1].textContent);
    save();
  }
  function move(row,index){
    const others=rows().filter(r=>r!==row);
    const before=others.map(r=>r.offsetTop);
    list.insertBefore(row,others[index]||null);
    number();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)others.forEach((r,i)=>{
      const dy=before[i]-r.offsetTop;
      if(dy)r.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:135,easing:'ease-out'});
    });
  }
  function update(){
    const {row,y,grab}=drag;
    const top=list.getBoundingClientRect().top;
    const pos=Math.max(0,Math.min(list.clientHeight-row.offsetHeight,y-grab-top));
    // Cross the middle of the adjacent row, independent of wrapped line heights.
    let index=0,offset=0;
    for(const other of rows()){
      if(other===row)continue;
      const h=other.offsetHeight;
      if(pos<offset+h/2)break;
      offset+=h;index++;
    }
    if(index!==rows().indexOf(row)){move(row,index);row.focus({preventScroll:true})}
    row.style.transform='translateY('+(pos-row.offsetTop)+'px)';
    const speed=y<52?-10:y>innerHeight-52?10:0;
    if(speed && list.isConnected && (speed<0?top<0:top+list.clientHeight>innerHeight)){
      window.scrollBy(0,speed);
      frame=requestAnimationFrame(update);
    }
  }
  function finish(cancel){
    if(!drag)return;
    cancelAnimationFrame(frame);
    const {row,index,id}=drag;
    drag=null;
    if(list.hasPointerCapture(id))list.releasePointerCapture(id);
    row.style.transform='';
    row.classList.remove('moving');
    if(cancel)move(row,index);else commit();
    submit.disabled=false;
    row.focus({preventScroll:true});
  }
  for(const value of item.order){
    const row=document.createElement('button');
    row.type='button';
    row.innerHTML='<span></span><span></span><i aria-hidden="true"></i>';
    row.children[1].textContent=value;
    row.onpointerdown=e=>{
      if(drag||e.button!==0||!e.isPrimary||e.pointerType==='touch'&&e.target!==row.lastChild)return;
      e.preventDefault();
      list.setPointerCapture(e.pointerId);
      drag={row,index:rows().indexOf(row),id:e.pointerId,y:e.clientY,grab:e.clientY-row.getBoundingClientRect().top};
      submit.disabled=true;
      row.focus({preventScroll:true});
      row.classList.add('moving');
    };
    row.onkeydown=e=>{
      if(drag||!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const target=rows().indexOf(row)+(e.key==='ArrowUp'?-1:1);
      if(target<0||target>=list.children.length)return;
      move(row,target);
      row.focus();commit();
    };
    list.append(row);
  }
  number();
  list.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    drag.y=e.clientY;
    cancelAnimationFrame(frame);update();
  };
  list.onpointerup=e=>{if(e.pointerId===drag?.id)finish(false)};
  list.onpointercancel=list.onlostpointercapture=e=>{if(e.pointerId===drag?.id)finish(true)};
  list.onkeydown=e=>{if(e.key==='Escape')finish(true)};
  return answers=>{
    rows().forEach((row,i)=>{
      row.onpointerdown=row.onkeydown=null;
      row.disabled=true;
      row.className=item.order[i]===answers[i]?'hit':'miss';
      row.lastChild.remove();
    });
  };
}
