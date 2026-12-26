// A hash may occur more than once in the history stack, at different positions.
function path(root,node){
  const steps=[];
  for(;node!==root;node=node.parentElement){
    steps.unshift(Array.prototype.indexOf.call(node.parentElement.children,node));
  }
  return steps;
}
const locate=(root,steps)=>steps.reduce((node,i)=>node?.children[i],root);
const jump=(target,x,y)=>target.scrollTo({left:x,top:y,behavior:'instant'});

export function readingHistory(root){
  const positions=new Map(),panels=new Set();
  let stop=()=>{},ready=false,clicked;
  history.scrollRestoration='manual';
  root.addEventListener('scroll',event=>{
    const el=event.target;
    if(el.scrollTop||el.scrollLeft)panels.add(el);
    else panels.delete(el);
  },true);
  root.addEventListener('click',event=>{
    const a=event.target.closest?.('a[href^="#/"]');
    if(a&&!event.ctrlKey&&!event.metaKey)clicked=a;
  },true);

  function leave(index){
    stop();
    if(!ready)return;
    ready=false;
    const nested=[];
    for(const el of panels){
      if(root.contains(el))nested.push({steps:path(root,el),x:el.scrollLeft,y:el.scrollTop});
    }
    panels.clear();
    const filter=root.querySelector('.sett-tools');
    const focus=clicked&&root.contains(clicked)&&clicked.closest('.sett-gallery,.ap-card-grid,.ap-pattern-directories')?clicked:null;
    const bounds=focus?.getBoundingClientRect();
    const anchor=bounds&&bounds.bottom>0&&bounds.top<innerHeight?{href:focus.hash,top:bounds.top}:null;
    clicked=null;
    positions.set(index,{x:scrollX,y:scrollY,nested,anchor,
      filter:filter&&[filter.querySelector('input').value,filter.querySelector('select').value],
      details:[...root.querySelectorAll('details')].map(el=>({steps:path(root,el),open:el.open}))
    });
  }

  function enter(index){
    if(ready)return;
    ready=true;
    const pos=positions.get(index);
    if(!pos)return;
    const filter=root.querySelector('.sett-tools');
    if(filter&&pos.filter){
      const input=filter.querySelector('input');
      input.value=pos.filter[0];
      filter.querySelector('select').value=pos.filter[1];
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    for(const {steps,open} of pos.details){
      const detail=locate(root,steps);
      if(detail?.matches('details'))detail.open=open;
    }
    const anchor=pos.anchor&&[...root.querySelectorAll('.sett-gallery a,.ap-card-grid a,.ap-pattern-directories a')].find(a=>a.hash===pos.anchor.href&&a.getClientRects().length);
    function restore(){
      for(const {steps,x,y} of pos.nested){
        const el=locate(root,steps);
        if(el)jump(el,x,y);
      }
      const y=anchor?.isConnected?scrollY+anchor.getBoundingClientRect().top-pos.anchor.top:pos.y;
      jump(window,pos.x,y);
    }
    // Fonts, covers and collapsible panels can still change the available height.
    // Never pull the reader back after they start interacting.
    const abort=new AbortController();
    let frame;
    function schedule(){
      frame??=requestAnimationFrame(()=>{frame=null;restore()});
    }
    const resize=new ResizeObserver(schedule);
    const timer=setTimeout(()=>stop(),2500);
    stop=()=>{
      abort.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
    for(const event of ['wheel','pointerdown','touchstart','keydown']){
      window.addEventListener(event,stop,{capture:true,passive:true,signal:abort.signal});
    }
    root.addEventListener('load',schedule,{capture:true,signal:abort.signal});
    resize.observe(root);
    restore();
  }
  function branch(index){
    for(const key of positions.keys())if(key>index)positions.delete(key);
  }
  return {leave,enter,branch};
}
