export function setScanWidth(columns,percent){
  if(!columns)return;
  if(percent==null)columns.style.removeProperty('--scan-width');
  else columns.style.setProperty('--scan-width',percent+'%');
  if(!columns.style.length)columns.removeAttribute('style');
}

export function editScanWidth(columns,initial){
  if(!columns)return null;
  const handle=document.createElement('button');
  handle.type='button';handle.className='toc-column-divider';
  handle.setAttribute('role','separator');
  handle.setAttribute('aria-orientation','vertical');
  handle.setAttribute('aria-label','调整目录图列宽度');
  handle.setAttribute('aria-valuemin','8');handle.setAttribute('aria-valuemax','75');
  columns.append(handle);
  const ratio=()=>100*columns.firstElementChild.getBoundingClientRect().width/columns.getBoundingClientRect().width;
  let percent=initial,start;
  handle.setAttribute('aria-valuenow',Math.round(ratio()));
  function move(value){
    percent=Math.round(Math.min(75,Math.max(8,value))*10)/10;
    setScanWidth(columns,percent);
    handle.setAttribute('aria-valuenow',percent);
    handle.setAttribute('aria-valuetext',percent+'%');
  }
  handle.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    start={x:e.clientX,width:ratio(),id:e.pointerId};
    handle.setPointerCapture(e.pointerId);e.preventDefault();handle.focus({preventScroll:true});
  };
  handle.onpointermove=e=>{
    if(start?.id===e.pointerId)move(start.width+100*(e.clientX-start.x)/columns.clientWidth);
  };
  handle.onlostpointercapture=()=>{start=null;};
  handle.onkeydown=e=>{
    const value=ratio();
    const next={ArrowLeft:value-1,ArrowRight:value+1,Home:8,End:75}[e.key];
    if(next!==undefined){e.preventDefault();move(next);}
  };
  return {handle,get percent(){return percent;}};
}
