import {isBookRecord} from './book-subjects.js';
import {applyBookCovers} from './book-cover-edits.js';
import {includeMapBooks} from './map-sources.js';
import {includePrintBook} from './uyghur-print-book.js';
import {webSource} from './section-marks.js';
import {bookLinkTitle} from './book-link-title.js';
import {readPageJSON} from './read-page-json.js';

let library;
function books(){
  if(!library)library=Promise.all([
    readPageJSON('/api/library/bootstrap',{cache:'no-store'}),
    readPageJSON('/api/section-edits',{cache:'no-store'}).catch(()=>[])
  ]).then(([{data,state},covers])=>{
    includeMapBooks(data);includePrintBook(data);
    applyBookCovers(data.records,covers);
    return data.records.filter(r=>isBookRecord(r)||state?.records?.[r.id]?.tagIds?.some(t=>t.startsWith('book-format-')));
  }).catch(error=>{library=null;throw error;});
  return library;
}
const bookHref=id=>'#/asset/'+encodeURIComponent(id);
const element=(tag,text)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
};

export function editSource(host,excerpt,source,done){
  const dialog=element('dialog');
  dialog.className='section-source-dialog';
  dialog.setAttribute('aria-label','标注信息源');
  dialog.dataset.sectionTools='dialog';
  dialog.innerHTML='<form><header>标注信息源</header><blockquote></blockquote>'+
    '<label>来源类型<select name="medium"><option value="web">网页</option><option value="book">站内图书</option></select></label>'+
    '<div data-web><label>资料标题<input name="title" maxlength="500" required></label><label>原文链接<input name="url" type="url" placeholder="https://" maxlength="3000" required></label></div>'+
    '<div data-book hidden><label>查找图书<input type="search" name="query" placeholder="书名、作者或编号"></label><label>引用图书<select name="bookId" required></select></label></div>'+
    '<label>出处定位<input name="locator" maxlength="500"></label><span role="status"></span>'+
    '<footer><button type="button" data-remove>移除来源</button><button type="button" data-cancel>取消</button><button type="submit">确定</button></footer></form>';
  const form=dialog.querySelector('form'),fields=form.elements;
  const {medium,url,query,bookId,locator}=fields;
  const title=fields.namedItem('title'),status=form.querySelector('[role=status]');
  form.querySelector('blockquote').textContent=excerpt;
  title.value=source?.title||'';url.value=source?.url||'';
  locator.value=source?.locator||'';
  medium.value=source?.bookId?'book':'web';
  let records=[];
  function choices(){
    const q=query.value.toLowerCase().trim(),selected=bookId.value||source?.bookId;
    const matches=records.filter(r=>[r.id,r.title,r.source?.author].join(' ').toLowerCase().includes(q));
    bookId.replaceChildren(new Option(matches.length?'请选择图书':'未检得图书',''));
    for(const r of matches)bookId.add(new Option(r.title,r.id,false,r.id===selected));
    if(matches.length===1)bookId.value=matches[0].id;
  }
  query.oninput=choices;
  medium.onchange=async()=>{
    const book=medium.value==='book';
    form.querySelector('[data-web]').hidden=book;
    form.querySelector('[data-book]').hidden=!book;
    url.disabled=title.disabled=book;
    query.disabled=bookId.disabled=!book;
    locator.required=book;
    locator.placeholder=book?'原书页码、图版号或卷章':'小节、段落或页面位置（选填）';
    status.textContent='';
    if(book){
      try{records=await books();choices();}
      catch{status.textContent='书目暂不可用，请切换类型重试';}
    }
  };
  medium.onchange();
  const close=value=>{dialog.close();if(value!==undefined)done(value);};
  const remove=form.querySelector('[data-remove]');
  remove.hidden=!source;remove.onclick=()=>close(null);
  form.querySelector('[data-cancel]').onclick=()=>close();
  dialog.onclose=()=>dialog.remove();
  form.onsubmit=e=>{
    e.preventDefault();
    const id=source?.id||crypto.randomUUID(),at=locator.value.trim();
    if(medium.value==='book'){
      const r=records.find(b=>b.id===bookId.value);
      if(!r||!at){status.textContent='请选择图书并填写原书位置';return;}
      close({id,title:r.title,bookId:r.id,locator:at});
    }else{
      if(!webSource(url.value.trim())||!title.value.trim()){status.textContent='请填写资料标题和有效的 HTTP 或 HTTPS 链接';return;}
      close({id,title:title.value.trim(),url:url.value.trim(),locator:at});
    }
  };
  host.append(dialog);
  dialog.showModal();
  return dialog;
}

// 只用 DOM 文本和固定元素恢复样式。来源的编号、书影和返跳按钮由阅读页生成。
export function renderMarkedText(host,value,marks,editing=false){
  host.replaceChildren();
  host.classList.toggle('section-quotation',marks.some(m=>m.kind==='quote'&&m.start===0&&m.end===value.length));
  if(!marks.length){host.textContent=value;return;}
  const cuts=[...new Set([0,value.length,...marks.flatMap(m=>[m.start,m.end])])].sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j];
    const active=marks.filter(m=>m.start<=a&&m.end>=b);
    let part=document.createTextNode(value.slice(a,b));
    for(const kind of ['bold','italic','citation','quote','highlight']){
      if(!active.some(m=>m.kind===kind))continue;
      const wrap=element(kind==='bold'?'strong':kind==='italic'?'em':'span');
      wrap.className='section-'+kind;wrap.append(part);part=wrap;
    }
    host.append(part);
    if(editing)continue;
    for(const m of active.filter(m=>m.kind==='citation'&&m.end===b)){
      const ref=element('sup');
      ref.dataset.sectionCite=JSON.stringify(m.source);
      ref.dataset.fragment=value.slice(m.start,m.end);
      host.append(ref);
    }
  }
}

function jump(node){
  for(let p=node.parentElement;p;p=p.parentElement)if(p.matches('details'))p.open=true;
  node.focus({preventScroll:true});node.scrollIntoView({block:'center'});
}
async function bookAside(block,id,anchor){
  if(!block||block.querySelector('.section-book-aside'))return;
  try{
    const record=(await books()).find(b=>b.id===id);
    const path=record?.thumbnail||record?.media?.[0]?.path;
    if(!path||!anchor.isConnected||!block.contains(anchor)||block.querySelector('.section-book-aside'))return;
    const cover=element('a'),img=element('img');
    cover.dataset.sectionTools='book';cover.className='section-book-aside';cover.href=bookHref(id);
    img.alt=record.title;img.loading='lazy';img.onerror=()=>cover.remove();img.src=path;
    cover.append(img);block.append(cover);
  }catch{ /* 书影暂时加载失败时仍保留注脚。 */ }
}

export function refreshFootnotes(view){
  view.querySelectorAll('.section-note-row,.section-book-aside,[data-section-tools="ref"]').forEach(n=>n.remove());
  const refs=new Map();
  let inlineNumber=0;
  for(const sup of view.querySelectorAll('sup[data-section-cite]')){
    const source=JSON.parse(sup.dataset.sectionCite);
    if(sup.closest('[data-inline-citations]')&&!source.bookId&&webSource(source.url)){
      const link=element('a','['+(++inlineNumber)+']');
      link.dataset.sectionTools='ref';
      link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';
      link.title=[source.title,source.locator].filter(Boolean).join('　');
      link.setAttribute('aria-label','注 '+inlineNumber+' '+link.title);
      sup.append(link);
      continue;
    }
    const key=sup.dataset.sectionCite;
    if(!refs.has(key))refs.set(key,{source,fragments:[]});
    const item=refs.get(key);
    item.anchor=sup;item.fragments.push(sup.dataset.fragment);
  }
  const auto=view.querySelector('[data-generated-notes]');
  if(!refs.size){auto?.remove();return;}
  let list=view.querySelector('.rm-reference-footer .rm-sources ol')||auto?.querySelector('ol');
  if(!list){
    const footer=element('footer');
    footer.className='rm-reference-footer';
    footer.dataset.generatedNotes='';
    footer.innerHTML='<details class="rm-sources"><summary>参考资料与注释</summary><ol></ol></details>';
    list=footer.querySelector('ol');
    const existing=view.querySelector('.rm-reference-footer');
    const graph=view.querySelector('.wiki-related');
    if(existing)existing.after(footer);
    else if(graph)graph.before(footer);
    else (view.querySelector('.rm-article,.research-detail')||view).append(footer);
  }
  let number=list.children.length;
  for(const {source,anchor,fragments} of refs.values()){
    const {title,locator,bookId,url}=source;
    const row=element('li'),go=element('button','['+(++number)+']'),back=element('button','↩');
    row.className='section-note-row';row.tabIndex=-1;
    row.dataset.sectionTools='note';go.dataset.sectionTools='ref';
    go.type=back.type='button';
    go.title=[title,locator].filter(Boolean).join(' · ');
    go.setAttribute('aria-label','注 '+number+' '+go.title);
    go.onclick=e=>{e.preventDefault();e.stopPropagation();jump(row);};
    back.title='返回引文';back.setAttribute('aria-label',back.title);back.onclick=()=>jump(go);
    const link=element('a',bookId?bookLinkTitle(title):title);
    if(bookId){
      link.href=bookHref(bookId);
      const block=anchor.closest('blockquote')||anchor.closest('p,li,dd')||anchor.closest('.section-value');
      void bookAside(block,bookId,anchor);
    }else if(webSource(url)){link.href=url;link.target='_blank';link.rel='noopener noreferrer';}
    row.append(link,document.createTextNode(locator?' · '+locator+' ': ' '),back);
    const excerpt=element('span',fragments.join(''));
    excerpt.className='section-fragment';
    row.append(excerpt);
    anchor.append(go);list.append(row);
  }
}
