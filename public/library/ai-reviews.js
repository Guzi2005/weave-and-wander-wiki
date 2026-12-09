export async function reviewHash(section){
  const clean=section.cloneNode(true);
  clean.querySelectorAll('[data-section-tools],.ai-review-pill,.origin-marks-host').forEach(node=>node.remove());
  clean.querySelectorAll('[data-edit-key]').forEach(node=>node.removeAttribute('data-edit-key'));
  const bytes=new TextEncoder().encode(section.dataset.aiSection+'\n'+clean.innerHTML);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export const reviewUpdateKey='ww-book-review-accepted';

// Each annotated section owns its first section heading and its review version.
export function mountAiReviews(view){
  const pending=new WeakSet();
  async function attach(section){
    const heading=section.querySelector(':scope > h2,:scope > summary');
    if(!heading||pending.has(section)||section.querySelector(':scope > .ai-review-pill')||heading.querySelector('.ai-review-pill'))return;
    pending.add(section);
    try{
      const hash=await reviewHash(section);
      if(!section.isConnected)return;
      const endpoint='/api/admin/reviews/'+hash;
      const button=document.createElement('button');
      button.type='button';button.className='ai-review-pill';button.textContent='AI';
      button.setAttribute('aria-pressed','false');
      if(section.matches('.ap-book-catalog'))section.insertBefore(button,section.querySelector(':scope > [data-section-tools]'));
      else heading.append(button);
      let isAccepted=false;
      async function update(method){
        button.disabled=true;
        try{
          const response=await fetch(endpoint,{method,cache:'no-store'});
          if(!response.ok)throw Error();
          const {accepted}=await response.json();
          isAccepted=Boolean(accepted);
          button.textContent=isAccepted?'✓':'AI';
          button.classList.toggle('is-accepted',isAccepted);
          button.setAttribute('aria-pressed',String(isAccepted));
          button.setAttribute('aria-label',isAccepted?'已人工验收，点击切换回待验收':'AI生成内容，复核后点击验收');
          button.title=isAccepted?'已人工验收，再次点击切换回 AI 待验收':'AI生成内容，复核后点击标记为已人工验收';
          button.disabled=false;
          if(method==='POST' || method==='DELETE'){
            window.dispatchEvent(new CustomEvent(reviewUpdateKey,{detail:hash}));
            try{localStorage.setItem(reviewUpdateKey,hash+':'+Date.now());}catch{}
            const query=new URLSearchParams(location.hash.split('?')[1]);
            if(isAccepted && method==='POST' && section.isConnected && query.get('review')===section.dataset.aiSection)location.hash='#/admin/reviews';
          }
        }catch{
          button.title='验收服务暂不可用，点击重试';button.disabled=false;
        }
      }
      button.onclick=event=>{event.preventDefault();event.stopPropagation();update(isAccepted?'DELETE':'POST');};
      await update('GET');
    }finally{pending.delete(section);}
  }
  const scan=node=>{
    if(node.nodeType!==1)return;
    if(node.matches('[data-ai-section]'))attach(node);
    node.querySelectorAll('[data-ai-section]').forEach(attach);
  };
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan))).observe(view,{childList:true,subtree:true});
  view.addEventListener('section-saved',event=>{
    const section=event.target.closest('[data-ai-section]');
    if(section){section.querySelector('.ai-review-pill')?.remove();attach(section);}
  });
  scan(view);
}
