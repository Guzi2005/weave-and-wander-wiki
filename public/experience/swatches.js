import {assetImagePath} from '../library/asset-color-source.js';
import {nameDrawing} from './drawing-name.js';

export function parseColorSet(input) {
  if (input?.schema !== 'ww-color-set' || input.version !== 1 || !Array.isArray(input.colors)) {
    throw Error('配色卡格式无效。');
  }
  if (!input.colors.length || input.colors.length > 512) throw Error('配色卡可包含 1–512 种颜色。');
  const colors = input.colors.map(color => {
    if (typeof color !== 'string' || !/^#[\da-f]{6}$/i.test(color)) throw Error('配色卡需要六位 HEX 色值。');
    return color.toLowerCase();
  });
  if (new Set(colors).size !== colors.length) throw Error('配色卡中含有重复颜色。');
  const payload = {schema: 'ww-color-set', version: 1, colors};
  const sourceImage = assetImagePath(input.sourceImage);
  if (sourceImage) {
    payload.sourceImage = sourceImage;
    payload.sourceName = typeof input.sourceName === 'string' ? input.sourceName.trim().slice(0, 100) : '';
  }
  return payload;
}

// Render enumerated colors in equal cells, including sets too large for a stripe pattern.
export function swatchThumbnail(payload) {
  const {colors} = parseColorSet(payload);
  const columns = Math.ceil(Math.sqrt(colors.length * 1.5));
  const rows = Math.ceil(colors.length / columns);
  const cells = colors.map((color, i) =>
    `<rect x="${i % columns}" y="${Math.floor(i / columns)}" width="1" height="1" fill="${color}"/>`
  ).join('');
  return `<span class="xp-work-thumb" aria-hidden="true"><svg viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none">${cells}</svg></span>`;
}

export function mountSwatches({root, frame, shelf, drawing, sourceImage, sourceName, signal, notice, requestName = nameDrawing}) {
  let savedId = drawing, savedName;
  let referencePath = assetImagePath(sourceImage), referenceName = sourceName;
  let draft = null, editor, original;

  function openEditor(useOriginal) {
    original = useOriginal;
    const folder = original ? '/experience/palettemaker/original/' : '/experience/palettemaker/';
    const title = original ? 'EasyPalette 图片取色' : '配色卡精修';
    frame(`<label class="xp-image-picker">从素材柜选图 <select data-shelf-image aria-label="从素材柜选图"><option value="">选择图片</option></select></label><iframe data-swatches-frame class="xp-cut-frame" src="${folder}?embed=1" title="${title}" allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-downloads"></iframe>`);
    editor = root.querySelector('[data-swatches-frame]');
    const select=root.querySelector('[data-shelf-image]');
    try{
      const images=shelf.list().filter(row=>row.payload?.schema==='ww-wiki-image'&&assetImagePath(row.payload.path))
        .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));

      for(const row of images)select.add(new Option(row.name,row.id));
      select.disabled=!images.length;
      select.onchange=()=>{
        const row=images.find(row=>row.id===select.value);
        if(!row)return;
        referencePath=assetImagePath(row.payload.path);referenceName=row.name;
        editor.contentWindow.postMessage({type:'ww-swatches-image',name:referenceName,url:referencePath},location.origin);
      };
    }catch(error){select.disabled=true;notice(error.message,true);}

  }

  function readDraft(data) {
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (!name || name.length > 100) throw Error('请输入 1–100 字的配色卡名称。');
    const sameImage = referencePath && assetImagePath(data.sourceImage) === referencePath;
    const payload = parseColorSet({
      ...data.payload,
      sourceImage: sameImage ? referencePath : null,
      sourceName: referenceName,
    });
    return {name, payload};
  }

  openEditor(!drawing);
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== editor.contentWindow) return;
    const send = message => event.source.postMessage(message, event.origin);
    try {
      if (event.data?.type === 'ww-swatches-ready') {
        if (original) {
          if (referencePath) send({type: 'ww-swatches-image', name: referenceName, url: referencePath});
        } else {
          const row = draft || shelf.list().find(entry => entry.id === savedId && entry.kind === 'palette');
          if (!row) throw Error('找不到这张配色卡，请从素材柜重新打开。');
          const payload = parseColorSet(row.payload);
          referencePath = payload.sourceImage || null;
          referenceName = payload.sourceName || '';
          send({type: 'ww-swatches-load', name: savedName || row.name, payload, sourceImage: referencePath, sourceName: referenceName});
        }
      } else if (event.data?.type === 'ww-swatches-edit' && original) {
        draft = readDraft(event.data);
        openEditor(false);
      } else if (event.data?.type === 'ww-swatches-save') {
        const next = readDraft(event.data);
        if (savedId && !shelf.list().some(row => row.id === savedId && row.payload?.schema === 'ww-color-set')) {
          throw Error('原配色卡已移除，请从工坊桌面新建。');
        }
        requestName(root,signal,savedName || next.name,name=>{
          const row = shelf.put({id: savedId, kind: 'palette', name, payload:next.payload});
          savedId = row.id;
          savedName = row.name;
          draft = null;
          send({type: 'ww-swatches-result', ok: true, name:row.name, message: '配色卡已存入本机素材柜。'});
        });
      }
    } catch (error) {
      notice(error.message, true);
      send({type: 'ww-swatches-result', ok: false, message: error.message});
    }
  }, {signal});
}
