const $=selector=>document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let cycle=0;
export async function feed(tickets) {
  if(reduced.matches || !tickets.length) return;
  const run=++cycle;
  $('.machine').classList.add('busy');
  $('#lamp').textContent='正在打印';
  const outlet=$('.outlet');
  const roller=$('.roller');
  // Feed at the real slot. Use the first few sheets to keep large batches quick.
  const visible=tickets.slice(0,3);
  visible.forEach(ticket=>ticket.style.visibility='hidden');
  for(const ticket of visible){
    if(run!==cycle || !ticket.isConnected) break;
    const sheet=ticket.firstElementChild.cloneNode(true);
    sheet.inert=true;
    const color=ticket.style.getPropertyValue('--paper');
    roller.style.setProperty('--feeding',color);
    sheet.style.setProperty('--paper',color);
    sheet.style.setProperty('--print',ticket.style.getPropertyValue('--print'));
    sheet.style.maxHeight='100%';
    sheet.style.overflow='hidden';
    sheet.style.position='absolute';
    sheet.style.inset='0 11px auto';
    sheet.style.boxShadow='0 6px 10px #1234';
    outlet.append(sheet);
    const h=outlet.clientHeight;
    const anim=sheet.animate([
      {transform:'translateY(-100%)'},
      {transform:'translateY(0)',offset:.68},
      {transform:'translateY(0)',offset:.78},
      {transform:'translateY('+h+'px)'}
    ],{duration:tickets.length===1?780:480,easing:'steps(24,end)'});
    await anim.finished;
    sheet.remove();
    ticket.style.visibility='';
    if(ticket.isConnected) ticket.animate([{opacity:.45,transform:'translateY(-15px)'},{opacity:1,transform:'none'}],{duration:260});
  }
  visible.forEach(ticket=>ticket.style.visibility='');
  if(run===cycle){
    roller.style.removeProperty('--feeding');
    $('.machine').classList.remove('busy');
    $('#lamp').textContent='打印完成';
  }
}

// The machine disappears on release. Only the loose paper strips finish falling.
export function shred(ghost) {
  if(reduced.matches) return;
  const rect=ghost.getBoundingClientRect();
  const scraps=document.createElement('div');
  scraps.className='scraps';
  scraps.setAttribute('aria-hidden','true');
  Object.assign(scraps.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
  scraps.style.setProperty('--paper',ghost.style.getPropertyValue('--paper'));
  document.body.append(scraps);
  for(let i=0;i<14;i++){
    const strip=document.createElement('i');
    scraps.append(strip);
    strip.animate([{transform:'translateY(-20%)'},
      {transform:'translateY(110px) rotate('+(i-7)*3+'deg)',opacity:0}],
      {duration:260+(i%4)*37,fill:'forwards'});
  }
  setTimeout(()=>scraps.remove(),420);
}

export function enableDrag(wall,remove){
  let drag,skipClick=false;
  const dock=$('.dock');
  const overDock=(x,y)=>{
    const rect=dock.getBoundingClientRect();
    return x>=rect.left && x<=rect.right && y>=rect.top && y<=rect.bottom;
  };
  wall.addEventListener('pointerdown',event=>{
    const ticket=event.target.closest('.ticket');
    if(drag || !event.isPrimary || event.button!==0 || !ticket || event.target.closest('button,a,input')) return;
    skipClick=false;
    drag={ticket,id:event.pointerId,x:event.clientX,y:event.clientY};
    ticket.setPointerCapture(event.pointerId);
  });
  wall.addEventListener('pointermove',event=>{
    if(!drag || drag.id!==event.pointerId) return;
    const {ticket,x,y}=drag;
    if(!drag.ghost){
      if(Math.hypot(event.clientX-x,event.clientY-y)<8) return;
      const ghost=drag.ghost=ticket.cloneNode(true);
      ghost.inert=true;
      ghost.classList.add('ghost');
      ghost.style.width=ticket.offsetWidth+'px';
      ghost.style.transform='scale(.67) rotate(-5deg)';
      ticket.classList.add('drag-source');
      document.body.append(ghost);
      dock.hidden=false;
      document.body.classList.add('dragging');
      skipClick=true;
    }
    dock.classList.toggle('hot',overDock(event.clientX,event.clientY));
    drag.ghost.style.left=(event.clientX-ticket.offsetWidth*.35)+'px';
    drag.ghost.style.top=(event.clientY-60)+'px';
  });
  function end(event){
    if(!drag || (event.pointerId!=null && event.pointerId!==drag.id)) return;
    const {ghost,ticket}=drag;
    const dropped=ghost && event.type==='pointerup' && overDock(event.clientX,event.clientY);
    drag=null;
    dock.hidden=true;
    dock.classList.remove('hot');
    ticket.classList.remove('drag-source');
    document.body.classList.remove('dragging');
    try{
      if(dropped) remove(ticket,ghost);
    }finally{
      ghost?.remove();
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) document.addEventListener(type,end,true);
  window.addEventListener('blur',end);
  window.addEventListener('pagehide',end);
  document.addEventListener('keydown',event=>{if(event.key==='Escape') end(event);});
  wall.addEventListener('click',event=>{
    if(skipClick && event.detail && !event.target.closest('button,a,input')){
      event.stopPropagation();
      skipClick=false;
    }
  },true);
}
