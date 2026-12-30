import {SHELF_KEY,SHELF_LIMIT,createShelf,isStoredEntry} from './shelf-store.js';

const endpoint='/api/auth/shelf';
const sessionKey=SHELF_KEY+'.session';
function device(){
  const key=SHELF_KEY+'.device';
  const id=localStorage.getItem(key)||crypto.randomUUID().slice(0,4).toUpperCase();
  if(!localStorage.getItem(key))localStorage.setItem(key,id);
  return (navigator.userAgentData?.platform||navigator.platform||'此设备')+' '+id;
}
let active,sessionUid='';

export async function signature(row){
  const bytes=new TextEncoder().encode(JSON.stringify([row.kind,row.name,row.payload,row.createdAt,row.updatedAt,...(row.sources||row.material?[row.sources,row.material]:[])]));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
async function hashes(items){
  return new Map(await Promise.all(items.map(async row=>[row.id,await signature(row)])));
}

// Three-way merge against the last confirmed common snapshot. Absence represents deletion.
export async function reconcile(local,remote,base,choose,platform){
  const left=await hashes(local),right=await hashes(remote);
  const merged=new Map(remote.map(r=>[r.id,r]));
  const mine=new Map(local.map(r=>[r.id,r]));
  for(const id of new Set([...left.keys(),...right.keys()])){
    if(left.get(id)===right.get(id)||left.get(id)===base.get(id))continue;
    const a=mine.get(id),b=merged.get(id);
    if(right.get(id)!==base.get(id)){
      const decision=await choose(a,b);
      if(!decision)return null;
      if(decision==='remote')continue;
      if(decision==='both'){
        const key=crypto.randomUUID();
        merged.set(key,{...a,id:key,name:a.name.slice(0,95)+'（副本）',syncDevice:platform});
        continue;
      }
    }
    if(a)merged.set(id,{...a,syncDevice:platform});
    else merged.delete(id);
  }
  return [...merged.values()];
}

function serialize(rows){
  if(!Array.isArray(rows)||!rows.every(isStoredEntry)||new Set(rows.map(r=>r.id)).size!==rows.length)
    throw Error('同步数据异常，已保留本机作品');
  const raw=JSON.stringify(rows);
  if(rows.length>40||new TextEncoder().encode(raw).length>SHELF_LIMIT)
    throw Error('合并后超过 40 件或 4 MiB，已保留两端作品，请先备份和整理');
  return raw;
}

function emit(type){window.dispatchEvent(new Event('ww-shelf-'+type))}
function status(label,detail=''){
  window.wwShelfStatus=label;
  window.wwShelfDetail=detail;
  emit('status');
}
const dialogs=()=>import('./shelf-dialogs.js');

function connect(uid){
  const key=SHELF_KEY+'.account.'+uid;
  const metaKey=key+'.base';
  const controller=new AbortController();
  let timer,busy=false,pending=false,paused=false;
  const live=()=>!controller.signal.aborted;
  function schedule(delay=450){
    if(!live()||paused)return;
    clearTimeout(timer);
    timer=setTimeout(run,delay);
  }
  async function api(body,revision){
    const response=await fetch(endpoint+(revision?'?revision='+encodeURIComponent(revision):''),{
      cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(25000)]),
      ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
    });
    if(!live())return;
    if(response.status===409){pending=true;return;}
    const data=await response.json();
    if(response.status===401||response.status===403||response.ok&&data.uid!==uid){
      location.reload();controller.abort();return;
    }
    if(!response.ok)throw Error(data.error||'同步失败');
    return data;
  }

  async function migrate(force){
    const raw=localStorage.getItem(SHELF_KEY);
    if(!raw)return;
    const guest=createShelf(localStorage).list();
    if(!guest.length)return;
    const stamp=JSON.stringify([...await hashes(guest)]);
    const seen=key+'.prompt';
    if(!force&&localStorage.getItem(seen)===stamp)return;
    const ui=await dialogs();
    if(!live())return;
    const ids=await ui.chooseMigration(guest,controller.signal);
    if(!live()||localStorage.getItem(SHELF_KEY)!==raw)return;
    const keep=guest.filter(r=>!ids.includes(r.id));
    if(ids.length){
      const rows=createShelf().list();
      for(const e of guest.filter(r=>ids.includes(r.id))){
        const old=rows.find(r=>r.id===e.id);
        if(!old)rows.push(e);
        else if(JSON.stringify(old.payload)!==JSON.stringify(e.payload)||old.name!==e.name)
          rows.push({...e,id:crypto.randomUUID()});
      }
      // Persist the destination first. A quota error must never discard guest data.
      localStorage.setItem(key,serialize(rows));
      localStorage.setItem(SHELF_KEY,JSON.stringify(keep));
      emit('refresh');
    }
    localStorage.setItem(seen,JSON.stringify([...await hashes(keep)]));
  }
  async function sync(force){
    if(!live())return;
    const before=localStorage.getItem(key);
    const metaRaw=localStorage.getItem(metaKey);
    const meta=before===null?null:JSON.parse(metaRaw||'null');
    const local=createShelf().list();
    const base=new Map(meta?.hashes||[]);
    const changed=!meta||JSON.stringify([...await hashes(local)])!==JSON.stringify(meta.hashes);
    const remote=await api(null,changed?null:meta.revision);
    if(!live()||!remote)return;
    const unchanged=()=>live()&&before===localStorage.getItem(key)&&metaRaw===localStorage.getItem(metaKey);
    if(!unchanged()){pending=true;return;}
    if(!remote.unchanged){
      serialize(remote.entries);
      const merged=await reconcile(local,remote.entries,base,async(a,b)=>{
        const ui=await dialogs();
        if(!unchanged())return null;
        return ui.chooseConflict({local:a,remote:b,localDevice:device(),remoteDevice:b?.syncDevice||remote.device},controller.signal);
      },device());
      if(!unchanged()){pending=true;return;}
      if(!merged){paused=true;status('待处理','有两个版本待比较');return;}
      const raw=serialize(merged);
      const fingerprints=[...await hashes(merged)];
      if(!unchanged()){pending=true;return;}
      const result=raw===JSON.stringify(remote.entries)?remote:
        await api({uid,device:device(),entries:merged,revision:remote.revision});
      if(!result||!live())return;
      if(!unchanged()){pending=true;return;}
      if(raw!==before)localStorage.setItem(key,raw);
      localStorage.setItem(metaKey,JSON.stringify({revision:result.revision,hashes:fingerprints}));
      if(raw!==before)emit('refresh');
    }
    if(!live())return;
    status('已同步');
    const current=localStorage.getItem(key);
    await migrate(force);
    if(current!==localStorage.getItem(key))pending=true;
  }
  async function run(force=false){
    if(!live()||paused)return;
    if(busy){pending=true;return;}
    busy=true;
    try{
      if(navigator.locks)await navigator.locks.request(key,{signal:controller.signal},()=>sync(force));
      else await sync(force);
    }catch(error){
      if(live())status(navigator.onLine?'重试同步':'离线保存',error.message);
    }finally{
      busy=false;
      if(pending){pending=false;schedule();}
    }
  }
  const listen=(event,fn)=>window.addEventListener(event,fn,{signal:controller.signal});
  listen('offline',()=>status('离线保存'));
  listen('ww-shelf-write',()=>{if(!paused)status(navigator.onLine?'待同步':'离线保存');schedule()});
  listen('ww-shelf-options',()=>{paused=false;status('同步中');run(true)});
  listen('storage',e=>{if(e.key===key){emit('refresh');schedule()}});
  listen('online',()=>schedule(0));
  listen('focus',()=>schedule(100));
  listen('pageshow',event=>{if(event.persisted&&localStorage.getItem(sessionKey)!==uid)location.reload()});
  const interval=setInterval(()=>{if(!document.hidden)schedule(0)},90000);
  window.wwShelfKey=key;
  status('同步中');
  run();
  return {uid,stop(){controller.abort();clearTimeout(timer);clearInterval(interval)}};
}

export function startShelfSync(user,guestView=false){
  const uid=user?.id;
  sessionUid=String(uid||'');
  if(!guestView&&active?.uid===uid&&active)return;
  active?.stop();active=null;
  window.wwShelfKey=null;
  // Preview is tab-local. Never broadcast a sign-out to the other tabs.
  if(guestView)return;
  try{
    if(localStorage.getItem(sessionKey)!==(uid||''))localStorage.setItem(sessionKey,uid||'');
    if(uid)active=connect(uid);
  }catch{status('本机存储不可用')}
}
if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key===sessionKey&&e.newValue!==sessionUid)location.reload();
});
