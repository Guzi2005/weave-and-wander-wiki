import {glossMatches} from './glossary.js';

// One delegated interaction also covers plain text in lazily mounted menus,
// captions and mixed-language prose without rewriting editable DOM or citations.
const tip=document.createElement('span');
tip.popover='manual';
tip.className='gloss-float';
tip.lang='en';
tip.setAttribute('role','tooltip');
let active,frame,timeout;
function clear(){
  cancelAnimationFrame(frame);clearTimeout(timeout);
  active?.ruby?.classList.remove('is-rolling');
  if(tip.matches(':popover-open'))tip.hidePopover();
  active=null;
}
function reveal(anchor,rect,english,ruby){
  if(active?.anchor===anchor&&active.english===english&&active.left===rect.left)return;
  clear();
  active={anchor,english,ruby,left:rect.left};
  if(ruby){
    const rt=ruby.querySelector('rt');
    const ratio=rect.width/(rt.offsetWidth+1);
    const lineHeight=getComputedStyle(ruby).lineHeight;
    if(ratio>=.86&&rect.height<=parseFloat(lineHeight)+1){
      rt.style.setProperty('--gloss-scale',Math.min(1,ratio));
      rt.style.lineHeight=lineHeight;
      ruby.classList.add('is-rolling');
      return;
    }
  }
  // Full names can be much wider than their originals. Keep neighbouring
  // words visible and escape the clipping of toolbars and card grids.
  if(!tip.isConnected)document.body.append(tip);
  tip.textContent=english;
  tip.style.fontSize=Math.max(14,Math.min(20,parseFloat(getComputedStyle(anchor).fontSize)))+'px';
  tip.showPopover();
  const x=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,rect.left));
  const y=rect.bottom+tip.offsetHeight+12>innerHeight?rect.top-tip.offsetHeight-5:rect.bottom+5;
  tip.style.left=x+'px';tip.style.top=Math.max(6,y)+'px';
}

function inspect(target,x,y){
  if(!target.isConnected||target.isContentEditable||target.closest('input,textarea,select,[contenteditable=true],pre,code,svg,canvas,script,style'))return clear();
  const ruby=target.closest('ruby.word-gloss');
  if(ruby)return reveal(ruby,ruby.getBoundingClientRect(),ruby.querySelector('rt').textContent,ruby);
  // Only inspect the immediate text under the pointer, never a whole page.
  const lang=target.closest('[lang]:not(html)')?.lang;
  for(const node of target.childNodes){
    if(node.nodeType!==Node.TEXT_NODE||node.length<3)continue;
    for(const match of glossMatches(node.data,lang)){
      const range=document.createRange();
      range.setStart(node,match.index);range.setEnd(node,match.index+match.name.length);
      for(const rect of range.getClientRects()){
        if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)return reveal(target,rect,match.english);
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
  if(ruby)reveal(ruby,ruby.getBoundingClientRect(),ruby.querySelector('rt').textContent,ruby);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
document.addEventListener('focusout',clear);
document.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clear()});
document.addEventListener('scroll',clear,true);
for(const type of ['blur','resize','hashchange'])window.addEventListener(type,clear);
