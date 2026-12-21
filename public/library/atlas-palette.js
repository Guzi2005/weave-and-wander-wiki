import {lineIcon} from './line-icons.js';
import {paletteRows,neutral,paletteKey,readPalette,setPalette} from './atlas-colors.js';
import {defaults,normalize,initial,ceramic,medieval,fir,plansKey,modes,presets,fonts,loadDefault,publishDefault} from './atlas-style.js';
import {hasPermission} from './account-permissions.js';
import {mountAtlasMap} from './atlas-map-view.js';

const el=id=>document.getElementById(id);
let loaded=true;
try{await loadDefault();}catch{loaded=false;}
let draft=readPalette(),key='mint',h=0,comparing=false,map,frame,colors;
let notice;
function say(text){
  clearTimeout(notice);
  el('status').textContent=text;
  notice=setTimeout(()=>{el('status').textContent='';},3200);
}
for(const control of document.querySelectorAll('[data-icon]')){
  if(!control.textContent.trim())control.setAttribute('aria-label',control.title);
  control.insertAdjacentHTML('afterbegin',lineIcon(control.dataset.icon));
}
const sliders={};
for(const [id,label,track] of [
  ['warmth','冷暖','#82c7ff,#eeeae1,#f8aa63'],
  ['saturation','饱和度','#c6cecc,#4ab7ac,#00a28e'],
  ['light','明暗','#21343d,#fff'],
  ['hue','色相','#af96df,#ffaf9a,#b3da86'],
  ['jitter','色相抖动','#b5ddd6,#92b5ea']
]){
  const row=document.createElement('label');
  row.innerHTML=label+'<input type="range"><output></output>';
  const slider=sliders[id]=row.querySelector('input');
  slider.min=id==='jitter'?0:-100;
  slider.max=id==='jitter'?200:100;
  slider.style.setProperty('--track','linear-gradient(90deg,'+track+')');
  slider.oninput=()=>{draft.tune[id]=+slider.value;change();};
  el('controls').append(row);
}
const swatches=el('swatches');
// The original sea is a gradient. Start the picker at its midpoint until edited.
const lineNames={national:'国界',division:'次级区划界'};
const isLine=()=>Object.hasOwn(lineNames,key);
function pickedColor(){
  if(key==='sea')return draft.sea??'#e1f2f0';
  return isLine()?draft.lines[key]:draft.inks[key];
}
function setPickedColor(value){
  if(key==='sea')draft.sea=value;
  else if(isLine()){
    draft.lines[key]=value;
    draft.lines.visible=true;
  }else draft.inks[key]=value;
}
el('sea').onclick=()=>{
  key='sea';syncPicker();render();
};
el('seaReset').onclick=()=>{
  draft.sea=null;key='sea';syncPicker();change();
};
function syncSwatches(){
  const keys=Object.keys(colors);
  swatches.classList.toggle('dense',keys.length>12);
  swatches.classList.toggle('five-columns',keys.length>12&&keys.length%5===0&&keys.length%6!==0);
  el('addInk').disabled=comparing;
  el('dropInk').disabled=comparing||!keys.includes(key)||keys.length<=6;
  if(swatches.children.length!==keys.length){
    swatches.replaceChildren(...keys.map((family,i)=>{
      const b=document.createElement('button');
      b.setAttribute('aria-label','色卡 '+(i+1));
      b.onclick=()=>{
        key=family;syncPicker();render();
      };
      return b;
    }));
  }
  keys.forEach((id,i)=>{
    const b=swatches.children[i];
    b.disabled=comparing;
    b.style.backgroundColor=colors[id];
    b.title=colors[id].toUpperCase();
    b.setAttribute('aria-pressed',String(!comparing&&id===key));
  });
}
el('addInk').onclick=()=>{
  const seed=pickedColor();
  key='extra'+(Object.keys(draft.inks).length-5);
  draft.inks[key]=seed;
  syncPicker();change();el('hex').select();
};
el('dropInk').onclick=()=>{
  const keys=Object.keys(draft.inks),index=keys.indexOf(key);
  if(index<0||keys.length<=6)return;
  const values=Object.values(draft.inks);
  values.splice(index,1);
  draft.inks=Object.fromEntries(values.map((value,i)=>[keys[i],value]));
  key=keys[Math.min(index,values.length-1)];
  syncPicker();change();
};
function render(){
  const preview=comparing?defaults():draft;
  colors=setPalette(preview);
  el('sea').style.setProperty('--av-sea',preview.sea??'');
  el('sea').setAttribute('aria-pressed',String(!comparing&&key==='sea'));
  el('sea').disabled=comparing;
  el('seaReset').disabled=comparing||!draft.sea;
  el('compare').setAttribute('aria-pressed',String(comparing));
  el('compare').title=comparing?'返回调色':'对比全站默认';
  el('compare').setAttribute('aria-label',el('compare').title);
  document.querySelector('.atlas-panel').inert=comparing;
  if(comparing)el('editor').hidden=true;
  el('result').value=colors[key]?'→ '+colors[key].toUpperCase():'';
  showName();
  for(const id of ['apply','publish','save','manage'])el(id).disabled=comparing;
  for(const id of Object.keys(lineNames)){
    el(id).style.setProperty('--line-color',preview.lines[id]);
    el(id).setAttribute('aria-pressed',String(!comparing&&key===id));
    el(id).disabled=comparing;
  }
  syncStyle();
  syncSwatches();
  for(const [id,slider] of Object.entries(sliders)){
    slider.value=draft.tune[id];
    slider.nextElementSibling.value=slider.value+(id==='hue'?'°':'%');
  }
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;map?.repaint();});
}
function change(){
  comparing=false;render();
}
function showPicker(s,v){

  el('native').value=pickedColor();
  el('hex').value=pickedColor().toUpperCase();
  el('hue').value=h;
  const pad=el('pad');
  pad.style.setProperty('--h','hsl('+h+' 100% 50%)');
  pad.firstElementChild.style.left=s*100+'%';
  pad.firstElementChild.style.top=(1-v)*100+'%';
}
let sat,val;
function syncPicker(){
  if(!isLine()&&key!=='sea'&&!Object.hasOwn(draft.inks,key))key='mint';
  const [r,g,b]=pickedColor().slice(1).match(/../g).map(x=>parseInt(x,16)/255);
  val=Math.max(r,g,b);
  const d=val-Math.min(r,g,b);
  sat=val?d/val:0;
  if(d)h=((val===r?(g-b)/d:val===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;
  showPicker(sat,val);
}
function fromPad(){
  setPickedColor('#'+[5,3,1].map(n=>{
    const k=(n+h/60)%6;
    return Math.round(255*val*(1-sat*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
  }).join(''));
  showPicker(sat,val);change();
}
el('hue').oninput=e=>{h=+e.target.value;fromPad();};
const pad=el('pad');
function drag(e){
  const r=pad.getBoundingClientRect(),clamp=x=>Math.min(1,Math.max(0,x));
  sat=clamp((e.clientX-r.left)/r.width);
  val=1-clamp((e.clientY-r.top)/r.height);
  fromPad();
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag(e);};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))drag(e);};
function setHex(hex){
  if(!/^#?[a-f0-9]{6}$/i.test(hex)){syncPicker();say('请输入六位十六进制色值。');return;}
  setPickedColor('#'+hex.slice(-6).toLowerCase());
  syncPicker();change();
}
el('hex').onchange=e=>setHex(e.target.value.trim());
el('hex').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
el('native').oninput=e=>setHex(e.target.value);
if(window.EyeDropper){
  el('pick').hidden=false;
  el('pick').onclick=async()=>{
    try{setHex((await new EyeDropper().open()).sRGBHex);}
    catch(e){if(e.name!=='AbortError')say('无法读取屏幕颜色，请使用系统取色器。');}
  };
}
el('zero').onclick=()=>{draft.tune={...neutral};change();};
el('undo').onclick=()=>{rebuildCards();selectPlan(selected);say('已恢复上次应用的配色');};
el('compare').onclick=()=>{comparing=!comparing;render();};
el('apply').onclick=()=>{
  try{localStorage.setItem(paletteKey,JSON.stringify(draft));rebuildCards(selected);say('已应用到地图');}
  catch{say('无法保存，请检查浏览器的存储权限。');}
};
el('copy').onclick=async()=>{
  const text=Object.values(colors).join(' ');
  try{await navigator.clipboard.writeText(text);say('已复制 '+Object.keys(colors).length+' 个色值。');}
  catch{say(text);}
};
const mode=el('mode');
for(const [id,text] of Object.entries(modes))mode.add(new Option(text,id));
for(const [id,choices] of Object.entries({
  zh:{zhuan:'三极砖隶 · 国名子集',sans:'正文黑体',song:'宋体',kai:'楷体'},
  foreign:{ysabeau:'Ysabeau',roman:'Georgia',arial:'Arial'}
})){
  for(const [key,name] of Object.entries(choices))el(id).add(new Option(name,key));
}
function syncStyle(){
  const style=draft.labels[mode.value];
  for(const id of ['zh','foreign','strategy','size','spacing']){
    el(id).value=style[id];
    if(el(id).type==='range')el(id).nextElementSibling.value=style[id]+'px';
  }
  el('visible').checked=draft.lines.visible;
  for(const button of el('presets').children){
    const preset=presets[button.dataset.preset];
    button.setAttribute('aria-pressed',String(Object.keys(preset).every(k=>style[k]===preset[k])));
  }
}
for(const [title,preset] of Object.entries(presets)){
  const b=document.createElement('button');
  b.dataset.preset=title;
  b.title=title;
  b.innerHTML='<span aria-hidden="true">地图</span>'+title;
  b.firstChild.style.fontFamily=fonts[preset.zh];
  b.firstChild.style.letterSpacing=preset.spacing/2+'px';
  b.onclick=()=>{draft.labels[mode.value]={...preset};change();};
  el('presets').append(b);
}
for(const id of ['zh','foreign','strategy','size','spacing']){
  el(id).oninput=e=>{
    draft.labels[mode.value][id]=e.target.type==='range'?+e.target.value:e.target.value;
    change();
  };
}
el('visible').oninput=e=>{
  draft.lines.visible=e.target.checked;
  change();
};
let paintKey='mint',lineKey='national';
for(const id of Object.keys(lineNames)){
  el(id).onclick=()=>{
    key=lineKey=id;
    syncPicker();render();
  };
}
mode.onchange=()=>{syncStyle();map?.previewMode(mode.value);};
el('map').addEventListener('atlas-mode',e=>{mode.value=e.detail;syncStyle();});
const pages=['paint','border','type'];
for(const page of pages)el(page).onclick=()=>{
  if(!isLine())paintKey=key;
  key=page==='border'?lineKey:paintKey;
  el('picker').hidden=page==='type';
  el('tuning').hidden=page!=='paint';
  for(const id of pages){
    el(id+'Panel').hidden=page!==id;
    el(id).setAttribute('aria-pressed',String(page===id));
  }
  syncPicker();render();
};

let plans=[],selected,editing;
try{
  const saved=JSON.parse(localStorage.getItem(plansKey));
  if(Array.isArray(saved))plans=saved.filter(p=>typeof p?.name==='string'&&p.data?.inks);
}catch{}
const builtins={
  ceramic:{name:'Ceramic',data:ceramic},
  medieval:{name:'Medieval',data:medieval},
  fir:{name:'冷杉',data:fir},
  initial:{name:'初始方案',data:initial}
};
const entries=new Map();
const mobile=matchMedia('(max-width: 960px)');
function browse(open){
  el('browse').setAttribute('aria-expanded',String(open));
  el('library').classList.toggle('open',open);
  if(mobile.matches&&open)el('library').querySelector('.card[aria-pressed=true]')?.focus();
}
el('browse').onclick=()=>browse(!el('library').classList.contains('open'));
el('closeLibrary').onclick=()=>{browse(false);el('browse').focus();};
mobile.addEventListener('change',()=>browse(false));
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!el('editor').hidden)el('cancel').click();
  else if(mobile.matches)el('closeLibrary').click();
});
document.addEventListener('pointerdown',e=>{
  if(mobile.matches&&!e.target.closest('#library,#browse'))browse(false);
});

function tile(data){
  const square=document.createElement('span');
  square.className='tile';
  square.setAttribute('aria-hidden','true');
  for(const inks of paletteRows(data)){
    const row=document.createElement('span');
    for(const ink of inks){
      const cell=document.createElement('i');
      cell.style.backgroundColor=ink;
      row.append(cell);
    }
    square.append(row);
  }
  const sea=document.createElement('span');
  sea.className='tile-sea';
  if(data.sea){
    sea.style.setProperty('--av-sea',data.sea);
    const [r,g,b]=data.sea.slice(1).match(/../g).map(v=>parseInt(v,16));
    if(.299*r+.587*g+.114*b<145)sea.style.color='#fff';
  }
  sea.innerHTML=lineIcon('ripple');
  square.append(sea);
  return square;
}
function addCard(container,id,plan){
  const button=document.createElement('button'),name=document.createElement('span');
  button.className='card';
  name.className='caption';
  name.textContent=plan.name;
  const seaLabel='海水 '+(plan.data.sea?.toUpperCase()??'默认渐变');
  button.title=plan.name+' · '+seaLabel;
  button.setAttribute('aria-description',seaLabel);
  button.append(tile(plan.data),name);
  button.onclick=()=>{selectPlan(id);if(mobile.matches)el('browse').focus();};
  el(container).append(button);
  entries.set(id,{...plan,button});
}
function matchCard(data){
  const sample=JSON.stringify(data);
  for(const [id,entry] of entries)if(JSON.stringify(entry.data)===sample)return id;
}
function rebuildCards(id){
  entries.clear();
  el('plans').replaceChildren();
  const add=el('save');
  el('custom').replaceChildren();
  for(const [key,plan] of Object.entries(builtins))addCard('plans',key,{name:plan.name,data:normalize(plan.data)});
  const site=defaults();
  let siteId=matchCard(site);
  if(!siteId){
    siteId='site';
    addCard('plans',siteId,{name:'全站默认',data:site});
  }
  const globalCard=entries.get(siteId).button;
  globalCard.title+=' · 全站默认';
  globalCard.lastElementChild.insertAdjacentHTML('afterbegin',lineIcon('globe'));
  plans.forEach((plan,index)=>addCard('custom',String(index),{name:plan.name,data:normalize(plan.data)}));
  const applied=readPalette();
  let current=matchCard(applied);
  if(!current){
    current='personal';
    addCard('custom',current,{name:'当前应用',data:applied});
  }
  el('custom').append(add);
  mark(entries.has(id)?id:current);
}
function mark(id){
  selected=id;
  for(const [key,{button}] of entries)button.setAttribute('aria-pressed',String(id===key));
  el('manage').hidden=!plans[id];
  el('editor').hidden=true;
  showName();
}
function showName(){
  const entry=entries.get(selected);
  el('activeName').textContent=comparing?'全站默认':entry.name;
  el('activeName').classList.toggle('changed',!comparing&&JSON.stringify(draft)!==JSON.stringify(entry.data));
}
function selectPlan(id){
  draft=normalize(entries.get(id).data);
  comparing=false;
  mark(id);syncPicker();render();browse(false);
  say('');
}
function edit(update){
  editing=update?selected:null;
  el('editor').hidden=false;
  el('remove').hidden=!update;
  el('title').value=update?plans[editing].name:'';
  el('title').focus();el('title').select();
}
el('save').onclick=()=>edit(false);
el('manage').onclick=()=>edit(true);
el('cancel').onclick=()=>{el('editor').hidden=true;};
function persist(next,id){
  try{localStorage.setItem(plansKey,JSON.stringify(next));}
  catch{say('方案保存失败，请检查浏览器存储空间。');return false;}
  plans=next;rebuildCards(id);return true;
}
el('editor').onsubmit=e=>{
  e.preventDefault();
  const name=el('title').value.trim();
  const unchanged=editing!==null&&plans[editing].name===name;
  if(!name||(!unchanged&&([...entries.values()].some(p=>p.name===name)||['全站默认','当前应用'].includes(name)))){
    say('请输入不重复的方案名称。');return;
  }
  const next=plans.slice(),id=editing??String(next.length);
  next[id]={name,data:normalize(draft)};
  if(persist(next,id)){
    entries.get(id).button.focus();
    say('已保存「'+name+'」');
  }
};
el('remove').onclick=()=>{
  if(confirm('删除方案「'+plans[editing].name+'」？')&&persist(plans.filter((_,i)=>String(i)!==editing)))selectPlan(selected);
};
el('follow').onclick=()=>{
  try{localStorage.removeItem(paletteKey);}catch{say('浏览器阻止了保存。');return;}
  rebuildCards();selectPlan(selected);say('已跟随全站默认');
};
async function checkAdmin(){
  const r=await fetch('/api/auth/session',{cache:'no-store'});
  if(r.ok&&loaded&&hasPermission((await r.json()).user,'content'))el('publish').hidden=false;
}
el('publish').onclick=async()=>{
  if(!confirm('将当前配色、边界和标注设为全站默认？已应用个人方案的用户将保留个人设置。'))return;
  el('publish').disabled=true;
  try{
    await publishDefault(draft);
    try{localStorage.setItem(paletteKey+'.site',String(Date.now()));}catch{}
    rebuildCards(selected);say('已发布全站默认方案');
  }catch(e){say(e.message);}
  finally{el('publish').disabled=false;}
};
rebuildCards();syncPicker();render();
if(!loaded)say('暂时无法读取全站方案，使用本地配色。');
checkAdmin().catch(()=>{});
map=await mountAtlasMap(el('map'),{palettePreview:true,onCountry(){},onRegion(){}});
map.repaint();
