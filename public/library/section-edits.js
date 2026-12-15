import {lineIcon} from './line-icons.js';
import {readPageJSON} from './read-page-json.js';
import {editScanWidth,setScanWidth} from './toc-column-divider.js';
const edits=new Map();
const owner='section,details,[data-ai-section],article,.ap-book-catalog';
const headings='.ap-book-catalog > h2, :is(section,article,[data-ai-section]) :is(h2,h3,h4), details > summary';
const toolsSelector='button,input,textarea,select,svg,script,style,[hidden],[data-section-tools]';
const metadataSelector='dl[aria-label="元数据"]';

function fields(section,heading){
  const walker=document.createTreeWalker(section,NodeFilter.SHOW_TEXT);
  const result=[];
  const metadata=section.matches(metadataSelector);
  let active=false;
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    const parent=node.parentElement;
    if(!node.data.trim() || parent.closest(toolsSelector))continue;
    if(metadata){
      if(parent.closest('dd')?.closest('dl')===section)result.push(node);
      continue;
    }
    if(parent.closest(owner)!==section)continue;
    if(parent.closest('h2,h3,h4,summary'))active=heading.contains(node);
    if(!active)continue;
    result.push(node);
  }
  return result;
}

export function applySection(section,heading,id){
  const nodes=fields(section,heading);
  const stored=edits.get(id);
  const source=nodes.map(node=>node.data);
  for(const [i,original,value] of stored?.changes||[]){
    if(source[i]===original)nodes[i].data=value;
  }
  // 人工改过的段落应按新内容取标，避免沿用初始原文标记。
  if(section.dataset.contentOrigin && nodes.some((node,i)=>node.data!==source[i])){
    delete section.dataset.contentOrigin;
    section.dispatchEvent(new CustomEvent('section-saved',{bubbles:true}));
  }
  const layout=section.matches('.ap-book-contents') && section.querySelector(':scope > .ap-contents-columns:has(> .contents-scans + div)');
  const columns=layout || null,scanPercent=stored?.scanPercent;
  setScanWidth(columns,scanPercent);
  return {nodes,source,columns,scanPercent,revision:stored?.revision||0};
}

const symbols={
  edit:'M4 20l4-1 12-12-3-3L5 16z M14.5 6.5l3 3',
  save:'M4 12l5 5L20 6',cancel:'M6 6l12 12M18 6L6 18'
};
function action(icon,label){
  const button=document.createElement('button');
  button.type='button';button.title=label;button.setAttribute('aria-label',label);
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[icon]+'"/></svg>';
  return button;
}

function editor(section,heading,id,state){
  const bar=document.createElement('span');
  bar.dataset.sectionTools='';
  const metadata=section.matches(metadataSelector);
  if(metadata)section.after(bar);
  else (section.matches('.ap-book-catalog') && heading.matches('h2') ? section : heading).append(bar);
  bar.onclick=e=>{e.preventDefault();e.stopPropagation();};
  const pen=action('edit',metadata?'编辑元数据':'编辑本节');
  bar.append(pen);
  pen.onclick=()=>{
    if(section.matches('details'))section.open=true;
    const divider=editScanWidth(state.columns,state.scanPercent);
    const before=state.nodes.map(n=>n.data);
    const inputs=state.nodes.map(node=>{
      const span=document.createElement('span');
      span.contentEditable='plaintext-only';span.className='section-edit-field';
      node.replaceWith(span);span.append(node);return span;
    });
    const save=action('save','保存本节'),cancel=action('cancel','取消编辑');
    const status=document.createElement('span');status.setAttribute('role','status');
    bar.replaceChildren(save,cancel,status);
    const finish=values=>{
      divider?.handle.remove();setScanWidth(state.columns,state.scanPercent);
      inputs.forEach((span,i)=>{state.nodes[i].data=values[i];span.replaceWith(state.nodes[i]);});
      bar.replaceChildren(pen);pen.focus({preventScroll:true});
    };
    cancel.onclick=()=>finish(before);
    const escape=e=>{if(e.key==='Escape' && !cancel.disabled){e.preventDefault();cancel.click();}};
    inputs.forEach(span=>{
      span.onkeydown=escape;
      span.onclick=e=>{e.preventDefault();e.stopPropagation();};
    });
    save.onclick=async()=>{
      const values=inputs.map(span=>span.innerText);
      const scanPercent=divider?.percent;
      if(scanPercent===state.scanPercent && values.every((v,i)=>v===before[i]))return finish(before);
      save.disabled=cancel.disabled=true;if(divider)divider.handle.disabled=true;
      inputs.forEach(s=>s.contentEditable='false');
      try{
        const changes=values.flatMap((v,i)=>v===state.source[i]?[]:[[i,state.source[i],v]]);
        const res=await fetch('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,revision:state.revision,changes,scanPercent})});
        if(!res.ok)throw Error(res.status===409?'小节已有新版，请复制修改后刷新':'保存失败，请重试');
        const {revision}=await res.json();
        edits.set(id,{revision,changes,scanPercent});Object.assign(state,{revision,scanPercent});
        finish(values);
        section.dispatchEvent(new CustomEvent('section-saved',{bubbles:true}));
      }catch(e){
        if(divider)divider.handle.disabled=false;
        status.textContent=e.message;save.disabled=cancel.disabled=false;
        inputs.forEach(s=>s.contentEditable='plaintext-only');
      }
    };
    (inputs[1]||inputs[0])?.focus({preventScroll:true});
  };
}

export async function mountSectionEdits(view,canEdit){
  try{
    const rows=await readPageJSON('/api/section-edits',{cache:'no-store'});
    for(const row of rows){
      const saved=JSON.parse(row.changes);
      edits.set(row.id,{revision:row.revision,...(Array.isArray(saved)?{changes:saved}:saved)});
    }
  }catch{}
  const mounted=new WeakSet();
  function scan(){
    const route=location.hash.split('?')[0];
    if(!/^#\/(asset|record|research|culture|atlas|guide|tag|region|ethnic|topic|entry)(\/|$)/.test(route))return;
    if(canEdit)for(const book of view.querySelectorAll('.ap-book-overview[data-book-id]')){
      if(mounted.has(book))continue;
      const bar=book.closest('article')?.querySelector('.ap-downloads')||view.querySelector('.ap-downloads');
      if(!bar)continue;
      mounted.add(book);
      const link=document.createElement('a');
      link.href='/admin-book.html?book='+encodeURIComponent(book.dataset.bookId);
      link.className='ap-download-icon';
      link.title='编辑封面';
      link.setAttribute('aria-label',link.title);
      link.innerHTML=lineIcon('scissors');
      bar.append(link);
    }
    for(const metadata of view.querySelectorAll(metadataSelector)){
      if(mounted.has(metadata))continue;
      mounted.add(metadata);
      const id=route.replace(/^#\/(?:asset|record)\/(?:images-|drawing-)?/,'#/asset/')+'|metadata';
      const state=applySection(metadata,null,id);
      if(canEdit && state.nodes.length)editor(metadata,null,id,state);
    }
    const counts=new Map();
    for(const heading of view.querySelectorAll(headings)){
      const section=heading.parentElement.closest(owner);
      const name=heading.dataset.editKey||heading.textContent.trim();
      const base=route+'|'+name;
      const index=counts.get(base)||0;counts.set(base,index+1);
      if(mounted.has(heading)||heading.closest('aside,nav,form,dialog'))continue;
      mounted.add(heading);heading.dataset.editKey=name;
      const primary=section.querySelector(':scope > h2,:scope > summary');
      const id=(primary===heading && section.dataset.aiSection)||base+'|'+index;
      const state=applySection(section,heading,id);
      if(canEdit && state.nodes.length)editor(section,heading,id,state);
    }
  }
  new MutationObserver(records=>{
    const targets=headings+', '+metadataSelector;
    if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1 && (n.matches(targets)||n.querySelector(targets)))))scan();
  }).observe(view,{subtree:true,childList:true});
  scan();
}
