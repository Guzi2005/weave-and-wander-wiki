// Each annotated section owns its first section heading and its review version.
export function mountAiReviews(view){
  const pending=new WeakSet();
  async function attach(section){
    const heading=section.querySelector(':scope > h2,:scope > summary');
    if(!heading||pending.has(section)||heading.querySelector('.ai-review-pill'))return;
    pending.add(section);
    try{
      const bytes=new TextEncoder().encode(section.dataset.aiSection+'\n'+section.innerHTML);
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      if(!section.isConnected)return;
      const endpoint='/api/admin/reviews/'+hash;
      const button=document.createElement('button');
      button.type='button';button.className='ai-review-pill';button.textContent='AI生成';
      heading.append(' ',button);
      async function update(method){
        button.disabled=true;
        try{
          const response=await fetch(endpoint,{method,cache:'no-store'});
          if(!response.ok)throw Error();
          const {accepted}=await response.json();
          button.textContent=accepted?'人工验收':'AI生成';
          button.title=accepted?'此版本已经人工验收':'复核本节内容后点击验收';
          button.disabled=accepted;
        }catch{
          button.title='验收服务暂不可用，点击重试';button.disabled=false;
        }
      }
      button.onclick=event=>{event.preventDefault();event.stopPropagation();update('POST');};
      await update('GET');
    }finally{pending.delete(section);}
  }
  const scan=node=>{
    if(node.nodeType!==1)return;
    if(node.matches('[data-ai-section]'))attach(node);
    node.querySelectorAll('[data-ai-section]').forEach(attach);
  };
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan))).observe(view,{childList:true,subtree:true});
  scan(view);
}
