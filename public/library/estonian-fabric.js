import {clothCanvas} from './estonian-model.js';

export function fabricFields(recipe){
 return `<fieldset class="weave-repeat"><legend>布料与底边</legend>
   ${recipe}
   <canvas data-swatch width="960" height="405" aria-label="左侧翻折显示单个循环，右侧显示完整布面"></canvas>
   <div class="weave-caption"><span>单个循环</span><span data-repeat-count></span></div>
   <div data-pattern></div>
   <div class="modern-acc-actions"><button data-fabric-reset>还原配方</button></div>
 </fieldset>`;
}

export function fabricEditor(form,signal,read,reset,paint){
 const host=form.querySelector('[data-pattern]'),preview=form.querySelector('[data-swatch]');
 let key='stripes',index=0;
 const names={stripes:'纵条',border:'底边',bands:'横带'};
 const colorIndex=()=>key==='bands'?2:0;
 const slider=(name,title,value,min,max,step)=>`<label>${title}<input type="range" data-fabric-field="${name}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}</output></label>`;
 function draw(canvas){
   const f=read(),ctx=preview.getContext('2d'),w=preview.width,h=preview.height;
   const seam=Math.round(w*.34);
   ctx.drawImage(canvas,seam,0,w-seam,h);
   // The turned-back flap shows the reverse of one repeat.
   ctx.save();ctx.translate(seam,0);ctx.scale(-1,1);
   ctx.drawImage(canvas,0,0,canvas.width/f.repeat,canvas.height,0,0,seam,h);
   ctx.restore();
   const fold=ctx.createLinearGradient(seam-62,0,seam+52,0);
   for(const [x,c] of [[0,'#ffffff00'],[.32,'#ffffff45'],[.52,'#ffffffe0'],[.55,'#0008'],[1,'#0000']])fold.addColorStop(x,c);
   ctx.fillStyle=fold;ctx.fillRect(seam-62,0,114,h);
   form.querySelector('[data-repeat-count]').textContent='整幅 × '+f.repeat;
 }
 function repaint(){
   const canvas=clothCanvas(read());
   draw(canvas);paint(canvas);
 }
 function render(){
   const f=read(),rows=f[key],row=rows[index];
   host.innerHTML=slider('repeat','循环次数',f.repeat,4,40,1)+(f.grid?slider('grid','格纹行数',f.grid,8,60,1):'')+
    `<div class="weave-tabs">${Object.entries(names).map(([k,title])=>`<button data-strip-tab="${k}" aria-pressed="${k===key}">${title}</button>`).join('')}<button data-strip-act="add" aria-label="添加${names[key]}">＋</button></div>
    <div class="weave-palette">${rows.map((r,i)=>`<button data-strip="${i}" aria-label="${names[key]} ${i+1}，${r[colorIndex()]}" aria-pressed="${i===index}"></button>`).join('')}</div>`+
    (row?`<div class="weave-tools"><input type="color" aria-label="选中色带的颜色" data-strip-color value="${row[colorIndex()]}">
     <button data-strip-act="left" aria-label="前移" ${index?'':'disabled'}>←</button><button data-strip-act="right" aria-label="后移" ${index<rows.length-1?'':'disabled'}>→</button>
     <button data-strip-act="delete" ${key==='stripes'&&rows.length===1?'disabled':''}>删除</button></div>`+
     slider('width',key==='stripes'?'相对宽度':'宽度 %',row[1],.2,key==='bands'?3:20,.1)+
     (key==='bands'?slider('offset','距底边 %',row[0],1,90,1):''):'<small>点 ＋ 添加'+names[key]+'</small>');
   host.querySelectorAll('[data-strip]').forEach((chip,i)=>{
     chip.style.background=rows[i][colorIndex()];
     chip.style.flexGrow=rows[i][1];
   });
 }
 function start(){key='stripes';index=0;render();repaint()}
 form.addEventListener('click',({target:t})=>{
   const rows=read()[key],action=t.dataset.stripAct;
   if(t.hasAttribute('data-fabric-reset')){reset();start();return}
   if(t.dataset.stripTab){key=t.dataset.stripTab;index=0;render();return}
   if(t.dataset.strip!==undefined){index=Number(t.dataset.strip);render();host.querySelector('[aria-pressed=true][data-strip]').focus({preventScroll:true});return}
   if(!action)return;
   if(action==='add'){
     index=rows.length?index+1:0;
     rows.splice(index,0,key==='bands'?[10,1,'#993447']:['#993447',2]);
   }else if(action==='delete'){
     if(key==='stripes'&&rows.length===1)return;
     rows.splice(index,1);index=Math.max(0,index-1);
   }else{
     const to=index+(action==='left'?-1:1);
     [rows[index],rows[to]]=[rows[to],rows[index]];index=to;
   }
   render();repaint();
 },{signal});
 form.addEventListener('input',({target:t})=>{
   const f=read(),r=f[key][index],field=t.dataset.fabricField;
   const chip=host.querySelector('[data-strip][aria-pressed=true]');
   if(t.hasAttribute('data-strip-color')){
     r[colorIndex()]=t.value;chip.style.background=t.value;
     chip.setAttribute('aria-label',names[key]+' '+(index+1)+'，'+t.value);
   }else if(field){
     if(field==='width'){r[1]=t.valueAsNumber;chip.style.flexGrow=t.value}
     else if(field==='offset')r[0]=t.valueAsNumber;
     else f[field]=t.valueAsNumber;
     t.nextElementSibling.value=t.value;
   }else return;
   repaint();
 },{signal});
 start();
 return {start,draw};
}
