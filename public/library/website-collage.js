import {openImageReader} from './image-reader.js';
import {enableCollageZoom} from './collage-zoom.js';

export const websiteCollageKey=id=>'site-collage:'+id;
const layouts={left:'左侧叠放',right:'右侧叠放',columns:'并排',rows:'上下排列'};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const canDisplay=src=>typeof src==='string' && /^(?:\/(?!\/)|https?:\/\/|data:image\/(?:webp|png|jpeg);base64,)/i.test(src);

function initial(entry,row){
  const images=entry.siteImages || [...new Set([entry.logo,entry.cover].filter(Boolean))].map(src=>({src,alt:entry.title}));
  const defaults={layout:images.length===3?'left':'columns',split:entry.siteSplit??30,upper:entry.siteUpper??75,images};
  try{
    const config=JSON.parse(JSON.parse(row.changes)[0][2]);
    if(Object.hasOwn(layouts,config.layout) && Array.isArray(config.images) && config.images.length<=3 &&
      config.images.every(image=>canDisplay(image.src) && typeof image.alt==='string') &&
      [config.split,config.upper].every(n=>Number.isFinite(n)&&n>=15&&n<=85))return config;
  }catch{}
  return defaults;
}

// Leave room for three images and the layout inside the section API's 256 KiB limit.
async function readPicture(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('请选择 PNG、JPEG 或 WebP 图片');
  const bitmap=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    let scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    for(let pass=0;pass<12;pass++,scale*=.8){
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      const src=canvas.toDataURL('image/webp',.87);
      if(src.length<82000)return {src,alt:file.name.replace(/\.[^.]+$/,'').slice(0,160)};
    }
    throw Error('图片过大，请缩小后重试');
  }finally{bitmap.close();}
}

export function websiteCollage(el,entry,row,editable,api){
  let saved=initial(entry,row),draft=null,selected=0,uploadIndex=0,busy=false;
  if(!editable && !saved.images.length)return null;
  const root=el('section',{class:'website-collage','aria-label':entry.title+' · 站点拼图'});
  const board=el('div',{class:'site-collage-board'});
  const toolbar=el('div',{class:'site-collage-tools'});
  const status=el('span',{role:'status'});
  const picker=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:''});
  const frame=el('div',{class:'site-collage-frame'},[board]);
  root.append(frame,toolbar,picker);
  const button=(label,text,action)=>{
    const node=el('button',{type:'button',title:label,'aria-label':label,text});
    node.onclick=action; return node;
  };
  function choose(index){
    selected=index;
    [...board.children].forEach((tile,i)=>tile.classList.toggle('chosen',i===index));
  }
  async function insert(file,index){
    if(!draft||busy||!file)return;
    busy=true;root.inert=true;
    try{
      const image=await readPicture(file);
      draft.images.splice(index,1,image);selected=index;paint();
    }catch(error){status.textContent=error.message;}
    finally{busy=false;root.inert=false;}
  }
  picker.onchange=()=>{insert(picker.files[0],uploadIndex);picker.value='';};
  function move(from,to){
    if(from===to || from<0 || from>=draft.images.length || to<0 || to>=draft.images.length)return;
    const [image]=draft.images.splice(from,1);
    draft.images.splice(to,0,image);selected=to;paint();
  }
  function paint(){
    const state=draft||saved,images=state.images;
    root.classList.toggle('editing',!!draft);
    board.dataset.mode=state.layout;board.dataset.count=images.length;
    board.style.setProperty('--split',state.split+'%');
    board.style.setProperty('--upper',state.upper+'%');
    board.replaceChildren();
    frame.querySelectorAll('.site-collage-divider').forEach(node=>node.remove());
    let wideAspect=1417/757;
    const updateAspect=()=>board.style.setProperty('--collage-aspect',wideAspect/(1-state.split/100));
    updateAspect();
    images.forEach((image,i)=>{
      const tile=el('button',{class:'site-collage-tile'},[el('img',{src:image.src,alt:image.alt,draggable:'false'})]);
      if(i===2)tile.firstChild.onload=()=>{
        wideAspect=clamp(tile.firstChild.naturalWidth/tile.firstChild.naturalHeight,.8,4);
        updateAspect();
      };
      if(draft){
        tile.type='button';tile.title='选择或拖动图片';tile.draggable=true;
        tile.onclick=()=>{if(selected!==i){selected=i;paint();board.children[i].focus();}};
        tile.ondragstart=e=>e.dataTransfer.setData('application/x-wiki-collage',String(i));
        tile.ondragover=e=>e.preventDefault();
        tile.ondrop=e=>{
          e.preventDefault();e.stopPropagation();
          if(e.dataTransfer.files.length)insert(e.dataTransfer.files[0],i);
          else if(e.dataTransfer.types.includes('application/x-wiki-collage'))move(Number(e.dataTransfer.getData('application/x-wiki-collage')),i);
        };
      }
      if(!draft){
        tile.type='button';
        tile.setAttribute('aria-haspopup','dialog');
        tile.onclick=()=>openImageReader({thumbs:[tile.firstElementChild],trigger:tile});
      }
      board.append(tile);
      enableCollageZoom(tile,image,!!draft);
    });
    toolbar.replaceChildren();
    if(!editable)return;
    if(!draft){
      toolbar.append(button('编辑站点拼图','✎',()=>{draft=structuredClone(saved);selected=0;paint();}));
      return;
    }
    choose(selected);
    for(const [mode,symbol] of Object.entries({left:'⊢',right:'⊣',columns:'▥',rows:'▤'})){
      const control=button(layouts[mode],symbol,()=>{draft.layout=mode;paint();});
      control.setAttribute('aria-pressed',String(mode===draft.layout));toolbar.append(control);
    }
    function slider(label,key){
      const horizontal=key==='upper' || state.layout==='rows';
      const reversed=key==='split' && images.length===3 && state.layout==='right';
      const range=el('input',{type:'range',min:15,max:85,step:.1,value:state[key],title:label,'aria-label':label});
      const handle=el('div',{class:'site-collage-divider '+(horizontal?'horizontal':'vertical'),title:label,'aria-hidden':'true'});
      function update(value){
        state[key]=clamp(value,15,85);
        range.value=state[key];
        board.style.setProperty('--'+key,state[key]+'%');
        handle.style[horizontal?'top':'left']=(reversed?100-state[key]:state[key])+'%';
        if(key==='upper'){
          handle.style.width=state.split+'%';
          handle.style.left=state.layout==='right'?'auto':'0';
          handle.style.right=state.layout==='right'?'0':'auto';
        }else{
          const across=frame.querySelector('.site-collage-divider.horizontal');
          if(across && state.layout!=='rows')across.style.width=state.split+'%';
          updateAspect();
        }
      }
      frame.append(handle);update(state[key]);
      handle.onpointerdown=e=>{e.preventDefault();handle.setPointerCapture(e.pointerId);};
      handle.onpointermove=e=>{
        if(!handle.hasPointerCapture(e.pointerId))return;
        const box=board.getBoundingClientRect();
        const fraction=horizontal?(e.clientY-box.top)/box.height:(e.clientX-box.left)/box.width;
        update(Math.round((reversed?1-fraction:fraction)*1000)/10);
      };
      range.oninput=()=>update(Number(range.value));
      toolbar.append(range);
    }
    if(images.length>1)slider('首栏或首行比例','split');
    if(images.length===3 && ['left','right'].includes(state.layout))slider('叠放区上图高度','upper');
    if(images.length){
      toolbar.append(button('替换所选图片','换图',()=>{uploadIndex=selected;picker.click();}),button('移除所选图片','移除',()=>{
        draft.images.splice(selected,1);selected=Math.max(0,selected-1);paint();
      }));
      if(selected>0)toolbar.append(button('图片前移','‹',()=>move(selected,selected-1)));
      if(selected<images.length-1)toolbar.append(button('图片后移','›',()=>move(selected,selected+1)));
    }
    if(images.length<3){
      const add=button('添加或拖入图片','＋',()=>{uploadIndex=images.length;picker.click();});
      add.ondragover=e=>e.preventDefault();
      add.ondrop=e=>{e.preventDefault();insert(e.dataTransfer.files[0],images.length);};
      toolbar.append(add);
    }
    status.textContent='';
    toolbar.append(button('取消编辑','取消',()=>{draft=null;paint();}),button('保存拼图','保存',async()=>{
      if(busy)return;
      busy=true;root.inert=true;
      const changes=[[0,'layout',JSON.stringify(draft)]];
      try{
        const result=await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:websiteCollageKey(entry.id),revision:row?.revision||0,changes})});
        row={revision:result.revision};saved=draft;draft=null;paint();
      }catch(error){status.textContent=error.message;}
      finally{busy=false;root.inert=false;}
    }),status);
  }
  paint();return root;
}
