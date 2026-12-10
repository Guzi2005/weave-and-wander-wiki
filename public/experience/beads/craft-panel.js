import {hasDie,counts,methods,bodies,coats,accents,defaults} from './czech.js';
import {baseForm} from './library.js';

function blocks(field,label,choices,current){
  return `<div class="cz-sub">${label}</div><div class="cz-options">${Object.entries(choices).map(([k,v])=>
    `<button type="button" data-cz="${field}" value="${k}" aria-pressed="${current===k}">${v}</button>`).join('')}</div>`;
}
function measure(key,label,value,low=0,high=100,unit='%'){
  return `<label><span>${label}</span><input type="number" data-cz-field="${key}" aria-label="${label}" min="${low}" max="${high}" step="1" value="${Math.round(value)}"><small>${unit}</small></label>`;
}
const color=(k,label,v)=>`<label>${label}<input type="color" aria-label="${label}" data-cz-field="${k}" value="${v}"></label>`;
export function diePanel(bead){
  if(!hasDie(bead.shape))return '';
  const f=bead.form??{},count=counts[bead.shape];
  return `<div class="cz-sub">压模</div><div class="cz-fields">
    ${count?measure('count',count[0],f.count??count[1],count[2],count[3],''):''}
    ${measure('relief','浮雕深度',(f.relief??.75)*100)}
    ${measure('fullness','饱满度',(f.fullness??.65)*100)}
    ${measure('pattern','纹样大小',(f.pattern??1)*100,55,125)}</div>`;
}
export function craftPanel(bead){
  const f=bead.czech??defaults;
  return `<div class="cz-panel">${diePanel(bead)}
    <div class="cz-head">捷克珠工艺<button type="button" data-cz="switch" aria-pressed="${!!bead.czech}">${bead.czech?'已启用':'启用'}</button></div>
    ${blocks('method','成形',methods,bead.czech?.method)}
    ${blocks('body','玻璃底料',bodies,bead.czech?.body)}
    <div class="cz-fields">${color('color','主色',bead.color)}${color('second','混合色',f.second)}</div>
    ${blocks('coat','表面涂层',coats,bead.czech?.coat)}
    <div class="cz-fields">${measure('amount','涂层强度',f.amount*100)}${measure('wear','做旧',f.wear*100)}</div>
    ${blocks('accent','纹样描饰',accents,bead.czech?.accent)}
    ${f.accent==='ink'||f.coat==='tint'?`<div class="cz-fields">${color('ink','彩饰颜色',f.ink)}</div>`:''}
  </div>`;
}
export function craftChoice(bead,button){
  const key=button.dataset.cz,next={...bead};
  if(key==='switch'&&bead.czech)delete next.czech;
  else next.czech={...defaults,...bead.czech,...(key==='switch'?{}:{[key]:button.value})};
  return next;
}
export function craftInput(bead,input){
  const k=input.dataset.czField;
  if(!k||!input.validity.valid||!input.value)return;
  const v=input.type==='color'?input.value:input.valueAsNumber;
  if(k==='color')return {...bead,color:v};
  if(['count','relief','fullness','pattern'].includes(k)){
    const form=bead.form??baseForm('base-'+bead.shape);
    return {...bead,form:{...form,[k]:k==='count'?v:v/100}};
  }
  return {...bead,czech:{...defaults,...bead.czech,[k]:typeof v==='number'?v/100:v}};
}
