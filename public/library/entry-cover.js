(() => {
  const template = document.querySelector('#entry-art');
  if (!['', '#', '#/'].includes(location.hash)) return;
  try {
    if (sessionStorage.getItem('ww-entered')) return;
  } catch {}
  const cover = template.content.firstElementChild.cloneNode(true);
  document.body.append(cover);
  cover.showModal();
  // Pixel coordinates in world.webp: fit the visible globe rim to a circle.
  const globe = { x: 316, y: 920, radius: 505 };
  const traveller = cover.querySelector('.entry-traveller');
  const reader = cover.querySelector('.entry-reader');
  function alignWithGlobe() {
    const width = cover.clientWidth;
    const height = cover.clientHeight;
    const portrait = width <= height;
    const scale = Math.max(width / 1922, height / 1077 * (portrait ? 1.55 : 1));
    const worldWidth = 1922 * scale;
    const worldHeight = 1077 * scale;
    const left = portrait ? width * .18 - globe.x * scale : (width - worldWidth) / 2;
    const top = portrait ? 0 : (height - worldHeight) / 2;
    cover.style.backgroundSize = worldWidth + 'px ' + worldHeight + 'px';
    cover.style.backgroundPosition = left + 'px ' + top + 'px';
    function place(sticker, x, paintedAngle) {
      const angle = Math.asin((x - left - globe.x * scale) / (globe.radius * scale));
      sticker.style.left = x + 'px';
      sticker.style.top = (top + (globe.y - globe.radius * Math.cos(angle)) * scale) + 'px';
      sticker.style.setProperty('--tilt', (angle * 180 / Math.PI - paintedAngle) + 'deg');
    }
    place(traveller, portrait ? width * .28 : left + 350 * scale, 0);
    place(reader, portrait ? width * .69 : left + 630 * scale, 36);
  }
  alignWithGlobe();
  const resize = new ResizeObserver(alignWithGlobe);
  resize.observe(cover);
  const listeners = new AbortController();
  const options = {signal:listeners.signal};
  function enter() {
    listeners.abort();
    resize.disconnect();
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
