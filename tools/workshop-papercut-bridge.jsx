// Compiled in place of the editor's optional local-project connector.
import React, {useEffect,useRef,useState} from 'react';
import {serializeProject,parseProjectFile} from '../utils/storage';
import {createShelf} from '/experience/shelf-store.js';
export function GameAssetBridge({project,documentId,onOpen}){
  const [message,setMessage]=useState(''),[rows,setRows]=useState([]),[selected,setSelected]=useState('');
  const shelfIds=useRef(new Map());
  const open=row=>{const id=onOpen(parseProjectFile(JSON.stringify(row.payload)));if(id)shelfIds.current.set(id,row.id);setMessage('已打开缓存图纸');};
  const run=action=>{try{action(createShelf());}catch(error){setMessage(error.message);}};
  const refresh=()=>run(shelf=>setRows(shelf.list().filter(row=>row.kind==='drawing'&&row.payload?.format==='weave-papercut')));
  const loaded=useRef(false);
  useEffect(()=>{
    if(loaded.current)return;loaded.current=true;refresh();
    const id=new URLSearchParams(window.location.search).get('drawing');
    if(id)run(shelf=>{const row=shelf.list().find(row=>row.id===id&&row.payload?.format==='weave-papercut');if(row)open(row);else setMessage('未找到这张缓存图纸，请重新选择。');});
  },[]);
  return <section aria-label="工坊图纸柜" style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',padding:'8px 14px',background:'#e8eee5',fontSize:12,color:'#24534a'}}>
    <button onClick={()=>run(shelf=>{shelf.put({id:shelfIds.current.get(documentId)||'papercut-'+documentId,kind:'drawing',name:(project.name||'剪贴图纸').slice(0,100),payload:JSON.parse(serializeProject(project))});setMessage('已保存到工坊图纸柜');refresh();})}>存入工坊图纸柜</button>
    <select aria-label="已缓存剪贴图纸" value={selected} onFocus={refresh} onChange={e=>setSelected(e.target.value)}><option value="">选择缓存图纸</option>{rows.map(row=><option value={row.id} key={row.id}>{row.name}</option>)}</select>
    <button disabled={!selected} onClick={()=>run(shelf=>{const row=shelf.list().find(row=>row.id===selected);if(row)open(row);})}>打开图纸</button>
    <span role="status">{message||'图纸与百褶裙独立保存。'}</span>
  </section>;
}
