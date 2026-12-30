import {readInbox,receive} from './mail.js';

// A file handle is stored by structured clone. Neither it nor a filesystem
// path belongs in a portable ticket backup.
async function storedHandle(value){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('ww-receipt-source',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('source');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('source',value===undefined?'readonly':'readwrite');
      const store=tx.objectStore('source');
      const req=value===undefined?store.get('file'):value?store.put(value,'file'):store.delete('file');
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}

export function setupInbox({$,update,render,notice}){
  const dialog=$('#mail'), state=$('#mailState'), error=$('#mail [role=alert]');
  const link=$('#linkInbox'), unlink=$('#unlinkInbox');
  let handle, reading=false, previous, suspended=false;
  let supported=!!window.showOpenFilePicker&&'indexedDB' in window;
  const changes=supported&&'BroadcastChannel' in window?new BroadcastChannel('ww-receipt-source'):null;
  link.hidden=!supported;
  function status(){
    state.textContent=handle?(suspended?'已暂停 · ':'已连接 · ')+handle.name:supported?'尚未连接':'此浏览器支持单次导入。自动接收可用桌面版 Edge 或 Chrome。';
    link.textContent=handle?(suspended?'重新连接':'立即同步'):'选择收件箱';
    unlink.hidden=!handle;
  }
  $('#openInbox').onclick=()=>{status();dialog.showModal();};
  function openFromLink(){
    if(location.hash!=='#inbox') return;
    history.replaceState(history.state,'',location.pathname+location.search);
    $('#openInbox').click();
  }
  openFromLink();
  window.addEventListener('hashchange',openFromLink);

  async function sync(mode,file){
    if(reading || (!mode && (suspended||document.hidden||document.body.classList.contains('dragging')))) return;
    reading=true;
    try{
      let source=handle;
      if(mode==='connect'&&!source){
        [source]=await window.showOpenFilePicker({multiple:false,types:[{description:'小票收件箱',accept:{'application/json':['.json']}}]});
      }
      if(!file){
        if(!source) return;
        const permission=mode?await source.requestPermission({mode:'read'}):await source.queryPermission({mode:'read'});
        if(permission!=='granted') throw Error('permission');
        file=await source.getFile();
      }
      if(file.size>8*1024*1024) throw Error('size');
      const raw=await file.text();
      if(!mode&&source!==handle) return;
      if(!mode && previous===raw) return;
      const entries=readInbox(raw);
      if(mode==='connect'&&!handle){
        await storedHandle(source);
        handle=source;
        changes?.postMessage('reconnect');
      }
      let result;
      if(!update(next=>{result=receive(next,entries);return !!(result.added||result.changed);})) return;
      if(mode!=='once'){
        previous=raw;
        suspended=false;
      }
      error.textContent='';
      status();
      const message='新增 '+result.added+' 张小票，更新 '+result.changed+' 项待办';
      if(result.added||result.changed){
        render();
        if(!dialog.open) notice(message);
      }
      if(dialog.open) state.textContent+=(mode==='once'?' · 单次导入':'')+' · '+message;
    }catch(e){
      if(e.name==='AbortError') return;
      if(mode!=='once'&&handle) suspended=true;
      status();
      error.textContent=e.message==='permission'||e.name==='NotAllowedError'?'需要读取权限，请点击按钮重新授权。':
        e.message==='size'?'收件箱超过 8 MB，请拆分后导入。':
        '无法读取小票收件箱，请检查文件或断开后重新选择。';
      if(!dialog.open) notice('对话收件箱暂停，请在「•••」中重新连接');
    }finally{reading=false;}
  }
  link.onclick=()=>sync('connect');
  $('#mailFile').onchange=e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(file) sync('once',file);
  };
  unlink.onclick=async()=>{
    if(reading) return;
    try{
      await storedHandle(null);
      changes?.postMessage('reconnect');
      handle=previous=null;
      suspended=false;
      error.textContent='';
      status();
    }catch{error.textContent='断开失败，请检查浏览器存储权限。';}
  };
  if(!supported) return;
  async function reconnect(){
    try{
      handle=await storedHandle();
      previous=null;
      suspended=false;
      error.textContent='';
      status();
      if(handle) sync();
    }catch{
      supported=false;
      link.hidden=true;
      status();
    }
  }
  if(changes) changes.onmessage=reconnect;
  reconnect();
  window.addEventListener('focus',()=>sync());
  document.addEventListener('visibilitychange',()=>sync());
  setInterval(()=>sync(),15000);
}
