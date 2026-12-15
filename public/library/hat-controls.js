import {lhasaHatSpecs} from './lhasa-hat.js';
import {hatParameterSpecs} from './hat-parameters.js';
export const sideStops=[0,3,4,5,6,7,8];
const paths={beret:'M3 14c-2-7 17-11 18-3 0 4-7 6-16 5m0 0v3h13v-3M12 5V3',soft:'M4 17 2 8q10-7 20 0l-2 9M4 17h16v3H4Z',polygon:'m3 9 5-5h8l5 5-3 9H6Z M6 18v3h12v-3',board:'m2 9 10-5 10 5-10 5Zm4 3v6q6 4 12 0v-6m4-3v10',none:'M5 5 19 19M19 5 5 19',stem:'M12 20V7q0-4 3-4',pompom:'m12 2 2 3 4-1 1 4 3 2-2 3 1 4-4 1-2 4-3-2-4 1-1-4-3-2 2-3-1-4 4-1Z',tassel:'M12 2v9m-2 0h4l4 10H6Zm2 0-1 10m3-10 1 10'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.beret}"/></svg>`;
function choices(label,field,options,value){return `<fieldset class="hat-choice"><legend>${label}</legend><div>${options.map(([key,text,image])=>`<label><input type="radio" name="hat-${field}" ${field==='preset'?'data-hat-preset':'data-beret="'+field+'"'} value="${key}"${key===value?' checked':''}><span>${icon(image)}${text}</span></label>`).join('')}</div></fieldset>`;}
export function hatControlsMarkup(defaults,presets,palette,id){
 const lhasa=id==='lhasa-black-hat';
 const numeric=(lhasa?lhasaHatSpecs:hatParameterSpecs).map(([key,label,min,max,step])=>{
  if(key==='sides')return `<label class="hat-numeric hat-stepped"><span>${label}</span><input type="hidden" data-beret="sides" value="${defaults.sides}"><span class="hat-range"><input type="range" data-hat-discrete="sides" min="0" max="6" step="1" value="${sideStops.indexOf(defaults.sides)}" aria-label="${label}"><output data-hat-side-label>圆</output><span class="hat-ticks">${sideStops.map((v,i)=>`<button type="button" data-hat-stop="${v}" aria-label="${v?v+'角':'圆形帽冠'}">${v||'圆'}</button>`).join('')}</span></span></label>`;
  const integer=['pleatCount','strandCount','cornerExponent'].includes(key),ticks=({pleatCount:[6,12,18,24,30,32],strandCount:[8,16,24,32,40,48],cornerExponent:[3,6,9,12,15,18,21,24]})[key]||[];
  return `<label class="hat-numeric${integer?' hat-stepped':''}"><span>${label}</span><span class="hat-range"><input type="range" data-beret="${key}" min="${min}" max="${max}" step="${step}" value="${defaults[key]}" aria-label="${label}"${integer?` list="hat-ticks-${key}"`:''}><input type="number" data-hat-number="${key}" min="${min}" max="${max}" step="${step}" value="${defaults[key]}" aria-label="${label} 数值">${integer?`<datalist id="hat-ticks-${key}">${ticks.map(n=>`<option value="${n}" label="${n}"></option>`).join('')}</datalist><span class="hat-ticks" data-hat-ticks="${key}" aria-hidden="true">${ticks.map(n=>`<span>${n}</span>`).join('')}</span>`:''}</span></label>`;
 }).join('');
 if(lhasa)return `<div class="ap-beret-controls ap-recipe-grid">${[['body','帽身'],['band','帽带'],['lining','内衬']].map(([key,label])=>`<label>${label}<input type="color" data-beret="${key}" aria-label="${label}颜色" value="${defaults[key]}"></label>`).join('')}${numeric}</div>`;
 return `<div class="ap-beret-controls ap-recipe-grid">${choices('帽型预设','preset',Object.entries(presets).map(([key,p])=>[key,p.label,key==='softPolygon'?'polygon':key==='softRound'?'soft':key==='doctorate'?'board':'beret']),'')}${choices('顶部结构','shape',id==='doctorate'?[['mortarboard','硬方板','board']]:[['beret','软圆顶','beret'],['soft-academic','软学位帽','soft']],defaults.shape)}${choices('顶部挂件','decoration',[['none','无','none'],['stem','短梗','stem'],['pompom','绒球','pompom'],['tassel','流苏','tassel']],defaults.decoration)}${[['body','帽身'],['band','下缘圈'],['lining','内衬'],['decorationColor','挂件']].map(([key,label])=>`<label>${label}<input type="color" data-beret="${key}" aria-label="${label}颜色" value="${defaults[key]}" list="beret-colors"></label>`).join('')}<datalist id="beret-colors">${palette.map(color=>`<option value="${color}"></option>`).join('')}</datalist>${numeric}</div>`;
}
export function normaliseHatNumber(key,value,shape){
 const spec=(shape==='lhasa'?lhasaHatSpecs:hatParameterSpecs).find(([id])=>id===key);if(!spec||value===''||!Number.isFinite(Number(value)))return null;
 if(key==='sides')return sideStops.reduce((a,b)=>Math.abs(b-value)<Math.abs(a-value)?b:a);
 const [,,min,max,step]=spec;return Number(Math.max(min,Math.min(max,min+Math.round((Number(value)-min)/step)*step)).toFixed(6));
}
export function syncHatInputs(root,p){
 root.querySelectorAll('[data-beret]').forEach(input=>{const value=p[input.dataset.beret];if(input.type==='radio')input.checked=input.value===String(value);else input.value=value;});
 root.querySelectorAll('[data-hat-number]').forEach(input=>{if(input!==document.activeElement)input.value=p[input.dataset.hatNumber];});
 const discrete=root.querySelector('[data-hat-discrete]');if(discrete){discrete.value=sideStops.indexOf(p.sides);discrete.setAttribute('aria-valuetext',p.sides?p.sides+'角':'圆形');}
 const output=root.querySelector('[data-hat-side-label]');if(output)output.textContent=p.sides?p.sides+'角':'圆';
}
