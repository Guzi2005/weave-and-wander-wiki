import {scalpChoices,expressionChoices,eyeChoices,eyeModes,eyeRanges,earChoices,blushChoices} from './doll-features.js';
const sections=[
  ['skin','肤色','droplet'],['hair','头发','scissors'],['face','五官','mood-smile'],
  ['earrings','耳饰','earrings'],['jewelry','首饰','necklace'],['top','上装','shirt'],
  ['bottom','下装','hanger'],['ensemble','套装','ensemble'],['socks','袜子','sock'],['shoes','鞋子','shoe']
];
const palettes={
  skinColor:['#f6ddcd','#e9bfa9','#d49a7a','#ba805f','#925d46','#654334'],
  baseHair:['#252026','#4e3730','#765042','#bc9360','#efbe46','#d8c4a9','#a6a4a5'],
  eyeColor:['#292321','#634434','#926c48','#607152','#526d82','#97859d'],
  jewelryColor:['#bf9454','#ccb46d','#a5a8aa','#b46d5d','#657c70','#815979']
};
const optionIcons={
  expression:{smile:'mood-happy',neutral:'mood-neutral'},
  eyeShape:{original:'eye',round:'circle-dot',closed:'eye-closed'},
  earrings:{none:'circle-off',stud:'circle-dot',hoop:'circle',drop:'droplet'},
  jewelry:{none:'circle-off',necklace:'necklace'}
};
const textile=['#f7f2e4','#33303c','#485d89','#31756d','#ac4948','#c99c52'];
const icon=id=>`<span class="av-icon av-symbol-${id}" aria-hidden="true"></span>`;
const outfits={
  top:['默认上衣','摩梭上衣','乌克兰衬衣','基础衬衣','藏式衬衣'],
  bottom:['默认长裙','摩梭百褶裙','乌克兰裙装','长裤','博拉裙与腰带'],
  shoes:['默认平底鞋','摩梭鞋履','搭带鞋','基础鞋']
};
const looks=['default','mosuo','ukrainian','basic','lhasa'];
const outfitChoice=(look,slot)=>look==='lhasa'&&slot==='shoes'?'basic':look;
const necklacePresets={
  pearl:{label:'珍珠',color:'#f4e8d0',necklaceLength:.76,necklaceLayers:1,beadDiameter:.032,beadShape:'round'},
  agate:{label:'红玛瑙',color:'#9f4631',necklaceLength:.84,necklaceLayers:2,beadDiameter:.035,beadShape:'oval'},
  gold:{label:'黄金细链',color:'#bf9454',necklaceLength:.8,necklaceLayers:1,beadDiameter:.026,beadShape:'faceted'}
};
const colorMemory=new Map();
function savedColor(key){
  if(!colorMemory.has(key)){
    try{const value=localStorage.getItem('ww:model-color:'+key);if(/^#[0-9a-f]{6}$/i.test(value))colorMemory.set(key,value);}catch{}
  }
  return colorMemory.get(key);
}
function rememberColor(key,value){
  colorMemory.set(key,value);
  try{localStorage.setItem('ww:model-color:'+key,value);}catch{}
}
const state={top:'default',bottom:'default',shoes:'default'};
// Node previews are independent of the signed-in wardrobe and outfit.
const faceKey='ww:model-face:v1';
const faceChoices={scalpStyle:scalpChoices,expression:expressionChoices,eyeShape:eyeChoices,
  eyeMode:eyeModes,ears:earChoices,blush:blushChoices};
function facePreferences(source){
  const result={};
  for(const [key,choices] of Object.entries(faceChoices)){
    if(choices.some(([value])=>value===source[key]))result[key]=source[key];
  }
  for(const [key,,min,max] of eyeRanges){
    if(Number.isInteger(source[key])&&source[key]>=min&&source[key]<=max)result[key]=source[key];
  }
  if(typeof source.eyeColor==='string'&&/^#[0-9a-f]{6}$/i.test(source.eyeColor))result.eyeColor=source.eyeColor;
  return result;
}
try{Object.assign(state,facePreferences(JSON.parse(localStorage.getItem(faceKey))||{}));}catch{}
function rememberFace(){
  try{localStorage.setItem(faceKey,JSON.stringify(facePreferences(state)));}catch{}
}
export function modelToolbar(){
  return `<div class="av-tools"><div class="av-rail" role="group" aria-label="模特自定义">${sections.map(([id,name,symbol])=>`<button type="button" data-av-section="${id}" aria-expanded="false" aria-controls="av-panel" aria-label="${name}" title="${name}">${icon(symbol)}</button>`).join('')}</div><section class="av-panel" id="av-panel" aria-label="模特选项" hidden></section><small class="av-error" role="status" hidden></small></div>`;
}
export function mountModelToolbar(root,signal,redraw,hair,toggle){
  const rail=root.querySelector('.av-rail'),panel=root.querySelector('.av-panel'),stage=rail.closest('.braid-stage');
  let current='',originalHair=hair.value;
  function color(key,label,originalColor,blocked=false){
    const value=(key==='baseHair'?hair.value:state[key]||originalColor).toLowerCase();
    const swatches=[...new Set([originalColor,...(palettes[key]|| (key==='earColor'?palettes.jewelryColor:textile))])];
    const custom=savedColor(key);
    return `<fieldset class="av-group" ${blocked?'disabled':''}><legend>${label}</legend><div class="av-swatches">
      ${swatches.map(hex=>`<button type="button" data-av="${key}" data-color="${hex}" ${hex===originalColor?'data-av-original="'+key+'"':''} aria-label="${label} ${hex===originalColor?'原色 ':''}${hex}" aria-pressed="${hex===value}"></button>`).join('')}
      <label class="av-custom" title="自选${label}" data-av-custom="${key}"><span aria-hidden="true">＋</span><input type="color" data-av="${key}" value="${custom||value}" aria-label="自选${label}"></label></div></fieldset>`;
  }
  function range(key,label,min,max,step,fallback,unit){
    const value=state[key]??fallback;
    return `<label class="av-param"><span>${label}</span><output for="av-${key}">${value}${unit}</output><input id="av-${key}" type="range" data-av-range="${key}" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${unit}"></label>`;
  }
  const select=(key,label,options,initial)=>`<fieldset class="av-group"><legend>${label}</legend><div class="av-choices">${options.map(([value,text])=>`<button type="button" data-av="${key}" data-option="${value}" title="${text}" aria-label="${label}：${text}" aria-pressed="${value===(state[key]??initial)}">${optionIcons[key]?.[value]?icon(optionIcons[key][value]):text}</button>`).join('')}</div></fieldset>`;
  const locked=(label,value)=>`<fieldset class="av-group" disabled><legend>${label}</legend><button type="button" title="由当前发辫节点控制">${value}</button></fieldset>`;
  function content(){
    if(current==='skin')return color('skinColor','肤色','#e9bfa9');
    if(current==='hair'){
      const linked=toggle.getAttribute('aria-pressed')==='true';
      return color('baseHair','发色',originalHair)+select('scalpStyle','贴头发型',scalpChoices,'original')+locked('发辫','当前节点')+`<small>${linked?'发色联动中':'发辫由当前节点控制'}</small>`;
    }
    if(current==='face')return select('expression','表情',expressionChoices,'smile')+select('eyeShape','眼型',eyeChoices,'original')+(state.eyeShape==='closed'?'':select('eyeMode','眼睛表现',eyeModes,'flat'))+eyeRanges.map(spec=>range(...spec)).join('')+color('eyeColor','瞳色','#292321',state.eyeShape==='closed')+select('blush','腮红',blushChoices,'off')+select('ears','耳朵',earChoices,'on');
    if(current==='earrings'||current==='jewelry'){
      const ear=current==='earrings',key=ear?'earrings':'jewelry';
      if(ear&&state.ears==='off')return select('ears','耳朵',earChoices,'on');
      if(ear)return select(key,'耳饰',[['none','无'],['stud','耳钉'],['hoop','耳圈'],['drop','坠饰']],'none')+color('earColor','耳饰配色','#bf9454',!state.earrings||state.earrings==='none');
      const preset=necklacePresets[state.necklacePreset]||necklacePresets.pearl;
      return select(key,'首饰',[['none','无'],['necklace','项链']],'none')+(state.jewelry==='necklace'?
        select('necklacePreset','项链款式',Object.entries(necklacePresets).map(([id,p])=>[id,p.label]),'pearl')+
        (state.necklacePreset==='gold'?'':select('beadShape','珠形',[['round','圆珠'],['oval','椭圆'],['faceted','切面']],preset.beadShape))+
        range('necklaceLength','链长',.68,1.10,.01,preset.necklaceLength,' m')+
        range('necklaceLayers','层数',1,3,1,preset.necklaceLayers,'')+
        (state.necklacePreset==='gold'?'':range('beadDiameter','珠径',.018,.055,.001,preset.beadDiameter,' m'))+
        color('jewelryColor','珠链配色',preset.color):'');
    }
    if(current==='socks'){
      return select('sockLength','袜长',[['none','无'],['ankle','短袜'],['crew','中筒'],['knee','及膝']],'none')+
        color('sockColor','袜色','#eee8dc',!state.sockLength||state.sockLength==='none');
    }
    if(current==='ensemble'){
      const same=looks.find(v=>Object.keys(outfits).every(k=>state[k]===outfitChoice(v,k)))||'mixed';
      return select('ensemble','整套更换',[...(same==='mixed'?[['mixed','自选搭配']]:[]),...looks.map((v,i)=>[v,['默认装扮','摩梭套装','乌克兰套装','基础套装','拉萨服（博拉）'][i]])],same);
    }
    return select(current,'类型',outfits[current].map((label,i)=>[looks[i],label]),'default')+color(current+'Color','配色','#ffffff')+
      (current==='bottom'?select('waistKnot','系结腰带',[['off','无'],['single-loop','单耳结'],['bow','蝴蝶结']],'off')+
        (state.waistKnot&&state.waistKnot!=='off'?color('waistColor','腰带颜色','#9c453d'):''):'');
  }
  function refresh(){
    if(!current)return;
    const section=sections.find(([key])=>key===current);
    panel.innerHTML=`<header><strong>${section[1]}</strong><button type="button" data-av-close aria-label="关闭选项">×</button></header>${content()}`;
    for(const custom of panel.querySelectorAll('[data-av-custom]'))custom.style.setProperty('--swatch',savedColor(custom.dataset.avCustom)||'transparent');
    for(const swatch of panel.querySelectorAll('[data-color]'))swatch.style.setProperty('--swatch',swatch.dataset.color);
  }
  const errorNotice=root.querySelector('.av-error');
  root.addEventListener('avatar-outfit-error',()=>{errorNotice.textContent='服装加载失败，请重新选择。';errorNotice.hidden=false;},{signal});
  function open(key){
    if(key)stage.dispatchEvent(new CustomEvent('avatar-panel-opening',{bubbles:true}));
    current=key;
    if(key)stage.dataset.avOpen=key;else delete stage.dataset.avOpen;
    for(const b of rail.children)b.setAttribute('aria-expanded',String(b.dataset.avSection===key));
    panel.hidden=!key;
    refresh();redraw();
  }
  rail.addEventListener('click',e=>{const b=e.target.closest('button');if(b)open(b.dataset.avSection===current?'':b.dataset.avSection);},{signal});
  stage.addEventListener('node-panel-opening',()=>{if(current)open('');},{signal});
  const close=()=>{const b=rail.querySelector('[aria-expanded=true]');open('');b?.focus();};
  function set(key,value,focusTarget){
    errorNotice.hidden=true;
    if(key==='baseHair'){hair.value=value;hair.dispatchEvent(new Event('input',{bubbles:true}));}
    else if(key==='ensemble'){for(const slot of Object.keys(outfits)){state[slot]=outfitChoice(value,slot);delete state[slot+'Color'];}}
    else if(key==='necklacePreset' || key==='jewelry' && value==='necklace' && !state.necklacePreset){
      if(key==='jewelry')state.jewelry=value;
      const id=key==='necklacePreset'?value:'pearl', preset=necklacePresets[id];
      state.necklacePreset=id;
      for(const prop of ['necklaceLength','necklaceLayers','beadDiameter','beadShape'])state[prop]=preset[prop];
      delete state.jewelryColor;
    }else state[key]=value;
    if(Object.hasOwn(faceChoices,key)||key==='eyeColor')rememberFace();
    if(focusTarget){
      refresh();
      panel.querySelector(focusTarget)?.focus({preventScroll:true});
    }else{
      for(const swatch of panel.querySelectorAll('[data-av="'+key+'"][data-color]'))swatch.setAttribute('aria-pressed',String(swatch.dataset.color===value));

    }
    redraw();
  }
  panel.addEventListener('click',e=>{
    if(e.target.closest('[data-av-close]'))return close();
    if(e.target.matches('input[type=color]')){
      const key=e.target.dataset.av, remembered=savedColor(key);
      if(remembered)set(key,remembered);
      return;
    }
    const button=e.target.closest('button');
    if(!button||button.matches(':disabled'))return;
    const {av:key,option,color,avOriginal}=button.dataset;
    if(avOriginal){
      if(key==='baseHair')set(key,color,`[data-av-original="${key}"]`);
      else{delete state[key];if(key==='eyeColor')rememberFace();refresh();redraw();panel.querySelector(`[data-av-original="${key}"]`)?.focus();}
    }
    else if(key){
      const value=option??color;
      set(key,value,`[data-av="${key}"][data-${option===undefined?'color':'option'}="${value}"]`);
    }
  },{signal});
  root.querySelector('.av-tools').addEventListener('keydown',e=>{if(current&&e.key==='Escape'){e.preventDefault();close();}},{signal});
  document.addEventListener('pointerdown',e=>{if(current&&!stage.contains(e.target))open('');},{signal});
  panel.addEventListener('input',e=>{
    const input=e.target;
    if(input.matches(':disabled'))return;
    if(input.type==='color'){
      rememberColor(input.dataset.av,input.value);
      input.parentElement.style.setProperty('--swatch',input.value);
      set(input.dataset.av,input.value);
    }else if(input.dataset.avRange){
      state[input.dataset.avRange]=Number(input.value);
      if(current==='face')rememberFace();
      input.parentElement.querySelector('output').value=input.value+input.dataset.unit;
      redraw();
    }
  },{signal});
  signal.addEventListener('abort',()=>delete stage.dataset.avOpen,{once:true});
  const get=()=>({...state,editCategory:current,framing:outfits[current]||current==='ensemble'||current==='socks'?'full':'bust'});
  let previous='';
  get.syncColors=defaultHex=>{
    if(/^#[0-9a-f]{6}$/i.test(defaultHex))originalHair=defaultHex.toLowerCase();
    const stamp=[originalHair,hair.value,toggle.getAttribute('aria-pressed')].join('|');
    if(current==='hair' && previous!==stamp){
      const picker=panel.querySelector('input[type=color]');
      if(panel.querySelector('[data-av-original]')?.dataset.color!==originalHair)refresh();
      else{
        for(const button of panel.querySelectorAll('[data-color]'))button.setAttribute('aria-pressed',String(button.dataset.color===hair.value));
        if(picker&&!savedColor('baseHair'))picker.value=hair.value;
        const note=panel.querySelector('small');if(note)note.textContent=toggle.getAttribute('aria-pressed')==='true'?'发色联动中':'发型由当前节点控制';
      }
    }
    previous=stamp;
  };
  return get;
}
