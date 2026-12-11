import { eyeVertices, eyeWindingPlan } from './model.js';

// Each swatch has its own cut-out. Reserve a visible strip for single turns,
// even at ten bands or with a very wide neighbouring band.
export function bandDrawing(eye, selected, plan=eyeWindingPlan(eye)) {
  const vertices=eyeVertices(eye);
  const scale=48/(eye.size*Math.max(1,eye.aspect));
  const contour=r=>'M'+vertices.map(([x,y])=>
    (x*scale*r).toFixed(2)+' '+(-y*scale*r).toFixed(2)).join('L')+'Z';
  const {turns,bandTurns}=plan;
  const minimum=.057;
  const extra=1-minimum*bandTurns.length;
  let inner=0;
  const layers=eye.rings.map(({color},i)=>{
    const outer=inner+minimum+extra*bandTurns[i]/turns;
    const area=contour(outer)+(inner?contour(inner):'');
    const lines=Math.min(bandTurns[i],Math.floor((outer-inner)*27));
    const yarn=Array.from({length:lines},(_,j)=>contour(inner+(outer-inner)*(j+.5)/lines)).join('');
    inner=outer;
    return `<path data-ag-band="${i}" d="${area}" fill-rule="evenodd" fill="${color}"
      stroke="${i===selected?'#fffaed':'#201816'}" stroke-opacity="${i===selected?'.95':'.48'}" stroke-width="${i===selected?1.15:.65}"/>
      <path pointer-events="none" d="${yarn}" fill="none" stroke="#fff" stroke-opacity=".23" stroke-width=".55"/>`;
  });
  const front=layers.join('');
  const back=eye.doubleLayer?`<g transform="rotate(${-180/eye.arms}) scale(.94)">${front}</g>`:'';
  return back+front;
}

export function moveBand(rings,from,to) {
  const result=rings.slice();
  result.splice(to,0,...result.splice(from,1));
  return result;
}

export function bindBandDrag(body,signal,getEye,commit) {
  let drag;
  body.addEventListener('pointerdown',e=>{
    const key=e.target.closest('button[data-ag-band]');
    if(!key||!e.isPrimary||e.button!==0||drag?.key.isConnected)return;
    const keys=[...key.parentElement.children];
    const centers=keys.map(k=>{const r=k.getBoundingClientRect();return r.left+r.width/2;});
    const from=keys.indexOf(key);
    drag={key,keys,from,to:from,centers,id:e.pointerId,start:e.clientX,eye:getEye(),
      selected:keys.findIndex(k=>k.getAttribute('aria-pressed')==='true')};
    key.setPointerCapture(e.pointerId);
  },{signal});
  function update(e) {
    if(!drag?.key.isConnected||drag.id!==e.pointerId)return;
    const {key,keys,from,centers,start,eye}=drag;
    const dx=e.clientX-start;
    if(!drag.moved&&Math.abs(dx)<4)return;
    drag.moved=true;
    key.classList.add('ag-sorting');
    const x=Math.min(centers.at(-1),Math.max(centers[0],centers[from]+dx));
    const to=centers.reduce((best,c,i)=>Math.abs(c-x)<Math.abs(centers[best]-x)?i:best,0);
    if(drag.to!==to){
      drag.to=to;
      moveBand(keys,from,to).forEach((k,i)=>k.style.order=i);
      body.querySelector('[data-ag-bands]').innerHTML=bandDrawing({...eye,rings:moveBand(eye.rings,from,to)},to);
    }
    key.style.translate=(x-centers[to])+'px 0';
  }
  function end(e) {
    if(!drag||drag.id!==e.pointerId)return;
    if(e.type==='pointerup')update(e);
    const {key,keys,from,to,eye,moved,selected}=drag;
    drag=null;
    if(!moved||!key.isConnected)return;
    for(const k of keys)k.style.order='';
    key.classList.remove('ag-sorting');
    key.style.translate='';
    if(e.type==='pointerup'&&to!==from)commit(from,to);
    else body.querySelector('[data-ag-bands]').innerHTML=bandDrawing(eye,selected);
  }
  body.addEventListener('pointermove',update,{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])body.addEventListener(type,end,{signal});
}
