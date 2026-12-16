import {lineIcon} from './line-icons.js';

export const websiteCardKey=id=>'site-card:'+id;
export const validBackground=color=>typeof color==='string' && /^(transparent|#[a-f\d]{6})$/i.test(color);
export function backgroundEditor(el,current,change){
  const color=el('input',{type:'color','aria-label':'自定义背景色',title:'自定义背景色'});
  color.value=validBackground(current)&&current!=='transparent'?current:'#ffffff';
  const clear=el('button',{type:'button',text:'透明',title:'透明背景','aria-pressed':String(current==='transparent')});
  color.oninput=()=>{clear.setAttribute('aria-pressed','false');change(color.value);};
  clear.onclick=()=>{
    const transparent=clear.getAttribute('aria-pressed')!=='true';
    clear.setAttribute('aria-pressed',String(transparent));
    change(transparent?'transparent':color.value);
  };
  return el('span',{class:'site-background'},[color,clear]);
}

export function websiteCardConfig(entry,row){
  const initial={src:entry.wallCover||entry.cover,fit:entry.coverFit||'cover',background:entry.coverBackground};
  try{
    const config=JSON.parse(JSON.parse(row.changes)[0][2]);
    if(typeof config.src==='string' && config.src && validBackground(config.background) && ['contain','cover'].includes(config.fit) &&
        (config.src===entry.cover||config.src===entry.logo||config.src===entry.wallCover||/^\/media\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(config.src))){
      return config;
    }
  }catch{}
  return initial;
}

// Store only a media path and presentation settings in the shared section index.
export function websiteCard(el,entry,href,row,editable,api){
  const image=el('img',{alt:'',loading:'lazy'});
  const cover=el('div',{class:'research-cover'},[image]);
  const card=el('a',{class:'research-card research-card-website',href,'aria-label':entry.title},[
    cover,el('div',{class:'research-caption'},[el('h3',{text:entry.title})])
  ]);
  let saved=websiteCardConfig(entry,row);
  function show(){
    const custom=validBackground(saved.background);
    card.classList.toggle('research-card-site-logo',saved.fit==='contain');
    card.classList.toggle('site-custom-cover',custom);
    card.style.backgroundColor=cover.style.backgroundColor=custom?saved.background:'';
    if(saved.src)image.src=saved.src;else image.removeAttribute('src');
  }
  show();
  if(!editable)return card;
  const edit=el('button',{type:'button',class:'research-action site-card-edit',title:'编辑站点封面','aria-label':'编辑封面 · '+entry.title});
  edit.innerHTML=lineIcon('pencil');
  edit.onclick=()=>{
    const draft={...saved};
    if(!validBackground(draft.background))draft.background=saved.fit==='contain'?'#f4f1e8':'#ffffff';
    const dialog=el('dialog',{class:'site-card-editor','aria-label':'编辑站点封面'});
    const preview=el('img',{alt:entry.title});
    const sample=el('div',{class:'site-card-sample'},[preview]);
    const status=el('span',{role:'status'});
    const picker=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:''});
    const actions=el('div',{class:'site-card-controls'});
    const button=(text,action)=>{
      const control=el('button',{type:'button',text});
      control.onclick=action;actions.append(control);return control;
    };
    let file,localUrl,busy=false;
    const fit=button('完整显示',()=>{draft.fit='contain';update();});
    const fill=button('铺满',()=>{draft.fit='cover';update();});
    function update(){
      sample.style.backgroundColor=draft.background;
      fit.setAttribute('aria-pressed',String(draft.fit==='contain'));
      fill.setAttribute('aria-pressed',String(draft.fit==='cover'));
      preview.style.objectFit=draft.fit;
      preview.style.padding=draft.fit==='contain'?'1rem':'0';
      if(draft.src)preview.src=draft.src;else preview.removeAttribute('src');
    }
    function select(src,picture){
      if(localUrl)URL.revokeObjectURL(localUrl);
      localUrl=picture?URL.createObjectURL(picture):null;
      file=picture;
      draft.src=localUrl||src;
      status.textContent='';
      update();
    }
    function choose(picture){
      if(!picture||busy)return;
      if(!['image/png','image/jpeg','image/webp'].includes(picture.type)||picture.size>8*1024*1024){
        status.textContent='请选择不超过 8 MB 的 PNG、JPEG 或 WebP 图片';return;
      }
      select(null,picture);
    }
    actions.append(backgroundEditor(el,draft.background,value=>{draft.background=value;update();}));
    button('换图',()=>picker.click());
    button('裁切与抠图',async()=>{
      const {editImage}=await import('./image-tools.js');
      editImage(draft.src,choose,status);
    });
    if(entry.logo)button('使用标志',()=>{draft.fit='contain';select(entry.logo);});
    picker.onchange=()=>{choose(picker.files[0]);picker.value='';};
    dialog.onpaste=e=>{const picture=e.clipboardData.files[0];if(picture){e.preventDefault();choose(picture);}};
    dialog.ondragover=e=>e.preventDefault();
    dialog.ondrop=e=>{e.preventDefault();choose(e.dataTransfer.files[0]);};
    button('取消',()=>dialog.close());
    button('保存',async()=>{
      if(busy||!draft.src)return;
      busy=dialog.inert=true;
      try{
        if(file){
          const data=await new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);
          });
          const media=await api('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data_base64:data,mime:file.type})});
          draft.src=media.path;file=null;
        }
        const changes=[[0,'cover',JSON.stringify(draft)]];
        row=await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id:websiteCardKey(entry.id),revision:row?.revision||0,changes})});
        saved=draft;show();dialog.close();
      }catch(error){status.textContent=error.message;}
      finally{busy=dialog.inert=false;}
    });
    dialog.oncancel=e=>{if(busy)e.preventDefault();};
    dialog.onclose=()=>{if(localUrl)URL.revokeObjectURL(localUrl);dialog.remove();};
    update();
    dialog.append(el('h2',{text:entry.title}),sample,actions,picker,status);
    edit.parentElement.append(dialog);dialog.showModal();
  };
  return el('div',{class:'site-card-wrap'},[card,edit]);
}
