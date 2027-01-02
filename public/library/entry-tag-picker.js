import {findTags} from './place-tags.js';
import {regionById} from './region-bookmarks.js';
import {expandSelection} from './contribution-trees.js';
import {saveEntryTags} from './entry-tags.js';

export function mountEntryTags(row,id,store,knowledge,topics,signal){
  if(!store.canEditTags&&!store.entryTags.has(id))return;
  const record=store.data.records.find(r=>r.id===id);
  const fixed=new Set(record?._baseTagIds||record?._tagIds||[]);
  const original=store.entryTags.get(id)||{ids:[],revision:0};
  const selected=new Set(original.ids);
  const nodes=store.snapshot.nodes.filter(n=>!n.topicId||topics.some(t=>t.id===n.topicId));
  for(const [group,label,items,route] of [
    ['people','民族',knowledge.ethnicities,'ethnic'],['world-156','中国',knowledge.provinces,'region']
  ]){
    if(!nodes.some(n=>n.id===group))nodes.push({id:group,dimension:'group',label});
    for(const item of items||[])nodes.push({id:item.id,label:item.name,parentId:group,href:'#/'+route+'/'+encodeURIComponent(item.id)});
  }
  const labels=new Set([...row.querySelectorAll('.ap-bookmark-tag')].map(el=>el.textContent.trim()));
  const added=new Set(expandSelection(nodes,original.ids));
  const byId=new Map(nodes.map(node=>[node.id,node]));
  for(const node of nodes){
    if(node.dimension==='group'||labels.has(node.label))continue;
    if(!added.has(node.id))continue;
    const chip=document.createElement(node.href?'a':'span');
    chip.className='ap-bookmark-tag'+(node.href?' ap-community-tag':'');
    chip.textContent=node.label;
    if(node.href)chip.href=node.href;
    else chip.dataset.tagId=node.id;
    row.append(chip);labels.add(node.label);
  }
  if(!store.canEditTags)return;
  const trigger=document.createElement('button'),panel=document.createElement('div');
  trigger.className='et-add';trigger.type='button';trigger.innerHTML='<img src="/library/icons/tabler/plus.svg" width="19" height="19" alt="">';
  trigger.title='添加标签';trigger.setAttribute('aria-label',trigger.title);
  panel.className='et-picker';panel.popover='auto';panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','编辑标签');trigger.popoverTargetElement=panel;
  panel.innerHTML=`<input type="search" placeholder="查找标签、国家或地区" aria-label="查找标签">
    <div class="et-options"></div>
    <footer><span role="status"></span><button type="button" disabled>保存</button></footer>`;
  row.append(trigger,panel);
  // A modal makes the underlying page inert. Move the same picker into it
  // so both entry points share the selection, revision and save handler.
  const dialog=row.closest('article')?.querySelector('.ap-lightbox')||row.closest('#view')?.querySelector('.ap-lightbox');
  const controls=dialog?.querySelector('.ap-image-controls');
  let anchor=trigger;
  if(controls){
    const edit=document.createElement('button');
    edit.type='button';edit.dataset.imageTags='';edit.textContent='编辑标签';
    edit.title='编辑当前条目的标签';
    controls.prepend(edit);
    edit.addEventListener('click',()=>{
      anchor=edit;
      dialog.append(panel);
      panel.showPopover({source:edit});
    },{signal});
    dialog.addEventListener('close',()=>{
      if(panel.matches(':popover-open'))panel.hidePopover();
      anchor=trigger;row.append(panel);
    },{signal});
    signal.addEventListener('abort',()=>edit.remove(),{once:true});
  }
  const search=panel.querySelector('input'),list=panel.querySelector('.et-options');
  const status=panel.querySelector('[role=status]'),save=panel.querySelector('footer button');
  let busy=false,timer;
  const children=new Map(),objects={id:'@objects',label:'物件类别',dimension:'group'};
  for(const node of nodes){
    const parent=byId.has(node.parentId)?node.parentId:node.dimension==='object-kind'?objects.id:null;
    if(!children.has(parent))children.set(parent,[]);
    children.get(parent).push(node);
  }
  if(children.has(objects.id))children.get(null).unshift(objects);
  function place(){
    const rect=anchor.getBoundingClientRect(),gap=10;
    const above=rect.top>innerHeight-rect.bottom;
    panel.style.maxHeight=Math.min(448,Math.max(200,(above?rect.top:innerHeight-rect.bottom)-2*gap))+'px';
    panel.style.left=Math.max(gap,Math.min(innerWidth-panel.offsetWidth-gap,rect.left))+'px';
    panel.style.top=Math.max(gap,Math.min(innerHeight-panel.offsetHeight-gap,above?rect.top-gap-panel.offsetHeight:rect.bottom+gap))+'px';
  }
  function marks(){
    const active=new Set(expandSelection(nodes,[...selected]));
    for(const el of list.querySelectorAll('button[data-tag]')){
      const key=el.dataset.tag;
      const locked=fixed.has(key)||(byId.get(key)?.dimension!=='country'&&labels.has(byId.get(key)?.label)&&!added.has(key));
      el.disabled=locked||active.has(key)&&!selected.has(key);
      el.setAttribute('aria-pressed',String(locked||active.has(key)));
    }
    const changes=[...selected].filter(key=>!original.ids.includes(key)).length+original.ids.filter(key=>!selected.has(key)).length;
    status.textContent=changes?changes+' 项更改':'';
    save.disabled=!changes||busy;
  }
  function column(parent,choices,term=''){
    const col=document.createElement('div');
    col.className='et-column';col.setAttribute('role','group');
    col.setAttribute('aria-label',parent?.label||'全部分类');
    list.append(col);
    const rows=parent&&parent.dimension!=='group'?[parent,...choices]:choices;
    for(const node of rows){
      const branch=node!==parent&&children.has(node.id);
      if(!branch&&node.dimension==='group')continue;
      const el=document.createElement('button');
      el.type='button';el.className='et-choice';
      const tag=document.createElement('span');
      tag.className='ap-bookmark-tag'+(node.href?' ap-community-tag':'');
      if(regionById(node.id))tag.dataset.geoTag='';
      tag.textContent=node.label;el.append(tag);
      if(term&&node.parentId){
        const hint=document.createElement('small');
        const path=[],seen=new Set();
        for(let p=byId.get(node.parentId);p&&!seen.has(p.id);p=byId.get(p.parentId)){
          seen.add(p.id);path.unshift(p.label);
        }
        hint.textContent=path.join(' › ');el.append(hint);
      }
      if(branch){
        el.setAttribute('aria-expanded','false');
        const open=()=>{
          clearTimeout(timer);
          if(!el.isConnected||busy||el.getAttribute('aria-expanded')==='true')return;
          while(col.nextElementSibling)col.nextElementSibling.remove();
          col.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded','false');
          el.setAttribute('aria-expanded','true');
          column(node,children.get(node.id));
          place();list.scrollLeft=list.scrollWidth;
        };
        el.onpointerenter=e=>{if(e.pointerType==='mouse'){clearTimeout(timer);timer=setTimeout(open,140)}};
        el.onpointerleave=()=>clearTimeout(timer);
        el.onclick=open;
        el.onkeydown=e=>{
          if(e.key==='ArrowRight'){
            e.preventDefault();open();col.nextElementSibling?.querySelector('button:enabled')?.focus();
          }
        };
      }else{
        el.dataset.tag=node.id;
        el.onclick=()=>{
          selected.has(node.id)?selected.delete(node.id):selected.add(node.id);
          marks();
        };
      }
      col.append(el);
    }
    if(!col.childElementCount)col.textContent='没有匹配的标签';
    marks();
  }
  list.onkeydown=e=>{
    const col=e.target.closest('.et-column');
    if(!col)return;
    if(e.key==='ArrowLeft'){
      const previous=col.previousElementSibling;
      if(!previous)return;
      e.preventDefault();
      const opener=previous.querySelector('[aria-expanded=true]');
      while(previous.nextElementSibling)previous.nextElementSibling.remove();
      opener.setAttribute('aria-expanded','false');opener.focus();place();
    }else if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const options=[...col.querySelectorAll('button:enabled')];
      options[(options.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)+options.length)%options.length]?.focus();
    }
  };
  function render(){
    clearTimeout(timer);
    const term=search.value.trim().toLowerCase();
    list.replaceChildren();
    column(null,term?findTags(nodes,term):children.get(null)||[],term);
    place();
  }
  search.oninput=render;
  panel.ontoggle=()=>{
    clearTimeout(timer);
    if(!panel.matches(':popover-open'))return;
    if(busy)return;
    selected.clear();for(const key of original.ids)selected.add(key);
    search.value='';render();search.focus({preventScroll:true});
  };
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  const reposition=()=>{if(panel.matches(':popover-open'))place()};
  window.addEventListener('resize',reposition,{signal});
  window.addEventListener('scroll',reposition,{signal,passive:true});
  save.onclick=async()=>{
    if(busy)return;
    busy=true;save.disabled=true;list.inert=search.inert=true;status.textContent='正在保存…';
    try{
      const saved=await saveEntryTags(id,[...selected],original.revision);
      store.entryTags.set(id,saved);
      if(panel.matches(':popover-open'))panel.hidePopover();
      store.changed();
    }catch(error){
      busy=false;save.disabled=false;list.inert=search.inert=false;
      status.textContent=error.message;
    }
  };
}
