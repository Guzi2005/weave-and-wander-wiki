import {coreFit} from './render.js';
import {materialNodes} from './materials.js';
import {frostDefaults,frostFields} from './frosted.js';
import {parameterAxis} from './parameter-axis.js';

const color=(field,label,value)=>`<label>${label}<input data-frost-field="${field}" type="color" aria-label="${label}" value="${value}"></label>`;
const mode=f=>!f?'off':f.radius?'core':'shell';
export function frostPanel(bead){
  const f=bead.frosted;
  const buttons=Object.entries({off:'关闭',shell:'磨砂珠',core:'珠中珠'}).map(([key,label])=>
    `<button type="button" data-frost-mode="${key}" aria-pressed="${mode(f)===key}">${label}</button>`).join('');
  if(!f)return `<div class="cz-panel"><div class="cz-options">${buttons}</div></div>`;
  const rows=Object.entries({transmit:['外壳透光',0,150],...frostFields}).map(([key,[label,min,max]])=>{
    const value=Math.round((f[key]??0)*100);
    return parameterAxis({field:`data-frost-field="${key}"`,label,min,max,value});
  }).join('');
  return `<div class="cz-panel"><div class="cz-options">${buttons}</div>
    <div class="cz-fields">${color('color','外壳颜色',bead.color)}${color('core','内珠颜色',f.core)}</div>
    ${rows}<small class="frost-hint" data-frost-hint></small></div>`;
}
export function frostMode(bead,key){
  const next={...bead};
  if(key==='off'){delete next.frosted;return next;}
  const f=bead.frosted??frostDefaults;
  next.frosted={...f,radius:key==='shell'?0:f.radius||frostDefaults.radius};
  return next;
}
export function frostInput(bead,input){
  const field=input.dataset.frostField;
  if(field==='color')return {...bead,color:input.value};
  const value=field==='core'?input.value:input.valueAsNumber/100;
  if(field==='transmit'){
    if(!bead.finish)return {...bead,transmit:value};
    const finish=structuredClone(bead.finish);
    const output=finish.nodes?.find(n=>n.type==='surface');
    if(output?.links.transmit)return bead;
    (output?.values??finish.surface).transmit=value;
    return {...bead,finish};
  }
  return {...bead,frosted:{...bead.frosted,[field]:value}};
}
export function syncFrost(panel,bead){
  const f=bead.frosted;
  if(!f)return;
  for(const button of panel.querySelectorAll('[data-frost-mode]'))
    button.setAttribute('aria-pressed',String(button.dataset.frostMode===mode(f)));
  const finish=materialNodes(bead),output=finish.nodes?.find(n=>n.type==='surface');
  const transmission=(output?.values??finish.surface).transmit;
  for(const el of panel.querySelectorAll('[data-frost-field]')){
    const k=el.dataset.frostField;
    if(el.type==='color'){el.value=k==='color'?bead.color:f.core;continue;}
    const pct=Math.round(100*(k==='transmit'?transmission:f[k]));
    el.disabled=k==='transmit'&&!!output?.links.transmit;
    el.value=String(pct);
    const number=el.closest('.bead-axis').querySelector('[data-axis-value]');
    number.disabled=number.hidden=el.disabled;
    if(number.valueAsNumber!==pct)number.value=el.value;
    number.nextElementSibling.textContent=el.disabled?'已连线':'%';
  }
  const hint=panel.querySelector('[data-frost-hint]');
  if(hint){
    hint.textContent=f.radius===0?'调大内珠直径即可形成珠中珠':bead.czech?.body==='opaque'?'捷克珠底料不透明，可切换为透明底料':
      !output?.links.transmit&&transmission<.45?'内珠较淡，可调高外壳透光':
      '内珠直径约 '+Number((bead.size*coreFit(bead)*f.radius).toFixed(2))+' mm · 设为 0% 可去掉内珠';
  }
}
