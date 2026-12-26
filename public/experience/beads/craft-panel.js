import {stamp,beadIcon} from './controls.js';
import {applyColourway,colourways,currentColourway} from './colourways.js';
import {hasDie,counts,imprints,methods,bodies,coats,accents,defaults} from './czech.js';
import {baseForm} from './library.js';

function blocks(field,label,choices,current){
  return `<div class="cz-sub">${label}</div><div class="cz-options">${Object.entries(choices).map(([k,v])=>
    `<button type="button" data-cz="${field}" value="${k}" aria-pressed="${current===k}">${v}</button>`).join('')}</div>`;
}
// A common pressed shape keeps the finish legible even when the working bead
// is a smooth sphere or the current coating strength is zero.
export function craftExample(field,key,ink=defaults.ink){
  const coat=field==='coat';
  return {
    shape:coat?'plumpFlower':'pressedLeaf',size:12,material:'glass',color:coat?'#32639e':'#193e56',
    czech:{...defaults,body:'opaque',amount:.94,wear:.04,ink,[field]:key},
    finish:{layers:[],surface:{roughness:coat?.39:.27,metal:0,transmit:.15,nacre:0,glow:0}}
  };
}
const exampleStamp=(field,key,ink)=>stamp(craftExample(field,key,key==='ink'||key==='tint'?ink:defaults.ink),'cz-guide-'+field+'-'+key,1.43);
function examples(field,label,choices,current,ink){
  return `<div class="cz-sub">${label}</div><div class="cz-options cz-examples" role="group" aria-label="${label}">${Object.entries(choices).map(([key,name])=>
    `<button type="button" data-cz="${field}" value="${key}" data-ink="${ink}" aria-pressed="${current===key}" aria-label="${name}">
      ${exampleStamp(field,key,ink)}<span>${name}</span></button>`).join('')}</div>`;
}
function measure(key,label,value,low=0,high=100,unit='%'){
  return `<label><span>${label}</span><input type="number" data-cz-field="${key}" aria-label="${label}" min="${low}" max="${high}" step="1" value="${Math.round(value)}"><small>${unit}</small></label>`;
}
const color=(k,label,v)=>`<label>${label}<input type="color" aria-label="${label}" data-cz-field="${k}" value="${v}"></label>`;
export function diePanel(bead){
  if(bead.shape==='clover')return `<div class="cz-fields">${measure('fullness','叶瓣饱满度',(bead.form?.fullness??.65)*100)}</div>`;
  if(!hasDie(bead.shape))return '';
  const f=bead.form??{},count=counts[bead.shape];
  return `<div class="cz-imprint"><span>压模纹样</span>${Object.entries(imprints).map(([key,name])=>
    `<button type="button" data-cz="imprint" value="${key}" aria-pressed="${(f.imprint??'recessed')===key}">${name}</button>`).join('')}</div><div class="cz-fields">
    ${count?measure('count',count[0],f.count??count[1],count[2],count[3],''):''}
    ${measure('relief','浮雕深度',(f.relief??.75)*100)}
    ${measure('fullness','饱满度',(f.fullness??.65)*100)}
    ${measure('pattern','纹样大小',(f.pattern??1)*100,55,125)}</div>`;
}
function palettePanel(bead){
  const list=colourways[bead.shape];
  if(!list)return '';
  const current=currentColourway(bead);
  return `<div class="cz-head">经典配色<span data-cz-current>${current?.name??'自调'}</span></div>
    <div class="cz-colours" role="group" aria-label="经典配色">${list.map(({id,name,bead:sample})=>
      `<button type="button" data-cz="palette" value="${id}" title="${name}" aria-label="${name}" aria-pressed="${current?.id===id}">${stamp(sample,'colour-'+sample.shape+'-'+id,1.34)}</button>`).join('')}</div>`;
}
export function syncPalette(panel,bead){
  for(const btn of panel.querySelectorAll('[data-cz=coat][value=tint],[data-cz=accent][value=ink]')){
    const ink=bead.czech?.ink??defaults.ink;
    if(btn.dataset.ink===ink)continue;
    const field=btn.dataset.cz,key=btn.value;
    btn.querySelector('svg').outerHTML=exampleStamp(field,key,ink);
    btn.dataset.ink=ink;
  }
  const label=panel.querySelector('[data-cz-current]');
  if(!label)return;
  const current=currentColourway(bead);
  label.textContent=current?.name??'自调';
  for(const btn of panel.querySelectorAll('[data-cz=palette]'))btn.setAttribute('aria-pressed',String(btn.value===current?.id));
}
export function craftPanel(bead){
  const f=bead.czech??defaults;
  return `<div class="cz-panel">${palettePanel(bead)}${diePanel(bead)}
    <div class="cz-head">捷克珠工艺
      <a href="#/assets?type=colors&amp;paint=rocailles-2" target="_blank" rel="noopener" title="PRECIOSA 捷克珠色卡" aria-label="PRECIOSA 捷克珠色卡">${beadIcon('SwatchBook')}</a>
      <button type="button" data-cz="switch" aria-pressed="${!!bead.czech}">${bead.czech?'已启用':'启用'}</button></div>
    ${blocks('method','成形',methods,bead.czech?.method)}
    ${blocks('body','玻璃底料',bodies,bead.czech?.body)}
    <div class="cz-fields">${color('color','主色',bead.color)}${color('second','混合色',f.second)}</div>
    ${examples('coat','表面涂层',coats,bead.czech?.coat,f.ink)}
    <div class="cz-fields">${measure('amount','涂层强度',f.amount*100)}${measure('wear','做旧',f.wear*100)}</div>
    ${examples('accent','纹样描绘',accents,bead.czech?.accent,f.ink)}
    ${f.accent==='ink'||f.coat==='tint'?`<div class="cz-fields">${color('ink','彩饰颜色',f.ink)}</div>`:''}
  </div>`;
}
export function craftChoice(bead,button){
  const key=button.dataset.cz,next={...bead};
  if(key==='palette')return applyColourway(bead,button.value);
  if(key==='imprint'){
    next.form={...(bead.form??baseForm('base-'+bead.shape)),imprint:button.value};
    return next;
  }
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
