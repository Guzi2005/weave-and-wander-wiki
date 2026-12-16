import {fabricPicker,fillCloth} from '../sansheng/fill.js';
import names from './stamps.json' with {type:'json'};

export function mountWoodblock(root,frame,shelf){
  let rows=[];
  try{rows=shelf.list()}catch{/* Allow stamping with storage disabled. */}
  const base='/experience/woodblock/';
  frame(`<section class="woodblock-work"><aside aria-label="木模戳"><h2>印面</h2><div class="woodblock-stamps">${names.map((name,i)=>`<button type="button" data-stamp="${i}" aria-label="${name}" title="${name}" aria-pressed="${i===0}"><img src="${base+i}.png" alt=""></button>`).join('')}</div>
  <label>印色 <input type="color" value="#334364"></label><label>印面大小 <input type="range" min="28" max="220" value="95"></label>
  <label>转角 <select>${[0,45,90,135,180,225,270,315].map(n=>`<option value="${n}">${n}°</option>`).join('')}</select></label>
  <button type="button" data-undo disabled>撤销上一印</button> <button type="button" data-export-print>导出布样</button>
  <h2>布面填充</h2>${fabricPicker(rows,'woodblock',null)}
  <label data-repeat-row hidden>横向重复 <input type="number" min="1" max="48" value="5"></label></aside>
  <div class="woodblock-table"><canvas width="1200" height="800" tabindex="0" aria-label="布面，点击盖印；键盘方向键移动，空格盖印"></canvas><p>选择印面，点击布面盖印。</p></div></section>`);
  const area=root.querySelector('.woodblock-work'),canvas=area.querySelector('canvas'),ctx=canvas.getContext('2d');
  const buttons=[...area.querySelectorAll('[data-stamp]')],undo=area.querySelector('[data-undo]');
  const layers=[],cursor={x:600,y:400};let selected=0;
  let cloth=null;
  const count=area.querySelector('[data-repeat-row] input');
  for(const choice of area.querySelectorAll('[data-print]'))choice.onclick=()=>{
    cloth=rows.find(row=>row.id===choice.dataset.print)?.payload;
    for(const b of area.querySelectorAll('[data-print]'))b.setAttribute('aria-pressed',String(b===choice));
    count.parentElement.hidden=!cloth;
    draw();
  };
  count.oninput=()=>{if(count.value&&count.checkValidity())draw()};
  count.onchange=()=>{if(!count.value||!count.checkValidity()){count.value=5;draw()}};
  function draw(){
    ctx.fillStyle='#eee6d6';ctx.fillRect(0,0,1200,800);
    ctx.fillStyle='#90785318';
    for(let i=0;i<1200;i+=4)ctx.fillRect(i,0,1,800);
    for(let i=0;i<800;i+=3)ctx.fillRect(0,i,1200,1);
    if(cloth)fillCloth(ctx,cloth,count.value&&count.checkValidity()?+count.value:5,1200,800,false);
    for(const layer of layers){
      ctx.save();ctx.translate(layer.x,layer.y);ctx.rotate(layer.angle);ctx.scale(-1,1);
      const h=layer.size*layer.mask.height/layer.mask.width;
      ctx.drawImage(layer.mask,-layer.size/2,-h/2,layer.size,h);ctx.restore();
    }
    undo.disabled=!layers.length;
  }
  function print(x,y){
    const img=buttons[selected].querySelector('img');if(!img.complete||!img.naturalWidth)return;
    const mask=document.createElement('canvas');mask.width=img.naturalWidth;mask.height=img.naturalHeight;
    const ink=mask.getContext('2d');ink.drawImage(img,0,0);ink.globalCompositeOperation='source-in';ink.fillStyle=area.querySelector('[type=color]').value;ink.fillRect(0,0,mask.width,mask.height);
    layers.push({mask,x,y,size:Number(area.querySelector('[type=range]').value),angle:Number(area.querySelector('select').value)*Math.PI/180});draw();
  }
  buttons.forEach((button,i)=>button.onclick=()=>{buttons[selected].setAttribute('aria-pressed','false');selected=i;button.setAttribute('aria-pressed','true')});
  canvas.onclick=e=>{const r=canvas.getBoundingClientRect();cursor.x=(e.clientX-r.left)*canvas.width/r.width;cursor.y=(e.clientY-r.top)*canvas.height/r.height;print(cursor.x,cursor.y)};
  canvas.onkeydown=e=>{const delta={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[e.key];if(delta){e.preventDefault();cursor.x=Math.max(0,Math.min(1200,cursor.x+delta[0]));cursor.y=Math.max(0,Math.min(800,cursor.y+delta[1]));}else if(e.key===' '||e.key==='Enter'){e.preventDefault();print(cursor.x,cursor.y)}};
  undo.onclick=()=>{layers.pop();draw()};
  area.querySelector('[data-export-print]').onclick=()=>{const a=document.createElement('a');a.download='木模印花布样.png';a.href=canvas.toDataURL();a.click()};
  draw();
}
