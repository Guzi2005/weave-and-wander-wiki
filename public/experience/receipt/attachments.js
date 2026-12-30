import {illustrations,illustration,artURL,linkName,mediaFields,referenceParts} from './references.js';
import {getPhoto,encodePhoto,storePhoto,deletePhoto} from './photos.js';
import {icon} from './art.js';

function anchor(href,text){
  const link=document.createElement('a');
  link.href=href;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.title=href;
  link.textContent=text;
  link.append(icon('arrow'));
  return link;
}
export function appendContent(node,text){
  for(const part of referenceParts(text)) node.append(part.href?anchor(part.href,part.text):part.text);
}

export function setupAttachments({$,el,update,renderWall,notice,discard}){
  const dialog=$('#attachment'), error=$('#attachment [role=alert]'), thumb=$('#thumb');
  const file=$('#photoFile'), input=$('#webLink'), caption=$('#webLabel');
  const zoom=$('#photoView'), large=$('#photoView img');
  let draft={}, editing, pending={}, generation=0;
  // Keep the new image available synchronously when feed() clones the printed sheet.
  const printing=new Map();
  function preview(){
    const auto=!pending.art&&!pending.data&&!pending.photo;
    const hideAuto=auto&&document.documentElement.classList.contains('no-motifs');
    const art=pending.data||hideAuto?null:
      illustration({...pending,text:editing?.text??$('#memo').value,url:input.value,label:caption.value});
    const src=pending.data||(art&&artURL(art));
    thumb.hidden=!src;
    if(src) thumb.src=src;
    else thumb.removeAttribute('src');
    $('#clearPhoto').hidden=!src&&!pending.photo;
    for(const button of $('#stickers').children){
      button.setAttribute('aria-pressed',button.dataset.id===(pending.art||(!pending.photo&&!pending.data?'auto':'')));
    }
  }
  function pick(fields){
    generation++;
    pending=fields;
    error.textContent='';
    preview();
  }
  function open(note){
    editing=note;
    const source=note||draft;
    input.value=source.url||'';
    caption.value=source.label||'';
    pick({photo:source.photo,art:source.art,data:source.data});
    dialog.showModal();
    if(pending.photo){
      const run=generation;
      getPhoto(pending.photo).then(data=>{
        if(run!==generation) return;
        if(!data) throw Error();
        pending.data=data;
        preview();
      }).catch(()=>{if(run===generation) error.textContent='本机找不到此图，可以换图或移除。';});
    }
  }
  for(const [id,name,...rest] of [['auto','自动'],...illustrations]){
    const b=el('button');
    b.dataset.id=id;
    b.title=name;
    b.setAttribute('aria-label',name);
    if(id==='auto') b.textContent='自动';
    else{
      const img=el('img');
      img.alt='';
      img.src=artURL([id,name,...rest]);
      b.append(img);
    }
    b.onclick=()=>pick(id==='auto'?{}:{art:id});
    $('#stickers').append(b);
  }
  async function choose(image){
    if(!image) return;
    if(!dialog.open) open();
    const run=++generation;
    $('#saveAttachment').disabled=true;
    try{
      const data=await encodePhoto(image);
      if(run===generation) pick({data});
    }catch(e){
      if(run===generation) error.textContent=e.message.startsWith('请选择')?e.message:'图片无法读取，请更换文件。';
    }finally{$('#saveAttachment').disabled=false;}
  }
  $('#attach').onclick=()=>open();
  input.oninput=caption.oninput=preview;
  $('#pickPhoto').onclick=()=>file.click();
  file.onchange=()=>{choose(file.files[0]);file.value='';};
  for(const target of [$('.draft'),dialog]){
    target.addEventListener('paste',e=>{
      const picture=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
      if(picture){e.preventDefault();choose(picture);}
    });
    target.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')) e.preventDefault();});
    target.addEventListener('drop',e=>{
      if(!e.dataTransfer.files.length) return;
      e.preventDefault();
      choose(e.dataTransfer.files[0]);
    });
  }
  $('#clearPhoto').onclick=()=>pick({art:'none'});
  $('#clearAttachment').onclick=()=>{input.value=caption.value='';pick({art:'none'});};
  function resetDraft(data={}){
    draft=data;
    const labels=[];
    if(data.data||data.art&&data.art!=='none') labels.push('已配图');
    if(data.url) labels.push('已加链接');
    $('#attach span').textContent=labels.join(' · ')||'图片与链接';
    $('#attach').classList.toggle('attached',!!labels.length);
  }
  async function materialize(source){
    const {data,...meta}=source;
    if(data&&!meta.photo){
      meta.photo=await storePhoto(data);
      printing.set(meta.photo,data);
      setTimeout(()=>printing.delete(meta.photo),0);
    }
    return mediaFields(meta);
  }
  $('#saveAttachment').onclick=async()=>{
    const original=editing;
    const save=$('#saveAttachment');
    save.disabled=true;
    let photo;
    try{
      const fields=mediaFields({url:input.value.trim(),label:caption.value,art:pending.art,photo:pending.photo});
      if(pending.data) fields.data=pending.data;
      if(!original) resetDraft(fields);
      else{
        const next=await materialize(fields);
        photo=next.photo;
        if(!dialog.open||original!==editing){if(photo!==original.photo) discard(photo);return;}
        if(!update(book=>{
          const note=book.notes.find(n=>n.id===original.id);
          for(const key of ['photo','art','label','url']) delete note[key];
          Object.assign(note,next);
        })){
          if(photo!==original.photo) discard(photo);
          return;
        }
        if(original.photo!==photo) discard(original.photo);
        renderWall();
        notice('已更新图片与链接');
      }
      dialog.close();
    }catch(e){error.textContent=e.message.startsWith('请用')?e.message:'保存配图失败，请检查浏览器存储空间。';}
    finally{save.disabled=false;}
  };
  dialog.addEventListener('close',()=>{generation++;editing=null;pending={};thumb.removeAttribute('src');});
  function decorate(note,head,content){
    if(note.sample===undefined){
      const edit=el('button','edit-media');
      edit.title='编辑图片与链接';
      edit.setAttribute('aria-label',edit.title);
      edit.append(icon('clip'));
      edit.onclick=()=>open(note);
      head.insertBefore(edit,head.lastChild);
    }
    const art=illustration(note);
    if(note.photo||art){
      const view=el('button','pictured');
      view.classList.toggle('motif',!!art);
      view.classList.toggle('suggested',!note.art&&!note.photo);
      const img=el('img');
      img.alt=art?art[1]+'插画':'小票配图';
      img.draggable=false;
      view.title='查看配图';
      view.append(img);
      if(art) img.src=artURL(art);
      else if(printing.has(note.photo)) img.src=printing.get(note.photo);
      else getPhoto(note.photo).then(src=>{
        if(!src) throw Error();
        img.src=src;
      }).catch(()=>{view.textContent='重新配图';view.onclick=()=>open(note);});
      view.onclick=()=>{
        if(!img.getAttribute('src')) return;
        large.src=img.src;
        large.alt=img.alt;
        zoom.showModal();
      };
      content.prepend(view);
    }
    if(note.url){
      const link=anchor(note.url,note.label||linkName(note.url));
      link.className='source-link';
      content.append(link);
    }
  }
  setupViewer(zoom,large);
  return {decorate,resetDraft,get draft(){return draft;},materialize};
}

function setupViewer(dialog,img){
  let scale=1,x=0,y=0;
  const pointers=new Map();
  img.draggable=false;
  img.title='滚轮或双指缩放，拖动查看，双击还原';
  const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value));
  function draw(next=scale,dx=0,dy=0){
    scale=Math.min(6,Math.max(1,next));
    x=clamp(x+dx,img.offsetWidth*(scale-1)/2);
    y=clamp(y+dy,img.offsetHeight*(scale-1)/2);
    img.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    img.style.cursor=scale>1?'grab':'zoom-in';
  }
  img.ondblclick=()=>draw(scale>1?1:2);
  img.onwheel=e=>{e.preventDefault();draw(scale*Math.exp(-e.deltaY*.002));};
  dialog.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey) return;
    const moves={ArrowLeft:[scale,32,0],ArrowRight:[scale,-32,0],ArrowUp:[scale,0,32],ArrowDown:[scale,0,-32],
      '+':[scale*1.25],'=':[scale*1.25],'-':[scale/1.25],'0':[1]};
    if(Object.hasOwn(moves,e.key)){e.preventDefault();draw(...moves[e.key]);}
  };
  img.onpointerdown=e=>{
    img.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  };
  img.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old) return;
    pointers.set(e.pointerId,e);
    if(pointers.size===1) draw(scale,e.clientX-old.clientX,e.clientY-old.clientY);
    if(pointers.size===2){
      const other=[...pointers.values()].find(p=>p!==e);
      const distance=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
      if(distance(old)) draw(scale*distance(e)/distance(old));
    }
  };
  img.onlostpointercapture=e=>pointers.delete(e.pointerId);
  dialog.onclick=e=>{if(e.target===dialog) dialog.close();};
  dialog.onclose=()=>{pointers.clear();draw(1);img.removeAttribute('src');};
}
