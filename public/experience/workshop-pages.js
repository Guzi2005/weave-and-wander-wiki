// Use the browser's horizontal snap points for touch and trackpads. A
// vertical mouse wheel advances one page, leaving the outer edges to the site.
export function mountWorkshopPages(root,signal){
  const strip=root.querySelector('.ws-split');
  const tabs=[...root.querySelectorAll('[role=tab]')];
  const panels=[...strip.children];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=-1,goal=0,drag=null;
  function update(){
    const progress=Math.min(1,Math.max(0,strip.scrollLeft/(strip.clientWidth||1)));
    root.style.setProperty('--slide',progress);
    const next=Math.round(progress);
    if(next===active)return;
    const focused=document.activeElement;
    if(panels[active]?.contains(focused)||tabs[active]===focused)tabs[next].focus({preventScroll:true});
    active=next;
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(active===i));
      tab.tabIndex=active===i?0:-1;
      panels[i].inert=active!==i;
    });
  }
  function go(page){
    goal=page;
    strip.scrollTo({left:page*strip.clientWidth,behavior:reduced.matches?'instant':'smooth'});
  }
  strip.addEventListener('scroll',update);
  strip.addEventListener('scrollend',()=>{if(!drag)goal=active;});
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>go(i)));
  root.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const page={ArrowLeft:0,ArrowRight:1,Home:0,End:1}[e.key];
    if(typeof page!=='number')return;
    e.preventDefault();
    tabs[page].focus({preventScroll:true});
    go(page);
  });
  let lastWheel=0,amount=0;
  root.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.shiftKey||!e.cancelable||drag||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    const now=performance.now(),page=e.deltaY>0?1:0;
    const gap=now-lastWheel;
    if(page===goal){
      if(gap<150||Math.abs(strip.scrollLeft-page*strip.clientWidth)>1){
        e.preventDefault();
        lastWheel=now;
      }
      return;
    }
    // Let short windows reveal any remaining rows before turning.
    const bounds=strip.getBoundingClientRect();
    if((page===1&&bounds.bottom>innerHeight+1)||(page===0&&bounds.top< -1))return;
    e.preventDefault();
    lastWheel=now;
    if(gap>150||Math.sign(amount)!==Math.sign(e.deltaY))amount=0;
    amount+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?strip.clientWidth:1);
    if(Math.abs(amount)>=8){go(page);amount=0;}
  },{passive:false});

  // Capture only after a horizontal drag begins, preserving ordinary links.
  strip.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button===0)drag={id:e.pointerId,x:e.clientX,left:strip.scrollLeft,page:active};
  });
  strip.addEventListener('dragstart',e=>e.preventDefault());
  strip.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved){
      if(Math.abs(dx)<6)return;
      drag.moved=true;
      strip.setPointerCapture(e.pointerId);
      strip.classList.add('is-sliding');
    }
    strip.scrollLeft=drag.left-dx;
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {moved,x,page}=drag;
    drag=null;
    if(!moved)return;
    const dx=e.clientX-x;
    const dest=e.type==='pointerup'&&Math.abs(dx)>Math.min(90,strip.clientWidth*.18)?Number(dx<0):page;
    strip.classList.remove('is-sliding');
    go(dest);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release,{signal});
  const resize=new ResizeObserver(()=>{
    strip.scrollTo({left:goal*strip.clientWidth,behavior:'instant'});
    update();
  });
  resize.observe(strip);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  update();
}
