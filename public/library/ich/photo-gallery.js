import {mountImageView} from '../image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from '../lightbox-motion.js';

const base='/assets/ich-photos/';

export async function mountPhotoGallery(container,entry,el,photoId){
  try {
    const response=await fetch(base+'galleries/'+entry.id+'.json');
    if(!response.ok)throw new Error('Gallery unavailable');
    const {photos,columns,rows,sheet}=await response.json();
    if(!container.isConnected || !photos.length)return;
    let main=el('img',{class:'ich-main-photo',decoding:'async'});
    const expand=el('button',{class:'ap-expand',type:'button','aria-label':'全屏查看图片',text:'⛶'});
    const flank=(step,label)=>{
      const image=el('img',{alt:'',decoding:'async'});
      const button=el('button',{class:'ich-neighbor',type:'button','aria-label':label},[image]);
      button.onclick=()=>select((current+step+photos.length)%photos.length,true);
      return {button,image};
    };
    const left=flank(-1,'查看前一张'),right=flank(1,'查看后一张');
    const stage=el('div',{class:'ap-stage ich-photo-stage'},[left.button,main,right.button,expand]);
    const local=photo=>base+'images/'+photo.id+'.webp';
    const rail=el('div',{class:'ap-thumbnails',role:'group','aria-label':'选择照片'});
    const counter=el('span',{'aria-live':'polite'});
    const credit=el('span',{class:'ich-photo-credit'});
    const original=el('a',{text:'UNESCO 照片页 ↗',target:'_blank',rel:'noopener noreferrer'});
    const previous=el('button',{type:'button','aria-label':'上一张照片',text:'←'});
    const next=el('button',{type:'button','aria-label':'下一张照片',text:'→'});
    let current=0,revision=0,lightboxImage=null;
    function select(index,scroll=false){
      current=index;
      const photo=photos[index];
      const selected=++revision;
      main.src=local(photo);
      left.button.hidden=photos.length<3;
      right.button.hidden=photos.length<2;
      if(!left.button.hidden)left.image.src=local(photos[(index+photos.length-1)%photos.length]);
      if(!right.button.hidden)right.image.src=local(photos[(index+1)%photos.length]);
      const full=new Image();
      full.decoding='async';
      full.referrerPolicy='no-referrer';
      full.onload=()=>{
        if(revision!==selected||!container.isConnected)return;
        if(main.naturalWidth>=full.naturalWidth)return;
        full.className=main.className;
        full.alt=main.alt;
        full.onload=null;
        main.replaceWith(full);
        main=full;
        if(lightboxImage)lightboxImage.src=full.src;
      };
      full.fetchPriority='high';
      full.src='https://ich.unesco.org/img/photo/thumb/'+encodeURIComponent(photo.id)+'-'+(photo.officialSize||'HUG')+'.webp';
      main.alt=entry.titleZh+' · 照片 '+(index+1);
      credit.textContent=photo.credit;
      counter.textContent=(index+1)+' / '+photos.length;
      original.href='https://ich.unesco.org/en/photo-pop-up-00973?photoID='+encodeURIComponent(photo.id);
      previous.disabled=index===0;
      next.disabled=index===photos.length-1;
      for(const [i,button] of [...rail.children].entries())button.setAttribute('aria-pressed',String(i===index));
      if(scroll){
        const button=rail.children[index];
        const left=button.getBoundingClientRect().left-rail.getBoundingClientRect().left;
        if(left<0)rail.scrollLeft+=left;
        else if(left+button.offsetWidth>rail.clientWidth)rail.scrollLeft+=left+button.offsetWidth-rail.clientWidth;
      }
    }
    for(const [index] of photos.entries()){
      const button=el('button',{type:'button','aria-label':'查看第 '+(index+1)+' 张照片'});
      button.style.backgroundImage='url("'+base+'galleries/'+sheet+'")';
      button.style.backgroundSize=columns*100+'% '+rows*100+'%';
      const x=columns===1?0:100*(index%columns)/(columns-1);
      const y=rows===1?0:100*Math.floor(index/columns)/(rows-1);
      button.style.backgroundPosition=x+'% '+y+'%';
      button.onclick=()=>select(index);
      rail.append(button);
    }
    previous.onclick=()=>select(current-1,true);
    next.onclick=()=>select(current+1,true);
    expand.onclick=()=>{
      const enlarged=el('img',{src:main.src,alt:main.alt,draggable:'false'});
      enlarged.referrerPolicy='no-referrer';
      const fallback=base+'images/'+photos[current].id+'.webp';
      enlarged.onerror=()=>{enlarged.onerror=null;enlarged.src=fallback;};
      lightboxImage=enlarged;
      const viewport=el('div',{class:'ap-lightbox-stage',tabindex:'0','aria-label':'放大后可拖动图片'},[enlarged]);
      const close=el('button',{class:'ap-lightbox-close',type:'button','aria-label':'关闭全屏查看',text:'×'});
      const controls=el('div',{class:'ap-image-controls'},[
        ...[['out','−','缩小图片'],['reset','适应窗口','适应窗口'],['in','+','放大图片']].map(
          ([key,text,label])=>el('button',{type:'button','data-image-zoom':key,'aria-label':label,text})
        )
      ]);
      const hint=el('p',{class:'ap-image-hint',text:'滚轮缩放 · 拖拽移动'});
      const dialog=el('dialog',{class:'ap-lightbox','data-mode':'image','aria-label':'媒体全屏查看'},[
        el('div',{class:'ap-lightbox-shell'},[close,viewport,hint,controls])
      ]);
      container.append(dialog);
      openDialog(dialog);
      const cleanup=mountImageView(viewport,enlarged,controls);
      const dismiss=()=>closeDialog(dialog);
      close.onclick=dismiss;
      bindDialogMotion(dialog);
      window.addEventListener('hashchange',dismiss,{once:true});
      dialog.onclose=()=>{
        window.removeEventListener('hashchange',dismiss);
        if(lightboxImage===enlarged)lightboxImage=null;
        cleanup();
        dialog.remove();
      };
    };
    stage.addEventListener('click',event=>{if(event.target===main)expand.click();});
    const requested=photos.findIndex(photo=>photo.id===photoId);
    select(Math.max(0,requested));
    container.replaceChildren(
      el('div',{class:'ap-image-gallery'},[stage,rail]),
      el('figcaption',{class:'ap-caption ich-photo-caption'},[
        el('span',{class:'ich-photo-paging'},[previous,counter,next]),credit,original
      ])
    );
    if(requested>=0){rail.scrollLeft=rail.children[requested].offsetLeft-rail.children[0].offsetLeft;container.scrollIntoView({block:'center'});}
  }catch{
    if(container.isConnected)container.replaceChildren(el('a',{href:entry.url+'#diaporama',text:'在 UNESCO 查看项目照片 ↗',target:'_blank',rel:'noopener noreferrer'}));
  }
}
