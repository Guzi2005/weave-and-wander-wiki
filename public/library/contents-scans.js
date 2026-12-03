const escape = value => String(value ?? '').replace(/[&<>"']/g, ch =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));

export function contentsScansHTML(scans = []) {
  const thumbnails = scans.filter(scan => scan?.image).map((scan, index) =>
    `<button type="button" aria-haspopup="dialog" aria-label="打开第 ${index+1} 张目录扫描页"><img loading="lazy" src="${escape(scan.image)}" alt=""></button>`
  ).join('');
  return thumbnails ? `<section class="contents-scans" aria-label="原书目录页"><h3>原书目录页</h3><div class="contents-scan-strip">${thumbnails}</div></section>` : '';
}

export function mountContentsScans(root, signal) {
  root.addEventListener('click', event => {
    const button = event.target.closest('.contents-scan-strip button');
    if (!button) return;
    const thumbs = [...button.parentElement.querySelectorAll('img')];
    const dialog = document.createElement('dialog');
    dialog.className = 'contents-reader';
    dialog.setAttribute('aria-label','原书目录页');
    dialog.innerHTML = '<button class="contents-reader-close" type="button" aria-label="关闭目录扫描页" autofocus>×</button><div class="contents-reader-pages" tabindex="0" role="region" aria-label="连续扫描页"></div>';
    const pages = dialog.lastElementChild;
    const images = thumbs.map((thumb,index) => {
      const image = new Image();
      image.alt = '原书目录扫描页 '+(index+1);
      if (thumb.naturalWidth) {
        image.width = thumb.naturalWidth;
        image.height = thumb.naturalHeight;
      }
      image.src = thumb.src;
      pages.append(image);
      return image;
    });
    const close = () => dialog.close();
    dialog.firstElementChild.onclick = close;
    dialog.onclick = e => { if (e.target === dialog) close(); };
    dialog.addEventListener('close', () => {
      signal?.removeEventListener('abort',close);
      dialog.remove();
      if (button.isConnected) button.focus({preventScroll:true});
    }, {once:true});
    signal?.addEventListener('abort',close,{once:true});
    document.body.append(dialog);
    dialog.showModal();
    const index = thumbs.indexOf(button.firstElementChild);
    const align = () => {
      if (dialog.open) pages.scrollTop = images[index].offsetTop - images[0].offsetTop;
    };
    if (images.slice(0,index).every(img => img.width)) align();
    else Promise.allSettled(images.slice(0,index).map(img => img.decode())).then(align);
  }, {signal});
}
