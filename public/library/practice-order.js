// Preserve the chosen prefix when restoring rounds saved by the old click UI.
export function initialOrder({order,options}){
  return [...order,...options.filter(value=>!order.includes(value))];
}

// Index the existing rows without rewriting the saved submission.
export function resultRanks(order,answers){
  return answers.map(value=>order.indexOf(value));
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
  return (answers,instruction)=>{
    const original=rows();
    const animate=list.isConnected&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before=animate?original.map(row=>row.getBoundingClientRect().top):[];
    const ranks=resultRanks(item.order,answers);
    instruction.textContent=(ranks.every((n,i)=>n===i)?'顺序正确':'顺序有误')+' · 左侧为正确序号，右侧为你的作答序号';
    list.setAttribute('aria-label','按正确顺序排列的步骤');
    ranks.forEach((from,to)=>{
      const row=original[from];
      row.getAnimations().forEach(a=>a.cancel());
      row.onpointerdown=row.onkeydown=null;
      row.disabled=true;
      row.className=from===to?'hit':'miss';
      row.firstChild.textContent=to+1;
      const rank=document.createElement('small');
      rank.textContent='我排 '+(from+1);
      row.lastChild.replaceWith(rank);
      row.setAttribute('aria-label','第 '+(to+1)+' 步，'+row.children[1].textContent+'，你的作答为第 '+(from+1)+' 步');
      list.append(row);
    });
    if(!animate)return;
    // Measure after all rows move so wrapped steps keep their actual heights.
    const delta=original.map((row,i)=>before[i]-row.getBoundingClientRect().top);
    original.forEach((row,i)=>{
      const dy=delta[i];
      if(dy)row.animate([
        {transform:'translateY('+dy+'px)'},
        {transform:'translate('+Math.sign(dy)*8+'px,'+dy*.5+'px)',offset:.5},
        {transform:'none'}
      ],{duration:520,easing:'cubic-bezier(.35,0,.2,1)'});
      row.lastChild.animate([{opacity:0},{opacity:1}],{duration:180,delay:dy?310:0,fill:'backwards'});
    });
  };
}
