const $=selector=>document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let cycle=0;
export async function feed(tickets) {
  if(reduced.matches || !tickets.length) return;
  const run=++cycle;
  $('.machine').classList.add('busy');
  $('#lamp').textContent='PRINT';
  const outlet=$('.outlet');
  // Feed at the real slot. Use the first few sheets to keep large batches quick.
  const visible=tickets.slice(0,3);
  visible.forEach(ticket=>ticket.style.visibility='hidden');
  for(const ticket of visible){
    if(run!==cycle || !ticket.isConnected) break;
    const sheet=ticket.firstElementChild.cloneNode(true);
    sheet.inert=true;
    sheet.style.setProperty('--paper',ticket.style.getPropertyValue('--paper'));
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
    $('.machine').classList.remove('busy');
    $('#lamp').textContent='READY';
  }
}

export function shred(ticket) {
  if(reduced.matches) return;
  $('.dock').classList.add('cutting');
  const outlet=$('#strips'), mouth=$('.mouth').getBoundingClientRect();
  const rect=ticket.getBoundingClientRect();
  const sheet=ticket.cloneNode(true);
  sheet.inert=true;
  sheet.className='ticket feeding';
  Object.assign(sheet.style,{left:mouth.left+'px',top:mouth.top-210+'px',width:mouth.width+'px',height:'215px',overflow:'hidden'});
  document.body.append(sheet);
  const dx=rect.left-mouth.left,dy=rect.top-mouth.top+210;
  const fly=sheet.animate([
    {transform:'translate('+dx+'px,'+dy+'px) scale(.88)',clipPath:'inset(0 0 0 0)'},
    {transform:'translate(0,0)',offset:.44,clipPath:'inset(0 0 0 0)'},
    {transform:'translateY(215px)',clipPath:'inset(0 0 100% 0)'}
  ],{duration:680,easing:'ease-in-out'});
  fly.onfinish=()=>sheet.remove();
  outlet.replaceChildren();
  for(let i=0;i<18;i++){
    const strip=document.createElement('i');
    strip.style.setProperty('--paper',ticket.style.getPropertyValue('--paper'));
    outlet.append(strip);
    const cut=strip.animate([{transform:'translateY(-100%)'},{transform:'translateY(130%) rotate('+(i%5-2)*4+'deg)'}],
      {duration:420+i%4*50,delay:270+i%3*36,fill:'both'});
    cut.onfinish=()=>{
      strip.remove();
      if(!outlet.childElementCount) $('.dock').classList.remove('cutting');
    };
  }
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
    if(!event.isPrimary || event.button!==0 || !ticket || event.target.closest('button,a,input')) return;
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
      document.body.classList.add('dragging');
      skipClick=true;
    }
    dock.classList.toggle('hot',overDock(event.clientX,event.clientY));
    drag.ghost.style.left=(event.clientX-ticket.offsetWidth*.35)+'px';
    drag.ghost.style.top=(event.clientY-60)+'px';
  });
  function end(event){
    if(!drag || event.pointerId!==drag.id) return;
    const {ghost,ticket}=drag;
    const dropped=ghost && event.type==='pointerup' && overDock(event.clientX,event.clientY);
    drag=null;
    if(dropped) remove(ticket,ghost);
    dock.classList.remove('hot');
    ticket.classList.remove('drag-source');
    document.body.classList.remove('dragging');
    ghost?.remove();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) document.addEventListener(type,end,true);
  wall.addEventListener('click',event=>{
    if(skipClick && event.detail && !event.target.closest('button,a,input')){
      event.stopPropagation();
      skipClick=false;
    }
  },true);
}
