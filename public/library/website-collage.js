import {openImageReader} from './image-reader.js';
import {lineIcon} from './line-icons.js';
import {collageLimit,flowCollage} from './collage-layout.js';
import {enableCollageZoom} from './collage-zoom.js';
import {assignSlot,collageSlots,slotStrip,imageControls} from './collage-controls.js';
import {cardView,frameImage,validBackground} from './website-card.js';

export const websiteCollageKey=id=>'site-collage:'+id;
const legacyLayouts=['left','right','columns','rows'];
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const canDisplay=src=>typeof src==='string' && /^(?:\/(?!\/)|https?:\/\/|data:image\/(?:webp|png|jpeg);base64,)/i.test(src);

function enableReorder(board,move){
  let drag=null;
  const tileAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.site-collage-tile');
  board.ondragstart=e=>e.preventDefault();
  board.onpointerdown=e=>{
    const tile=e.target.closest('.site-collage-tile');
    if(!tile || !board.closest('.editing') || e.button!==0 || e.shiftKey || e.pointerType==='touch' || !e.isPrimary)return;
    e.preventDefault();
    tile.focus({preventScroll:true});
    tile.setPointerCapture(e.pointerId);
    drag={tile,id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  board.onpointermove=e=>{
    if(drag?.id!==e.pointerId || (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5))return;
    drag.moved=true;
    drag.tile.classList.add('is-moving');
    const target=tileAt(e);
    for(const tile of board.children)tile.classList.toggle('is-target',tile===target && tile!==drag.tile);
  };
  function finish(e){
    if(drag?.id!==e.pointerId)return;
    const {tile,moved}=drag;
    drag=null;
    for(const node of board.children)node.classList.remove('is-moving','is-target');
    if(!moved || e.type!=='pointerup')return;
    const target=tileAt(e);
    const tiles=[...board.children];
    if(tiles.includes(target) && target!==tile)move(tiles.indexOf(tile),tiles.indexOf(target));
  }
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=finish;
}

function initial(entry,row){
  const images=entry.siteImages || [...new Set([entry.logo,entry.cover].filter(Boolean))].map(src=>({src,alt:entry.title}));
  const defaults={layout:'auto',variant:0,images};
  try{
    const config=JSON.parse(JSON.parse(row.changes)[0][2]);
    if(!Array.isArray(config.images)||config.images.length>collageLimit||
      !config.images.every(image=>canDisplay(image.src)&&typeof image.alt==='string'))return defaults;
    // The first TextileBase layout zoomed the old 400 px strip past its fourth panel.
    // Fit the full replacement without changing the saved history or later edits.
    if(entry.id==='textilebase'&&row.revision===1){
      for(const image of config.images)if(image.src===entry.cover)delete image.view;
    }
    for(const image of config.images){
      if(image.crop&&!cardView({fit:'contain',background:'transparent',crop:image.crop}).crop)delete image.crop;
    }
    if(config.layout==='auto')return {layout:'auto',variant:validVariant(config.variant),images:config.images};
    if(legacyLayouts.includes(config.layout)&&config.images.length<=3&&
      [config.split,config.upper].every(n=>Number.isFinite(n)&&n>=15&&n<=85))return config;
  }catch{}
  return defaults;
}
const validVariant=n=>Number.isSafeInteger(n)&&n>=0&&n<6?n:0;

export async function savedSitePictures(entry,api){
  const rows=await api('/api/section-edits?id='+encodeURIComponent(websiteCollageKey(entry.id)),{cache:'no-store'});
  return rows?.length?initial(entry,rows[0]).images:[];
}

function tileInfo(image,entry){
  const attrs={class:'site-collage-tile'};
  if(image.slot?image.slot==='logo':image.src===entry.logo||image.logo===true)attrs['data-logo']='';
  if(Number.isFinite(image.aspect))attrs['data-aspect']=image.aspect;
  return attrs;
}

export function websiteThumbnail(el,entry,row,card){
  const {images,layout,split,upper,variant}=card?.src?{images:[card],layout:'auto',variant:0}:initial(entry,row);
  if(!images.length)return null;
  const board=el('span',{class:'site-collage-board toc-collage','data-count':images.length,'data-mode':layout},
    images.map(image=>{
      const thumb=el('img',{src:image.src,alt:'',loading:'lazy'});
      if(!card?.src&&(image.crop||image.view)){
        const view=image.view||{};
        frameImage(thumb,{fit:'contain',crop:image.crop,zoom:clamp(Number(view.scale)||1,.25,8),
          offset:[clamp(Number(view.x)||0,-4,4),clamp(Number(view.y)||0,-4,4)]});
      }
      return applyBackground(el('span',tileInfo(image,entry),[thumb]),image);
    }));
  if(layout==='auto'){
    board.setAttribute('data-variant',variant);
    flowCollage(board,variant,true);
  }else{
    board.style.setProperty('--split',split+'%');
    board.style.setProperty('--upper',upper+'%');
  }
  if(card?.src){
    const image=board.firstElementChild.firstElementChild;
    image.style.objectFit=card.fit;
    frameImage(image,card);
  }
  return board;
}

function applyBackground(tile,image){
  if(validBackground(image.background))tile.style.backgroundColor=image.background;
  return tile;
}

// Bound each image individually. Large collages use the same media store as list covers.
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
      // Keep flat-colour logos lossless for the eyedropper and white-edge detection.
      const png=file.type==='image/png'&&pass===0?canvas.toDataURL('image/png'):'';
      const src=png&&png.length<2800000?png:canvas.toDataURL('image/webp',.92);
      if(src.length<2800000)return {src,aspect:canvas.width/canvas.height,alt:file.name.replace(/\.[^.]+$/,'').slice(0,160)};
    }
    throw Error('图片过大，请缩小后重试');
  }finally{bitmap.close();}
}

// Existing collages inline small images. Move the largest ones to media only if a save
// would exceed the section API's 256 KiB body limit, and reuse the uploaded path on retry.
export async function collagePayload(entryId,revision,draft,api){
  const payload=()=>JSON.stringify({id:websiteCollageKey(entryId),revision,changes:[[0,'layout',JSON.stringify(draft)]]});
  let body=payload();
  const inline=draft.images.filter(m=>/^data:image\//i.test(m.src)).sort((a,b)=>b.src.length-a.src.length);
  while(new TextEncoder().encode(body).length>262144){
    const picture=inline.shift();
    if(!picture)throw Error('拼图资料过大，请减少图片后重试');
    const [prefix,data_base64]=picture.src.split(',');
    const mime=prefix.slice(5,-7);
    const media=await api('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mime,data_base64})});
    if(!/^\/media\/[\w.-]+\.(?:webp|png|jpe?g)$/i.test(media.path))throw Error('图片上传失败，请重试');
    picture.src=media.path;
    body=payload();
  }
  return body;
}

export function websiteCollage(el,entry,row,editable,api){
  let saved=initial(entry,row),draft=null,selected=0,uploadIndex=0,busy=false,pasteButton,uploadSlot;
  saved.images=collageSlots(entry,saved.images);
  if(!editable && !saved.images.length)return null;
  const root=el('section',{class:'website-collage','aria-label':entry.title+' · 站点拼图'});
  const board=el('div',{class:'site-collage-board'});
  const toolbar=el('div',{class:'site-collage-tools'});
  const status=el('span',{role:'status'});
  const picker=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:''});
  const frame=el('div',{class:'site-collage-frame'},[board]);
  root.append(frame,toolbar,picker);
  let variants=1;
  const zoomUpdates=[];
  function reflow(){
    const state=draft||saved;
    if(state.layout!=='auto')return;
    variants=Math.min(flowCollage(board,state.variant)||1,6);
    for(const update of zoomUpdates)update();
  }
  // Resize in place so zoom, focus and the current selection survive a viewport change.
  let frameId;
  const onResize=()=>{
    cancelAnimationFrame(frameId);
    frameId=requestAnimationFrame(reflow);
  };
  const observer=new ResizeObserver(onResize);
  observer.observe(board);
  window.addEventListener('resize',onResize);
  window.addEventListener('hashchange',()=>{
    window.removeEventListener('resize',onResize);
    observer.disconnect();
    cancelAnimationFrame(frameId);
  },{once:true});
  function begin(){
    draft={layout:'auto',variant:saved.variant||0,images:structuredClone(saved.images)};
    selected=0;paint();
  }
  function changed(){
    draft.variant=0;
    paint();
  }
  const button=(label,text,action)=>{
    const node=el('button',{type:'button',title:label,'aria-label':label,text});
    node.onclick=action; return node;
  };
  function selectTile(index){
    if(!draft||selected===index)return;
    board.children[selected]?.classList.remove('mosaic-picking');
    selected=index;
    renderTools();
  }
  function choose(index){
    selected=index;
    [...board.children].forEach((tile,i)=>tile.classList.toggle('chosen',i===index));
  }
  function focusSelection(){
    (board.children[selected] || toolbar.querySelector('[data-slot]'))?.focus({preventScroll:true});
  }
  async function insert(files,index,slot){
    if(!draft||busy||!files.length)return;
    busy=true;root.inert=true;
    try{
      if(files.length>collageLimit-draft.images.length+(index<draft.images.length?1:0))throw Error('拼图最多可放 '+collageLimit+' 张图片');
      const pictures=await Promise.all(files.map(readPicture));
      const old=draft.images[index];
      for(const picture of pictures)picture.slot='picture';
      pictures[0].slot=old?.slot||slot||'picture';
      if(old?.background)pictures[0].background=old.background;
      draft.images.splice(index,1,...pictures);selected=index;changed();
    }catch(error){status.textContent=error.message;}
    finally{busy=false;root.inert=false;focusSelection();}
  }
  function openPicker(index,slot){
    uploadIndex=index;uploadSlot=slot;
    picker.multiple=index===draft.images.length&&slot==='picture';
    picker.click();
  }
  picker.onchange=()=>{insert([...picker.files],uploadIndex,uploadSlot);picker.value='';};
  if(editable){
    function paste(files,target){
      const editing=!!draft;
      if(!draft)begin();
      const i=target?Number(target.dataset.index):editing?selected:-1;
      insert(files,i>=0?i:draft.images.length,target?.dataset.slot);
    }
    function clipboardPaste(e){
      if(!root.isConnected){document.removeEventListener('paste',clipboardPaste);return;}
      if(e.defaultPrevented || busy || (!draft&&!root.matches(':hover,:focus-within')) ||
        e.target.closest?.('textarea,[contenteditable],input:not([type=color]),dialog'))return;
      const files=[...e.clipboardData.files].filter(file=>file.type.startsWith('image/'));
      if(!files.length)return;
      e.preventDefault();e.stopPropagation();
      paste(files,e.target.closest?.('[data-slot]'));
    }
    document.addEventListener('paste',clipboardPaste);
    window.addEventListener('hashchange',()=>document.removeEventListener('paste',clipboardPaste),{once:true});
    async function readClipboard(){
      try{
        const files=[];
        for(const item of await navigator.clipboard.read()){
          const type=item.types.find(t=>['image/png','image/jpeg','image/webp'].includes(t));
          if(type)files.push(new File([await item.getType(type)],'粘贴图片',{type}));
        }
        if(!files.length)throw Error();
        if(draft)paste(files);
      }catch{status.textContent='请复制图片后按 Ctrl+V 或 ⌘V 粘贴';}
    }
    pasteButton=button('从剪贴板粘贴图片','粘贴',readClipboard);
    root.ondragover=e=>{
      e.preventDefault();
      e.dataTransfer.dropEffect='copy';
      const target=e.target.closest('.site-collage-tile,[data-slot]');
      for(const node of root.querySelectorAll('.is-target'))if(node!==target)node.classList.remove('is-target');
      target?.classList.add('is-target');
    };
    function clearTarget(){
      root.querySelector('.is-target')?.classList.remove('is-target');
    }
    root.ondragleave=e=>{if(!root.contains(e.relatedTarget))clearTarget();};
    root.ondrop=e=>{
      e.preventDefault();e.stopPropagation();clearTarget();
      if(busy)return;
      const tile=e.target.closest('.site-collage-tile');
      const index=[...board.children].indexOf(tile);
      const slot=e.target.closest('[data-slot]');
      if(!draft)begin();
      const files=[...e.dataTransfer.files];
      if(!files.length){status.textContent='请拖入图片文件或复制图片后粘贴';return;}
      const i=slot?Number(slot.dataset.index):index;
      insert(files,i>=0?i:draft.images.length,slot?.dataset.slot);
    };
  }
  function move(from,to){
    if(from===to || from<0 || from>=draft.images.length || to<0 || to>=draft.images.length)return;
    const images=draft.images;
    [images[from],images[to]]=[images[to],images[from]];
    selected=to;changed();focusSelection();
  }
  function paint(){
    const state=draft||saved,images=state.images;
    selected=clamp(selected,0,Math.max(0,images.length-1));
    root.classList.toggle('editing',!!draft);
    board.dataset.mode=state.layout;board.dataset.count=images.length;
    board.replaceChildren();
    zoomUpdates.length=0;
    if(state.layout!=='auto'){
      board.style.setProperty('--split',state.split+'%');
      board.style.setProperty('--upper',state.upper+'%');
    }
    images.forEach((image,i)=>{
      const tile=el('button',tileInfo(image,entry),[el('img',{src:image.src,alt:image.alt,draggable:'false'})]);
      applyBackground(tile,image);
      const img=tile.firstElementChild;
      img.onload=()=>{
        if(tile.parentNode!==board||!img.naturalHeight)return;
        const aspect=img.naturalWidth/img.naturalHeight;
        if(state.layout==='auto'){
          if(state===draft)image.aspect=aspect;
          reflow();
        }else if(i===2){
          board.style.setProperty('--collage-aspect',clamp(aspect,.8,4)/(1-state.split/100));
        }
      };
      if(draft){
        tile.type='button';tile.draggable=false;
        tile.onclick=()=>selectTile(i);
      }
      if(!draft){
        tile.type='button';
        tile.setAttribute('aria-haspopup','dialog');
        tile.onclick=()=>openImageReader({thumbs:[tile.firstElementChild],trigger:tile});
      }
      board.append(tile);
      zoomUpdates.push(enableCollageZoom(tile,image,!!draft,()=>selectTile(i)));
    });
    reflow();
    if(draft)enableReorder(board,move);
    renderTools();
  }
  function renderTools(){
    const images=(draft||saved).images;
    toolbar.replaceChildren();
    if(!editable)return;
    if(!draft){
      const edit=button('编辑站点拼图','',()=>{begin();focusSelection();});
      edit.classList.add('research-action');
      edit.innerHTML=lineIcon('pencil');
      toolbar.append(edit);
      return;
    }
    choose(selected);
    toolbar.append(slotStrip(el,images,selected,i=>{
      selectTile(i);focusSelection();
    },slot=>openPicker(images.length,slot),collageLimit));
    if(images.length>1){
      const auto=button('自动排版','自动排版',()=>{draft.variant=0;paint();focusSelection();});
      auto.setAttribute('aria-pressed',String(draft.variant===0));
      const next=button('换一版','换一版',()=>{draft.variant=(draft.variant+1)%variants;paint();focusSelection();});
      toolbar.append(auto,next);
    }
    if(images.length){
      const chosen=images[selected],tile=board.children[selected];
      toolbar.append(imageControls({el,button,item:chosen,tile,status,
        changeSlot:slot=>{assignSlot(images,selected,slot);changed();},
        refresh:zoomUpdates[selected]}));
      toolbar.append(button('编辑图片','编辑图片',async()=>{
        const {editImage}=await import('./image-tools.js');
        if(!draft||draft.images[selected]!==chosen)return;
        const index=selected;
        editImage(chosen.src,async file=>{
          const picture=await readPicture(file);
          if(!draft||draft.images[index]!==chosen)return;
          const {alt,background,slot}=chosen;
          draft.images[index]={...picture,alt,background,slot};changed();
        },status);
      }));
      toolbar.append(button('替换所选图片','换图',()=>openPicker(selected)),button('移除所选图片','移除',()=>{
        draft.images.splice(selected,1);selected=Math.max(0,selected-1);changed();focusSelection();
      }));
      if(selected>0)toolbar.append(button('图片前移','‹',()=>move(selected,selected-1)));
      if(selected<images.length-1)toolbar.append(button('图片后移','›',()=>move(selected,selected+1)));
    }
    pasteButton.textContent=images.length?'粘贴替换':'粘贴加图';
    toolbar.append(pasteButton);
    status.textContent='';
    toolbar.append(button('取消编辑','取消',()=>{draft=null;paint();}),button('保存拼图','保存',async()=>{
      if(busy)return;
      busy=true;root.inert=true;
      try{
        status.textContent='正在保存拼图…';
        const body=await collagePayload(entry.id,row?.revision||0,draft,api);
        const result=await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body});
        row={revision:result.revision};saved=draft;draft=null;paint();
      }catch(error){status.textContent=error.message;}
      finally{busy=false;root.inert=false;}
    }),status);
  }
  paint();return root;
}
