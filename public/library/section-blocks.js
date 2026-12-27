import {renderMarkedText} from './section-sources.js';

export function headingLine(text){
  const m=/^(#{1,6})[ \t　]+(.*)$/.exec(text);
  return m?{level:m[1].length,text:m[2]}:{level:0,text};
}
export function blockText(host){
  return Array.from(host.childNodes,n=>plainText(n)).join('\n');
}
function plainText(node){
  if(!node.querySelector?.('sup[data-section-cite],[data-section-tools]'))return node.textContent;
  const copy=node.cloneNode(true);
  copy.querySelectorAll('sup[data-section-cite],[data-section-tools]').forEach(n=>n.remove());
  return copy.textContent;
}
export function levels(host){
  return Array.from(host.childNodes,n=>/^H[1-6]$/.test(n.nodeName)?Number(n.nodeName[1]):0);
}
export function blockOffset(host,node,at){
  if(node===host)return [...host.childNodes].slice(0,at).reduce((s,n)=>s+plainText(n).length+1,0)-(at&&at===host.childNodes.length?1:0);
  let block=node;
  while(block.parentNode!==host)block=block.parentNode;
  const range=new Range();range.selectNodeContents(block);range.setEnd(node,at);
  let offset=plainText(range.cloneContents()).length;
  while((block=block.previousSibling))offset+=plainText(block).length+1;
  return offset;
}
export function blockPoint(host,offset){
  for(const child of host.childNodes){
    if(offset<=child.textContent.length)return [child,offset];
    offset-=child.textContent.length+1;
  }
  return [host,host.childNodes.length];
}

export function paintBlocks(host,text,types=[],marks=[],editing=false){
  let pos=0;
  const children=text.split('\n').map((line,i)=>{
    const level=types[i];
    const el=document.createElement(Number.isInteger(level)&&level>=1&&level<=6?'h'+level:'p');
    const local=marks.filter(m=>m.start<pos+line.length&&m.end>pos).map(m=>({...m,start:Math.max(0,m.start-pos),end:Math.min(line.length,m.end-pos)}));
    renderMarkedText(el,line,local,editing);
    if(!line)el.append(document.createElement('br'));
    pos+=line.length+1;
    return el;
  });
  host.replaceChildren(...children);
}

export function enableBlocks(host){
  host.contentEditable='true';
  host.setAttribute('role','textbox');host.setAttribute('aria-multiline','true');
  host.setAttribute('aria-label','正文，行首输入井号和空格设置标题');
  host.addEventListener('focus',()=>document.execCommand('defaultParagraphSeparator',false,'p'));
  host.addEventListener('drop',e=>e.preventDefault());
  host.addEventListener('paste',e=>{
    e.preventDefault();
    const text=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');
    const lines=text.split('\n').map(headingLine);
    if(!lines.some(l=>l.level))return void document.execCommand('insertText',false,text);
    const temp=document.createElement('div');
    paintBlocks(temp,lines.map(l=>l.text).join('\n'),lines.map(l=>l.level));
    document.execCommand('insertHTML',false,temp.innerHTML);
  });
  host.addEventListener('beforeinput',e=>{
    if(e.isComposing)return;
    const sel=getSelection();
    if(!sel.isCollapsed||!sel.rangeCount)return;
    let block=sel.anchorNode;
    if(!block||block===host||!host.contains(block))return;
    while(block.parentNode!==host)block=block.parentNode;
    const prefix=new Range();prefix.selectNodeContents(block);prefix.setEnd(sel.anchorNode,sel.anchorOffset);
    const before=prefix.toString();
    if(e.inputType==='insertText'&&/^[ 　]$/.test(e.data)&&/^#{1,6}$/.test(before)){
      e.preventDefault();
      sel.removeAllRanges();sel.addRange(prefix);
      document.execCommand('delete');
      document.execCommand('formatBlock',false,'h'+before.length);
    }else if(e.inputType==='deleteContentBackward'&&!before&&/^H[1-6]$/.test(block.nodeName)){
      e.preventDefault();document.execCommand('formatBlock',false,'p');
    }else if(e.inputType==='insertLineBreak'){
      e.preventDefault();document.execCommand('insertParagraph');
    }
  });
  host.addEventListener('input',()=>{
    if(!host.firstChild||host.firstChild.nodeName==='BR'){
      paintBlocks(host,'');getSelection().collapse(host.firstChild,0);
    }
  });
}

// A run of adjacent plain paragraphs is one editing surface. Keep the source
// indices, so pre-existing text edits and citations still address the same slots.
export function blockEditor(state,inputs){
  const runs=[],map=new Map(),marks=[];
  const groups=[];
  for(const [i,input] of inputs.entries()){
    if(!input.classList?.contains('section-edit-field'))continue;
    const parent=input.parentElement;
    if(!parent?.matches('p')||parent.childNodes.length!==1||parent.closest('dd,dt,li,table,summary,button,a'))continue;
    const prev=groups.at(-1);
    if(prev&&prev.at(-1).p.nextElementSibling===parent)prev.push({i,p:parent});
    else groups.push([{i,p:parent}]);
  }
  for(const group of groups){
    const host=document.createElement('div');
    host.className='section-edit-field section-blocks';
    const first=group[0].i,types=[];
    let offset=0;
    const lines=[];
    for(const {i} of group){
      const value=state.values[i];
      map.set(i,{i:first,offset});
      if(state.levels[i]?.length===0&&!value)continue;
      types.push(...value.split('\n').map((_,j)=>state.levels[i]?.[j]||0));
      offset+=value.length+1;
      lines.push(value);
    }
    const text=lines.join('\n');
    group[0].p.before(host);
    for(const {p} of group)p.remove();
    paintBlocks(host,text,types);
    enableBlocks(host);
    inputs[first]=host;
    runs.push({host,group,first,text,types});
  }
  function translate(r){
    const dest=map.get(r.i);
    return dest?{...r,i:dest.i,start:r.start+dest.offset,end:r.end+dest.offset}:r;
  }
  for(const m of state.marks)marks.push(translate(m));
  return {marks,translate,
    read(raw,rawMarks){
      const values=raw.slice(),layout={},result=rawMarks.filter(m=>!map.has(m.i));
      for(const {host,first,group,text,types} of runs){
        const next=levels(host),lines=raw[first].split('\n');
        const same=text===raw[first]&&String(next)===String(types);
        let offset=0;
        group.forEach(({i},j)=>{
          const count=same?(state.levels[i]?.length??state.values[i].split('\n').length):j===group.length-1?lines.length:1;
          values[i]=lines.splice(0,count).join('\n');
          const part=next.splice(0,count);
          if(part.some(Boolean)||part.length>1||!part.length)layout[i]=part;
          for(const mark of rawMarks){
            if(mark.i!==first||mark.end<=offset||mark.start>=offset+values[i].length)continue;
            result.push({...mark,i,start:Math.max(0,mark.start-offset),end:Math.min(values[i].length,mark.end-offset)});
          }
          if(part.length)offset+=values[i].length+1;
        });
      }
      return {values,marks:result.sort((a,b)=>a.i-b.i),layout};
    },
    restore(){
      for(const {group,host} of runs)host.replaceWith(...group.map(g=>g.p));
    }
  };
}
