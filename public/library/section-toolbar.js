import {blockOffset,blockPoint,blockText,levels,paintBlocks} from './section-blocks.js';
import {moveMarks,toggleMark} from './section-marks.js';
import {editSource,renderMarkedText} from './section-sources.js';

function action(label,text,fn){
  const b=document.createElement('button');
  b.type='button';b.title=label;b.setAttribute('aria-label',label);b.textContent=text;
  b.onmousedown=e=>e.preventDefault();
  b.onclick=fn;
  return b;
}
function selected(){
  const s=window.getSelection();
  return s?.rangeCount?s.getRangeAt(0):null;
}

// 保存的是每个文本字段内的偏移，跨行或跨行内链接时各片段共享一个来源 ID。
export function rangesFor(nodes,range=selected()){
  if(!range)return [];
  return nodes.flatMap((node,i)=>{
    if(!range.intersectsNode(node))return [];
    // 阅读态已有注码和书影不属于正文，重复选注时不能把 [1] 等计入偏移。
    function length(r){
      if(node.nodeType===Node.TEXT_NODE||node.isContentEditable)return r.toString().length;
      const fragment=r.cloneContents();
      fragment.querySelectorAll('sup[data-section-cite],[data-section-tools]').forEach(n=>n.remove());
      return fragment.textContent.length;
    }
    function offset(container,at,fallback){
      if(!node.contains(container))return fallback;
      if(node.classList?.contains('section-blocks'))return blockOffset(node,container,at);
      const r=new Range();r.selectNodeContents(node);r.setEnd(container,at);
      return length(r);
    }
    const start=offset(range.startContainer,range.startOffset,0);
    const full=new Range();full.selectNodeContents(node);
    const end=offset(range.endContainer,range.endOffset,node.classList?.contains('section-blocks')?blockText(node).length:length(full));
    return end>start||range.collapsed?[{i,start,end}]:[];
  });
}
function point(host,offset){
  if(host.classList?.contains('section-blocks')){
    const [child,at]=blockPoint(host,offset);
    return child===host||child.nodeType===3?[child,at]:point(child,at);
  }
  const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
    if(offset<=n.length)return [n,offset];
    offset-=n.length;
  }
  return [host,host.childNodes.length];
}
function restore(inputs,ranges){
  if(!ranges.length)return;
  const a=ranges[0],b=ranges.at(-1);
  inputs[a.i].focus({preventScroll:true});
  window.getSelection().setBaseAndExtent(...point(inputs[a.i],a.start),...point(inputs[b.i],b.end));
}

function position(menu,rect){
  const left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,rect.left+rect.width/2-menu.offsetWidth/2));
  const top=rect.top-menu.offsetHeight-9;
  menu.style.left=left+'px';
  menu.style.top=Math.max(5,Math.min(innerHeight-menu.offsetHeight-5,top>55?top:rect.bottom+7))+'px';
}

const formats=[['highlight','标记','标记'],['bold','加粗','B'],['italic','斜体','I'],['quote','引用','❝']];
const ignore='.section-edit-field,[data-section-tools],nav,form,dialog,button,a,input,textarea,select,[contenteditable],.origin-marks-host';
export function selectionMenu(view,editable){
  const menu=document.createElement('div');
  menu.className='section-toolbar';
  const abort=new AbortController();
  let target,ranges;
  const opts={signal:abort.signal};
  function run(command){
    menu.remove();
    target(ranges,command);
  }
  menu.setAttribute('role','toolbar');menu.setAttribute('aria-label','选中文字');
  menu.append(action('编辑所选文字','编辑',()=>run()));
  for(const [kind,name,text] of formats){
    const b=action(name,text,()=>run(kind));b.dataset.mark=kind;menu.append(b);
  }
  menu.append(action('为所选文字标注来源','＋ 来源',()=>run('source')));
  function resolve(range){
    if(!range||!view.contains(range.commonAncestorContainer))return;
    const el=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
    if(el?.closest(ignore))return;
    const item=editable.get(range.startContainer)||editable.get(el?.closest('.section-value,.section-blocks'))||
      editable.get(range.startContainer.childNodes[range.startOffset]);
    if(!item)return;
    const parts=rangesFor(item.nodes,range);
    if(!parts.length||!item.allowed.has(item.nodes[parts[0].i])||!item.allowed.has(item.nodes[parts.at(-1).i]))return;
    const last=item.nodes[parts.at(-1).i];
    if(!last.contains(range.endContainer)&&!(range.endContainer===last.parentNode&&last===range.endContainer.childNodes[range.endOffset-1]))return;
    return {item,parts:parts.filter(({i})=>item.allowed.has(item.nodes[i])),el};
  }
  view.addEventListener('dblclick',e=>{
    if(e.defaultPrevented||e.target.closest(ignore))return;
    const hit=resolve(selected());
    if(!hit||!e.target.contains(hit.el)&&!hit.el.contains(e.target))return;
    e.preventDefault();menu.remove();
    hit.item.start(hit.parts);
  },opts);
  function scan(){
    const range=selected();
    menu.remove();
    if(!range||range.collapsed||!range.toString().trim()||!view.contains(range.commonAncestorContainer))return;
    const hit=resolve(range);
    if(!hit||hit.item.catalog)return;
    ranges=hit.parts;target=hit.item.start;
    const heading=ranges.some(({i})=>hit.item.nodes[i].parentElement.closest('h2,h3,h4,summary'));
    for(const b of [...menu.children].slice(1))b.hidden=heading;
    const rect=range.getBoundingClientRect();
    if(rect.bottom<0||rect.top>innerHeight)return;
    document.body.append(menu);position(menu,rect);
  }
  document.addEventListener('selectionchange',scan,{signal:abort.signal});
  function reposition(){
    if(!menu.isConnected)return;
    const rect=selected()?.getBoundingClientRect();
    if(!rect||rect.bottom<0||rect.top>innerHeight)return menu.remove();
    position(menu,rect);
  }
  window.addEventListener('scroll',reposition,{capture:true,...opts});
  window.addEventListener('resize',reposition,opts);
  return ()=>{abort.abort();menu.remove();};
}

export function toolbar(inputs,state,save,cancel,initial,command){
  const enabled=el=>el.classList?.contains('section-edit-field');
  const read=(el,i)=>!enabled(el)?state.values[i]:el.matches('.section-blocks')?blockText(el):el.textContent;
  const values=inputs.map(read);
  let marks=state.marks.slice(),ranges=initial||[],dialog;
  const abort=new AbortController(),opts={signal:abort.signal};
  const menu=document.createElement('div');
  menu.className='section-toolbar';
  menu.setAttribute('role','toolbar');menu.setAttribute('aria-label','正文排版');
  const isBody=i=>enabled(inputs[i])&&!inputs[i].closest('h2,h3,h4,summary');
  const paint=i=>{
    const el=inputs[i],local=marks.filter(m=>m.i===i);
    if(!enabled(el))return;
    if(el.matches('.section-blocks'))paintBlocks(el,values[i],levels(el),local,true);
    else renderMarkedText(el,values[i],local,true);
  };
  const sourceAt=()=>marks.find(m=>m.kind==='citation'&&ranges.some(r=>m.i===r.i&&r.start<m.end&&r.end>m.start));
  function selection(){
    if(dialog||!menu.isConnected||!save.isConnected)return;
    const range=selected(),next=rangesFor(inputs,range);
    if(!next.length||!enabled(inputs[next[0].i])||!enabled(inputs[next.at(-1).i])){if(!menu.contains(document.activeElement))menu.hidden=true;return;}
    ranges=next.filter(r=>enabled(inputs[r.i]));
    const hasText=ranges.some(r=>r.end>r.start),body=ranges.every(r=>isBody(r.i));
    menu.hidden=!hasText||state.catalog;
    if(menu.hidden)return;
    heading.hidden=next.length!==1||!inputs[next[0].i].matches('.section-blocks');
    if(!heading.hidden)heading.value=range.startContainer.parentElement?.closest('h1,h2,h3,h4,h5,h6')?.localName||'p';
    for(const b of menu.querySelectorAll('[data-mark]')){
      b.disabled=!hasText||!body;
      b.setAttribute('aria-pressed',String(marks.some(m=>m.kind===b.dataset.mark&&next.some(r=>m.i===r.i&&m.start<=r.start&&m.end>=r.end))));
    }
    source.disabled=!hasText||!body;
    source.textContent=sourceAt()?'改来源':'＋ 来源';
    const rect=range.getBoundingClientRect();
    const target=rect.height?rect:inputs[next[0].i].getBoundingClientRect();
    position(menu,target);
    const box=menu.getBoundingClientRect(),controls=save.parentElement.getBoundingClientRect();
    if(box.top<controls.bottom&&box.bottom>controls.top&&box.left<controls.right&&box.right>controls.left){
      menu.style.top=Math.min(innerHeight-box.height-5,target.bottom+9)+'px';
    }
  }
  function draw(){
    for(const {i} of ranges)paint(i);
    restore(inputs,ranges);selection();
  }
  function format(kind){
    if(!ranges.some(r=>r.end>r.start)||!ranges.every(r=>isBody(r.i)))return;
    marks=toggleMark(marks,ranges,kind);draw();
  }
  function cite(){
    if(!ranges.length||!ranges.every(r=>isBody(r.i)))return;
    const old=sourceAt()?.source;
    const excerpt=ranges.map(({i,start,end})=>values[i].slice(start,end)).join('');
    if(!excerpt.trim())return;
    dialog=editSource(menu.parentElement,excerpt,old,value=>{
      if(old){
        marks=marks.flatMap(m=>m.source?.id!==old.id?[m]:value?[{...m,source:value}]:[]);
      }else if(value){
        for(const range of ranges)marks.push({...range,kind:'citation',source:value});
      }
      inputs.forEach((_,i)=>paint(i));
    });
    dialog.addEventListener('close',()=>{
      dialog=null;
      if(save.isConnected){restore(inputs,ranges);selection();}
    },{once:true,signal:abort.signal});
  }
  function update(i,text){
    marks=moveMarks(marks,i,values[i],text);values[i]=text;
  }
  function replace(text){
    if(ranges.length!==1)return;
    const {i,start,end}=ranges[0],at=start+text.length;
    update(i,values[i].slice(0,start)+text+values[i].slice(end));
    ranges=[{i,start:at,end:at}];draw();
  }
  function indent(out){
    for(const r of ranges){
      const {i}=r,value=values[i];
      const a=value.slice(0,r.start).lastIndexOf('\n')+1;
      const starts=[a];
      for(let k=a;k<r.end-1;k++)if(value[k]==='\n')starts.push(k+1);
      for(const p of starts.reverse()){
        const count=out?(values[i].slice(p).match(/^(?:　{1,2}| {1,4}|\t)/)?.[0].length||0):0;
        const prefix=out?'':'　　';
        update(i,values[i].slice(0,p)+prefix+values[i].slice(p+count));
        const delta=prefix.length-count;
        r.start=r.start<p?r.start:Math.max(p,r.start+delta);
        r.end=Math.max(p,r.end+delta);
      }
    }
    draw();
  }
  for(const [kind,name,text] of formats){
    const b=action(name,text,()=>format(kind));b.dataset.mark=kind;menu.append(b);
  }
  const source=action('标注或修改信息源','＋ 来源',cite);
  const heading=document.createElement('select');
  heading.setAttribute('aria-label','段落样式');
  for(let i=0;i<=6;i++)heading.add(new Option(i?'标题 '+i:'正文',i?'h'+i:'p'));
  heading.onchange=()=>{
    const tag=heading.value;
    restore(inputs,ranges);
    document.execCommand('formatBlock',false,tag);
  };
  menu.append(heading);
  menu.append(action('增加缩进','→|',()=>indent(false)),action('减少缩进','|←',()=>indent(true)),
    action('换行','↵',()=>replace('\n')),source,action('保存本节','✓',()=>save.click()),action('取消编辑','×',()=>cancel.click()));
  document.body.append(menu);
  for(const [i,span] of inputs.entries()){
    if(!enabled(span))continue;
    paint(i);
    span.addEventListener('input',()=>update(i,read(span)),opts);
    span.addEventListener('beforeinput',e=>{
      if(span.matches('.section-blocks'))return;
      if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'){
        e.preventDefault();selection();replace(e.inputType==='insertParagraph'?'\n\n':'\n');
      }
    },opts);
    span.addEventListener('keydown',e=>{
      if(e.isComposing)return;
      if(e.key==='Tab'&&!span.hasAttribute('data-fact')){e.preventDefault();selection();indent(e.shiftKey);}
      if((e.metaKey||e.ctrlKey)&&['b','i','Enter','s'].includes(e.key)){
        e.preventDefault();selection();
        if(e.key==='Enter'||e.key==='s')save.click();else if(!state.catalog)format(e.key==='b'?'bold':'italic');
      }
    },opts);
    span.addEventListener('paste',e=>{
      if(span.matches('.section-blocks'))return;
      e.preventDefault();selection();replace(e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n'));
    },opts);
  }
  document.addEventListener('selectionchange',selection,opts);
  window.addEventListener('scroll',selection,{...opts,capture:true});
  window.addEventListener('resize',selection,opts);
  const observer=new MutationObserver(()=>{if(!save.isConnected)dispose();});
  observer.observe(document.body,{childList:true,subtree:true});
  function dispose(){observer.disconnect();abort.abort();dialog?.close();menu.remove();}
  if(initial?.length)restore(inputs,initial);
  else (inputs.find((_,i)=>isBody(i))||inputs.find(enabled)).focus({preventScroll:true});
  selection();
  if(command==='source')cite();
  else if(formats.some(([kind])=>kind===command))format(command);
  return {values,marks:()=>marks,dispose,menu};
}
