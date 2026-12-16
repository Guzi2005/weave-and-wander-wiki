function download(canvas, name, status) {
  canvas.toBlob(blob=>{
    if (!blob) { status.textContent='生成 PNG 失败，请重试'; return; }
    const a=document.createElement('a');
    a.download=name+'.png';
    a.href=URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
}

export function showFigureSheet(capture) {
  if (!document.querySelector('link[data-figure-style]')) {
    const link=document.createElement('link');
    link.rel='stylesheet';
    link.href='/library/figure-sheet.css';
    link.dataset.figureStyle='';
    document.head.append(link);
  }
  const dialog=document.createElement('dialog');
  dialog.className='figure-sheet';
  dialog.setAttribute('aria-label','小人四视图');
  dialog.innerHTML=`<header><strong>四视图</strong><button type="button" aria-label="关闭">×</button></header>
    <div class="figure-faces"></div>
    <footer><small role="status">正在拍摄…</small><button type="button" disabled>下载整张 PNG</button></footer>`;
  const close=()=>dialog.close();
  dialog.querySelector('header button').onclick=close;
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.onclick=e=>{
    if (e.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom) close();
  };
  document.body.append(dialog);
  dialog.showModal();
  const status=dialog.querySelector('small'), save=dialog.querySelector('footer button');
  try {
    const images=capture();
    const {width,height}=images[0].canvas;
    for (const {label,canvas} of images) {
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label','下载'+label+' PNG');
      button.append(canvas,label+' ↓');
      button.onclick=()=>download(canvas,'小人·'+label,status);
      dialog.querySelector('.figure-faces').append(button);
    }
    status.textContent='同尺度正交投影 · 透明背景 · 点击单张下载';
    save.disabled=false;
    save.onclick=()=>{
      const sheet=document.createElement('canvas');
      sheet.width=width*images.length; sheet.height=height;
      const ctx=sheet.getContext('2d');
      images.forEach(({canvas},i)=>ctx.drawImage(canvas,width*i,0));
      download(sheet,'小人·四视图',status);
    };
  } catch (error) {
    status.textContent=error.message;
  }
  return dialog;
}
