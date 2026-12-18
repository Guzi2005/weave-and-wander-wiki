import {imagePicker,uploadButton} from './image-picker.js';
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

// Keep navigation and fullscreen in the parent document, alongside the router.
function mergeToolbar(hud,bar,buttons){
  const doc=bar.ownerDocument;
  const proxy=(selector,label)=>{
    const target=hud.querySelector(selector);
    const button=doc.createElement('button');
    button.type='button';
    button.className='sw-nav';
    button.title=button.ariaLabel=target.ariaLabel||label;
    if(label)button.textContent=label;
    else button.append(target.querySelector('svg').cloneNode(true));
    button.onclick=()=>target.click();
    return button;
  };
  const back=proxy('.xp-back','←');
  back.classList.add('sw-return');
  const group=doc.createElement('div');
  group.className='sw-group';
  const actions=bar.querySelector('.gleaner-actions');
  const round=button=>{
    const wrap=doc.createElement('div');
    wrap.className='gleaner-actions sw-round';
    wrap.dataset.vertical='false';
    wrap.append(button);
    return wrap;
  };
  const toggle=doc.createElement('button');
  toggle.type='button';
  toggle.title=toggle.ariaLabel='更多操作';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls','sw-options');
  toggle.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/></svg>';
  const more=round(toggle);
  more.classList.add('sw-more');
  group.append(more,doc.createElement('div'));
  const menu=group.lastElementChild;
  menu.id='sw-options';
  menu.append(...buttons,proxy('.xp-hud-shelf','抽屉'));
  const fullscreen=proxy('[data-action=fullscreen]');
  fullscreen.classList.remove('sw-nav');
  const screen=round(fullscreen);
  actions.parentElement.prepend(screen);
  const syncTheme=()=>more.dataset.dark=screen.dataset.dark=actions.dataset.dark;
  syncTheme();
  new MutationObserver(syncTheme).observe(actions,{attributes:true,attributeFilter:['data-dark']});
  const upload=actions.querySelector('[aria-label="添加图片"]');
  upload.title='上传图片';
  upload.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>';
  const close=()=>toggle.setAttribute('aria-expanded','false');
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')!=='true');
  menu.onclick=close;
  doc.addEventListener('pointerdown',event=>{if(!group.contains(event.target))close()});
  group.onfocusout=event=>{if(!group.contains(event.relatedTarget))close()};
  group.onkeydown=event=>{if(event.key==='Escape'){close();toggle.focus()}};
  bar.prepend(back);
  bar.lastElementChild.before(group);
  bar.dataset.unified='';
  hud.hidden=true;
}

// The embedded tools retain ownership of their state and save handlers.
function bindToolbar(hud, iframe, original, signal, open){
  iframe.addEventListener('load',()=>{
    const doc=iframe.contentDocument;
    if(!doc)return;
    const ready=new MutationObserver(connect);
    ready.observe(doc.body,{childList:true,subtree:true});
    signal?.addEventListener('abort',()=>ready.disconnect(),{once:true});
    connect();
    function connect(){
      const header=doc.querySelector(original?'header:has(input[maxlength="100"])':'body > header');
      const bar=original && doc.querySelector('header:has(.gleaner-actions)');
      if(!header || (original && !bar))return;
      ready.disconnect();
      if(original){
        doc.addEventListener('click',e=>{
          const add=e.target.closest('button[aria-label="添加图片"]');
          if(!add||!e.isTrusted)return;
          e.preventDefault();e.stopPropagation();open(add,iframe);
        },true);
      }else{
        const add=hud.querySelector('.wi-upload');
        add.onclick=()=>open(add);
      }
      const feedback=original?hud.parentElement.querySelector('.xp-status'):hud.querySelector('.sw-feedback');
      const targets=original?[...header.querySelectorAll('button')]:
        ['png','download','save'].map(id=>doc.getElementById(id));
      const labels=original?['编辑颜色','存入抽屉']:['导出 PNG','导出 JSON','存入抽屉'];
      const compact=original?['编辑','保存']:['PNG','JSON','保存'];
      const buttons=targets.map((target,i)=>{
        const btn=document.createElement('button');
        btn.type='button';
        btn.title=labels[i];
        btn.setAttribute('aria-label',labels[i]);
        btn.innerHTML=`<span>${labels[i]}</span><span>${compact[i]}</span>`;
        btn.onclick=()=>target.click();
        return btn;
      });
      if(original)mergeToolbar(hud,bar,buttons);
      else hud.querySelector('.sw-actions').replaceChildren(...buttons);
      header.style.display='none';
      const sync=()=>{
        targets.forEach((target,i)=>{buttons[i].disabled=target.disabled;buttons[i].hidden=target.hidden});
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
      if(!original)hud.querySelector('.xp-hud-caption').outerHTML=`
        ${uploadButton}
        <div class="sw-actions"></div><span class="sw-feedback" role="status"></span>`;
      bindToolbar(hud,editor,original,signal,open);
    }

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

  const open=(anchor,iframe)=>{
    const show=imagePicker({shelf,signal,notice,onLocal(){
      if(iframe)anchor.click();
      else editor.contentDocument.getElementById('file').click();
    },onPick(row){
      referencePath=assetImagePath(row.payload.path);referenceName=row.name;
      editor.contentWindow.postMessage({type:'ww-swatches-image',name:referenceName,url:referencePath},location.origin);
    }});
    show(anchor,iframe);
  };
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
