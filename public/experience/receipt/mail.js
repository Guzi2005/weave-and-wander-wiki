import {parseReceipts} from './parse.js';
import {addNotes} from './book.js';
import {checklist,validateChecks,setTask} from './tasks.js';

export const format='ww-receipt-inbox-v1';

export function readInbox(raw){
  const data=JSON.parse(raw);
  if(data?.format!==format || !Array.isArray(data.entries)) throw Error('不是小票收件箱');
  const ids=new Set();
  return data.entries.map(row=>{
    const {id,created}=row;
    if(typeof id!=='string'||!/^[\da-f-]{36}$/i.test(id)||ids.has(id)||
       !Number.isSafeInteger(created)||created<0||created>=8640000000000000) throw Error('收件记录无效');
    ids.add(id);
    const [item]=parseReceipts(JSON.stringify([row]));
    if(item.todo){
      const {items,checked}=checklist(item.text);
      item.checked=validateChecks(row.checked??checked,items.length);
    }
    return {id,created,...item};
  });
}

// Compare against the last source state, not the local checks. Re-reading a file
// must not undo a local action, even if the ticket has since been shredded.
export function receive(book,entries){
  const seen=new Set(book.received);
  const notes=new Map(book.notes.map(note=>[note.id,note]));
  const fresh=[];
  let changed=0;
  for(const row of entries){
    const note=notes.get(row.id);
    if(!seen.has(row.id)){
      if(!note) fresh.push(row);
      continue;
    }
    if(!note?.sourceChecked||!row.todo||note.text!==row.text) continue;
    const before=new Set(note.sourceChecked), after=new Set(row.checked);
    for(const index of new Set([...before,...after])){
      if(before.has(index)===after.has(index)) continue;
      setTask(note,index,after.has(index));
      changed++;
    }
    note.sourceChecked=row.checked;
  }
  if(fresh.length){
    const added=addNotes(book,fresh.reverse());
    added.forEach((note,i)=>{
      const row=fresh[i];
      note.id=row.id;
      note.created=row.created;
      if(note.todo){
        note.checked=[...row.checked];
        note.sourceChecked=row.checked;
        note.done=row.checked.length===checklist(note.text).items.length;
      }
      seen.add(row.id);
    });
    book.received=[...seen];
  }
  return {added:fresh.length,changed};
}
