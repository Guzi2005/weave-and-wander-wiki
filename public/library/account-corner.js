import {lineIcon} from './line-icons.js';
import {readerUser,setGuestView} from './account-permissions.js';

export function mountViewSwitch(account,user,onChange){
  if(user?.role!=='admin'||user.id==null)return;
  const corner=account.parentElement;
  let guest=!readerUser(user);
  const button=document.createElement('button');
  button.type='button';
  button.className='wiki-view-switch';
  function paint(){
    button.title=guest?'切换到管理员视图':'切换到访客视图';
    button.setAttribute('aria-label',button.title);
    button.innerHTML=lineIcon(guest?'pencil':'eye');
  }
  paint();
  account.after(button);

  // Only entering from the upper triangle replaces search. Keep the choice
  // active across the diagonal until the pointer exits the whole square.
  const reveal=()=>corner.setAttribute('data-view-choice','');
  const reset=()=>corner.removeAttribute('data-view-choice');
  account.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')reveal();});
  corner.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')reset();});
  corner.addEventListener('focusin',e=>{if(e.target.matches('.wiki-search-trigger'))reset();});

  // Touch keeps a normal tap for the profile and a long press for the switch.
  let timer,held=false;
  account.addEventListener('pointerdown',e=>{
    held=false;
    if(e.pointerType==='touch')timer=setTimeout(()=>{held=true;reveal();},500);
  });
  for(const event of ['pointerup','pointercancel'])account.addEventListener(event,()=>clearTimeout(timer));
  account.addEventListener('contextmenu',e=>{if(e.pointerType==='touch'||held)e.preventDefault();});
  account.addEventListener('click',e=>{if(held){e.preventDefault();held=false;}});
  document.addEventListener('pointerdown',e=>{if(!corner.contains(e.target))reset();});

  button.addEventListener('click',async()=>{
    if(button.hasAttribute('aria-busy'))return;
    if(document.querySelector('#view .section-edit-field, #view .section-blocks[contenteditable=true], #view .book-edit-save')){
      alert('请先保存或取消正在编辑的内容，再切换视图。');
      return;
    }
    if(!setGuestView(user,!guest)){
      alert('浏览器未允许储存当前标签页的视图设置。');
      return;
    }
    guest=!guest;
    paint();
    button.setAttribute('aria-busy','true');
    try{await onChange(guest);}
    finally{button.removeAttribute('aria-busy');}
  });
}
