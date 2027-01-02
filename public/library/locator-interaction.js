import {layerSource,updateMapInfo} from './map-information.js';

// Paths use the same projection and transform as the painted canvas.
export function interactiveLocator(holder,canvas,areas,source){
  const link=canvas.closest('a');
  if(!link||!areas.length)return;
  const ctx=canvas.getContext('2d');
  const original=link.getAttribute('href');
  const copy=document.createElement('canvas');
  copy.width=canvas.width;copy.height=canvas.height;
  copy.getContext('2d').drawImage(canvas,0,0);
  const hint=document.createElement('span');
  hint.className='locator-hint';hint.hidden=true;hint.setAttribute('aria-live','polite');
  holder.append(hint);
  holder.classList.add('lt-map-location','interactive-locator');
  if(source)updateMapInfo(holder,Array.isArray(source)?source:layerSource(source));
  canvas.setAttribute('aria-label','定位地图，方向键选择地域，回车打开');
  let current;
  function select(area){
    if(current===area)return;
    current=area;
    ctx.save();ctx.globalAlpha=1;ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(copy,0,0);ctx.restore();
    hint.hidden=!area;hint.textContent=area?.name||'';
    link.setAttribute('href',area?.href||original);
    if(area){
      ctx.save();ctx.globalAlpha=.48;ctx.fillStyle='#da883f';
      ctx.fill(area.path,'evenodd');ctx.restore();
    }
  }
  function hit(e){
    const rect=canvas.getBoundingClientRect();
    const scale=Math.min(rect.width/canvas.width,rect.height/canvas.height);
    const x=(e.clientX-rect.left-rect.width/2)/scale+canvas.width/2;
    const y=(e.clientY-rect.top-rect.height/2)/scale+canvas.height/2;
    select(areas.find(a=>ctx.isPointInPath(a.path,x,y,'evenodd')));
  }
  canvas.addEventListener('pointermove',hit);
  canvas.addEventListener('pointerdown',hit);
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')select()});
  link.addEventListener('blur',()=>select());
  link.addEventListener('keydown',e=>{
    if(e.key==='Escape')return select();
    if(!['ArrowRight','ArrowDown','ArrowUp','ArrowLeft'].includes(e.key))return;
    e.preventDefault();
    const next=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
    const index=current?areas.indexOf(current):next===1?-1:0;
    select(areas[(index+next+areas.length)%areas.length]);
  });
}
