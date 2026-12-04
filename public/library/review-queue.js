import {applySection} from './section-edits.js';
import {reviewHash,reviewUpdateKey} from './ai-reviews.js';

function element(tag,text){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
}

export async function pendingBookReviews(entriesPromise){
  const [books,response]=await Promise.all([entriesPromise,fetch('/api/admin/reviews',{cache:'no-store'})]);
  if(!response.ok)throw new Error('待验收记录读取失败，请刷新重试。');
  const accepted=new Set((await response.json()).accepted);
  const queue=[];
  const template=document.createElement('template');

  for(const book of books.sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'))){
    template.innerHTML=book.sections;
    for(const section of template.content.querySelectorAll('[data-ai-section]')){
      applySection(section,section.querySelector(':scope > h2,:scope > summary'),section.dataset.aiSection);
    }
    const sections=await Promise.all([...template.content.querySelectorAll('[data-ai-section]')].map(async section=>({
      hash:await reviewHash(section),
      key:section.dataset.aiSection,
      title:section.querySelector(':scope > h2,:scope > summary').textContent
    })));
    const rows=sections.filter(row=>!accepted.has(row.hash));
    if(!rows.length)continue;
    queue.push({id:book.id,title:book.title,rows});
  }
  return queue;
}

export async function renderPendingReviews(entriesPromise){
  const queue=await pendingBookReviews(entriesPromise);
  const page=element('article');
  page.className='review-queue';
  const admin=element('a','管理工作台');
  admin.href='/admin.html';
  const title=element('h1','待验收');
  title.className='page-title';
  const count=element('p');
  count.setAttribute('role','status');
  page.append(admin,title,count);
  const pending=new Map();
  const groups=new Set();
  for(const {id,title:bookTitle,rows} of queue){
    const group=element('section'), links=element('ul');
    group.append(element('h2',bookTitle),links);
    for(const row of rows){
      const item=element('li'),link=element('a',row.title);
      link.href='#/asset/'+encodeURIComponent(id)+'?review='+encodeURIComponent(row.key);
      item.append(link);links.append(item);pending.set(row.hash,{item,links,group});
    }
    page.append(group);groups.add(group);
  }
  function updateCount(){
    count.textContent=pending.size?`${groups.size} 本图书 · ${pending.size} 个章节`:'所有图书章节均已验收。';
  }
  function remove(hash){
    const row=pending.get(hash);
    if(!row)return;
    row.item.remove();pending.delete(hash);
    if(!row.links.childElementCount){row.group.remove();groups.delete(row.group);}
    updateCount();
  }
  updateCount();
  // A queue open in another tab updates as soon as the reviewer accepts a section.
  const abort=new AbortController(),opts={signal:abort.signal};
  window.addEventListener('storage',event=>{if(event.key===reviewUpdateKey)remove(event.newValue);},opts);
  window.addEventListener(reviewUpdateKey,event=>remove(event.detail),opts);
  window.addEventListener('hashchange',()=>abort.abort(),{once:true,signal:abort.signal});
  return page;
}
