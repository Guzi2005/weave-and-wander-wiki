import {neutral,paletteKey,readPalette,setPalette} from './atlas-colors.js';
import {defaults,normalize,initial,ceramic,plansKey,modes,presets,loadDefault,publishDefault} from './atlas-style.js';
import {hasPermission} from './account-permissions.js';
import {mountAtlasMap} from './atlas-map-view.js';

const el=id=>document.getElementById(id);
let loaded=true;
try{await loadDefault();}catch{loaded=false;}
let draft=readPalette(),key='mint',h=0,comparing=false,map,frame,colors;
const say=text=>el('status').textContent=text;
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
  say('正在编辑海水颜色，分区色卡和整体调整不受影响。');
};
el('seaReset').onclick=()=>{
  draft.sea=null;key='sea';syncPicker();render();say('已恢复海水渐变，尚未应用。');
};
function syncSwatches(){
  const keys=Object.keys(colors);
  el('addInk').disabled=comparing;
  el('dropInk').disabled=comparing||key==='sea'||keys.length<=6;
  if(swatches.children.length!==keys.length){
    swatches.replaceChildren(...keys.map((family,i)=>{
      const b=document.createElement('button');
      b.setAttribute('aria-label','色卡 '+(i+1));
      b.onclick=()=>{
        key=family;syncPicker();render();
        say('原色 '+draft.inks[key]+' · 预览 '+colors[key]);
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
  el('compare').textContent=comparing?'返回调色':'对比原色';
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
  if(isLine())return say(lineNames[key]+' · '+pickedColor().toUpperCase()+'，尚未应用。');
  if(key==='sea')return say('海水 · '+(draft.sea?.toUpperCase()??'默认渐变')+'，尚未应用。');
  say('预览中 · 整体调整后为 '+colors[key].toUpperCase()+'，尚未应用。');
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
el('reset').onclick=()=>selectPlan('site');
el('undo').onclick=()=>{draft=readPalette();comparing=false;syncPicker();render();say('已恢复上次应用的配色。');};
el('compare').onclick=()=>{comparing=!comparing;render();say(comparing?'地图正在显示本站默认配色。':'已返回调色预览。');};
el('apply').onclick=()=>{
  try{localStorage.setItem(paletteKey,JSON.stringify(draft));say('已应用到本浏览器的地图。');}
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
}
for(const [title,preset] of Object.entries(presets)){
  const b=document.createElement('button');
  b.textContent=title;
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
  say(draft.lines.visible?'已开启边界预览。':'已关闭边界预览，保留所选线色。');
};
let paintKey='mint',lineKey='national';
for(const id of Object.keys(lineNames)){
  el(id).onclick=()=>{
    key=lineKey=id;
    syncPicker();render();
    say('正在编辑'+lineNames[id]+'，调整颜色后自动显示边界。');
  };
}
mode.onchange=()=>{syncStyle();map?.previewMode(mode.value);};
el('map').addEventListener('atlas-mode',e=>{mode.value=e.detail;syncStyle();});
for(const page of ['paint','type'])el(page).onclick=()=>{
  if(!isLine())paintKey=key;
  key=page==='paint'?paintKey:lineKey;
  el(page==='paint'?'seaReset':'national').parentElement.after(el('picker'));
  syncPicker();render();
  for(const id of ['paint','type']){
    el(id+'Panel').hidden=page!==id;
    el(id).setAttribute('aria-pressed',String(page===id));
  }
};

const list=el('plans');
let plans=[];
try{
  const saved=JSON.parse(localStorage.getItem(plansKey));
  if(Array.isArray(saved))plans=saved.filter(p=>typeof p?.name==='string'&&p.data?.inks);
}catch{}
function options(selected='personal'){
  list.replaceChildren(new Option('当前应用','personal'),new Option('全站默认','site'),new Option('Ceramic','ceramic'),new Option('初始方案','initial'));
  for(const [index,plan] of plans.entries())list.add(new Option(plan.name==='Ceramic'?'Ceramic（个人）':plan.name,String(index)));
  list.value=selected;
  el('manage').hidden=!plans[selected]?.data;
  el('editor').hidden=true;
}
function selectPlan(id){
  draft=id==='personal'?readPalette():id==='site'?defaults():normalize(id==='ceramic'?ceramic:id==='initial'?initial:plans[id].data);
  comparing=false;
  options(id);syncPicker();render();
  say('正在预览「'+list.selectedOptions[0].text+'」，点击应用后生效。');
}
list.onchange=()=>selectPlan(list.value);
let editing;
function edit(update){
  editing=update?list.value:null;
  el('editor').hidden=false;
  el('remove').hidden=!update;
  el('title').value=update?plans[editing].name:'';
  el('store').textContent=update?'更新':'保存';
  el('title').focus();
}
el('save').onclick=()=>edit(false);
el('manage').onclick=()=>edit(true);
el('cancel').onclick=()=>{el('editor').hidden=true;};
function persist(next,id){
  try{localStorage.setItem(plansKey,JSON.stringify(next));}
  catch{say('方案保存失败，请检查浏览器存储空间。');return false;}
  plans=next;options(id);return true;
}
el('editor').onsubmit=e=>{
  e.preventDefault();
  const name=el('title').value.trim();
  const unchanged=editing!==null&&plans[editing].name===name;
  if(!name||(!unchanged&&Array.from(list.options).some(o=>o.text===name))){
    say('请输入不重复的方案名称。');return;
  }
  const next=plans.slice(),id=editing??String(next.length);
  next[id]={name,data:normalize(draft)};
  if(persist(next,id))say('已保存「'+name+'」，可在列表中切换。');
};
el('remove').onclick=()=>{
  if(confirm('删除方案「'+plans[editing].name+'」？')&&persist(plans.filter((_,i)=>String(i)!==editing),'personal'))selectPlan('personal');
};
el('follow').onclick=()=>{
  try{localStorage.removeItem(paletteKey);}catch{say('浏览器阻止了保存。');return;}
  selectPlan('site');say('已跟随本站默认，个人收藏方案仍保留。');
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
    say('已发布全站默认方案。');
  }catch(e){say(e.message);}
  finally{el('publish').disabled=false;}
};
options();syncPicker();render();
if(!loaded)say('暂时无法读取全站方案，使用本地配色。');
checkAdmin().catch(()=>{});
map=await mountAtlasMap(el('map'),{palettePreview:true,onCountry(){},onRegion(){}});
map.repaint();
