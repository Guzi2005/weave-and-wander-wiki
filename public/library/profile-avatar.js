// Sample opaque pixels of the cropped image. Chromatic accents carry more
// weight than white fabric or black linework when choosing the paper tint.
function matchingBackground(ctx) {
  const pixels = ctx.getImageData(0, 0, 256, 256).data;
  const hues = Array(12).fill(0);
  for (let y = 2; y < 256; y += 5) for (let x = 2; x < 256; x += 5) {
    const i = 4 * (y * 256 + x);
    const [r, g, b, alpha] = pixels.subarray(i, i + 4);
    const max = Math.max(r,g,b), chroma = max - Math.min(r,g,b);
    if (alpha < 150 || chroma < 14 || max < 45) continue;
    const hue = max === r ? (g-b)/chroma : max === g ? 2+(b-r)/chroma : 4+(r-g)/chroma;
    hues[Math.round((hue + 6) * 2) % 12] += chroma * alpha;
  }
  const strongest = Math.max(...hues);
  const hue = strongest ? hues.indexOf(strongest)*30 : 38;
  const offsets = [0, -22, 24, 155];
  return `hsl(${hue + offsets[Math.floor(Math.random()*offsets.length)]} ${strongest ? 20 : 9}% ${80 + Math.floor(Math.random()*6)}%)`;
}
function jpeg(source) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const side = Math.min(source.width, source.height);
  ctx.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, 256, 256);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = matchingBackground(ctx);
  ctx.fillRect(0, 0, 256, 256);
  return canvas.toDataURL('image/jpeg', .86);
}

export function mountProfileAvatar({stage, button, getViewer, getUser, saveAvatar}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'profile-avatar-picker';
  dialog.setAttribute('aria-label', '更换头像');
  dialog.innerHTML = `<form method="dialog"><h2>更换头像</h2><button value="close" aria-label="关闭">×</button></form>
    <img class="avatar-preview" alt="当前头像" hidden>
    <div class="avatar-actions"><button type="button" data-snapshot>形象快照</button>
    <button type="button" data-upload>上传图片</button></div>
    <input type="file" accept="image/jpeg,image/png,image/webp" hidden>
    <p role="status" aria-live="polite"></p>`;
  document.body.append(dialog);
  const preview = dialog.querySelector('img'), fileInput = dialog.querySelector('input');
  const snapshot = dialog.querySelector('[data-snapshot]'), upload = dialog.querySelector('[data-upload]');
  const status = dialog.querySelector('[role=status]');
  const controller = new AbortController();
  const listen = (node, event, callback) => node.addEventListener(event, callback, {signal:controller.signal});
  let activeId, attempted = false, pending = false, saved = '', error = '', generation = 0;
  let gesture, dragged = false;

  function render() {
    const source = getUser()?.avatar || saved;
    preview.hidden = !source;
    if (source && preview.getAttribute('src') !== source) preview.src = source;
    if (!source) preview.removeAttribute('src');
    snapshot.disabled = pending || !getViewer()?.state.modelReady;
    upload.disabled = pending;
    status.textContent = pending ? '正在保存…' : error;
  }

  async function persist(initial, makeImage) {
    if (pending || !activeId) return;
    const id = activeId, ticket = generation;
    pending = true;
    error = '';
    render();
    try {
      const image = await makeImage();
      if (generation !== ticket || getUser()?.id !== id || (initial && getUser().avatar)) return;
      const result = await saveAvatar(image, {initial});
      if (generation !== ticket || getUser()?.id !== id) return;
      saved = result?.avatar || image;
      if (!initial && dialog.open) dialog.close();
    } catch (err) {
      if (generation === ticket) error = err.message || '头像保存失败，请重试';
    } finally {
      if (generation === ticket) { pending = false; render(); }
    }
  }

  function modelImage() {
    const frame = getViewer()?.captureFrame();
    if (!frame) throw Error('三维形象尚未就绪');
    return jpeg(frame);
  }

  function refresh() {
    const user = getUser();
    if (activeId !== user?.id) {
      activeId = user?.id;
      generation++;
      pending = attempted = false;
      error = saved = '';
      if (dialog.open) dialog.close();
    }
    render();
    if (activeId && !user.avatar && !saved && !attempted && !pending &&
        stage.clientWidth && stage.clientHeight && getViewer()?.state.modelReady) {
      attempted = true;
      void persist(true, modelImage);
    }
  }
  const ready = new MutationObserver(refresh);
  ready.observe(stage, {attributes:true, attributeFilter:['data-model-ready']});
  const size = new ResizeObserver(refresh);
  size.observe(stage);

  listen(button, 'pointerdown', event => {
    if (!event.isPrimary) { dragged = true; return; }
    gesture = [event.clientX, event.clientY, event.pointerId];
    dragged = false;
  });
  function track(event) {
    if (gesture?.[2] === event.pointerId && Math.hypot(event.clientX - gesture[0], event.clientY - gesture[1]) > 5) dragged = true;
  }
  listen(button, 'pointermove', track);
  listen(button, 'pointerup', event => { track(event); gesture = null; });
  listen(button, 'pointercancel', () => { gesture = null; dragged = true; });
  listen(button, 'click', event => {
    if ((event.detail && dragged) || !getUser()) return;
    refresh();
    if (!dialog.open) dialog.showModal();
  });
  listen(snapshot, 'click', () => void persist(false, modelImage));
  listen(upload, 'click', () => fileInput.click());
  listen(fileInput, 'change', () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    void persist(false, async () => {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('请选择 JPEG、PNG 或 WebP 图片');
      if (file.size > 10 * 1024 * 1024) throw Error('请选择小于 10 MB 的图片');
      let bitmap;
      try {
        bitmap = await createImageBitmap(file);
        return jpeg(bitmap);
      } catch { throw Error('无法读取图片，请重新选择'); }
      finally { bitmap?.close(); }
    });
  });
  refresh();
  return {refresh, cleanup() {
    generation++;
    controller.abort();
    ready.disconnect();
    size.disconnect();
    dialog.remove();
  }};
}
