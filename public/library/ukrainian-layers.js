import {Color} from '../vendor/three/build/three.module.js';

export const hasLinen=item=>['ukrainian_ensemble','ukrainian_undershirt_001','ukrainian_overskirt_001'].includes(item.asset?.model);

function axis(key,label,min,max,value){
 const attrs=`name="${key}" min="${min}" max="${max}" step="1" value="${value}"`;
 return `<label><span>${label}</span><input type="range" ${attrs}><input aria-label="${label}百分比" type="number" ${attrs}>%</label>`;
}
export function layerControls(){
 const thumb=(key,title)=>`<button type="button" data-linen="${key}" aria-label="${title}" title="${title}" aria-expanded="false"><img src="/assets/ukrainian-${key}.webp" alt=""></button>`;
 return `<nav class="ua-parts" aria-label="穿搭层次">
   ${thumb('pair','长衬衫与丝带')}
   <div hidden class="ua-subparts">${thumb('shirt','长衬衫')}${thumb('ribbon','红丝带')}</div>
   <fieldset hidden data-part="shirt"><legend>长衬衫</legend>
     <label>衣料颜色<input name="linenColor" type="color" value="#fffaf6"></label>
     ${axis('sleeve','袖身蓬量',90,120,100)}${axis('stiffness','挺度',0,100,45)}
   </fieldset>
   <fieldset hidden data-part="ribbon"><legend>丝带</legend>
     <label>佩戴丝带<input name="tie" type="checkbox" checked></label>
     <label>丝带颜色<input name="tapeColor" type="color" value="#812641"></label>
     ${axis('length','垂带长度',60,145,100)}${axis('width','带宽',60,145,100)}${axis('softness','柔软度',0,100,70)}
   </fieldset></nav>`;
}
export function mountLinen(root,model,invalidate){
 const rail=root.querySelector('.ua-parts');
 if(!rail)return;
 const sub=rail.querySelector('.ua-subparts'),bow=model.getObjectByName('UkrNeckBow'),shirt=model.getObjectByName('UkrShirt');
 const tint=(mesh,source)=>{
   const attr=mesh.geometry.attributes.color,data=attr.array.slice(),ref=new Color(source);
   return value=>{
     const dye=new Color(value);
     for(let i=0;i<attr.count;i++){
       const factor=data[3*i]/ref.r;
       attr.setXYZ(i,dye.r*factor,dye.g*factor,dye.b*factor);
     }
     attr.needsUpdate=true;
   };
 };
 const fabric=[shirt,model.getObjectByName('UkrCuffs')].map(m=>tint(m,'#fffaf6')),tape=tint(bow,'#812641');
 rail.onclick=e=>{
   const button=e.target.closest('[data-linen]');
   if(!button)return;
   const selected=button.dataset.linen,open=button.getAttribute('aria-expanded')==='false';
   if(selected==='pair')sub.hidden=!open;
   for(const b of rail.querySelectorAll('button'))b.setAttribute('aria-expanded',b.dataset.linen==='pair'?!sub.hidden:b===button&&open);
   for(const f of rail.querySelectorAll('fieldset'))f.hidden=f.dataset.part!==selected||!open;
 };
 rail.oninput=({target:e})=>{
   if(!e.validity.valid||!e.value)return;
   const name=e.name;
   if(name==='tie')bow.visible=e.checked;
   else if(name==='linenColor')fabric.forEach(fn=>fn(e.value));
   else if(name==='tapeColor'){
     tape(e.value);
     sub.querySelector('[data-linen=ribbon]').title=sub.querySelector('[data-linen=ribbon]').ariaLabel=e.value==='#812641'?'红丝带':'丝带';
   }else{
     const dest=['sleeve','stiffness'].includes(name)?shirt:bow;
     (dest.userData[dest===shirt?'linen':'tape']??={})[name]=e.valueAsNumber/100;
     for(const field of rail.querySelectorAll('[name="'+name+'"]'))if(field!==e)field.value=e.value;
   }
   invalidate();
 };
 rail.onchange=({target:e})=>{if(e.type==='number')e.value=rail.querySelector('input[type=range][name="'+e.name+'"]').value};
}
