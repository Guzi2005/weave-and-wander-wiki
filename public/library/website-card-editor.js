import {backgroundEditor,cardCaption,isCardMedia,validBackground,websiteCardFace,websiteCardSources} from './website-card.js';
import {savedSitePictures} from './website-collage.js';
import {imageColors} from './website-palette.js';
import {lineIcon} from './line-icons.js';

function preset(item){
  const contain=item.fit==='contain';
  return {src:item.src,fit:contain?'contain':'cover',caption:true,
    position:[50,item.kind==='home'?0:50],
    background:validBackground(item.background)?item.background:contain?'#f4f1e8':'#ffffff'};
}

// Object-position uses fractions of the overflow. A different card width can
// crop the other axis, so retain both coordinates, including on a phone.
export function panPosition([x,y],dx,dy,width,height,aspect){
  const move=(p,delta,overflow)=>overflow<1?p:Math.min(100,Math.max(0,p-100*delta/overflow));
  return [move(x,dx,height*aspect-width),move(y,dy,width/aspect-height)];
}

async function upload(src,api){
  const [header,data_base64]=src.split(',');
  const mime=header.slice(5,-7);
  const media=await api('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data_base64,mime})});
  if(!isCardMedia(media?.path))throw Error('图片上传失败，请重试');
  return media.path;
}

export function editWebsiteCard(el,edit,entry,saved,api,commit){
  const dialog=el('dialog',{class:'site-card-editor','aria-label':'编辑站点封面'});
  const status=el('span',{role:'status'});
  const loading=el('span',{role:'status',text:'正在加载拼图配图…'});
  const cancel=el('button',{type:'button',text:'取消'});
  cancel.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  dialog.append(el('footer',{},[loading,cancel]));
  edit.parentElement.append(dialog);
  dialog.showModal();
  const picker=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:''});
  const sample=el('div',{class:'site-card-sample',tabindex:'0','aria-label':'封面预览，铺满时可拖动或用方向键调整取景'});
  const preview=websiteCardFace(el,entry,sample,true);
  const image=sample.querySelector('img');
  const choices=el('div',{class:'site-card-choices',role:'group','aria-label':'封面图片'});
  const items=websiteCardSources(entry,saved);
  const [home,logo]=items;
  const uploads=new Map();
  let current=items.find(item=>item.src===saved.src)||home;
  const drafts=new Map();
  const original=saved.src?{...preset(current),position:[50,50],...saved,caption:cardCaption(saved)}:preset(current);
  if(!validBackground(original.background))original.background=preset(current).background;
  drafts.set(current,original);
  let draft=original,busy=false,drag=null;
  function button(label,action,cls=''){
    const node=el('button',{type:'button',text:label,class:cls});
    node.onclick=action;
    return node;
  }
  const pick=()=>picker.click();
  const empty=button('',pick,'site-card-empty');
  const replace=button('更换图片',pick);
  const adjust=button('编辑图片',async()=>{
    const {editImage}=await import('./image-tools.js');
    if(dialog.open)editImage(draft.src,file=>choose(file,true),status);
  });
  const reset=button('还原取景',()=>{draft.position=preset(current).position;update();});
  const markHome=button('设为首页截图',()=>replaceSlot(home,draft.src));
  const paint=el('span',{class:'site-card-paint'});
  const palette=el('span',{class:'site-card-palette',role:'group','aria-label':'图片主色'});
  function syncColors(){
    for(const swatch of palette.children)swatch.setAttribute('aria-pressed',String(swatch.dataset.color===draft.background.toLowerCase()));
  }
  function showColors(){
    if(!dialog.open||!image.complete||!image.naturalWidth||image.getAttribute('src')!==draft.src)return;
    try{
      palette.replaceChildren(...imageColors(image).map(color=>{
        const swatch=button('',()=>{
          const input=paint.querySelector('input');
          input.value=color;
          input.dispatchEvent(new Event('input'));
        },'site-card-swatch');
        swatch.dataset.color=color;
        swatch.title=color;
        swatch.setAttribute('aria-label','背景色 '+color);
        swatch.style.backgroundColor=color;
        swatch.style.color=parseInt(color.slice(3,5),16)>155?'#111':'#fff';
        return swatch;
      }));
      syncColors();
    }catch{palette.replaceChildren();}
  }
  image.onload=showColors;
  image.onerror=()=>{palette.replaceChildren();status.textContent='图片加载失败，请更换图片';};
  const group=(label,...nodes)=>el('div',{class:'site-card-setting'},[
    el('span',{text:label}),el('div',{role:'group','aria-label':label},nodes)
  ]);
  const toggles=[];
  function option(label,key,value){
    const node=button(label,()=>{draft[key]=value;update();});
    toggles.push(()=>node.setAttribute('aria-pressed',String(draft[key]===value)));
    return node;
  }
  const settings=el('div',{class:'site-card-settings'},[
    group('图片显示',option('铺满','fit','cover'),option('完整显示','fit','contain')),
    group('网站名',option('隐藏','caption',false),option('悬停上拉','caption',true)),
    group('背景色',paint),
    el('div',{class:'site-card-files'},[replace,adjust])
  ]);
  const save=button('保存',async()=>{
    if(busy||!draft.src)return;
    busy=dialog.inert=true;
    status.textContent='正在保存…';
    try{
      async function persist(src){
        if(!src?.startsWith('data:'))return src;
        if(!uploads.has(src))uploads.set(src,await upload(src,api));
        return uploads.get(src);
      }
      const {fit,background,position,caption}=draft;
      const config={src:await persist(draft.src),fit,background,position,caption};
      const screenshot=home.src;
      if(screenshot&&screenshot!==entry.siteImages?.find(item=>item.homepage)?.src)
        config.homepage=await persist(screenshot);
      if(logo.src&&logo.src!==entry.logo)config.logo=await persist(logo.src);
      await commit(config);
      dialog.close();
    }catch(error){status.textContent=error.message;}
    finally{busy=dialog.inert=false;}
  },'site-card-save');

  function update(){
    preview(draft);
    const blank=!draft.src;
    sample.hidden=settings.inert=blank;
    empty.hidden=!blank;
    if(blank)empty.textContent='选择'+current.label;
    save.disabled=blank;
    reset.hidden=blank||draft.fit!=='cover';
    markHome.hidden=current.kind!=='picture'||draft.src===(drafts.get(home)?.src||home.src);
    sample.classList.toggle('can-pan',draft.fit==='cover');
    replace.textContent=current===home?'更换截图':current===logo?'更换标志':'更换图片';
    syncColors();
    for(const toggle of toggles)toggle();
  }
  function select(item){
    current=item;
    if(!drafts.has(item))drafts.set(item,preset(item));
    draft=drafts.get(item);
    for(const [i,node] of [...choices.children].entries())node.setAttribute('aria-pressed',String(items[i]===item));
    palette.replaceChildren();
    paint.replaceChildren(backgroundEditor(el,draft.background,value=>{draft.background=value;update();}),palette);
    status.textContent='';
    update();
    showColors();
  }
  function addChoice(item){
    const node=button(item.label,()=>select(item));
    const thumb=el('span',{class:'site-card-thumb'});
    if(item.src){
      thumb.style.backgroundColor=preset(item).background;
      thumb.append(el('img',{src:item.src,alt:'',draggable:'false'}));
    }else thumb.innerHTML=lineIcon('cloud-upload');
    node.prepend(thumb);
    node.title=item.alt||item.label;
    node.dataset.kind=item.kind;
    node.dataset.fit=preset(item).fit;
    node.setAttribute('aria-pressed',String(item===current));
    choices.append(node);
    return node;
  }
  items.forEach(addChoice);
  function replaceSlot(slot,src,edited=false){
    slot.src=src;
    drafts.set(slot,edited?{...draft,src}:preset(slot));
    const thumb=choices.children[items.indexOf(slot)].querySelector('.site-card-thumb');
    thumb.replaceChildren(el('img',{src,alt:'',draggable:'false'}));
    select(slot);
    choices.scrollLeft=0;
  }
  // Fetch edits only for the open card. Full collage rows can contain inline photos.
  function loadPictures(){
    savedSitePictures(entry,api).then(extra=>{
      loading.remove();
      if(!dialog.open)return;
      for(const item of websiteCardSources(entry,saved,extra)){
        if(item.src&&!items.some(other=>other.src===item.src)){
          items.push(item);
          addChoice(item);
        }
      }
    }).catch(()=>{
      if(!dialog.open)return;
      loading.replaceChildren('拼图配图加载失败 ',button('重试',()=>{
        loading.textContent='正在加载拼图配图…';
        loadPictures();
      }));
    });
  }

  function choose(file,edited=false,target=current){
    if(!file||busy||!dialog.open)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){
      status.textContent='请选择不超过 8 MB 的 PNG、JPEG 或 WebP 图片';return;
    }
    busy=dialog.inert=true;
    const reader=new FileReader();
    reader.onload=()=>{
      const src=reader.result;
      if(target===home||target===logo){
        replaceSlot(target,src,edited);
      }else{
        const item={src,kind:'picture',label:'自选图片'};
        if(edited)drafts.set(item,{...draft,src});
        items.push(item);
        const node=addChoice(item);
        select(item);
        node.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    };
    reader.onerror=()=>{status.textContent='图片读取失败，请重试';};
    reader.onloadend=()=>{busy=dialog.inert=false;};
    reader.readAsDataURL(file);
  }
  picker.onchange=()=>{choose(picker.files[0]);picker.value='';};
  function incoming(data,target){
    const picture=Array.from(data.files).find(file=>file.type.startsWith('image/'));
    if(picture)choose(picture,false,target);
    else status.textContent='请拖入或粘贴 PNG、JPEG 或 WebP 图片';
  }
  dialog.onpaste=e=>{
    e.preventDefault();
    e.stopPropagation();
    incoming(e.clipboardData,current);
  };
  const dropTarget=e=>e.target.closest('.site-card-choices button')||stage;
  function clearDrop(){dialog.querySelector('.is-drop-target')?.classList.remove('is-drop-target');}
  dialog.ondragover=e=>{
    e.preventDefault();
    clearDrop();
    dropTarget(e).classList.add('is-drop-target');
  };
  dialog.ondragleave=e=>{if(!dialog.contains(e.relatedTarget))clearDrop();};
  dialog.ondrop=e=>{
    e.preventDefault();
    e.stopPropagation();
    clearDrop();
    const target=items[[...choices.children].indexOf(dropTarget(e))];
    incoming(e.dataTransfer,target||current);
  };
  sample.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||draft.fit!=='cover'||!image.naturalHeight)return;
    sample.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:draft.position};
  };
  sample.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    draft.position=panPosition(drag.start,e.clientX-drag.x,e.clientY-drag.y,
      image.clientWidth,image.clientHeight,image.naturalWidth/image.naturalHeight);
    preview(draft);
  };
  sample.onlostpointercapture=()=>{drag=null;};
  sample.onkeydown=e=>{
    const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
    if(draft.fit!=='cover'||!Object.hasOwn(offsets,e.key)||!image.naturalHeight)return;
    e.preventDefault();
    const [x,y]=offsets[e.key],step=e.shiftKey?12:3;
    draft.position=panPosition(draft.position,x*step,y*step,image.clientWidth,image.clientHeight,image.naturalWidth/image.naturalHeight);
    preview(draft);
  };
  const tools=el('div',{class:'site-card-tools'},[el('span',{text:'封面图片'}),markHome,reset]);
  const stage=el('div',{class:'site-card-stage'},[sample,empty,tools,choices,
    el('small',{class:'site-card-hint',text:'拖入图片到预览或槽位，也可粘贴图片替换当前选项。'})]);
  const footer=el('footer',{},[loading,status,cancel,save]);
  const title=el('header',{},[el('h2',{text:'缩略图封面'}),el('span',{text:entry.title})]);
  if(/^https?:\/\//i.test(entry.url))title.append(el('a',{href:entry.url,target:'_blank',rel:'noopener noreferrer',text:'打开站点 ↗'}));
  dialog.oncancel=e=>{if(busy)e.preventDefault();};
  dialog.replaceChildren(title,el('div',{class:'site-card-body'},[stage,settings]),picker,footer);
  select(current);
  cancel.focus({preventScroll:true});
  loadPictures();
}
