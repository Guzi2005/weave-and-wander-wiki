(() => {
  const template = document.querySelector('#entry-art');
  if (!['', '#', '#/'].includes(location.hash)) return;
  try {
    if (sessionStorage.getItem('ww-entered')) return;
  } catch {}
  const cover = template.content.firstElementChild.cloneNode(true);
  document.body.append(cover);
  cover.showModal();
  const listeners = new AbortController();
  const options = {signal:listeners.signal};
  function enter() {
    listeners.abort();
    try { sessionStorage.setItem('ww-entered','1'); } catch {}
    const finish = () => {
      cover.close();
      cover.remove();
      document.querySelector('#main')?.focus({preventScroll:true});
    };
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return finish();
    cover.classList.add('entry-leaving');
    setTimeout(finish,360);
  }
  cover.querySelector('button').addEventListener('click',enter,options);
  cover.addEventListener('cancel',event=>{event.preventDefault();enter();},options);
  window.addEventListener('hashchange',enter,options);
  let distance=0, lastWheel=0, start;
  cover.addEventListener('wheel',event=>{
    if(event.ctrlKey)return;
    event.preventDefault();
    if(event.timeStamp-lastWheel>200)distance=0;
    lastWheel=event.timeStamp;
    distance=Math.max(0,distance+event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1));
    if(distance>=32)enter();
  },{...options,passive:false});
  cover.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},options);
  cover.addEventListener('touchend',e=>{
    if(!start)return;
    const touch=e.changedTouches[0],dy=start.clientY-touch.clientY;
    if(dy>32 && dy>Math.abs(start.clientX-touch.clientX))enter();
    start=null;
  },options);
})();
