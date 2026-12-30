// Positions refer to the original lines, even when two tasks have the same wording.
export function checklist(text){
  const lines=text.split(/\r\n?|\n|\u2028|\u2029/).map(s=>s.trim()).filter(Boolean);
  const title=lines.length>1 && /^#\s+/.test(lines[0])?lines.shift().replace(/^#\s+/,''):'';
  const checked=[];
  const items=lines.map((line,index)=>{
    const value=line.replace(/^(?:[-*+•]|\d+[.)、])\s+/,'');
    const marker=value.match(/^(?:\[([ xX])\]|([☐☑✓]))\s*(.+)$/);
    if(!marker) return value;
    if(/[xX☑✓]/.test(marker[1]||marker[2])) checked.push(index);
    return marker[3];
  });
  return {title,items,checked};
}

export function validateChecks(indices,size){
  if(!Array.isArray(indices)||indices.length>size||new Set(indices).size!==indices.length||
    indices.some(i=>!Number.isInteger(i)||i<0||i>=size)) throw Error('待办勾选记录无效');
  return indices;
}

export function taskOrder(size,checked){
  const done=new Set(checked);
  return [...Array(size).keys()].filter(i=>!done.has(i)).concat(checked);
}

export function setTask(note,index,value){
  const size=checklist(note.text).items.length;
  if(!note.todo||index<0||index>=size) throw Error('待办项无效');
  if(value && !note.checked.includes(index)) note.checked.push(index);
  if(!value) note.checked=note.checked.filter(i=>i!==index);
  note.done=note.checked.length===size;
}

export function copyText(note){
  if(!note.todo) return note.text;
  const {title,items}=checklist(note.text);
  const checked=new Set(note.checked);
  const rows=taskOrder(items.length,note.checked).map(i=>(checked.has(i)?'- [x] ':'- [ ] ')+items[i]);
  if(title) rows.unshift('# '+title);
  return rows.join('\n');
}
