import {setupAppearance} from './appearance.js';
import {setupAttachments,appendContent} from './attachments.js';
import {deletePhoto,exportBook,restorePhotos} from './photos.js';
import {linkName} from './references.js';
import {checklist,copyText,setTask,taskOrder} from './tasks.js';
import {setupInbox} from './inbox.js';
import {addNotes,blank,colors,mergeBackup,readBackup,tagColor} from './book.js';
import {setupAssistant} from './assistant.js';
import {enableDrag,feed,shred} from './motion.js';
import {icon,stamp} from './art.js';

const $=selector=>document.querySelector(selector);
function el(name,cls='',text=''){
  const node=document.createElement(name);
  node.className=cls;
  node.textContent=text;
  return node;
}
const wall=$('#wall'), memo=$('#memo'), category=$('#category'), search=$('#search');
const key='ww.memo-press.v1';
let book=blank(), filter='', paper, timer, writable=true;
const samples=[
  {text:'写一张小票\n选好纸色，按下打印。单击小票就能复制。',tag:'备忘',color:colors[0][1]},
  {text:'勾掉这条待办\n拖动票头试试碎纸机\n选好纸色',tag:'待办',todo:true,checked:[2],color:colors[1][1]},
  {text:'从照片里取色\n存下喜欢的配色，做成色卡。',art:'swatches',url:'/#/experience/swatches',label:'打开色彩分析',tag:'资源',color:colors[5][1]}
].map((row,i)=>({...row,id:'sample'+i,sample:i,number:i+1}));

for(const node of document.querySelectorAll('[data-icon]')) node.prepend(icon(node.dataset.icon));
for(const btn of document.querySelectorAll('[data-close]')) btn.onclick=()=>btn.closest('dialog').close();
function notice(text,undo){
  const box=$('#notice'), btn=$('#notice button');
  clearTimeout(timer);
  box.hidden=false;
  $('#notice span').textContent=text;
  btn.hidden=!undo;
  btn.onclick=()=>{box.hidden=true;undo?.();};
  timer=setTimeout(()=>{box.hidden=true;btn.onclick=null;},undo?7500:2400);
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);return true;}
  catch{
    const area=el('textarea');
    area.value=text;
    area.style.position='fixed';
    area.style.top='0';
    (document.querySelector('dialog[open]')||document.body).append(area);
    area.select();
    try{return document.execCommand('copy');}catch{return false;}finally{area.remove();}
  }
}
function update(mutate){
  const target=document.querySelector('dialog[open] [role=alert]');
  try{
    if(!writable) throw Error();
    const raw=localStorage.getItem(key);
    const next=raw?readBackup(raw):blank();
    if(mutate(next)===false) return true;
    localStorage.setItem(key,JSON.stringify(next));
    book=next;
    return true;
  }catch{
    const msg='未能保存，请检查浏览器存储权限和剩余空间。';
    if(target) target.textContent=msg;
    else notice(msg);
    return false;
  }
}
function load(){
  try{
    const raw=localStorage.getItem(key);
    book=raw?readBackup(raw):blank();
    writable=true;
  }catch{
    writable=false;
    notice('无法读取本地小票，已停止写入以保护原数据。');
  }
  render();
}
window.addEventListener('storage',e=>{if(e.key===key || e.key===null) load();});

function paint(node,color){
  node.style.setProperty('--paper',color);
  const [r,g,b]=color.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
  const lum=[r,g,b].map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  const brightness=.2126*lum[0]+.7152*lum[1]+.0722*lum[2];
  node.style.setProperty('--print',brightness<.17?'#fff':brightness<.37?'#101914':'#26332f');
}
function palette(host,current,choose){
  host.replaceChildren();
  for(const [label,color] of colors){
    const b=el('button','swatch');
    b.type='button';
    b.style.setProperty('--paper',color);
    b.title=label;
    b.setAttribute('aria-label',label);
    b.setAttribute('aria-pressed',current===color);
    b.onclick=()=>choose(color);
    host.append(b);
  }
  const picker=el('label','swatch custom'), input=el('input');
  input.type='color';
  input.value=current;
  input.setAttribute('aria-label','自定义纸色');
  picker.title='自定义纸色';
  if(!colors.some(([,c])=>c===current)){
    picker.style.background=current;
    picker.setAttribute('aria-pressed','true');
  }
  input.onchange=()=>choose(input.value);
  picker.append(input);
  host.append(picker);
}
function setPaper(value){
  paper=value;
  $('.roller').style.setProperty('--paper',paper);
  paint($('.draft'),paper);
  palette($('#colors'),paper,setPaper);
}
function selectTag(){
  $('#task').checked=category.value==='待办';
  taskHint();
  setPaper(tagColor(book,category.value));
}
function taskHint(){
  memo.placeholder=$('#task').checked?'每行一件待办，完成后自动排到末尾\n可用「# 标题」作为第一行':'写点什么…';
}
$('#task').onchange=taskHint;
category.onchange=selectTag;
function render(){
  const old=category.value;
  category.replaceChildren(...book.tags.map(tag=>new Option(tag.name,tag.name)));
  if(book.tags.some(t=>t.name===old)) category.value=old;
  if(old!==category.value || !paper) selectTag();
  if(!book.tags.some(t=>t.name===filter)) filter='';
  const group=$('#filters');
  group.replaceChildren();
  for(const {name} of [{name:''},...book.tags]){
    const b=el('button','',name||'全部');
    b.setAttribute('aria-pressed',filter===name);
    b.onclick=()=>{filter=name;render();};
    group.append(b);
  }
  renderWall();
}
function renderWall(){
  const query=search.value.trim().toLowerCase();
  const rows=(book.examples?samples:book.notes).filter(n=>(!filter || n.tag===filter) &&
    [n.text,n.tag,n.url,n.label].join(' ').toLowerCase().includes(query));
  $('#total').textContent=rows.length+(book.examples?' 张示例':' 张');
  $('#dismiss').hidden=!book.examples;
  wall.replaceChildren(...rows.map(ticket));
  $('#empty').hidden=!!rows.length;
  const searching=filter||query;
  $('#empty strong').textContent=searching?'没有匹配的小票':'还没有小票';
  $('#empty button').textContent=searching?'查看全部':'写一张备忘';
  $('#empty button').onclick=()=>{if(searching) reset();else memo.focus();};
}
function reset(){
  filter=search.value='';
  render();
}
search.oninput=renderWall;
const more=$('#more');
document.addEventListener('click',event=>{
  if(more.open && !event.target.closest('#more summary')) more.open=false;
});
more.addEventListener('focusout',event=>{
  if(event.relatedTarget && !more.contains(event.relatedTarget)) more.open=false;
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && more.open){
    more.open=false;
    more.querySelector('summary').focus();
  }
});
$('#dismiss').onclick=()=>{if(update(next=>{next.examples=false;})) reset();};

function renderChecklist(note,head,content){
  const {title,items}=checklist(note.text);
  const tally=el('span','tally');
  head.insertBefore(tally,head.lastChild);
  if(title){
    const heading=el('strong');
    appendContent(heading,title);
    content.append(heading);
  }
  const list=el('ul','checklist');
  content.append(list);
  const rows=items.map((text,index)=>{
    const row=el('li'), box=el('input'), label=el('span');
    box.type='checkbox';
    box.setAttribute('aria-label',text);
    appendContent(label,text);
    row.append(box,label);
    box.onchange=()=>{
      const state=box.checked;
      if(note.sample!==undefined) setTask(note,index,state);
      else {
        let saved;
        if(!update(next=>{
          saved=next.notes.find(n=>n.id===note.id);
          setTask(saved,index,state);
        })){box.checked=!state;return;}
        note.checked=saved.checked;
        note.done=saved.done;
      }
      arrange();
      box.focus({preventScroll:true});
    };
    return row;
  });
  function arrange(){
    const done=new Set(note.checked);
    tally.textContent=done.size+' / '+items.length;
    tally.setAttribute('aria-label','已完成 '+done.size+' 项，共 '+items.length+' 项');
    tally.classList.toggle('complete',done.size===items.length);
    for(const i of taskOrder(items.length,note.checked)){
      rows[i].firstChild.checked=done.has(i);
      rows[i].classList.toggle('finished',done.has(i));
      list.append(rows[i]);
    }
  }
  arrange();
}

function ticket(note){
  const node=el('article','ticket');
  node.classList.toggle('todo',!!note.todo);
  node.dataset.id=note.id;
  node.tabIndex=0;
  node.title='单击复制 · 拖动票头可碎纸';
  node.setAttribute('aria-label',note.tag+'小票，回车复制');
  paint(node,note.color);
  const receipt=el('div','paper'), head=el('header','row'), del=el('button','remove');
  del.setAttribute('aria-label','删除小票');
  del.title='删除小票';
  del.append(icon('close'));
  del.onclick=()=>remove(node);
  head.append(el('span','category','# '+note.tag),del);
  const content=el('div','content');
  if(note.sample===0||note.sample===1) content.append(stamp(note.sample));
  if(note.todo) renderChecklist(note,head,content);
  else {
    const [first,...rest]=note.text.split('\n');
    const heading=el('strong');
    appendContent(heading,first);
    content.append(heading);
    appendContent(content,rest.join('\n'));
  }
  attachments.decorate(note,head,content);
  const footer=el('footer'), meta=el('div','row metadata');
  const date=new Date(note.created??Date.now());
  const fmt=value=>String(value).padStart(2,'0');
  const stampText=note.created?
    date.getFullYear()+'-'+fmt(date.getMonth()+1)+'-'+fmt(date.getDate())+' '+fmt(date.getHours())+':'+fmt(date.getMinutes()):'示例';
  meta.append(el('span','',stampText),el('span','','No. '+String(note.number).padStart(4,'0')));
  const barcode=el('div','barcode');
  barcode.style.backgroundPosition=note.number%30+'px';
  footer.append(meta,barcode);
  receipt.append(head,content,footer);
  node.append(receipt);
  const copyNote=async()=>notice(await copy([copyText(note),note.url].filter(Boolean).join('\n'))?'已复制小票内容':'复制失败，请允许剪贴板访问');
  node.onclick=e=>{if(!e.target.closest('button,input,a')) copyNote();};
  node.onkeydown=e=>{
    if(e.target===node && ['Enter',' '].includes(e.key)){e.preventDefault();copyNote();}
  };
  return node;
}

// Allow deletion to be undone before releasing the stored image.
function discard(id){
  if(!id) return;
  setTimeout(async()=>{
    try{
      const latest=readBackup(localStorage.getItem(key));
      if(!latest.notes.some(note=>note.photo===id)) await deletePhoto(id);
    }catch{/* Keep the picture if the book is temporarily unreadable. */}
  },10000);
}
function remove(node,ghost){
  const rows=book.examples?samples:book.notes;
  const index=rows.findIndex(n=>n.id===node.dataset.id);
  if(index<0) return;
  const note=rows[index],example=book.examples;
  if(example) samples.splice(index,1);
  else if(!update(next=>{next.notes=next.notes.filter(n=>n.id!==note.id);})) return;
  discard(note.photo);
  if(ghost) shred(ghost);
  renderWall();
  notice(ghost?'已碎纸':'已删除小票',()=>{
    if(example) samples.splice(index,0,note);
    else if(!update(next=>{
      if(!next.notes.some(n=>n.id===note.id)) next.notes.splice(index,0,note);
    })) return;
    renderWall();
  });
}
enableDrag(wall,remove);

function print(rows){
  if(!update(next=>addNotes(next,rows))) return false;
  reset();
  feed([...wall.children].slice(0,rows.length));
  notice('已打印 '+rows.length+' 张小票');
  window.scrollTo({top:0,behavior:'instant'});
  return true;
}
memo.oninput=()=>$('#count').textContent=memo.value.length+' / 4000';
$('#print').onclick=async()=>{
  const draft=attachments.draft;
  const original=memo.value;
  const text=original.trim()||draft.label||(draft.url?linkName(draft.url):draft.data||draft.art&&draft.art!=='none'?'图片备忘':'');
  if(!text){notice('先写点内容吧');memo.focus();return;}
  const row={text,tag:category.value,todo:$('#task').checked,color:paper};
  $('#print').disabled=true;
  try{
    const media=await attachments.materialize(draft);
    if(!print([{...row,...media}])){discard(media.photo);return;}
    if(draft===attachments.draft) attachments.resetDraft();
    if(memo.value===original) memo.value='';
    memo.oninput();
    selectTag();
  }catch{notice('无法保存配图，请检查浏览器存储空间。');}
  finally{$('#print').disabled=false;}
};
memo.onkeydown=e=>{if((e.ctrlKey||e.metaKey) && e.key==='Enter' && !e.isComposing) $('#print').click();};

function showTags(){
  const host=$('#tagList');
  host.replaceChildren();
  for(const tag of book.tags){
    const row=el('div','tag-row'), group=el('div','colors');
    palette(group,tag.color,color=>{
      if(!update(next=>{next.tags.find(t=>t.name===tag.name).color=color;})) return;
      if(category.value===tag.name) setPaper(color);
      showTags();
      render();
    });
    row.append(el('span','tagName','# '+tag.name),group);
    host.append(row);
  }
}
$('#tags').onclick=()=>{showTags();$('#settings').showModal();};
$('#newTag').onsubmit=e=>{
  e.preventDefault();
  const input=$('#newTag input'), name=input.value.trim();
  if(!name || /[\u2028\u2029]/.test(name) || book.tags.some(t=>t.name===name)){
    input.setCustomValidity('请输入未使用的单行标签名称');
    input.reportValidity();
    input.oninput=()=>input.setCustomValidity('');
    return;
  }
  if(!update(next=>next.tags.push({name,color:colors[0][1]}))) return;
  input.value='';
  render();
  category.value=name;
  selectTag();
  showTags();
  $('#tagList').lastChild.scrollIntoView({block:'nearest'});
};

$('#backup').onclick=()=>{$('#fileMessage').textContent='';$('#files').showModal();};
$('#download').onclick=async()=>{
  const a=el('a');
  try{a.href=URL.createObjectURL(new Blob([await exportBook(book)],{type:'application/json'}));}
  catch(e){$('#fileMessage').textContent=e.message;return;}
  a.download='memo-press-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
$('#restore').onchange=async e=>{
  const file=e.target.files[0];
  if(!file) return;
  e.target.value='';
  try{
    if(file.size>64*1024*1024) throw Error();
    const raw=await file.text();
    const incoming=readBackup(raw);
    if(!confirm('合并此备份中的 '+incoming.notes.length+' 张小票和 '+incoming.tags.length+' 个标签？')) return;
    const ids=await restorePhotos(incoming,JSON.parse(raw).images,book);
    let count=0;
    if(!update(next=>{count=mergeBackup(next,incoming);})){ids.forEach(discard);return;}
    reset();
    $('#files').close();
    notice('已导入 '+count+' 张小票');
  }catch{$('#fileMessage').textContent='无法读取，请选择小票机下载的备份文件。';}
};
const attachments=setupAttachments({$,el,update,renderWall,notice,discard});
const previewNote={...samples[2],art:undefined,created:Date.now()};
setupAppearance({$,notice,example:()=>ticket(previewNote)});
setupAssistant({$,el,copy,paint,getBook:()=>book,print});
load();
setupInbox({$,update,render,notice});
