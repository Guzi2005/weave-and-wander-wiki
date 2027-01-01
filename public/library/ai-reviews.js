export function aiLabel(origin){
  if(origin==='translation')return 'AI翻译';
  if(['original','repost','original-work'].includes(origin))return '';
  return 'AI总结';
}

export function paintReview(button,origin){
  const accepted=button.getAttribute('aria-pressed')==='true';
  const label=aiLabel(origin);
  button.textContent=accepted?'✓':label||'待审';
  button.title=accepted?'已人工验收，点击切换回待验收':(label||'原始资料')+'，复核后点击验收';
  button.setAttribute('aria-label',button.title);
}

export async function reviewHash(section){
  const clean=section.cloneNode(true);
  clean.querySelectorAll('[data-section-tools],.ai-review-pill,.origin-marks-host').forEach(node=>node.remove());
  clean.querySelectorAll('[data-edit-key]').forEach(node=>node.removeAttribute('data-edit-key'));
  const bytes=new TextEncoder().encode(section.dataset.aiSection+'\n'+clean.innerHTML);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export const reviewUpdateKey='ww-book-review-accepted';

// Both asynchronous mounts share one inline group. Keep it outside the hidden book heading.
export function reviewHost(section, heading) {
  const catalog = section.matches('.ap-book-catalog');
  const parent = catalog ? section : heading;
  let host = parent.querySelector(':scope > .origin-marks-host');
  if (!host) {
    host = document.createElement('span');
    host.className = 'origin-marks-host';
    parent.insertBefore(host, catalog ? section.querySelector(':scope > [data-section-tools]') : null);
  }
  return host;
}

// Each annotated section owns its first section heading and its review version.
export function mountAiReviews(view,signal){
  const pending=new WeakSet();
  async function attach(section){
    const heading=section.querySelector(':scope > h2,:scope > summary');
    if(!heading||pending.has(section)||section.querySelector(':scope > .origin-marks-host > .ai-review-pill')||heading.querySelector('.ai-review-pill'))return;
    pending.add(section);
    try{
      const hash=await reviewHash(section);
      if(signal?.aborted||!section.isConnected)return;
      const endpoint='/api/admin/reviews/'+hash;
      const button=document.createElement('button');
      button.type='button';button.className='ai-review-pill';
      button.setAttribute('aria-pressed','false');
      const host=reviewHost(section,heading);
      const paint=()=>paintReview(button,host.dataset.originValue??section.dataset.contentOrigin);
      paint();
      host.prepend(button);

      let isAccepted=false;
      async function update(method){
        button.disabled=true;
        try{
          const response=await fetch(endpoint,{method,cache:'no-store'});
          if(signal?.aborted)return;
          if(!response.ok)throw Error();
          const {accepted}=await response.json();
          isAccepted=Boolean(accepted);
          button.classList.toggle('is-accepted',isAccepted);
          button.setAttribute('aria-pressed',String(isAccepted));
          paint();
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
  const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan)));
  observer.observe(view,{childList:true,subtree:true});
  signal?.addEventListener('abort',()=>{
    observer.disconnect();
    view.querySelectorAll('button.ai-review-pill').forEach(button=>button.remove());
  },{once:true});
  view.addEventListener('section-saved',event=>{
    const section=event.target.closest('[data-ai-section]');
    if(section){section.querySelector('.ai-review-pill')?.remove();attach(section);}
  },{signal});
  scan(view);
}
