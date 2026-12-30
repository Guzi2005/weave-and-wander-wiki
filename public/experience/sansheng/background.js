import {swatches} from './graph.js';
import {parameters,warpFields} from './japanese.js';
import {chain,motifStudies,studyRecipe} from './recipe.js';
import {layout,tileCanvas} from './render.js';

export const backgroundDefaults=()=>({width:1920,height:1080,transparent:false,opacity:100,repeat:false});

// Start new backgrounds from the web palette without changing saved studies.
export function newBackground(key){
  const recipe=studyRecipe(key);
  const {color}=chain(recipe);
  const card=color.presets?.find(p=>p.source==='bg'+key+'-0');
  if(card)color.palette=[...card.palette];
  return recipe;
}

// Spread the inks around a common hue, alternating their lightness for contrast.
export function randomPalette(count){
  const start=Math.random(),dark=Math.random()<.4;
  return Array.from({length:count},(_,i)=>{
    const hue=(start+i*.382)%1,bright=dark?i%2===1:i%2===0;
    const light=i?(bright ? .77 : .32)+(Math.random()-.5)*.14:(dark ? .14 : .94);
    const chroma=Math.min(light,1-light)*(.38+Math.random()*.46);
    return '#'+[0,8,4].map(n=>{
      const k=(n+hue*12)%12;
      return Math.round(255*(light-chroma*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');
    }).join('');
  });
}
export function backgroundTile(spec,scale,options){
  if(!options||!options.transparent&&options.opacity===100)return tileCanvas(spec,scale);
  const art=tileCanvas(spec,scale,'art');
  if(options.transparent&&options.opacity===100)return art;
  const c=options.transparent?document.createElement('canvas'):tileCanvas(spec,scale,'ground');
  if(options.transparent){c.width=art.width;c.height=art.height}
  const ctx=c.getContext('2d');
  ctx.globalAlpha=options.opacity/100;
  ctx.drawImage(art,0,0);
  return c;
}
export function backgroundImage(recipe,options,previewLimit=Infinity){
  const spec=layout(recipe),{width,height,repeat}=options;
  if(!repeat&&![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=4096))throw Error('宽和高需为 1 到 4096 之间的整数');
  const unit=backgroundTile(spec,2,options);
  const c=document.createElement('canvas');
  const w=repeat?Math.round(spec.width):width,h=repeat?Math.round(spec.height):height;
  const scale=Math.min(1,previewLimit/Math.max(w,h));
  c.width=Math.max(1,Math.round(w*scale));
  c.height=Math.max(1,Math.round(h*scale));
  const ctx=c.getContext('2d');
  if(repeat)ctx.drawImage(unit,0,0,c.width,c.height);
  else{
    const pattern=ctx.createPattern(unit,'repeat');
    pattern.setTransform(new DOMMatrix().scale(spec.width*c.width/(unit.width*w),spec.height*c.height/(unit.height*h)));
    ctx.fillStyle=pattern;ctx.fillRect(0,0,c.width,c.height);
  }
  return c;
}

export function backgroundPanel(recipe,range,esc){
  const {tile,color,out,fabric}=chain(recipe);
  const colors=color.palette;
  const presets=(color.presets||[]).map((card,i)=>
    '<button data-scheme="'+i+'" aria-pressed="'+(colors.join()===card.palette.join())+'" title="'+esc(card.name)+'" aria-label="'+esc(card.name)+'">'+
    swatches(card.palette).replace('<svg ','<svg preserveAspectRatio="none" ')+'</button>').join('');
  const fields=colors.map((c,i)=>{
    const label=i===0?'底色':recipe.study==='1076'&&i===2?'填花':'纹色 '+i;
    return '<label><input type="color" aria-label="'+label+'" data-tune="'+out.id+':color" data-inkslot="'+i+'" value="'+c+'">'+
      '<span>'+label+'</span><input type="text" aria-label="'+label+' HEX" data-hex="'+i+'" value="'+c+'" maxlength="7" spellcheck="false"></label>';
  }).join('');
  const shape=recipe.nodes.find(n=>n.op==='motif'),ring=recipe.nodes.find(n=>n.op==='radial');
  const params=shape?parameters(shape.kind):[];
  const knobs=(node,entries)=>entries.map(([k,t,a,b,step])=>range(node,k,t,a,b,step)).join('');
  let controls=knobs(shape,params.map(([k,t,a,b])=>[k,t,a,b]));
  if(shape?.kind==='arrow')controls+=knobs(shape,[['shaft','箭杆宽度',0,80,.01],['spread','羽片宽度',10,100],['shift','错列位置',0,100]]);
  if(shape?.kind==='interlace')controls+=knobs(shape,[['lines','每股线数',1,9],['bandWidth','带宽',6,45],['coverage','线条粗细',8,100]]);
  if(shape?.kind==='disc'&&ring)controls+=knobs(ring,[['copies','花瓣数',2,12],['size','花瓣大小',5,70],['distance','花心间距',0,70]])+range(shape,'rim','瓣缘宽度',0,35);
  if(shape?.kind==='arrow')controls+=knobs({...fabric,id:out.id+':fabric'},warpFields.map(([k,t,a,b])=>[k,t,a,b]).filter(([k])=>fabric[k]!==undefined));
  return '<div class="ss-quick">'+
    '<div class="ss-q-line"><select aria-label="选择纹样" data-design>'+Object.entries(motifStudies).map(([key,t])=>'<option value="'+key+'" '+(recipe.study===key?'selected':'')+'>'+t+'</option>').join('')+'</select><button data-fresh>还原</button></div>'+
    '<h3>配色<button data-random>随机配色</button></h3><div class="ss-schemes">'+presets+'</div><div class="ss-q-colors">'+fields+'</div>'+
    (shape?.kind==='asanoha'&&colors.length===2?'<button data-flower-ink>＋ 单独配填花色</button>':'')+
    '<h3>纹样</h3>'+range(tile,'period','单元大小',48,512)+controls+
    '<div class="ss-q-line"><button data-tab="motif">编辑原型</button><button data-tab="color">更多配色与材质</button></div></div>';
}

export function downloadPanel(){
  const defaults=backgroundDefaults();
  const size=(k,t)=>'<input required aria-label="'+t+'" data-output="'+k+'" type="number" min="1" max="4096" value="'+defaults[k]+'">';
  return `<section class="ss-image-export" aria-label="背景下载" hidden>
    <div class="ss-q-line"><strong>背景下载</strong><output></output></div>
    <div class="ss-output-preview" aria-label="下载预览"></div>
    <div class="ss-q-line"><label><input type="checkbox" data-output="transparent">透明底</label>
    <label><input type="checkbox" data-output="repeat">只导出无缝单元</label></div>
    <div class="ss-range"><span>纹样浓度</span>${['range','number'].map(t=>'<input required type="'+t+'" aria-label="纹样浓度" data-output="opacity" min="0" max="100" value="'+defaults.opacity+'">').join('')}</div>
    <div class="ss-q-line ss-q-size">${size('width','图片宽度')} × ${size('height','图片高度')} px <button data-rotate title="交换宽高" aria-label="交换宽高">⇄</button></div>
    <div class="ss-q-line ss-q-save"><button data-image="png">下载 PNG</button><button data-image="jpg">下载 JPG</button></div>
  </section>`;
}

// Export choices live only in this popover, outside the drawing and its history.
export function mountDownloads(panel,read,flash,signal){
  const field=key=>panel.querySelector('[data-output="'+key+'"]');
  const width=field('width'),height=field('height'),repeat=field('repeat'),transparent=field('transparent');
  const opacity=panel.querySelector('[data-output=opacity][type=number]');
  const preview=panel.querySelector('.ss-output-preview'),caption=panel.querySelector('output');
  const jpg=panel.querySelector('[data-image=jpg]');
  const options=()=>({width:width.valueAsNumber,height:height.valueAsNumber,
    repeat:repeat.checked,transparent:transparent.checked,opacity:opacity.valueAsNumber});
  let frame=0;
  function refresh(){
    const opt=options();
    panel.querySelector('.ss-q-size').hidden=opt.repeat;
    jpg.disabled=opt.transparent;
    jpg.title=opt.transparent?'透明背景请下载 PNG':'';
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(signal.aborted||panel.hidden||panel.closest('[hidden]'))return;
      const opt=options(),{payload}=read();
      if(!opacity.validity.valid||!opt.repeat&&(!width.validity.valid||!height.validity.valid)){
        caption.textContent='请检查数值';preview.replaceChildren();return;
      }
      const spec=opt.repeat?layout(payload):opt;
      caption.textContent=Math.round(spec.width)+' × '+Math.round(spec.height)+' px';
      preview.replaceChildren(backgroundImage(payload,opt,600));
    });
  }
  panel.addEventListener('input',({target})=>{
    if(target.dataset.output==='opacity'&&target.validity.valid){
      for(const el of panel.querySelectorAll('[data-output=opacity]'))if(el!==target)el.value=target.value;
    }
    refresh();
  },{signal});
  panel.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-rotate')){
      [width.value,height.value]=[height.value,width.value];refresh();return;
    }
    const type=button.dataset.image;
    if(!type||!opacity.reportValidity()||(!repeat.checked&&(!width.reportValidity()||!height.reportValidity())))return;
    const {payload,name}=read();
    try{
      const image=backgroundImage(payload,options()),filename=name+'-'+image.width+'x'+image.height+'.'+type;
      image.toBlob(blob=>{
        if(!blob)return flash('无法生成图像',true);
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      },type==='jpg'?'image/jpeg':'image/png',.95);
    }catch(error){flash(error.message,true)}
  },{signal});
  return visible=>{
    panel.hidden=!visible;
    if(visible)refresh();
    else preview.replaceChildren();
  };
}
