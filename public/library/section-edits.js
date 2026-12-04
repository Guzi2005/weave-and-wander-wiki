import {readPageJSON} from './read-page-json.js';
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
  return {nodes,source,revision:stored?.revision||0};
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
      if(values.every((v,i)=>v===before[i]))return finish(before);
      save.disabled=cancel.disabled=true;
      inputs.forEach(s=>s.contentEditable='false');
      try{
        const changes=values.flatMap((v,i)=>v===state.source[i]?[]:[[i,state.source[i],v]]);
        const res=await fetch('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,revision:state.revision,changes})});
        if(!res.ok)throw Error(res.status===409?'小节已有新版，请复制修改后刷新':'保存失败，请重试');
        const {revision}=await res.json();
        edits.set(id,{revision,changes});state.revision=revision;
        finish(values);
        section.dispatchEvent(new CustomEvent('section-saved',{bubbles:true}));
      }catch(e){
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
    for(const row of rows)edits.set(row.id,{revision:row.revision,changes:JSON.parse(row.changes)});
  }catch{}
  const mounted=new WeakSet();
  function scan(){
    const route=location.hash.split('?')[0];
    if(!/^#\/(asset|record|research|culture|atlas|guide|tag|region|ethnic|topic|entry)(\/|$)/.test(route))return;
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
