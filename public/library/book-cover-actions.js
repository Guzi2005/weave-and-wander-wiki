import {lineIcon} from './line-icons.js';
import {chooseCover} from './cover-upload.js';

// The selected File stays in memory until the administrator confirms the preview.
export function mountCoverActions(book,bar,zoom){
  const url=(thumb=book.querySelector('[data-cover-id][aria-pressed="true"]'))=>
    '/admin-book.html?book='+encodeURIComponent(thumb?.dataset.coverId||book.dataset.bookId);
  const area=zoom?.closest('.ap-stage')||book;
  const open=file=>{
    const dialog=document.createElement('dialog');
    dialog.className='book-cover-modal';
    const frame=document.createElement('iframe');
    frame.title=dialog.ariaLabel=file?'上传封面':'编辑封面';
    frame.src=url()+'&modal=1'+(file?'&upload=1':'');
    const events=new AbortController();
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
      if(event.data==='cover-ready'&&file)frame.contentWindow.postMessage({file},location.origin);
      if(event.data==='cover-cancel')dialog.close();
      if(event.data==='cover-saved'){dialog.close();location.reload();}
    },{signal:events.signal});
    dialog.onclose=()=>{events.abort();dialog.remove();};
    window.addEventListener('hashchange',()=>dialog.close(),{once:true,signal:events.signal});
    dialog.append(frame);
    document.body.append(dialog);
    dialog.showModal();
  };
  for(const upload of [true,false]){
    const link=document.createElement(upload?'button':'a');
    if(upload)link.type='button';
    else {
      link.href=url();
      book.querySelector('.ap-thumbnails')?.addEventListener('click',event=>{
        const thumb=event.target.closest('[data-media-index]');
        if(thumb)link.href=url(thumb);
      });
    }
    link.className=zoom?'ap-expand '+(upload?'ap-upload-cover':'ap-edit-cover'):'ap-download-icon';
    link.title=link.ariaLabel=upload?'上传封面':'编辑封面';
    link.innerHTML=lineIcon(upload?'upload':'scissors');
    link.onclick=event=>{
      if(!upload&&(event.ctrlKey||event.metaKey||event.shiftKey))return;
      event.preventDefault();event.stopPropagation();
      if(upload)chooseCover(open);else open();
    };
    if(zoom)zoom.before(link);else bar.append(link);
  }
  area.addEventListener('dragover',event=>{
    if(!event.dataTransfer.types.includes('Files'))return;
    event.preventDefault();
    event.dataTransfer.dropEffect='copy';
    area.classList.add('is-cover-drop');
  });
  area.addEventListener('dragleave',event=>{
    if(!area.contains(event.relatedTarget))area.classList.remove('is-cover-drop');
  });
  area.addEventListener('drop',event=>{
    area.classList.remove('is-cover-drop');
    if(!event.dataTransfer.files.length)return;
    event.preventDefault();event.stopPropagation();
    open(event.dataTransfer.files[0]);
  });
}
