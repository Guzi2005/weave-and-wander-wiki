import {atlasInks,neutral,paletteKey,readPalette,setPalette} from './atlas-colors.js';
import {mountAtlasMap} from './atlas-map-view.js';

const el=id=>document.getElementById(id);
const names={mint:'青瓷',lemon:'柠檬',lilac:'丁香',coral:'珊瑚',leaf:'嫩叶',apricot:'杏橙'};
const defaults=()=>({inks:{...atlasInks},tune:{...neutral}});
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
const buttons={};
for(const [family,name] of Object.entries(names)){
  const b=buttons[family]=document.createElement('button');
  b.setAttribute('aria-label',name);
  b.onclick=()=>{key=family;syncPicker();render();say(name+' · 原色 '+draft.inks[key]+' · 预览 '+colors[key]);};
  el('swatches').append(b);
}
function render(){
  colors=setPalette(comparing?defaults():draft);
  el('compare').setAttribute('aria-pressed',String(comparing));
  el('compare').textContent=comparing?'返回调色':'对比原色';
  el('apply').disabled=comparing;
  for(const [id,b] of Object.entries(buttons)){
    b.style.backgroundColor=colors[id];
    b.title=names[id]+' '+colors[id];
    b.setAttribute('aria-pressed',String(id===key));
  }
  for(const [id,slider] of Object.entries(sliders)){
    slider.value=draft.tune[id];
    slider.nextElementSibling.value=slider.value+(id==='hue'?'°':'%');
  }
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;map?.repaint();});
}
function change(){
  comparing=false;render();
  say('预览中 · 整体调整后为 '+colors[key].toUpperCase()+'，尚未应用。');
}
function showPicker(s,v){
  el('name').textContent=names[key];
  el('native').value=draft.inks[key];
  el('hex').value=draft.inks[key].toUpperCase();
  el('hue').value=h;
  const pad=el('pad');
  pad.style.setProperty('--h','hsl('+h+' 100% 50%)');
  pad.firstElementChild.style.left=s*100+'%';
  pad.firstElementChild.style.top=(1-v)*100+'%';
}
let sat,val;
function syncPicker(){
  const [r,g,b]=draft.inks[key].slice(1).match(/../g).map(x=>parseInt(x,16)/255);
  val=Math.max(r,g,b);
  const d=val-Math.min(r,g,b);
  sat=val?d/val:0;
  if(d)h=((val===r?(g-b)/d:val===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;
  showPicker(sat,val);
}
function fromPad(){
  draft.inks[key]='#'+[5,3,1].map(n=>{
    const k=(n+h/60)%6;
    return Math.round(255*val*(1-sat*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
  }).join('');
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
  draft.inks[key]='#'+hex.slice(-6).toLowerCase();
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
el('reset').onclick=()=>{draft=defaults();syncPicker();change();};
el('undo').onclick=()=>{draft=readPalette();comparing=false;syncPicker();render();say('已恢复上次应用的配色。');};
el('compare').onclick=()=>{comparing=!comparing;render();say(comparing?'地图正在显示本站默认配色。':'已返回调色预览。');};
el('apply').onclick=()=>{
  try{localStorage.setItem(paletteKey,JSON.stringify(draft));say('已应用到本浏览器的地图。');}
  catch{say('无法保存，请检查浏览器的存储权限。');}
};
el('copy').onclick=async()=>{
  const text=Object.values(colors).join(' ');
  try{await navigator.clipboard.writeText(text);say('已复制六个色值。');}
  catch{say(text);}
};
syncPicker();render();
map=await mountAtlasMap(el('map'),{palettePreview:true,onCountry(){},onRegion(){}});
map.repaint();
