import {fitScene} from './institution-bounds.js';
import {lineIcon} from './line-icons.js';
import {openImageReader} from './image-reader.js';

const fields=['x','y','scale'];
const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export const limits=[[-2400,2400],[-1800,1800],[10,400]];
export const compositionKey=id=>'institution:'+id+':composition';
export const svgNode=(tag,attrs={})=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
  return node;
};

function validMask(mask){
  return Array.isArray(mask)&&mask.length>=3&&mask.length<=600&&mask.every(p=>
    Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=100));
}
export function compositionValues(row,entry={}){
  const state={logoColor:null,processed:[null,null],layers:[[0,0,100],[0,0,100]],masks:[null,structuredClone(entry.coverMask||null)],ratios:[null,entry.coverAspect||null],front:false};
  let changes;
  try{changes=JSON.parse(row?.changes||'[]')}catch{return state}
  if(!Array.isArray(changes))return state;
  for(const item of changes){
    if(!Array.isArray(item))continue;
    const [index,key,text]=item;
    if(!Number.isInteger(index)||index<0)continue;
    if(index<6){
      const axis=index%3,n=Number(text);
      if(key===fields[axis]&&Number.isFinite(n)&&n>=limits[axis][0]&&n<=limits[axis][1])state.layers[Math.floor(index/3)][axis]=n;
    }else if(index<=7&&key==='outline'){
      try{
        const [source,mask,ratio,explicit,edited,color]=JSON.parse(text);
        // Old layouts stored null while the building silhouette was applied in CSS.
        if(index===7&&entry.legacyCssMask&&!explicit&&mask===null)continue;
        if(source===[entry.backdropLogo||entry.logo,entry.cover][index-6]&&(mask===null||validMask(mask))){
          if(index===6&&validColor(color))state.logoColor=color.toLowerCase();
          if(typeof edited==='string' && /^\/media\/[\w-]+\.(?:png|webp)$/.test(edited))state.processed[index-6]=edited;
          state.masks[index-6]=mask;if(Number.isFinite(ratio)&&ratio>0)state.ratios[index-6]=ratio;}
      }catch{/* Ignore malformed outlines without dropping valid transforms. */}
    }else if(index===8&&key==='front')state.front=text==='1';
  }
  return state;
}
export function compositionChanges(state,entry){
  const changes=state.layers.flat().map((n,i)=>[i,fields[i%3],String(n)]);
  state.masks.forEach((mask,i)=>{
    if(mask!==null&&!validMask(mask))throw new Error('轮廓需要 3 至 600 个有效节点');
    const outline=[i?entry.cover:entry.backdropLogo||entry.logo,mask,state.ratios[i],true,state.processed[i]];
    if(!i&&state.logoColor!=null){
      if(!validColor(state.logoColor))throw new Error('标志剪影颜色无效');
      outline.push(state.logoColor.toLowerCase());
    }
    changes.push([6+i,'outline',JSON.stringify(outline)]);
  });
  return [...changes,[8,'front',state.front?'1':'0']];
}
export function maskStyle(points){
  return validMask(points)?'polygon('+points.map(([x,y])=>x+'% '+y+'%').join(',')+')':'';
}
// Editor order runs from foreground to background. In SVG the foreground is painted last.
export const layerOrder=state=>state.front?[0,1]:[1,0];

// Keep the source alpha (including soft edges and interior holes) and the
// polygon clip separate. Each preview owns its filter, even during edits.
let serial=0;
export function paintLogo(image,color){
  if(!validColor(color))color=null;
  if((image.dataset.silhouette||null)===color)return;
  if(!color){
    image.style.filter='';
    delete image.dataset.silhouette;
    image.removeAttribute('data-light-logo');
    return;
  }
  const parent=image.ownerSVGElement||image.parentElement;
  let filter=parent.querySelector('filter[data-logo-ink]');
  if(!filter){
    const defs=svgNode('defs');
    filter=svgNode('filter',{id:'institution-ink-'+(++serial),'data-logo-ink':'','color-interpolation-filters':'sRGB'});
    filter.append(svgNode('feFlood'),svgNode('feComposite',{in2:'SourceAlpha',operator:'in'}));
    defs.append(filter);
    if(image.ownerSVGElement)parent.prepend(defs);
    else{
      const holder=svgNode('svg',{width:0,height:0,'aria-hidden':'true',style:'position:absolute;width:0;height:0'});
      holder.append(defs);parent.append(holder);
    }
  }
  filter.firstElementChild.setAttribute('flood-color',color);
  image.dataset.silhouette=color;
  const [r,g,b]=color.slice(1).match(/../g).map(s=>parseInt(s,16));
  const light=.2126*r+.7152*g+.0722*b>185;
  image.toggleAttribute('data-light-logo',light);
  image.style.filter='url(#'+filter.id+')'+(light&&image.ownerSVGElement?' drop-shadow(0 1px 2px #21201f80)':'');
}
export function applyComposition(svg,state,autoFit=true){
  const layers=[...svg.querySelectorAll('image')].sort((a,b)=>Number(a.dataset.layer)-Number(b.dataset.layer));
  layers.forEach((image,i)=>{
    if(i===0)paintLogo(image,state.logoColor);
    const [x,y,scale]=state.layers[i],left=image.x.baseVal.value,top=image.y.baseVal.value;
    image.setAttribute('transform',`translate(${x+left} ${y+top}) scale(${scale/100}) translate(${-left} ${-top})`);
    image.dataset.crop=JSON.stringify([state.masks[i],state.layers[i]]);
    const clip=maskStyle(state.masks[i]);image.style.clipPath=clip?clip+' fill-box':'';
  });
  const [top]=layerOrder(state);
  svg.append(layers[top]);
  if(autoFit)fitScene(svg,layers);
}

// Match the SVG image box to its intrinsic aspect before applying percentage masks.
export function institutionScene(entry,row,attrs={},state=compositionValues(row,entry)){
  const width=(entry.facadeWidth??1540)+140;
  const scene=svgNode('svg',{viewBox:'0 0 '+width+' 1100',preserveAspectRatio:'xMidYMax meet',class:'institution-composite '+(attrs.class||'')});
  if(attrs.alt){scene.setAttribute('role','img');scene.setAttribute('aria-label',attrs.alt)}
  else scene.setAttribute('aria-hidden','true');
  if(entry.coverIncludesLogo){
    const photo=svgNode('image',{href:entry.cover,x:0,y:0,width,height:1100});
    photo.dataset.crop=JSON.stringify([null,[0,0,100]]);
    scene.append(photo);
    fitScene(scene,[photo]);
    return scene;
  }
  function layer(i,href,[x,y,w,h]){
    const ratio=state.ratios[i];
    if(state.masks[i]&&ratio){
      const iw=Math.min(w,h*ratio),ih=iw/ratio;
      x+=(w-iw)/2;y+=(h-ih)/2;w=iw;h=ih;
    }
    const image=svgNode('image',{href:state.processed[i]||href,x,y,width:w,height:h,'data-layer':i});
    if(!i)image.classList.add('institution-backdrop-logo');
    // Keep the editable source local. An external photograph can illustrate an
    // unedited scene, with the local artwork as a fallback if the host fails.
    if(i&&entry.linkedInterior&&!state.processed[1]&&!state.masks[1]&&attrs.autoFit!==false){
      image.addEventListener('error',()=>image.setAttribute('href',href),{once:true});
      image.setAttribute('href',entry.wallCover);
    }
    scene.append(image);
  }
  layer(0,entry.backdropLogo||entry.logo,entry.logoBox??[16,15,1270,207]);
  layer(1,entry.cover,entry.coverBox??(entry.backdropLogo?[140,79,width-140,1021]:[0,258,width,842]));
  applyComposition(scene,state,attrs.autoFit);
  return scene;
}

export function compositionViewer(el,image,entry,row,canEdit,api,composite=image,onSaved){
  const holder=el('div',{class:'institution-picture'+(entry.id==='cnarts-library'?' compact':'')});
  const zoom=el('button',{type:'button',class:'institution-zoom','aria-label':'放大查看'+entry.title},[image]);
  holder.append(zoom);
  // Only saved layouts replace the standalone photo. Use a fresh scene for
  // zoom so SVG filters belong to the reader, not to a duplicate DOM id.
  const scene=()=>institutionScene(entry,row,{class:'research-detail-cover',alt:entry.title});
  zoom.onclick=()=>{
    const shown=zoom.firstElementChild;
    const thumb=shown===image?image:scene();
    if(thumb!==image)thumb.setAttribute('viewBox',shown.getAttribute('viewBox'));
    openImageReader({thumbs:[thumb],trigger:zoom});
  };
  const render=()=>{
    const state=compositionValues(row,entry);
    const arranged=state.front||state.layers.some(([x,y,k])=>x||y||k!==100);
    if(arranged&&composite.localName==='svg'&&!entry.coverIncludesLogo){
      zoom.replaceChildren(scene());
      return;
    }
    if(zoom.firstElementChild!==image)zoom.replaceChildren(image);
    const linked=entry.linkedInterior&&!state.processed[1]&&!state.masks[1];
    image.onerror=linked?()=>{
      image.onerror=null;
      image.alt=entry.title+' · '+entry.buildingName;
      image.src=entry.cover;
    }:null;
    if(entry.linkedInterior)image.alt=entry.title+' · '+(linked?entry.linkedInterior:entry.buildingName);
    image.src=state.processed[1]||(linked?entry.wallCover:entry.cover);
    image.style.clipPath=maskStyle(state.masks[1]);
  };
  const updateMark=()=>{
    const state=compositionValues(row,entry);
    const mark=holder.closest('.research-detail')?.querySelector('.research-institution-logo');
    if(mark){
      mark.src=state.processed[0]||entry.backdropLogo||entry.logo;
      mark.style.clipPath=maskStyle(state.masks[0]);
      paintLogo(mark,state.logoColor);
    }
  };
  render();
  if(canEdit&&!entry.coverIncludesLogo&&composite.localName==='svg'){
    const edit=el('button',{type:'button',class:'institution-edit research-action',title:'抠图与排版','aria-label':'抠图与排版'});
    edit.innerHTML=lineIcon('scissors');
    const loadEditor=()=>import('./institution-editor.js');
    // Start the lazy import when the edit affordance comes into view.
    const warm=()=>loadEditor().catch(()=>{ /* The click handles retries. */ });
    edit.addEventListener('pointerenter',warm,{once:true});
    edit.addEventListener('focus',warm,{once:true});
    const feedback=el('span',{class:'institution-edit-status',role:'status'});
    let hideFeedback;
    const uploaded=new WeakMap();
    const save=async (state,files,progress)=>{
      clearTimeout(hideFeedback);
      for(const [i,url] of state.processed.entries()){
        const file=files.get(url);
        if(!file)continue;
        if(uploaded.has(file)){
          state.processed[i]=uploaded.get(file);
          continue;
        }
        progress(i?'正在上传主图…':'正在上传标志…');
        const data=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result.split(',')[1]);
          reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);
        });
        const result=await api('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data_base64:data,mime:file.type})});
        if(!/^\/media\/[\w-]+\.(?:png|webp)$/.test(result?.path))throw Error('图片上传失败，请重试');
        // Wait for the published file before swapping a live <img>. Until it
        // decodes browsers may keep painting the last successfully loaded src.
        progress('正在载入新图…');
        const next=new Image();
        next.src=result.path;
        try{await next.decode();}catch{throw Error('新图加载失败，请重新保存');}
        uploaded.set(file,result.path);
        state.processed[i]=result.path;
      }
      const changes=compositionChanges(state,entry);
      const payload={id:compositionKey(entry.id),revision:row?.revision||0,changes};
      progress('正在保存排版…');
      const result=await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      row={id:payload.id,revision:result.revision,changes:JSON.stringify(changes)};
      onSaved?.(row);
      render();updateMark();
      feedback.textContent='封面已保存';
      hideFeedback=setTimeout(()=>{feedback.textContent='';},2400);
    };
    edit.onclick=async()=>{
      if(edit.disabled)return;
      clearTimeout(hideFeedback);
      edit.disabled=true;
      edit.setAttribute('aria-busy','true');
      feedback.textContent='正在打开编辑器…';
      try{
        const {editComposition}=await loadEditor();
        if(!holder.isConnected)return;
        feedback.textContent='';
        editComposition(el,entry,row,save);
      }catch{
        feedback.textContent='编辑器打开失败，请再次点击剪刀重试';
      }finally{
        edit.disabled=false;
        edit.removeAttribute('aria-busy');
      }
    };
    holder.append(feedback,edit);
  }
  return holder;
}
