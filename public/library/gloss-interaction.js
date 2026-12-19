import {glossMatches} from './glossary.js';

let active,frame,timeout;
function clear(){
  cancelAnimationFrame(frame);clearTimeout(timeout);
  active?.ruby.classList.remove('is-rolling');
  active?.restore?.();
  active=null;
}

function reveal(ruby,restore){
  if(active?.ruby===ruby)return;
  clear();
  const rt=ruby.querySelector('rt');
  const rect=ruby.getBoundingClientRect();
  const lines=Math.max(1,Math.round(rect.height/parseFloat(getComputedStyle(ruby).lineHeight)));
  rt.style.width='max-content';
  rt.style.whiteSpace='nowrap';
  if(lines>1){
    rt.style.whiteSpace='normal';
    rt.style.width=Math.max(rect.width,Math.ceil(rt.offsetWidth/lines))+'px';
  }
  const scale=Math.min(1,rect.width/(rt.scrollWidth+1),rect.height/rt.scrollHeight);
  rt.style.setProperty('--gloss-scale',scale);
  active={ruby,restore};
  ruby.classList.add('is-rolling');
}

// Wrap just the matched name until pointer exit. Restore the original node
// without rewriting the surrounding paragraph, its links or event handlers.
function rollText(node,{index,name,english,lang}){
  clear();
  if(!node.isConnected)return;
  const ruby=document.createElement('ruby'),base=document.createElement('span'),rt=document.createElement('rt');
  ruby.className='word-gloss';ruby.lang=lang;
  base.textContent=name;rt.lang='en';rt.textContent=english;
  ruby.append(base,rt);
  const before=document.createTextNode(node.data.slice(0,index)),after=document.createTextNode(node.data.slice(index+name.length));
  node.replaceWith(before,ruby,after);
  reveal(ruby,()=>{
    if(!ruby.parentNode)return;
    ruby.replaceWith(node);before.remove();after.remove();
  });
}

function inspect(target,x,y){
  if(!target.isConnected||target.isContentEditable||target.closest('input,textarea,select,[contenteditable=true],pre,code,svg,canvas,script,style'))return clear();
  const ruby=target.closest('ruby.word-gloss');
  if(ruby)return reveal(ruby);
  if(active?.restore)clear();
  // Only inspect the immediate text under the pointer, never a whole page.
  const lang=target.closest('[lang]:not(html)')?.lang;
  for(const node of target.childNodes){
    if(node.nodeType!==Node.TEXT_NODE||node.length<3)continue;
    for(const match of glossMatches(node.data,lang)){
      const range=document.createRange();
      range.setStart(node,match.index);range.setEnd(node,match.index+match.name.length);
      for(const rect of range.getClientRects()){
        if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)return rollText(node,match);
      }
    }
  }
  clear();
}

document.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||e.buttons)return;
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>inspect(e.target,e.clientX,e.clientY));
},{passive:true});
document.addEventListener('pointerup',e=>{
  if(e.pointerType!=='touch')return;
  inspect(e.target,e.clientX,e.clientY);
  clearTimeout(timeout);timeout=setTimeout(clear,3000);
},{passive:true});
document.addEventListener('focusin',e=>{
  if(!e.target.matches(':focus-visible'))return;
  const ruby=e.target.querySelector('ruby.word-gloss');
  if(ruby)reveal(ruby);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
document.addEventListener('focusout',clear);
document.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clear()});
document.addEventListener('scroll',clear,true);
for(const type of ['blur','resize','hashchange'])window.addEventListener(type,clear);
