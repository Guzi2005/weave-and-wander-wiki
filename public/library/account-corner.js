import {lineIcon} from './line-icons.js';
import {readerUser,setGuestView} from './account-permissions.js';
import {saveReadingPosition} from './wiki-return.js';

export function mountViewSwitch(account,user){
  if(user?.role!=='admin'||user.id==null)return;
  const corner=account.parentElement;
  const guest=!readerUser(user);
  const button=document.createElement('button');
  button.type='button';
  button.className='wiki-view-switch';
  button.title=guest?'切换到管理员视图':'切换到访客视图';
  button.setAttribute('aria-label',button.title);
  button.innerHTML=lineIcon(guest?'pencil':'eye');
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

  button.addEventListener('click',()=>{
    if(document.querySelector('#view .section-edit-field, #view .section-blocks[contenteditable=true], #view .book-edit-save')&&
       !confirm('切换视图会重新加载当前页，未保存的编辑将丢失。继续切换吗？'))return;
    if(!setGuestView(user,!guest)){
      alert('浏览器未允许储存当前标签页的视图设置。');
      return;
    }
    // Edits, reviews and media controls attach long-lived event handlers.
    // Rebuild them together with the reader's new permissions.
    saveReadingPosition(true);
    location.reload();
  });
}
