import {assetImagePath} from '../library/asset-color-source.js';
import {nameDrawing} from './drawing-name.js';

export function parseColorSet(input) {
  if (input?.schema !== 'ww-color-set' || input.version !== 1 || !Array.isArray(input.colors)) {
    throw Error('色卡格式无效。');
  }
  if (!input.colors.length || input.colors.length > 512) throw Error('色卡可包含 1–512 种颜色。');
  const colors = input.colors.map(color => {
    if (typeof color !== 'string' || !/^#[\da-f]{6}$/i.test(color)) throw Error('色卡需要六位 HEX 色值。');
    return color.toLowerCase();
  });
  if (new Set(colors).size !== colors.length) throw Error('色卡中含有重复颜色。');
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

// The embedded tools retain ownership of their state and save handlers.
// Mirror their controls into the workshop bar, including later disabled states.
function bindToolbar(hud, iframe, original, signal){
  iframe.addEventListener('load',()=>{
    const doc=iframe.contentDocument;
    if(!doc)return;
    const ready=new MutationObserver(connect);
    ready.observe(doc.body,{childList:true,subtree:true});
    signal?.addEventListener('abort',()=>ready.disconnect(),{once:true});
    connect();
    function connect(){
      const header=doc.querySelector(original?'header:has(input[maxlength="100"])':'body > header');
      if(!header)return;
      ready.disconnect();
      const actions=hud.querySelector('.sw-actions');
      const feedback=hud.querySelector('.sw-feedback');
      const targets=original?[...header.querySelectorAll('button')]:
        ['file','png','download','save'].map(id=>doc.getElementById(id));
      const labels=original?['编辑颜色','存入抽屉']:['打开图片','导出 PNG','导出 JSON','存入抽屉'];
      const compact=original?['编辑','保存']:['打开','PNG','JSON','保存'];
      const buttons=targets.map((target,i)=>{
        const btn=document.createElement('button');
        btn.type='button';
        btn.title=labels[i];
        btn.setAttribute('aria-label',labels[i]);
        btn.innerHTML=`<span>${labels[i]}</span><span>${compact[i]}</span>`;
        btn.onclick=()=>target.click();
        return btn;
      });
      actions.replaceChildren(...buttons);
      header.style.display='none';
      const sync=()=>{
        targets.forEach((target,i)=>{buttons[i].disabled=target.disabled;buttons[i].hidden=target.hidden&&target.id!=='file'});
        const message=header.querySelector('[role=status]')?.textContent||'';
        if(feedback.textContent!==message)feedback.textContent=message;
      };
      const observer=new MutationObserver(sync);
      observer.observe(header,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','disabled']});
      sync();
      signal?.addEventListener('abort',()=>observer.disconnect(),{once:true});
      iframe.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
    }
  },{signal});
}

export function mountSwatches({root, frame, shelf, drawing, sourceImage, sourceName, signal, notice, requestName = nameDrawing}) {
  let savedId = drawing, savedName;
  let referencePath = assetImagePath(sourceImage), referenceName = sourceName;
  let draft = null, editor, original;

  function openEditor(useOriginal) {
    original = useOriginal;
    const folder = original ? '/experience/palettemaker/original/' : '/experience/palettemaker/';
    const title = '色彩分析';
    frame(`<iframe data-swatches-frame class="xp-cut-frame" src="${folder}?embed=1" title="${title}" allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-downloads"></iframe>`);
    editor = root.querySelector('[data-swatches-frame]');
    const hud=root.querySelector('.xp-hud');
    if(hud?.querySelector){
      hud.querySelector('.xp-hud-caption').outerHTML=`
        <label class="sw-picker" title="从抽屉选图">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 6"/></svg>
          <span>抽屉选图</span><select data-shelf-image aria-label="从抽屉选图"><option value="">选择图片</option></select>
        </label>
        <div class="sw-actions"></div><span class="sw-feedback" role="status"></span>`;
      bindToolbar(hud,editor,original,signal);
    }
    const select=root.querySelector('[data-shelf-image]');
    try{
      const images=shelf.list().filter(row=>row.payload?.schema==='ww-wiki-image'&&assetImagePath(row.payload.path))
        .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));

      for(const row of images)select.add(new Option(row.name,row.id));
      select.disabled=!images.length;
      if(!images.length&&select.parentElement)select.parentElement.title='抽屉里还没有图片';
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
    if (!name || name.length > 100) throw Error('请输入 1–100 字的色卡名称。');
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
          if (!row) throw Error('找不到这张色卡，请从抽屉重新打开。');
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
          throw Error('原色卡已移除，请从工坊桌面新建。');
        }
        requestName(root,signal,savedName || next.name,name=>{
          const row = shelf.put({id: savedId, kind: 'palette', name, payload:next.payload});
          savedId = row.id;
          savedName = row.name;
          draft = null;
          send({type: 'ww-swatches-result', ok: true, name:row.name, message: '色卡已存入本机抽屉。'});
        });
      }
    } catch (error) {
      notice(error.message, true);
      send({type: 'ww-swatches-result', ok: false, message: error.message});
    }
  }, {signal});
}
