import {defaultAttachment} from './braid-placement.js';

export function placementControls(label='发根位置',hint='色块为建议发根区域'){
  return `<div class="braid-placement"><div class="braid-placement-heading"><strong>${label}</strong></div>
    <div class="braid-placement-fields"><svg data-scalp-map viewBox="0 0 120 120" role="group" tabindex="0" aria-label="头皮俯视定位图，左右方向键调方位，上下方向键调仰角">
      <path fill="var(--sage)" opacity=".27" d="M60 37 C72 35 79 34 83 45 S94 56 95 69 C97 81 80 98 65 100 S31 91 26 77 Q21 64 30 55 Q33 51 36 43 Q40 32 50 36 Z"/>
      <g fill="none" stroke="currentColor" stroke-width=".8"><circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="34.4" stroke-dasharray="2 3"/><path d="M16 60h88M60 16v88M55 17l5-7 5 7"/></g>
      <g font-size="9" text-anchor="middle" fill="currentColor"><text x="60" y="8">前</text><text x="60" y="117">后</text><text x="7" y="64">左</text><text x="113" y="64">右</text></g><circle data-scalp-dot r="4.5" fill="var(--sage)" stroke="var(--paper)" stroke-width="1.5"/></svg>
      <div><label>方位角 ° <input data-angle="azimuth" type="number" min="-180" max="180" step="1"></label><label>仰角 ° <input data-angle="elevation" type="number" min="-25" max="90" step="1"></label><button type="button" data-pick-root aria-label="在模特上定位" aria-pressed="false" title="在模特上定位"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/></svg></button></div>
    </div>${hint?`<small>${hint}</small>`:''}</div>`;
}

export function mountPlacement(root,signal,draw){
  const chart=root.querySelector('[data-scalp-map]'),dot=chart.querySelector('[data-scalp-dot]');
  const fields=[...root.querySelectorAll('[data-angle]')],pick=root.querySelector('[data-pick-root]'),viewport=root.querySelector('[data-portrait]');
  let base,current,armed=false,overridden=false;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function show(){
    for(const field of fields)field.value=Math.round(current[field.dataset.angle]);
    const a=current.azimuth*Math.PI/180,r=(90-current.elevation)/115*44;
    dot.setAttribute('cx',60+r*Math.sin(a));dot.setAttribute('cy',60-r*Math.cos(a));
  }
  function setArmed(on){
    armed=on;
    pick.setAttribute('aria-pressed',String(on));
    if(on)viewport.dataset.pickHead='true';else delete viewport.dataset.pickHead;
  }
  function move(azimuth,elevation){
    if(!Number.isFinite(azimuth)||!Number.isFinite(elevation))return;
    current={azimuth:clamp(Math.round(azimuth),-180,180),elevation:clamp(Math.round(elevation),-25,90)};
    overridden=current.azimuth!==base.azimuth||current.elevation!==base.elevation;
    show();draw();
  }
  function pointer(event){
    const pt=chart.createSVGPoint();pt.x=event.clientX;pt.y=event.clientY;
    const local=pt.matrixTransform(chart.getScreenCTM().inverse()),x=local.x-60,y=60-local.y;
    move(Math.hypot(x,y)<.1?current.azimuth:Math.atan2(x,y)*180/Math.PI,90-Math.hypot(x,y)*115/44);
  }
  chart.addEventListener('pointerdown',e=>{if(e.button!==0)return;chart.setPointerCapture(e.pointerId);pointer(e);},{signal});
  chart.addEventListener('pointermove',e=>{if(chart.hasPointerCapture(e.pointerId))pointer(e);},{signal});
  chart.addEventListener('keydown',e=>{
    const step=e.shiftKey?10:1,dx={ArrowLeft:-1,ArrowRight:1}[e.key]||0,dy={ArrowDown:-1,ArrowUp:1}[e.key]||0;
    if(dx||dy){e.preventDefault();move(current.azimuth+dx*step,current.elevation+dy*step);}
  },{signal});
  for(const field of fields){
    field.addEventListener('input',()=>{
      if(field.value===''||!field.validity.valid)return;
      const angles={...current,[field.dataset.angle]:field.valueAsNumber};
      move(angles.azimuth,angles.elevation);
    },{signal});
    field.addEventListener('blur',show,{signal});
  }
  pick.addEventListener('click',()=>{setArmed(!armed);draw();},{signal});
  viewport.addEventListener('braid-attachment-pick',e=>{
    if(!armed)return;
    setArmed(false);move(e.detail.azimuth,e.detail.elevation);
  },{signal});
  document.addEventListener('keydown',e=>{if(armed&&e.key==='Escape'){setArmed(false);draw();pick.focus();}},{signal});
  return {
    reset(style,mode,p={}){
      base=defaultAttachment(style,mode);
      if(Number.isFinite(p.attachment_azimuth)&&Number.isFinite(p.attachment_elevation))base={azimuth:p.attachment_azimuth,elevation:p.attachment_elevation};
      current={...base};overridden=false;setArmed(false);show();
    },
    get dirty(){return overridden;},
    parameters(){return {...(overridden?{attachment_azimuth:current.azimuth,attachment_elevation:current.elevation}:{}),attachment_pick:armed};}
  };
}
