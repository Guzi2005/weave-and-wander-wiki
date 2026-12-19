// Use the top layer so the card can cross the catalogue column and scroll containers.
export function mountEditionCard(root,signal){
  const button=root.querySelector('.ap-edition-trigger');
  if(!button)return;
  const card=root.querySelector('#book-edition-card');
  const label=root.querySelector('.ap-edition-label');
  let timer,pinned=false;
  function position(){
    if(!card.matches(':popover-open'))return;
    const b=button.getBoundingClientRect(),gap=8;
    const width=card.offsetWidth,height=card.offsetHeight;
    const fits=b.right+width+2*gap<=innerWidth;
    const left=fits?b.right+gap:Math.max(gap,Math.min(b.left,innerWidth-width-gap));
    let top=fits?b.top-12:b.bottom+gap;
    if(!fits&&top+height>innerHeight-gap&&b.top>height+gap)top=b.top-height-gap;
    card.style.left=left+'px';
    card.style.top=Math.max(gap,Math.min(top,innerHeight-height-gap))+'px';
  }
  function open(){
    clearTimeout(timer);
    if(!card.matches(':popover-open'))card.showPopover();
    button.setAttribute('aria-expanded','true');
    position();
  }
  function close(){
    clearTimeout(timer);pinned=false;
    if(card.matches(':popover-open'))card.hidePopover();
    button.setAttribute('aria-expanded','false');
  }
  function leave(){
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(!pinned&&!card.contains(document.activeElement))close();
    },180);
  }
  for(const el of [button,label,card]){
    el.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse')open();
    },{signal});
    el.addEventListener('pointerleave',leave,{signal});
  }
  function toggle(){
    if(pinned){close();return;}
    pinned=true;open();
  }
  button.addEventListener('click',toggle,{signal});
  label.addEventListener('click',toggle,{signal});
  button.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&!e.shiftKey&&card.matches(':popover-open')){
      const first=card.querySelector('a,summary');
      if(first){e.preventDefault();first.focus();}
    }
  },{signal});
  card.addEventListener('toggle',position,{signal,capture:true});
  const outside=e=>{
    if(!card.contains(e.target)&&!button.contains(e.target)&&e.target!==label)close();
  };
  document.addEventListener('pointerdown',outside,{signal});
  document.addEventListener('focusin',outside,{signal});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&card.matches(':popover-open')){
      if(card.contains(document.activeElement))button.focus();
      close();
    }
  },{signal});
  window.addEventListener('resize',position,{signal});
  window.addEventListener('scroll',e=>{
    if(!card.contains(e.target))close();
  },{signal,capture:true});
  signal.addEventListener('abort',close,{once:true});
}
