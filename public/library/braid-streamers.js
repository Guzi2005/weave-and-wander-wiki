import {HEAD_HEIGHT,headRatio} from './head-scale.js';

function bounded(value,fallback,min,max){
  const number=Number(value??fallback);
  return Math.min(max,Math.max(min,Number.isFinite(number)?number:fallback));
}

// Existing ties have two ends, both taking their dimensions and colour from the wrap.
export function streamerEnds(p){
  const ends=Array.isArray(p.tie_streamers)?p.tie_streamers:[{},{}];
  return ends.map((end,index)=>({
    length:bounded(end?.length,p.tie_length??.15,.03,2.8),
    width:bounded(end?.width,p.tie_width??.022,.006,.07),
    angle:bounded(end?.angle,(index%2?1:-1)*(p.tie_spread??28),-75,75),
    color:/^#[0-9a-f]{6}$/i.test(end?.color)?end.color:null
  }));
}

export function mountStreamerEditor(panel,signal,draw){
  const list=panel.querySelector('[data-streamer-list]');
  let ends=[],initial='',wrapColor='';
  let expanded=null;
  const dimensions=[
    ['length','弧长',headRatio(.03),headRatio(2.8),.001],
    ['width','带宽',headRatio(.006),headRatio(.07),.001],
    ['angle','张角',-75,75,1]
  ];
  function render(){
    list.innerHTML=ends.map((end,index)=>{
      const sliders=dimensions.map(([key,label,min,max,step])=>{
        const value=key==='angle'?end[key]:headRatio(end[key]);
        return `<label>${label} <input type="range" data-streamer-field="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}${key==='angle'?'°':'x'}</output></label>`;
      }).join('');
      const label=`第 ${index+1} 条`;
      return `<div data-streamer="${index}" role="group" aria-label="${label}飘带"><span class="streamer-number">${label}</span><button type="button" data-toggle-streamer aria-expanded="${expanded===end}">${label}</button><input type="color" aria-label="${label}飘带颜色" data-streamer-field="color" value="${end.color??wrapColor}"><div class="streamer-settings">${sliders}<button type="button" data-remove-streamer aria-label="移除${label}飘带">移除</button></div></div>`;
    }).join('');
  }
  panel.querySelector('[data-add-streamer]').addEventListener('click',()=>{
    const last=ends.at(-1);
    ends.push(last?{...last,angle:last.angle===0?28:-last.angle}:streamerEnds({})[0]);render();draw();
  },{signal});
  list.addEventListener('click',({target})=>{
    if(target.matches('[data-toggle-streamer]')){
      const end=ends[Number(target.closest('[data-streamer]').dataset.streamer)];
      expanded=expanded===end?null:end;
      for(const button of list.querySelectorAll('[data-toggle-streamer]')){
        button.setAttribute('aria-expanded',String(button===target && expanded!==null));
      }
      return;
    }
    if(!target.matches('[data-remove-streamer]'))return;
    if(ends[Number(target.closest('[data-streamer]').dataset.streamer)]===expanded)expanded=null;
    ends.splice(Number(target.closest('[data-streamer]').dataset.streamer),1);render();draw();
  },{signal});
  list.addEventListener('input',({target})=>{
    const key=target.dataset.streamerField;
    if(!key)return;
    const end=ends[Number(target.closest('[data-streamer]').dataset.streamer)];
    end[key]=key==='color'?target.value:Number(target.value)*(key==='angle'?1:HEAD_HEIGHT);
    if(key!=='color')target.nextElementSibling.value=target.value+(key==='angle'?'°':'x');
    draw();
  },{signal});
  return {
    reset(p,color){expanded=null;ends=streamerEnds(p);initial=JSON.stringify(ends);wrapColor=color;render();},
    sync(style,color){
      panel.hidden=style!=='streamers';
      if(color!==wrapColor){
        wrapColor=color;
        list.querySelectorAll('[data-streamer-field=color]').forEach((field,i)=>{if(!ends[i].color)field.value=color;});
      }
    },
    get ends(){return ends;},
    get dirty(){return initial!==JSON.stringify(ends);}
  };
}
