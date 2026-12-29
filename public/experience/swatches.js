import {imagePicker} from './image-picker.js';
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
    else button.append(target.firstElementChild.cloneNode(true));
    button.onclick=()=>target.click();
    return button;
  };
  const back=proxy('.xp-back');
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

// Forward actions to the original analysis view without replacing its iframe.
function bindToolbar(hud, iframe, signal, open){
  iframe.addEventListener('load',()=>{
    const doc=iframe.contentDocument;
    if(!doc)return;
    const ready=new MutationObserver(connect);
    ready.observe(doc.body,{childList:true,subtree:true});
    signal?.addEventListener('abort',()=>ready.disconnect(),{once:true});
    connect();
    function connect(){
      const header=doc.querySelector('header:has(input[maxlength="100"])');
      const bar=doc.querySelector('header:has(.gleaner-actions)');
      if(!header || !bar)return;
      ready.disconnect();
      doc.addEventListener('click',e=>{
        const add=e.target.closest('button[aria-label="添加图片"]');
        if(!add||!e.isTrusted)return;
        e.preventDefault();e.stopPropagation();open(add,iframe);
      },true);
      const feedback=hud.parentElement.querySelector('.xp-status');
      const targets=[...header.querySelectorAll('button')];
      const labels=['编辑颜色','存入抽屉'];
      const compact=['编辑','保存'];
      const buttons=targets.map((target,i)=>{
        const btn=document.createElement('button');
        btn.type='button';
        btn.title=labels[i];
        btn.setAttribute('aria-label',labels[i]);
        btn.innerHTML=`<span>${labels[i]}</span><span>${compact[i]}</span>`;
        btn.onclick=()=>target.click();
        return btn;
      });
      mergeToolbar(hud,bar,buttons);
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

// Keep the live analysis (including local images) in place during corrections.
function adjustColors(root,signal,{name,payload},save){
  const dialog=document.createElement('dialog');
  dialog.className='sw-adjust';
  dialog.setAttribute('aria-label','色卡校色');
  dialog.innerHTML=`<header><strong></strong><button aria-label="返回分析">×</button></header>
    <div class="sw-chips"></div>
    <footer><button data-drop>移除</button><button data-png>导出 PNG</button><button data-json>导出 JSON</button><button data-save>存入抽屉</button></footer>`;
  const q=s=>dialog.querySelector(s);
  q('strong').textContent=name;
  const colors=payload.colors.slice();
  let selected=0;
  function render(){
    q('[data-drop]').disabled=colors.length===1;
    q('.sw-chips').replaceChildren(...colors.map((value,i)=>{
      const label=document.createElement('label');
      label.style.background=value;
      label.classList.toggle('active',i===selected);
      label.title=value;
      const input=document.createElement('input');
      input.type='color';input.value=value;input.ariaLabel='第 '+(i+1)+' 色 '+value;
      input.onfocus=()=>{
        q('.active')?.classList.remove('active');label.classList.add('active');selected=i;
      };
      input.oninput=()=>{colors[i]=input.value;label.style.background=input.value;label.title=input.value};
      label.append(input);return label;
    }));
  }
  const next=()=>({name,payload:parseColorSet({...payload,colors:[...new Set(colors)]})});
  q('[data-drop]').onclick=()=>{colors.splice(selected,1);selected=Math.min(selected,colors.length-1);render()};
  q('[data-save]').onclick=()=>save(next(),()=>dialog.close());
  q('header button').onclick=()=>dialog.close();
  function download(url,ext){
    const link=document.createElement('a');
    link.href=url;link.download=name+ext;link.click();
  }
  q('[data-json]').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(next().payload,null,2)],{type:'application/json'}));
    download(url,'.json');setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  q('[data-png]').onclick=()=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),columns=Math.ceil(Math.sqrt(colors.length));
    canvas.width=80*columns;canvas.height=80*Math.ceil(colors.length/columns);
    colors.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(i%columns*80,Math.floor(i/columns)*80,80,80)});
    download(canvas.toDataURL(),'.png');
  };
  const remove=()=>dialog.remove();
  signal.addEventListener('abort',remove,{once:true});
  dialog.onclose=()=>{signal.removeEventListener('abort',remove);remove()};
  root.querySelector('.xp-app-shell').append(dialog);
  render();dialog.showModal();
}

export function mountSwatches({root,frame,shelf,drawing,sourceImage,sourceName,signal,notice,requestName=nameDrawing,adjust=adjustColors}){
  let referencePath=assetImagePath(sourceImage),referenceName=sourceName;
  const saved=drawing&&shelf.list().find(row=>row.id===drawing&&row.payload?.schema==='ww-color-set');
  if(saved){
    referencePath=assetImagePath(saved.payload.sourceImage);
    referenceName=saved.payload.sourceName;
  }
  frame('<iframe data-swatches-frame class="xp-cut-frame" src="/experience/palettemaker/original/?embed=1" title="色彩分析" allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-downloads"></iframe>');
  const editor=root.querySelector('[data-swatches-frame]'),hud=root.querySelector('.xp-hud');
  const send=message=>editor.contentWindow.postMessage(message,location.origin);
  const open=(anchor,iframe)=>imagePicker({shelf,signal,notice,onLocal:()=>anchor.click(),onPick(row){
    referencePath=assetImagePath(row.payload.path);referenceName=row.name;
    send({type:'ww-swatches-image',name:referenceName,url:referencePath});
  }})(anchor,iframe);
  if(hud?.querySelector)bindToolbar(hud,editor,signal,open);
  let id,previousName;
  function save(next,done,target=id,fromSaved=false){
    requestName(root,signal,fromSaved?next.name:previousName||next.name,name=>{
      if(target&&!shelf.list().some(row=>row.id===target&&row.payload?.schema==='ww-color-set'))throw Error('原色卡已移除。');
      const row=shelf.put({id:target,kind:'palette',name,payload:next.payload});
      if(!fromSaved){id=row.id;previousName=row.name;}
      done?.();
      send({type:'ww-swatches-result',ok:true,name:row.name,message:'色卡已存入本机抽屉。'});
    });
  }
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==editor.contentWindow)return;
    const data=event.data;
    try{
      if(data?.type==='ww-swatches-ready'){
        if(referencePath)send({type:'ww-swatches-image',name:referenceName,url:referencePath});
        if(saved)adjust(root,signal,{name:saved.name,payload:parseColorSet(saved.payload)},(draft,done)=>save(draft,done,saved.id,true));
        return;
      }
      if(!['ww-swatches-edit','ww-swatches-save'].includes(data?.type))return;
      const name=typeof data.name==='string'?data.name.trim():'';
      if(!name||name.length>100)throw Error('请输入 1–100 字的色卡名称。');
      const same=referencePath&&assetImagePath(data.sourceImage)===referencePath;
      const payload=parseColorSet({...data.payload,sourceImage:same?referencePath:null,sourceName:referenceName});
      if(data.type==='ww-swatches-edit')adjust(root,signal,{name,payload},save);
      else save({name,payload});
    }catch(error){
      notice(error.message,true);
      send({type:'ww-swatches-result',ok:false,message:error.message});
    }
  },{signal});
}
