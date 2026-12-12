// Keep the paragraph as the only editable source. Split only at dated sentence starts.
export function datedEvents(text){
  const parts=text.trim().split(/(?<=[。！？；\n])\s*(?=\d{3,4}\s*年)/u);
  const events=parts.map(part=>{
    const match=part.match(/^(\d{3,4})\s*年[，、：\s]*(.+)$/su);
    return match && {year:match[1],text:match[2]};
  });
  return events.every(Boolean)?events:[];
}

export function sectionTimeline(el,paragraph,orientation){
  const controls=el('div',{class:'chronology-switch',role:'group','aria-label':'段落视图'});
  const list=el('ol',{class:'chronology-list','aria-label':'时间轴'});
  const root=el('div',{class:'chronology','data-section-tools':'timeline'},[controls,list]);
  let axis=orientation==='horizontal'?'horizontal':'vertical';
  function show(mode){
    const events=datedEvents(paragraph.textContent);
    if(!events.length)mode='paragraph';
    if(mode!=='paragraph')axis=mode;
    root.dataset.mode=mode;
    for(const button of controls.children)button.setAttribute('aria-pressed',String(button.dataset.mode==='timeline'?mode!=='paragraph':mode===button.dataset.mode));
    list.replaceChildren(...events.map(event=>el('li',{},[
      el('time',{datetime:event.year.padStart(4,'0'),text:event.year+' 年'}),
      el('span',{text:event.text})
    ])));
    list.scrollLeft=0;
    root.hidden=!events.length;
  }
  for(const [mode,label] of [['paragraph','段落'],['timeline','时间轴'],['vertical','竖向'],['horizontal','横向']]){
    const button=el('button',{type:'button','data-mode':mode,text:label});
    button.onclick=()=>show(mode==='timeline'?axis:mode);
    controls.append(button);
  }
  show('paragraph');
  // Regenerate after saved admin edits, including those applied on initial load.
  new MutationObserver(()=>{
    if(!paragraph.querySelector('[contenteditable]'))show(root.dataset.mode==='paragraph'?'paragraph':axis);
  }).observe(paragraph,{characterData:true,childList:true,subtree:true});
  return root;
}
