import {lineTemplates} from './lines.js';
import {steps,stepNotes} from './templates.js';
import {gridAxes,unitLayers} from './unit.js';
import {opening,setOpening} from './measurements.js';

export const reviewTools=`<div class="mu-review" hidden>
  <div class="mu-row">${steps.map((s,i)=>`<button data-phase="${i+1}">${s}</button>`).join('')}</div>
  <select class="mu-samples" aria-label="切换审核纹样"></select><p></p>
  <div class="mu-row"><button data-mix="0">数字稿</button><button data-mix="50">叠合</button><button data-mix="100">原图</button><button data-mix="edge">轮廓</button></div>
  <div class="mu-field">原图占比<input aria-label="原图占比" type="range" min="0" max="100"><input aria-label="原图占比数值" type="number" min="0" max="100"></div>
  <div class="mu-row"><button data-magnify="1">全图</button><button data-magnify="2">2×</button><button data-magnify="4">4×</button></div>
</div>`;
export const trackTools=`<details class="mu-tracks"><summary>行列与孔眼</summary>
  <p>点选格子调整，宽高按格内百分比计算。</p>
  <strong></strong><div class="mu-row"><button data-link-holes>同区孔眼联动</button></div>
  ${['列宽比','行高比','孔宽','孔高','左右位置','上下位置'].map((name,i)=>
    `<div class="mu-field">${name}${['range','number'].map(type=>`<input data-track="${i}" aria-label="${name}${type==='number'?'数值':''}" type="${type}" min="${i<2 ? 0.01 : i<4 ? 1 : 0}" max="${i<2?5:100}" step="${i<2 ? 0.01 : 0.1}">`).join('')}</div>`).join('')}
</details>`;
export function reviewLayer(u,state){
  const {mix,outline}=state;
  if(!mix&&!outline)return '';
  if(u.reference){
    const [cx,cy,r,half=r*1.1,wide=r*1.1]=lineTemplates[u.reference].crop;
    const top=Math.max(0,360-324*half/r);
    const k=324/r,left=Math.max(0,360-wide*k);
    const edge=outline?unitLayers(u,u.w,u.h).slice(u.transparent?0:1).map(layer=>
      `<path d="${layer.path}" fill="none" stroke="#008fa4" stroke-width="2"/>`).join(''):'';
    return `<svg width="720" height="720" overflow="hidden" pointer-events="none">
      <svg x="${left}" y="${top}" width="${720-2*left}" height="${720-2*top}" overflow="hidden"><image href="/assets/patterns/belarus/symbols.webp" x="${360-cx*k-left}" y="${360-cy*k-(top)}" width="${1812*k}" height="${2560*k}" opacity="${outline?1:mix/100}"/></svg>${edge}</svg>`;
  }
  if(!u.plateStep)return '';
  // The reference remains at the scan scale even if the draft changes aspect.
  const scan=`<svg width="345" height="380" viewBox="864 406 345 380" overflow="hidden" opacity="${outline?1:mix/100}">
    <image width="1498" height="2160" href="/assets/research/by1953/24.jpg"/></svg>`;
  const edge=outline?unitLayers(u,u.w,u.h).slice(u.transparent?0:1).map(layer=>
    `<path d="${layer.path}" fill="none" stroke="#005c7a" stroke-width=".56"/>`).join(''):'';
  return `<g pointer-events="none">${scan}${edge}</g>`;
}
export function syncReview(q,u,state,active){
  const view=q('.mu-review');
  view.hidden=!u.plateStep&&!u.reference;
  if(view.hidden)return;
  view.firstElementChild.hidden=!u.plateStep;
  const samples=view.querySelector('.mu-samples');
  samples.hidden=!u.reference;
  if(u.reference)samples.value=u.reference;
  const note=view.querySelector('p');
  note.hidden=!!u.reference;
  if(!u.reference)note.textContent=stepNotes[u.plateStep-1];
  for(const b of view.querySelectorAll('[data-phase]'))b.ariaPressed=String(+b.dataset.phase===u.plateStep);
  for(const b of view.querySelectorAll('[data-mix]'))b.ariaPressed=String(state.outline?b.dataset.mix==='edge':+b.dataset.mix===state.mix);
  for(const b of view.querySelectorAll('[data-magnify]'))b.ariaPressed=String(+b.dataset.magnify===state.zoom);
  for(const input of view.querySelectorAll('input'))if(input!==active)input.value=state.mix;
}
export function hitCell(u,x,y){
  const [X,Y]=gridAxes(u),at=(a,v)=>a.findIndex(n=>n>v)-1;
  return Math.max(0,at(Y,y))*u.nx+Math.max(0,at(X,x));
}
function zone(u,i){
  const {cx,cy}=u.tracks;
  const x=i%u.nx,y=Math.floor(i/u.nx);
  const wide=x>=cx[0]&&x<cx[1],tall=y>=cy[0]&&y<cy[1];
  return {label:wide&&tall?'中心':wide||tall?'四边中段':'四角',turn:tall&&!wide};
}
function peers(u,i,linked){
  if(!linked||!u.tracks)return [i];
  const label=zone(u,i).label;
  const group=[];
  for(let j=0;j<u.nx*u.ny;j++){
    if((j%u.nx+Math.floor(j/u.nx))%2===0&&zone(u,j).label===label)group.push(j);
  }
  return group;
}
export function trackSelection(u,i,linked){
  const [X,Y]=gridAxes(u),x=i%u.nx,y=Math.floor(i/u.nx);
  if(linked&&u.tracks){
    const {cx,cy}=u.tracks,cols=[0,...cx,u.nx],rows=[0,...cy,u.ny];
    let d='';
    for(let a=0;a<3;a++)for(let b=0;b<3;b++){
      if(zone(u,rows[b]*u.nx+cols[a]).label===zone(u,i).label)
        d+='M'+X[cols[a]]+' '+Y[rows[b]]+'H'+X[cols[a+1]]+'V'+Y[rows[b+1]]+'H'+X[cols[a]]+'Z';
    }
    return `<path d="${d}" stroke="#111" fill="none" vector-effect="non-scaling-stroke" stroke-width="2"/>`;
  }
  return `<rect x="${X[x]}" y="${Y[y]}" width="${X[x+1]-X[x]}" height="${Y[y+1]-Y[y]}" fill="none" stroke="black" vector-effect="non-scaling-stroke" stroke-width="2"/>`;
}
export function syncTracks(el,u,i,active){
  const x=i%u.nx,y=Math.floor(i/u.nx),t=u.tracks;
  const link=el.querySelector('[data-link-holes]');
  link.hidden=!t;
  const linked=t&&link.ariaPressed==='true';
  el.querySelector('strong').textContent='第 '+(x+1)+' 列 · 第 '+(y+1)+' 行'+(linked?' · '+zone(u,i).label:'');
  const group=peers(u,i,linked);
  const box=t?.boxes[i]??[0,0,1,1];
  const [w,l]=opening(box,0),[h,top]=opening(box,1);
  const values=[t?.x[x]??1,t?.y[y]??1,w,h,l,top];
  for(const input of el.querySelectorAll('input')){
    const k=+input.dataset.track;
    let list=[values[k]];
    if(linked&&k>=2)list=group.map(j=>{
      const axis=zone(u,i).turn===zone(u,j).turn?k%2:1-k%2;
      return opening(t.boxes[j]??[0,0,1,1],axis)[k>=4?1:0];
    });
    const mixed=list.some(n=>Math.abs(n-list[0])>.0001);
    input.placeholder=mixed?'各异':'';
    input.disabled=!linked&&k>=2&&((x+y)%2===1||k>=4&&values[k-2]===100);
    if(active!==input)input.value=mixed&&input.type==='number'?'':+list[0].toFixed(k<2?2:1);
  }
}
export function tuneTrack(u,i,k,n,linked=false){
  const t=u.tracks;
  if(k===0)t.x[i%u.nx]=n;
  else if(k===1)t.y[Math.floor(i/u.nx)]=n;
  else for(const j of peers(u,i,linked)){
    const axis=zone(u,i).turn===zone(u,j).turn?k%2:1-k%2;
    setOpening(t.boxes[j]??=[0,0,1,1],axis,k<4?n:undefined,k>=4?n:undefined);
  }
}
