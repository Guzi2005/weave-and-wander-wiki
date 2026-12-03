import {parsePalette} from '../skirt-model.js';
import {assetImagePath} from '../../library/asset-color-source.js';
import {defaultSampleArea, extractBands} from './extract.js';

const format = value => Number(value.toPrecision(4)).toString();

export function mountIrisLoom(host, {palette, onChange, sourceImage, sourceName}) {
  let stripes = parsePalette(palette).stripes;
  let selected = 0, vertical = false, drag = null, pixels = null, revision = 0;
  let crop = null, cropDrag = null;
  const abort = new AbortController();
  host.innerHTML = `<section class="irisloom" tabindex="-1" aria-label="IrisLoom 条带纹样编辑器">
    <div class="il-surface">
      <header class="il-head"><h2>纹样预览</h2><div class="il-history" role="group" aria-label="编辑历史">
        <button type="button" data-il-act="undo" title="撤销（Ctrl / ⌘ + Z）">撤销</button>
        <button type="button" data-il-act="redo" title="重做（Ctrl / ⌘ + Shift + Z）">重做</button></div>
        <div class="il-directions" role="group" aria-label="预览方向">
        <button type="button" data-il-dir="horizontal" aria-pressed="true">横纹</button>
        <button type="button" data-il-dir="vertical" aria-pressed="false">竖纹</button></div></header>
      <div class="il-stage"><canvas aria-label="选取条带或拖动分界以调整宽度"></canvas>
        <div class="il-handles"></div></div>
      <div class="il-reference" hidden><div class="il-reference-frame">
        <canvas aria-label="参考图：点按为当前条带取色，拖动框选取纹范围"></canvas><span class="il-crop"></span>
      </div></div>
      <div class="il-ruler"><span>0%</span><span>25</span><span>50</span><span>75</span><span>100%</span></div>
      <div class="il-band-list" role="group" aria-label="选择条带"></div>
      <p class="il-hint">拖动色带分界调整宽度，也可聚焦分界后按方向键。</p>
    </div>
    <aside class="il-controls"><h2>条带设置</h2>
      <div class="il-selected"><label class="il-chip"><input type="color" aria-label="当前条带颜色"></label>
        <div><strong data-il-title></strong><output data-il-hex></output></div></div>
      <label class="il-weight">宽度权重 <input type="number" min="0" max="10000" step="any"></label>
      <div class="il-percent"><span>纹样占比</span><strong></strong></div>
      <div class="il-actions"><button type="button" data-il-act="back">前移</button><button type="button" data-il-act="forward">后移</button>
        <button type="button" data-il-act="add">插入条带</button><button type="button" data-il-act="remove">移除</button></div>
      <div class="il-image"><h2>图像取纹</h2><label class="il-file">选择参考图<input aria-label="选择参考图" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"></label>
        <div class="il-sampling" hidden><label>色带归并 <input type="range" min="0" max="100" value="40"></label><button type="button" data-il-act="reset-crop">重置范围</button><button type="button" data-il-act="extract">重新提取</button></div>
        <p role="status"></p></div>
    </aside></section>`;
  const root = host.firstElementChild;
  const find = selector => root.querySelector(selector);
  const listen = (node, type, handler) => node.addEventListener(type, handler, {signal:abort.signal});
  const canvas = find('canvas'), stage = find('.il-stage'), handles = find('.il-handles');
  const reference = find('.il-reference'), imageFrame = find('.il-reference-frame');
  const sourceCanvas = imageFrame.querySelector('canvas');
  const list = find('.il-band-list'), weight = find('[type=number]'), color = find('[type=color]');
  const total = () => stripes.reduce((sum, band) => sum + band.weight, 0);
  const share = index => stripes[index].weight / total() * 100;
  const snapshot = () => ({palette:parsePalette({stripes}), selected});
  const history = [snapshot()];
  let cursor = 0, editingColor = false;
  function syncHistory() {
    find('[data-il-act=undo]').disabled = cursor === 0;
    find('[data-il-act=redo]').disabled = cursor === history.length - 1;
  }
  function publish(colorInput = false) {
    const next = snapshot();
    const previous = history[cursor].palette.stripes;
    const changed = previous.length !== stripes.length || previous.some((band, i) =>
      band.color !== stripes[i].color || band.weight !== stripes[i].weight);
    if (changed) {
      if (colorInput && editingColor) history[cursor] = next;
      else {
        history.splice(++cursor, Infinity, next);
        if (history.length > 100) { history.shift(); cursor--; }
      }
      syncHistory();
      onChange(parsePalette(next.palette));
    }
    editingColor = colorInput && (changed || editingColor);
  }
  function travel(step) {
    const entry = history[cursor + step];
    if (!entry || drag || cropDrag) return;
    cursor += step;
    editingColor = false;
    stripes = parsePalette(entry.palette).stripes;
    selected = entry.selected;
    render();
    onChange(parsePalette(entry.palette));
    if (!root.contains(document.activeElement)) root.focus({preventScroll:true});
    find('[role=status]').textContent = step < 0 ? '已撤销。' : '已重做。';
  }
  listen(root,'keydown', event => {
    if (event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey) ||
        event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    const step = key === 'y' || event.shiftKey ? 1 : -1;
    if (!history[cursor + step]) return;
    event.preventDefault();
    travel(step);
  });

  function limits(index) {
    const pair = stripes[index].weight + stripes[index + 1].weight;
    const minimum = Math.min(0.000001, pair / 1000, stripes[index].weight, stripes[index + 1].weight);
    return {pair, min:Math.max(minimum, pair - 10000), max:Math.min(10000, pair - minimum)};
  }
  function paint() {
    const {width, height} = stage.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    const sum = total();
    let pos = 0;
    stripes.forEach((stripe, i) => {
      const start = Math.round(pos / sum * (vertical ? w : h));
      pos += stripe.weight;
      const end = Math.round(pos / sum * (vertical ? w : h));
      ctx.fillStyle = stripe.color;
      if (vertical) ctx.fillRect(start, 0, end - start, h);
      else ctx.fillRect(0, start, w, end - start);
      const grip = handles.querySelector('[data-il-seam="'+i+'"]');
      if (grip) {
        grip.style.setProperty('--il-stop', (100 * pos / sum) + '%');
        grip.setAttribute('aria-valuenow', format(100 * pos / sum));
        grip.setAttribute('aria-valuetext', format(100 * pos / sum) + '%');
      }
    });
  }
  function syncControls() {
    const band = stripes[selected];
    color.value = band.color;
    find('.il-chip').style.backgroundColor = band.color;
    find('[data-il-title]').textContent = '第 ' + (selected + 1) + ' / ' + stripes.length + ' 条';
    find('[data-il-hex]').textContent = band.color.toUpperCase();
    weight.value = String(band.weight);
    find('.il-percent strong').textContent = format(share(selected)) + '%';
    for (const [key, disabled] of Object.entries({back:!selected,forward:selected === stripes.length - 1,add:stripes.length >= 64,remove:stripes.length === 1})) {
      find('[data-il-act="'+key+'"]').disabled = disabled;
    }
  }
  function render() {
    root.dataset.direction = vertical ? 'vertical' : 'horizontal';
    root.querySelectorAll('[data-il-dir]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.ilDir === root.dataset.direction)));
    list.replaceChildren();
    handles.replaceChildren();
    stripes.forEach((band, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.ilIndex = i;
      btn.style.setProperty('--il-color', band.color);
      btn.setAttribute('aria-label', '选择第 ' + (i + 1) + ' 条，' + band.color);
      btn.setAttribute('aria-pressed', String(selected === i));
      btn.textContent = i + 1;
      list.append(btn);
      if (i === stripes.length - 1 || (i !== selected && i !== selected - 1)) return;
      const grip = document.createElement('button');
      grip.type = 'button';
      grip.dataset.ilSeam = i;
      grip.setAttribute('role', 'slider');
      grip.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical');
      grip.setAttribute('aria-label', '第 ' + (i+1) + '、' + (i+2) + ' 条之间的分界');
      grip.setAttribute('aria-valuemin', '0');
      grip.setAttribute('aria-valuemax', '100');
      handles.append(grip);
    });
    syncControls();
    syncHistory();
    paint();
    fitReference();
  }

  function moveSeam(index, next, bounds) {
    const a = Math.max(bounds.min, Math.min(bounds.max, next));
    const b = bounds.pair - a;
    if (!(a > 0 && b > 0)) return;
    stripes[index].weight = a;
    stripes[index + 1].weight = b;
    syncControls();
    paint();
  }
  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return vertical ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height;
  }
  listen(stage, 'pointerdown', event => {
    if (drag || event.button !== 0) return;
    const fraction = position(event), sum = total(), grip = event.target.closest('[data-il-seam]');
    let index = stripes.length - 1, nearest = -1, best = Infinity, pos = 0;
    for (let i = 0; i < stripes.length; i++) {
      pos += stripes[i].weight / sum;
      if (fraction <= pos && index === stripes.length - 1) index = i;
      if (i < stripes.length - 1 && Math.abs(fraction - pos) < best) {
        best = Math.abs(fraction - pos);
        nearest = i;
      }
    }
    const near = best * (vertical ? stage.clientWidth : stage.clientHeight) <= 7;
    const seam = grip ? Number(grip.dataset.ilSeam) : near ? nearest : -1;
    if (seam < 0) { selected = index; history[cursor].selected = selected; render(); return; }
    selected = [seam, seam + 1].includes(selected) ? selected : seam;
    history[cursor].selected = selected;
    render();
    const activeGrip = handles.querySelector('[data-il-seam="'+seam+'"]');
    activeGrip?.focus({preventScroll:true});
    event.preventDefault();
    drag = {index:seam, fraction, start:stripes[seam].weight, bounds:limits(seam), sum, id:event.pointerId};
    stage.setPointerCapture(event.pointerId);
  });
  listen(stage, 'pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    moveSeam(drag.index, drag.start + (position(event) - drag.fraction) * drag.sum, drag.bounds);
  });
  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (event.type === 'pointercancel') moveSeam(drag.index, drag.start, drag.bounds);
    const changed = stripes[drag.index].weight !== drag.start;
    drag = null;
    if (changed) publish();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(stage, type, finish);
  listen(handles, 'keydown', event => {
    const direction = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1}[event.key];
    if (!direction) return;
    event.preventDefault();
    const index = Number(event.target.dataset.ilSeam);
    moveSeam(index, stripes[index].weight + direction * total() * (event.shiftKey ? 0.05 : 0.005), limits(index));
    publish();
  });
  listen(color, 'input', () => {
    stripes[selected].color = color.value;
    list.children[selected].style.setProperty('--il-color', color.value);
    list.children[selected].setAttribute('aria-label','选择第 ' + (selected + 1) + ' 条，' + color.value);
    syncControls();
    paint();
    publish(true);
  });
  listen(color, 'change', () => { editingColor = false; });
  listen(color, 'blur', () => { editingColor = false; });
  listen(weight, 'change', () => {
    const value = weight.valueAsNumber;
    if (!Number.isFinite(value) || value <= 0 || value > 10000) { syncControls(); return; }
    stripes[selected].weight = value;
    syncControls();
    paint();
    publish();
  });
  function extract() {
    stripes = extractBands(pixels, vertical, Number(find('[type=range]').value), crop || defaultSampleArea(vertical));
    selected = 0;
    render();
    publish();
    find('[role=status]').textContent = '已提取 ' + stripes.length + ' 条' + (vertical ? '竖纹。' : '横纹。');
  }
  function fitReference() {
    if (!pixels) return;
    const scale = Math.min(reference.clientWidth / pixels.width, reference.clientHeight / pixels.height);
    imageFrame.style.width = pixels.width * scale + 'px';
    imageFrame.style.height = pixels.height * scale + 'px';
    const {x,y,w,h} = crop || defaultSampleArea(vertical);
    Object.assign(find('.il-crop').style, {
      left:x*100+'%', top:y*100+'%', width:w*100+'%', height:h*100+'%'
    });
  }
  function imagePoint(event) {
    const rect = imageFrame.getBoundingClientRect();
    const unit = n => Math.max(0, Math.min(1,n));
    return {x:unit((event.clientX-rect.left)/rect.width), y:unit((event.clientY-rect.top)/rect.height)};
  }
  listen(imageFrame, 'pointerdown', event => {
    if (cropDrag || !pixels || event.button !== 0) return;
    cropDrag = {id:event.pointerId, point:imagePoint(event), x:event.clientX, y:event.clientY, previous:crop, moved:false};
    imageFrame.setPointerCapture(event.pointerId);
  });
  listen(imageFrame, 'pointermove', event => {
    if (!cropDrag || cropDrag.id !== event.pointerId) return;
    cropDrag.moved ||= Math.hypot(event.clientX - cropDrag.x, event.clientY - cropDrag.y) > 4;
    if (!cropDrag.moved) return;
    const from = cropDrag.point, to = imagePoint(event);
    crop = {x:Math.min(from.x,to.x), y:Math.min(from.y,to.y), w:Math.abs(from.x-to.x), h:Math.abs(from.y-to.y)};
    fitReference();
  });
  function endSample(event) {
    if (!cropDrag || event.pointerId !== cropDrag.id) return;
    if (event.type !== 'pointerup') { crop = cropDrag.previous; fitReference(); }
    else if (cropDrag.moved) find('[role=status]').textContent = '取纹范围已更新，点击“重新提取”应用。';
    else {
      const {x,y} = cropDrag.point;
      const row = Math.min(pixels.height - 1, Math.floor(y * pixels.height));
      const col = Math.min(pixels.width - 1, Math.floor(x * pixels.width));
      const index = 4 * (row * pixels.width + col);
      if (pixels.data[index + 3]) {
        stripes[selected].color = '#' + Array.from(pixels.data.slice(index, index + 3), n => n.toString(16).padStart(2,'0')).join('');
        render(); publish();
        find('[role=status]').textContent = '已从参考图为第 ' + (selected+1) + ' 条取色。';
      } else find('[role=status]').textContent = '此处透明，请选取有颜色的区域。';
    }
    cropDrag = null;
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(imageFrame,type,endSample);
  listen(root, 'click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.ilIndex !== undefined) {
      selected = Number(button.dataset.ilIndex);
      history[cursor].selected = selected;
      render();
      list.children[selected].focus({preventScroll:true});
      return;
    }
    if (button.dataset.ilDir) { vertical = button.dataset.ilDir === 'vertical'; render(); return; }
    const action = button.dataset.ilAct;
    if (!action) return;
    if (action === 'undo' || action === 'redo') { travel(action === 'undo' ? -1 : 1); return; }
    if (action === 'reset-crop') { crop = null; fitReference(); find('[role=status]').textContent = '已恢复中央取样范围，点击“重新提取”应用。'; return; }
    if (action === 'extract') {
      try { extract(); } catch (error) { find('[role=status]').textContent = error.message; }
      return;
    }
    if (action === 'add') {
      const band = stripes[selected];
      stripes.splice(selected + 1, 0, {color:band.color, weight:band.weight});
      selected++;
    } else if (action === 'remove') {
      stripes.splice(selected, 1);
      selected = Math.min(selected, stripes.length - 1);
    } else {
      const next = selected + (action === 'back' ? -1 : 1);
      [stripes[selected], stripes[next]] = [stripes[next], stripes[selected]];
      selected = next;
    }
    render(); publish();
  });
  async function loadReference(url, name) {
    const request = ++revision, initial = history[cursor];
    find('[role=status]').textContent = '正在读取参考图…';
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (request !== revision) return;
      const scale = Math.min(1, 400 / Math.max(image.naturalWidth, image.naturalHeight));
      const offscreen = document.createElement('canvas');
      offscreen.width = Math.max(1, Math.round(image.naturalWidth * scale));
      offscreen.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = offscreen.getContext('2d');
      ctx.drawImage(image, 0, 0, offscreen.width, offscreen.height);
      pixels = ctx.getImageData(0, 0, offscreen.width, offscreen.height);
      crop = null;
      sourceCanvas.width = pixels.width;
      sourceCanvas.height = pixels.height;
      sourceCanvas.getContext('2d').putImageData(pixels,0,0);
      sourceCanvas.setAttribute('aria-label', (name || '参考图') + '。点按为当前条带取色，拖动框选取纹范围。');
      reference.hidden = false;
      root.classList.add('il-has-source');
      find('.il-hint').textContent = '在参考图上拖选范围，点按为当前条带取色。拖动纹样分界调整宽度。';
      fitReference();
      find('.il-sampling').hidden = false;
      if (history[cursor] === initial && !drag) extract();
      else find('[role=status]').textContent = '参考图已就绪，可重新提取条带。';
    } catch (error) {
      if (request === revision) find('[role=status]').textContent = error.message === '取样区域没有可见颜色。' ? error.message : '无法读取参考图，请选择其他图片。';
    }
  }
  listen(find('[type=file]'), 'change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const url = URL.createObjectURL(file);
    try { await loadReference(url, file.name); }
    finally { URL.revokeObjectURL(url); }
  });
  const observer = new ResizeObserver(() => { paint(); fitReference(); });
  observer.observe(stage);
  observer.observe(reference);
  render();
  const initialImage = assetImagePath(sourceImage);
  if (initialImage) void loadReference(initialImage, sourceName);
  const cleanup = () => { revision++; abort.abort(); observer.disconnect(); root.remove(); };
  cleanup.replacePalette = next => {
    const replacement = parsePalette(next);
    revision++;
    drag = null;
    stripes = replacement.stripes;
    selected = 0;
    render();
    publish();
  };
  return cleanup;
}
