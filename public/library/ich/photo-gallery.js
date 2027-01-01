import {mountImageView} from '../image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from '../lightbox-motion.js';

const base='/assets/ich-photos/';

export async function mountPhotoGallery(container,entry,el,photoId,album){
  const domestic=!!album;
  const national=!!album?.national;
  const failed=new Set();
  const fallback=()=>national?album.onUnavailable():container.replaceChildren(el('a',{href:domestic?entry.url:entry.url+'#diaporama',
    text:domestic?'查看项目原文 ↗':'在 UNESCO 查看项目照片 ↗',target:'_blank',rel:'noopener noreferrer'}));
  try {
    if(!album){
      const response=await fetch(base+'galleries/'+entry.id+'.json');
      if(!response.ok)throw new Error('Gallery unavailable');
      album=await response.json();
    }
    const {photos,columns,rows,sheet,captions}=album;
    if(!container.isConnected || !photos.length)return;
    let main=el('img',{class:'ich-main-photo',decoding:'async'});
    const expand=el('button',{class:'ap-expand',type:'button','aria-label':'全屏查看图片',text:'⛶'});
    const flank=(step,label)=>{
      const image=el('img',{alt:'',decoding:'async'});
      const button=el('button',{class:'ich-neighbor',type:'button','aria-label':label},[image]);
      button.onclick=()=>select(adjacent(current,step),true,step);
      return {button,image};
    };
    const left=flank(-1,'查看前一张'),right=flank(1,'查看后一张');
    const stage=el('div',{class:'ap-stage ich-photo-stage'},[left.button,main,right.button,expand]);
    if(national)left.button.hidden=right.button.hidden=true;
    const local=photo=>domestic?photo.src:base+'images/'+photo.id+'.webp';
    const rail=el('div',{class:'ap-thumbnails',role:'group','aria-label':'选择照片'});
    const counter=el('span',{'aria-live':'polite'});
    const credit=el('span',{class:'ich-photo-credit'});
    const original=el('a',{text:'UNESCO 照片页 ↗',target:'_blank',rel:'noopener noreferrer'});
    const previous=el('button',{type:'button','aria-label':'上一张照片',text:'←'});
    const next=el('button',{type:'button','aria-label':'下一张照片',text:'→'});
    let current=0,shown=-1,revision=0,lightboxImage=null;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const adjacent=(index,step)=>{
      for(let i=1;i<photos.length;i++){
        const next=(index+i*step+photos.length)%photos.length;
        if(!failed.has(next))return next;
      }
      return index;
    };
    function updatePaging(index){
      const before=[...failed].filter(i=>i<index).length;
      counter.textContent=(index+1-before)+' / '+(photos.length-failed.size);
      previous.disabled=adjacent(index,-1)>=index;
      next.disabled=adjacent(index,1)<=index;
    }
    const moving=new Set();
    async function decoded(url,remote=false){
      const image=new Image();
      image.decoding='async';
      if(remote)image.referrerPolicy='no-referrer';
      image.src=url;
      let timer;
      try{
        if(national&&remote)await Promise.race([image.decode(),new Promise((_,reject)=>{timer=setTimeout(reject,16000);})]);
        else await image.decode();
        return image;
      }catch{return null;}
      finally{clearTimeout(timer);}
    }
    function place(index,image){
      image.className='ich-main-photo';
      image.alt=domestic?photos[index].caption:entry.titleZh+' · 照片 '+(index+1);
      main.replaceWith(image);
      main=image;
    }
    // The side slots contain letterboxing. Animate the photograph, not the empty margins.
    function bounds(img){
      const box=img.getBoundingClientRect();
      if(!box.width||!img.naturalWidth)return box;
      const scale=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight);
      const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
      return new DOMRect(box.x+(box.width-width)/2,box.y+(box.height-height)/2,width,height);
    }
    function transition(index,images,direction){
      const slots=[left.image,main,right.image];
      const animate=shown>=0&&!reduced.matches&&stage.animate;
      // Measure while the old triptych is still visible, including interrupted motion.
      const old=animate?slots.map(bounds):[];
      const ids=[adjacent(shown,-1),shown,adjacent(shown,1)];
      const targets=[adjacent(index,-1),index,adjacent(index,1)];
      for(const motion of moving)motion.cancel();
      moving.clear();
      const frame=stage.getBoundingClientRect();
      const exit=stage.querySelector('.ich-photo-exit');
      exit?.remove();
      for(const [i,side] of [left,right].entries()){
        const img=images[i*2];
        side.button.hidden=!img;
        if(img){img.alt='';side.image.replaceWith(img);side.image=img;}
      }
      place(index,images[1]);
      if(!animate)return;
      const timing={duration:360,fill:'backwards',easing:'cubic-bezier(.22,.68,.25,1)'};
      const layer=el('div',{class:'ich-photo-exit','aria-hidden':'true'});
      stage.append(layer);
      const boxes=images.map(img=>img&&bounds(img));
      const offset=(from,to)=>`translate(${from.x+from.width/2-to.x-to.width/2}px,${from.y+from.height/2-to.y-to.height/2}px) scale(${Math.min(from.width/to.width,from.height/to.height)})`;
      for(const [i,img] of images.entries()){
        const box=boxes[i];
        if(!box?.width)continue;
        const start=old[ids.indexOf(targets[i])];
        const from=start?.width?offset(start,box):`translateX(${direction*36}px)`;
        moving.add(img.animate([{transform:from,opacity:0},{opacity:1,offset:.75},{transform:'none',opacity:1}],timing));
      }
      for(const [i,img] of slots.entries()){
        const box=old[i];
        if(!box.width||img.isConnected)continue;
        const end=boxes[targets.indexOf(ids[i])];
        img.className='';img.alt='';
        Object.assign(img.style,{left:box.left-frame.left+'px',top:box.top-frame.top+'px',width:box.width+'px',height:box.height+'px',opacity:i===1?1:.65});
        layer.append(img);
        const to=end?.width?offset(end,box):`translateX(${-direction*36}px)`;
        moving.add(img.animate([{transform:'none',opacity:i===1?1:.65},{transform:to,opacity:0}],{...timing,fill:'forwards'}));
      }
      return Promise.allSettled([...moving].map(m=>m.finished)).then(()=>layer.remove());
    }
    async function select(index,scroll=false,direction=Math.sign(index-current)){
      if(!photos[index]||failed.has(index)||index===shown&&current===shown)return;
      current=index;
      const photo=photos[index];
      const selected=++revision;
      const active=()=>revision===selected&&container.isConnected;
      previous.disabled=index===0;
      next.disabled=index===photos.length-1;
      const load=p=>decoded(local(p),national&&p.src.startsWith('https:'));
      const count=photos.length-failed.size;
      const pair=[count>2?photos[adjacent(index,-1)]:null,count>1?photos[adjacent(index,1)]:null];
      if(national&&count===2&&adjacent(index,-1)<index)pair.reverse();
      const neighbors=pair.map(p=>(!domestic||national)&&p?load(p):Promise.resolve(null));
      const images=[null,await load(photo),null];
      if(!active())return;
      if(!national)[images[0],images[2]]=await Promise.all(neighbors);
      if(!active())return;
      const high=domestic&&!(national&&photo.id)?null:decoded('https://ich.unesco.org/img/photo/thumb/'+encodeURIComponent(photo.id)+'-'+(photo.officialSize||'HUG')+'.webp',true);
      if(!images[1])images[1]=await high;
      if(!active())return;
      if(!images[1]){
        if(national){
          failed.add(index);
          rail.children[index].hidden=true;
          const nextIndex=adjacent(index,direction<0?-1:1);
          if(nextIndex!==index)return select(nextIndex,true,direction);
        }
        if(shown<0)fallback();
        else{current=shown;previous.disabled=shown===0;next.disabled=shown===photos.length-1;}
        return;
      }
      if(national)rail.children[index].hidden=false;
      if(national){
        container.removeAttribute('aria-busy');
        stage.classList.toggle('ich-photo-pair',count===2);
      }
      const settled=transition(index,images,direction);
      shown=index;
      // An external neighbor must never delay the main image or overwrite a later selection.
      if(national)neighbors.forEach(async(pending,i)=>{
        const image=await pending;
        if(!active()||!image||failed.has(photos.indexOf(pair[i])))return;
        const side=i?right:left;
        image.alt='';
        side.image.replaceWith(image);
        side.image=image;
        side.button.hidden=false;
      });
      expand.disabled=false;
      credit.textContent=photo.credit||'';
      if(domestic){
        captions.forEach((node,i)=>node.hidden=i!==index);
        captions[index].append(album.sources.get(photo.url));
        original.textContent=photo.site+' ↗';
      }
      updatePaging(index);
      original.href=domestic?photo.url:'https://ich.unesco.org/en/photo-pop-up-00973?photoID='+encodeURIComponent(photo.id);
      if(lightboxImage){
        lightboxImage.src=main.src;
        lightboxImage.alt=main.alt;
        updateInfo(lightboxImage.closest('dialog').querySelector('.ap-image-info'));
      }
      for(const [i,button] of [...rail.children].entries())button.setAttribute('aria-pressed',String(i===index));
      if(scroll){
        const button=rail.children[index];
        const left=button.getBoundingClientRect().left-rail.getBoundingClientRect().left;
        if(left<0)rail.scrollLeft+=left;
        else if(left+button.offsetWidth>rail.clientWidth)rail.scrollLeft+=left+button.offsetWidth-rail.clientWidth;
      }
      const [full]=await Promise.all([high,settled]);
      if(!active()||!full||full.naturalWidth<=main.naturalWidth)return;
      // Keep the local aspect ratio while the larger file takes over.
      full.style.aspectRatio=main.naturalWidth+' / '+main.naturalHeight;
      place(index,full);
      if(lightboxImage)lightboxImage.src=main.src;
    }
    function updateInfo(info){
      info.replaceChildren(el('strong',{class:'ap-image-title',text:main.alt}),
        el('div',{class:'ap-image-rights'},[el('span',{text:credit.textContent}),original.cloneNode(true)]));
    }
    for(const [index] of photos.entries()){
      const button=el('button',{type:'button','aria-label':'查看第 '+(index+1)+' 张照片'});
      if(national){
        button.title=photos[index].caption;
        const thumb=el('img',{alt:'',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'});
        // A slow host must not block the entire cover. Respect explicit selections.
        thumb.onload=()=>{
          if(shown<0&&revision===1&&requested<0&&index!==current&&index<4){
            setTimeout(()=>{
              if(shown<0&&revision===1&&container.isConnected)select(index,true);
            },750);
          }
        };
        thumb.onerror=()=>{
          if(index===shown||photos[index].id)return;
          button.hidden=true;
          if(index!==current){
            failed.add(index);
            if(shown>=0)updatePaging(shown);
          }
        };
        thumb.src=photos[index].src;
        button.append(thumb);
      }else if(domestic){
        button.title=photos[index].caption;
        button.style.backgroundImage='url("'+photos[index].src+'")';
        button.style.backgroundSize='cover';
        button.style.backgroundPosition='center';
      }else{
        button.style.backgroundImage='url("'+base+'galleries/'+sheet+'")';
        button.style.backgroundSize=columns*100+'% '+rows*100+'%';
        const x=columns===1?0:100*(index%columns)/(columns-1);
        const y=rows===1?0:100*Math.floor(index/columns)/(rows-1);
        button.style.backgroundPosition=x+'% '+y+'%';
      }
      button.onclick=()=>select(index,true);
      rail.append(button);
    }
    previous.onclick=()=>select(adjacent(current,-1),true,-1);
    next.onclick=()=>select(adjacent(current,1),true,1);
    expand.onclick=()=>{
      const enlarged=el('img',{alt:main.alt,draggable:'false',referrerpolicy:'no-referrer'});
      enlarged.src=main.src;
      const fallback=local(photos[shown]);
      enlarged.onerror=()=>{enlarged.onerror=null;enlarged.src=fallback;};
      lightboxImage=enlarged;
      const viewport=el('div',{class:'ap-lightbox-stage',tabindex:'0','aria-label':'放大后可拖动图片'},[enlarged]);
      const close=el('button',{class:'ap-lightbox-close',type:'button','aria-label':'关闭全屏查看',text:'×'});
      const controls=el('div',{class:'ap-image-controls'},[
        ...[['out','−','缩小图片'],['reset','适应窗口','适应窗口'],['in','+','放大图片']].map(
          ([key,text,label])=>el('button',{type:'button','data-image-zoom':key,'aria-label':label,text})
        )
      ]);
      const info=el('div',{class:'ap-image-info'});
      updateInfo(info);
      viewport.autofocus=true;
      const dialog=el('dialog',{class:'ap-lightbox','data-mode':'image','aria-label':'媒体全屏查看'},[
        el('div',{class:'ap-lightbox-shell'},[close,viewport,info,controls])
      ]);
      container.append(dialog);
      openDialog(dialog);
      const cleanup=mountImageView(viewport,enlarged,controls);
      const dismiss=()=>closeDialog(dialog);
      close.onclick=dismiss;
      bindDialogMotion(dialog);
      window.addEventListener('hashchange',dismiss,{once:true});
      dialog.addEventListener('keydown',event=>{
        if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
          event.preventDefault();
          const step=event.key==='ArrowLeft'?-1:1;
          select(adjacent(current,step),true,step);
        }
      });
      dialog.onclose=()=>{
        window.removeEventListener('hashchange',dismiss);
        if(lightboxImage===enlarged)lightboxImage=null;
        cleanup();
        dialog.remove();
      };
    };
    stage.addEventListener('click',event=>{if(event.target===main&&shown>=0)expand.click();});
    const requested=photoId?photos.findIndex(photo=>photo.id===photoId):-1;
    expand.disabled=true;
    if(national)captions.forEach(node=>node.hidden=true);
    select(Math.max(0,requested));
    container.replaceChildren(
      el('div',{class:'ap-image-gallery'},photos.length>1?[stage,rail]:[stage]),
      el('figcaption',{class:'ap-caption ich-photo-caption'},[
        ...(photos.length>1?[el('span',{class:'ich-photo-paging'},[previous,counter,next])]:[]),
        ...(domestic?captions:[credit,original])
      ])
    );
    if(requested>=0){rail.scrollLeft=rail.children[requested].offsetLeft-rail.children[0].offsetLeft;container.scrollIntoView({block:'center'});}
  }catch{
    if(container.isConnected)fallback();
  }
}
