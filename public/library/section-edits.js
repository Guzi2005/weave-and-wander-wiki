import {blockEditor,paintBlocks} from './section-blocks.js';
import {selectionMenu,toolbar} from './section-toolbar.js';
import {renderMarkedText,refreshFootnotes} from './section-sources.js';
import {validMarks} from './section-marks.js';
import {mountCoverActions} from './book-cover-actions.js';
import {bookFieldChanges,isBookFields,mountBookFields,readBookFields} from './book-fields.js';
import {managed,standardValue} from './catalog-options.js';
import {catalogEdges,showCatalogReferences} from './catalog-links.js';
import {readPageJSON} from './read-page-json.js';
import {editScanWidth,setScanWidth} from './toc-column-divider.js';
const leadSelector='.rm-lead,.mp-topic-lead,.modern-acc-lead,.research-summary[data-toc-title="简介"],.lr-record-note,.rm-article>h1+p:not(.rm-note),[data-entry-lead]';
const edits=new Map();
const owner='section,details,[data-ai-section],article,.ap-book-catalog';
const headings='.ap-book-catalog > h2, :is(section,article,[data-ai-section]) :is(h2,h3,h4), details > summary';
const toolsSelector='button,input,textarea,select,svg,script,style,[hidden],[data-section-tools]';
const originalMetadata='dl[aria-label="元数据"],dl.research-info[data-toc-title="著录项"]';
const metadataSelector=originalMetadata+',dl.ich-facts,dl.rm-world-facts,dl[aria-label="条目元数据"],dl.research-info';
const plainSelector='p[data-entry-text],.research-exhibition-text > p.research-summary';
const protectedText='a,button,select,label,svg,code,pre,[role=button],[data-section-tools],.origin-marks-host,.archive-badge,.ap-recipe-section,.mp-asset-links,.ap-downloads,.rm-reference-footer';
function writable(node){
  const parent=node.parentElement;
  if(!node.isConnected||!parent)return false;
  const dd=parent.closest('dd');
  return !standardValue(dd)&&!parent.closest(protectedText)&&!managed(dd?.previousElementSibling?.textContent||'')&&
    !(dd&&dd.querySelector('a,button')&&!/[\p{L}\p{N}]/u.test(node.textContent));
}

function fields(section,heading){
  const walker=document.createTreeWalker(section,NodeFilter.SHOW_TEXT);
  const result=[];
  const metadata=section.matches(metadataSelector);
  // Book headings are intentionally hidden. Start at the visible catalogue values.
  const book=section.matches('.ap-book-catalog')&&heading?.hidden;
  let active=!!book;
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    const parent=node.parentElement;
    if(!node.data.trim() || parent.closest(toolsSelector))continue;
    if(book){
      const dd=parent.closest('dd');
      if(!dd||dd.closest('dl')!==section.querySelector(':scope > dl')||parent.closest('a')||
         dd.previousElementSibling?.textContent.trim()==='档案编号')continue;
    }
    if(!heading&&!metadata){result.push(node);continue;}
    if(!metadata&&parent.closest(leadSelector+','+plainSelector)&&!parent.closest('[data-ai-section]'))continue;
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

function showField(state,i){
  const node=state.nodes[i],text=state.values[i],marks=state.marks.filter(m=>m.i===i);
  let rendered;
  if(!marks.length&&!/[\n\t]| {2}/.test(text)){
    if(node.nodeType===3&&node.data===text)return;
    rendered=document.createTextNode(text);
  }else{
    rendered=document.createElement('span');
    rendered.className='section-value';
    renderMarkedText(rendered,text,marks);
  }
  node.replaceWith(rendered);
  state.nodes[i]=rendered;
}

function displayBlocks(state){
  for(const [index,types] of Object.entries(state.levels)){
    const node=state.nodes[index],p=node.parentElement;
    if(!p?.matches('p')||p.childNodes.length!==1)continue;
    const host=document.createElement('div');
    host.className='section-blocks';
    if(types.length)paintBlocks(host,state.values[index],types,state.marks.filter(m=>m.i===Number(index)));
    p.replaceWith(host);
    state.blocks.push({host,p,index:Number(index)});
  }
}

function notifyRevision(section,state){
  // 调整格式或补充引注需要刷新审核版本，但不应抹掉原文和翻译的归属。
  const textChanged=state.values.some((value,i)=>value.trim()!==state.source[i].trim());
  if(textChanged)delete section.dataset.contentOrigin;
  section.dispatchEvent(new CustomEvent('section-saved',{bubbles:true,detail:{textChanged}}));
}

export function applySection(section,heading,id){
  const nodes=fields(section,heading),stored=edits.get(id);
  const source=nodes.map(node=>node.data),values=source.slice(),accepted=new Set();
  for(const [i,original,value] of stored?.changes||[]){
    if(source[i]===original){values[i]=value;accepted.add(i);}
  }
  const layout={};
  for(const [i,key,text] of stored?.changes||[]){
    const index=i-2000000;
    if(key!=='block-levels'||!accepted.has(index))continue;
    try{
      const types=JSON.parse(text);
      if(Array.isArray(types)&&(types.length===values[index].split('\n').length||!types.length&&!values[index])&&types.every(t=>Number.isInteger(t)&&t>=0&&t<=6)){
        layout[index]=types;accepted.add(i);
      }
    }catch{/* Keep invalid layout in reconciliation. */}
  }
  const marks=validMarks(stored?.marks,stored?.changes||[])
    ? (stored?.marks||[]).filter(mark=>accepted.has(mark.i)) : [];
  const columns=section.matches('.ap-book-contents') && section.querySelector(':scope > .ap-contents-columns:has(> .contents-scans + div)')||null;
  const scanPercent=stored?.scanPercent;
  setScanWidth(columns,scanPercent);
  const catalog=section.matches('.ap-book-catalog')&&section.closest('.ap-book-overview');
  let extra;
  if(catalog||section.matches(metadataSelector)){
    try{extra=readBookFields(stored?.changes||[])}catch{/* Keep malformed rows in the reconciliation list. */}
  }
  const state={levels:layout,blocks:[],nodes,source,values,marks,columns,scanPercent,extra,revision:stored?.revision||0,
    unmatched:(stored?.changes||[]).filter(row=>!accepted.has(row[0])&&!(extra&&isBookFields(row)))};
  for(const i of accepted)if(i<nodes.length)showField(state,i);
  if(extra)state.editBook=mountBookFields(section,state);
  displayBlocks(state);
  if(accepted.size)notifyRevision(section,state);
  return state;
}


const symbols={
  save:'M4 12l5 5L20 6',cancel:'M6 6l12 12M18 6L6 18'
};
function action(icon,label){
  const button=document.createElement('button');
  button.type='button';button.title=label;button.setAttribute('aria-label',label);
  if(icon)button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[icon]+'"/></svg>';
  else button.textContent=label;
  return button;
}

function editor(view,section,heading,id,state,editable){
  const catalog=section.matches(metadataSelector)||!!state.editBook;
  // 在原文中保留受保护字段的位置，以便旧版标注继续按原有序号还原。
  const canWrite=node=>writable(node)&&(catalog||!node.parentElement.closest(metadataSelector+',.ap-book-catalog'));
  const bar=document.createElement('span');
  bar.dataset.sectionTools='';
  const metadata=section.matches(metadataSelector),lead=!metadata&&!heading;
  if(metadata)section.after(bar);
  else (lead||section.matches('.ap-book-catalog')&&heading.matches('h2')?section:heading).append(bar);
  bar.onclick=e=>{if(!e.target.closest('a'))e.preventDefault();e.stopPropagation();};
  const trigger=catalog?action(null,'编辑著录'):null;
  if(catalog)bar.classList.add('book-edit-bar');
  let editing=false;
  function ready(){
    editing=false;
    bar.replaceChildren();
    if(trigger&&!metadata)bar.append(trigger);
    if(state.unmatched.length){
      const warning=action(null,'核对旧标注');warning.className='review-unmatched';
      warning.onclick=()=>start();bar.append(warning);
    }
    const nodes=state.nodes.slice();
    for(const {host,index} of state.blocks)nodes[index]=host;
    const item={nodes,start,catalog,allowed:new Set()};
    for(const node of nodes){
      if(!canWrite(node))continue;
      item.allowed.add(node);
      editable.set(node,item);
    }
    if(trigger){
      const list=metadata?section:section.querySelector(':scope > dl');
      if(!list)return;
      function openField(e){
        if(editing||e.target.closest('input,textarea,a,button,select,[contenteditable]'))return;
        const cell=e.target.closest('dt,dd');
        if(!cell||cell.parentElement!==list||standardValue(cell))return;
        let dt=cell;
        while(dt?.matches('dd'))dt=dt.previousElementSibling;
        if(!dt?.hasAttribute('data-edit-field'))return;
        const index=[...list.children].indexOf(cell);
        e.preventDefault();
        start();
        const updated=list.children[index];
        const value=updated?.matches('dt')?updated.nextElementSibling:updated;
        value?.querySelector('textarea:not([hidden]),[contenteditable]:not([hidden]),.catalog-add-link')?.focus();
      }
      for(const dt of list.querySelectorAll(':scope > dt')){
        const dd=dt.nextElementSibling;
        if(!dd?.matches('dd')||managed(dt.textContent)||standardValue(dd))continue;
        if(!dt.classList.contains('book-added-field')&&!dd.querySelector('a[href^="#/"]')&&
          !nodes.some(n=>item.allowed.has(n)&&dd.contains(n)))continue;
        dt.dataset.editField='';
        dt.tabIndex=0;
        dt.title='双击或按 Enter 编辑著录';
      }
      list.ondblclick=openField;
      list.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('dt[data-edit-field]'))openField(e);};
    }
  }
  async function persist(values,marks,extra,scanPercent,layout){
    const changes=values.flatMap((v,i)=>!layout[i]&&v===state.source[i]&&!marks.some(m=>m.i===i)?[]:[[i,state.source[i],v]]);
    for(const [index,types] of Object.entries(layout))changes.push([2000000+Number(index),'block-levels',JSON.stringify(types)]);
    if(extra)changes.push(...bookFieldChanges(extra));
    const payload={id,revision:state.revision,changes,scanPercent,marks:marks.length?marks:undefined};
    const res=await fetch('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(!res.ok)throw Error(res.status===409?'小节已有新版，请复制修改后刷新':'保存失败，请重试');
    const {revision}=await res.json();
    if(extra)state.extra=extra;
    edits.set(id,{revision,changes,scanPercent,marks});Object.assign(state,{levels:layout,revision,scanPercent,values,marks,unmatched:[]});
  }
  function start(initial,command){
    if(editing||!bar.isConnected)return;
    editing=true;
    state.unwrapCatalog?.();
    if(section.matches('details'))section.open=true;
    const divider=editScanWidth(state.columns,state.scanPercent);
    for(const {host,p} of state.blocks)host.replaceWith(p);
    state.blocks=[];
    const originalInputs=state.nodes.map((node,i)=>{
      const span=document.createElement('span');
      if(!canWrite(node))return node;
      span.contentEditable='plaintext-only';span.className='section-edit-field';
      const term=node.parentElement.closest('dd')?.previousElementSibling;
      if(term?.matches('dt')){
        span.setAttribute('role','textbox');
        span.setAttribute('aria-label',term.textContent.trim());
        span.dataset.fact='';
      }
      span.textContent=state.values[i];
      node.replaceWith(span);return span;
    });
    const inputs=originalInputs.slice();
    const blocks=blockEditor(state,inputs);
    const save=action('save','保存本节'),cancel=action('cancel','取消编辑');
    const draft=state.editBook?.(save,cancel,inputs.filter(el=>el.nodeType===1));
    if(draft){
      save.textContent='保存';cancel.textContent='取消';save.className='book-edit-save';
      for(const b of [save,cancel])b.setAttribute('aria-label',b.title=b.textContent+'著录');
    }
    const status=document.createElement('span');status.setAttribute('role','status');
    bar.replaceChildren(save,cancel,status);
    if(section.dataset.recordEditor){
      const link=document.createElement('a');link.href=section.dataset.recordEditor;
      link.textContent='管理原始资料';bar.append(link);
    }
    let reconciled=false;
    if(state.unmatched.length){
      const review=document.createElement('button');
      review.type='button';review.className='review-unmatched';review.textContent='核对旧修改';
      review.onclick=()=>{
        const dialog=document.createElement('dialog');
        dialog.className='section-source-dialog';
        dialog.innerHTML='<header>以下修改未能对应当前原文</header><div></div><p>核对并手动移入所需内容后，保存会用本次编辑替换未匹配的旧修改。旧版可在版本记录中查看。</p><footer><button>返回</button><button type="submit">已核对，允许替换</button></footer>';
        for(const [i,before,after] of state.unmatched){
          const row=document.createElement('blockquote');
          row.style.whiteSpace='pre-wrap';
          const notes=(edits.get(id)?.marks||[]).filter(m=>m.i===i&&m.source).map(({source:m})=>[m.title,m.url||m.bookId,m.locator].join(' · '));
          row.textContent=['旧原文　'+before,'旧修改　'+after,'现位置　'+(state.source[i]??'已移除'),...notes].join('\n');
          dialog.querySelector('div').append(row);
        }
        dialog.querySelector('button').onclick=()=>dialog.close();
        dialog.querySelector('button[type=submit]').onclick=()=>{
          reconciled=true;review.textContent='已核对';status.textContent='';dialog.close();
        };
        dialog.onclose=()=>dialog.remove();
        document.body.append(dialog);dialog.showModal();
      };
      bar.append(review);
    }
    const finish=()=>{
      tools.dispose();divider?.handle.remove();setScanWidth(state.columns,state.scanPercent);
      blocks.restore();
      originalInputs.forEach((span,i)=>{
        if(span===state.nodes[i])return;
        span.replaceWith(state.nodes[i]);showField(state,i);
      });
      draft?.finish();
      displayBlocks(state);
      ready();refreshFootnotes(view);trigger?.focus({preventScroll:true});
    };
    cancel.onclick=finish;
    const active=inputs.filter(input=>input.classList?.contains('section-edit-field'));
    for(const span of active){
      span.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing&&!cancel.disabled){e.preventDefault();cancel.click();}};
      span.onclick=e=>{e.stopPropagation();if(e.target.closest('a'))e.preventDefault();};
    }
    const tools=active.length?toolbar(inputs,{...state,marks:blocks.marks,catalog},save,cancel,initial?.map(blocks.translate),command):
      {values:state.values,marks:()=>state.marks,dispose(){},menu:bar};
    if(!active.length)draft?.focus();
    save.onclick=async()=>{
      const {values,marks,layout}=blocks.read(tools.values,tools.marks()),scanPercent=divider?.percent;
      let extra;
      try{extra=draft?.read()}catch(e){status.textContent=e.message;return;}
      if(!reconciled&&JSON.stringify(layout)===JSON.stringify(state.levels)&&JSON.stringify(extra)===JSON.stringify(state.extra)&&scanPercent===state.scanPercent&&values.every((v,i)=>v===state.values[i])&&JSON.stringify(marks)===JSON.stringify(state.marks))return finish();
      if(state.unmatched.length&&!reconciled){status.textContent='请先核对旧修改';return;}
      save.disabled=cancel.disabled=true;tools.menu.inert=true;
      draft?.lock(true);
      if(divider)divider.handle.disabled=true;
      active.forEach(s=>s.contentEditable='false');
      try{
        const linksChanged=JSON.stringify(extra?.links)!==JSON.stringify(state.extra?.links);
        await persist(values,marks,extra,scanPercent,layout);
        finish();
        if(linksChanged){
          try{localStorage.setItem('ww-catalog-change',String(Date.now()));}catch{}
          view.dispatchEvent(new CustomEvent('catalog-saved',{detail:{id,extra}}));
          for(const graph of view.querySelectorAll('.wiki-related'))graph.dispatchEvent(new Event('catalog-changed'));
        }
        notifyRevision(section,state);
      }catch(e){
        draft?.lock(false);
        if(divider)divider.handle.disabled=false;
        status.textContent=e.message;save.disabled=cancel.disabled=false;tools.menu.inert=false;
        active.forEach(s=>s.contentEditable=s.matches('.section-blocks')?'true':'plaintext-only');
      }
    };
  }
  if(trigger)trigger.onclick=()=>start();
  ready();
}


export async function mountSectionEdits(view,canEdit){
  const mounted=new WeakSet(),editable=new WeakMap();
  let stopSelection=canEdit?selectionMenu(view,editable):null;
  view.addEventListener('wiki-view-change',({detail})=>{
    if(canEdit===detail.canEdit)return;
    canEdit=detail.canEdit;
    stopSelection?.();
    stopSelection=canEdit?selectionMenu(view,editable):null;
  });
  const references=new Map();
  view.addEventListener('catalog-saved',({detail:{id,extra}})=>references.set(id,catalogEdges(id,extra)));
  try{
    const rows=await readPageJSON('/api/section-edits',{cache:'no-store'});
    if(rows.some(r=>r.id?.startsWith('tag-membership:')||r.id==='tag-registry:v1')){
      const {watchTagEdits}=await import('./tag-rules.js');
      watchTagEdits(view,rows);
    }
    for(const row of rows){
      const saved=JSON.parse(row.changes);
      edits.set(row.id,{revision:row.revision,...(Array.isArray(saved)?{changes:saved}:saved)});
      const changes=edits.get(row.id).changes;
      if(Array.isArray(changes)&&changes.some(r=>Array.isArray(r)&&isBookFields(r))){
        try{references.set(row.id,catalogEdges(row.id,readBookFields(changes)))}catch{}
      }
    }
  }catch{}
  function scan(){
    const photo=view.querySelector('.limis-image[data-limis-id]');
    const route=photo?'#/entry/limis-image-'+photo.dataset.limisId:location.hash.split('?')[0];
    const stampId=route==='#/assets'&&new URLSearchParams(location.hash.split('?')[1]).get('stamp');
    if(!stampId&&!/^#\/(asset|record|research|culture|atlas|guide|tag|region|ethnic|topic|entry|language)(\/|$)/.test(route))return;
    if(route.startsWith('#/research/standards/'))return;
    showCatalogReferences(view,[...references.values()].flat());
    if(canEdit)for(const book of view.querySelectorAll('.ap-book-overview[data-book-id]')){
      if(mounted.has(book))continue;
      const zoom=book.querySelector('.ap-stage [data-expand-media="image"]');
      const bar=zoom?.parentElement||book.closest('article')?.querySelector('.ap-downloads')||view.querySelector('.ap-downloads');
      if(!bar)continue;
      mounted.add(book);
      mountCoverActions(book,bar,zoom);
    }
    let changed=false;
    let leadIndex=0;
    for(const lead of view.querySelectorAll(leadSelector)){
      if(lead.closest('aside,dialog,nav,form,[data-ai-section],.research-draft'))continue;
      const id=route.replace(/^#\/(?:asset|record)\/(?:images-|drawing-)?/,'#/asset/')+'|lead'+(leadIndex?'|'+leadIndex:'');
      leadIndex++;
      if(mounted.has(lead))continue;
      mounted.add(lead);
      const state=applySection(lead,null,id);changed=true;
      if(canEdit&&state.nodes.length)editor(view,lead,null,id,state,editable);
    }
    let paragraphIndex=0;
    for(const paragraph of view.querySelectorAll(plainSelector)){
      const id=route.replace(/^#\/(?:asset|record)\/(?:images-|drawing-)?/,'#/asset/')+'|paragraph|'+paragraphIndex++;
      if(mounted.has(paragraph)||paragraph.matches(leadSelector))continue;
      mounted.add(paragraph);
      const state=applySection(paragraph,null,id);changed=true;
      if(canEdit&&state.nodes.length)editor(view,paragraph,null,id,state,editable);
    }
    let metadataIndex=0,extraIndex=0;
    for(const metadata of view.querySelectorAll(metadataSelector)){
      if(metadata.closest('.ap-book-catalog,aside,dialog,nav,form'))continue;
      // Preserve the slot numbers of existing metadata edits when adding more templates.
      const legacy=metadata.matches(originalMetadata);
      const suffix=legacy?(metadataIndex?'|'+metadataIndex:''):'|'+(10000+extraIndex++);
      if(legacy)metadataIndex++;
      if(mounted.has(metadata))continue;
      mounted.add(metadata);
      const scope=metadata.dataset.magazine?route+'/magazine/'+metadata.dataset.magazine:
        stampId?'#/assets?type=images&topic=stamps&stamp='+encodeURIComponent(stampId):route;
      const id=scope.replace(/^#\/(?:asset|record)\/(?:images-|drawing-)?/,'#/asset/')+'|metadata'+suffix;
      const state=applySection(metadata,null,id);
      if(canEdit && (state.nodes.length||state.editBook))editor(view,metadata,null,id,state,editable);
      changed=true;
    }
    if(stampId)return;
    const counts=new Map();
    for(const heading of view.querySelectorAll(headings)){
      if(heading.closest('.book-added-intro,.section-blocks'))continue;
      const section=heading.parentElement.closest(owner);
      const name=heading.dataset.editKey||heading.textContent.trim();
      const base=route+'|'+name;
      const index=counts.get(base)||0;counts.set(base,index+1);
      if(mounted.has(heading)||heading.closest('aside,nav,form,dialog,.wiki-related,.ethnic-research,[data-generated-notes]'))continue;
      mounted.add(heading);heading.dataset.editKey=name;
      const primary=section.querySelector(':scope > h2,:scope > summary');
      let id=(primary===heading && section.dataset.aiSection)||base+'|'+index;
      if(primary===heading&&!section.dataset.aiSection&&!edits.has(id)&&section.matches('.ap-book-catalog,.ap-book-introduction')){
        const book=section.closest('.ap-book-overview')||section.parentElement.querySelector(':scope > .ap-book-overview');
        if(book){
          const part=section.matches('.ap-book-catalog')?'catalog':name==='内容简介'?'intro':'preface';
          id='book-text:'+book.dataset.bookId+':'+part;
        }
      }
      const state=applySection(section,heading,id);
      if(canEdit && (state.nodes.length||state.editBook))editor(view,section,heading,id,state,editable);
      changed=true;
    }
    if(changed)refreshFootnotes(view);
  }
  new MutationObserver(records=>{
    const targets=headings+', '+metadataSelector+', '+leadSelector+', '+plainSelector+', h1, .wiki-related';
    if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1 && (n.matches(targets)||n.querySelector(targets)))))scan();
  }).observe(view,{subtree:true,childList:true});
  scan();
}
