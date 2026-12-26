import {mountStudio} from './studio.js';

export function reviseUnit(input,signal,apply){
  const dialog=document.createElement('dialog'),controller=new AbortController();
  dialog.className='mu-return';
  dialog.setAttribute('aria-label','纹样编辑器');
  document.body.append(dialog);
  const dispose=()=>{controller.abort();dialog.remove();signal.removeEventListener('abort',dispose)};
  signal.addEventListener('abort',dispose,{once:true});
  dialog.onclose=dispose;
  const notice=text=>{dialog.querySelector('.mu-warning').textContent=text};
  function frame(body){
    dialog.innerHTML=`<div class="xp xp-app-shell" data-app="pattern">
      <header class="xp-hud"><h1>纹样编辑器</h1><span class="mu-warning" role="alert"></span><span class="xp-hud-caption"></span></header>
      <div class="xp-workarea">${body}</div></div>`;
  }
  mountStudio({root:dialog,frame,signal:controller.signal,notice,initial:input,
    finish(value){
      if(value&&JSON.stringify(value)!==JSON.stringify(input))apply(value);
      dialog.close();
    }});
  dialog.showModal();
}
