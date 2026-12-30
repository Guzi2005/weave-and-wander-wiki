// Run at the workspace root. Never copy the resulting inbox to public/.
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {format,readInbox} from '../public/experience/receipt/mail.js';
import {parseReceipts} from '../public/experience/receipt/parse.js';

const keyFor=(path,text)=>createHash('sha256').update(JSON.stringify([path,text])).digest('hex');
function todos(source){
  const path=[], items=new Map();
  for(const line of source.split(/\r?\n/)){
    const section=line.match(/^(#{2,})\s+(.+)/);
    if(section){
      path.length=section[1].length-2;
      path.push(section[2].trim());
    }
    const match=line.match(/^\s*[-*] \[([ xX])\]\s+(.+?)\s*$/);
    if(!match) continue;
    const [,status,text]=match;
    items.set(keyFor(path,text),{group:JSON.stringify(path),title:path.at(-1)||'待办清单',text,done:status!==' '});
  }
  return items;
}

async function optional(file,fallback){
  try{return await readFile(file,'utf8');}
  catch(e){if(e.code==='ENOENT') return fallback;throw e;}
}

export async function collect(root,action,raw=''){
  if(!['init','add','sync'].includes(action)) throw Error('使用 init、sync 或 add（从标准输入读取小票 JSON 数组）');
  const folder=resolve(root,'.local-development');
  const file=resolve(root,'小票收件箱.json');
  const baseline=resolve(folder,'receipt-baseline.json');
  const lock=resolve(folder,'receipt-write.lock');
  await mkdir(folder,{recursive:true});
  for(let i=0;;i++){
    try{await mkdir(lock);break;}
    catch(e){if(e.code!=='EEXIST'||i>=60) throw Error('收件箱忙，请稍后重试');await wait(100);}
  }
  try{
    const stored=await optional(file,null);
    if(stored!==null) readInbox(stored);
    const data=stored===null?{format,entries:[]}:JSON.parse(stored);
    const active=todos(await optional(resolve(root,'TODO.md'),''));
    const snapshot=await optional(baseline,null);
    if(snapshot===null){
      // Only fingerprints of previously existing tasks are kept, outside the connected file.
      await writeFile(baseline,JSON.stringify([...active.keys()]),{flag:'wx'});
    }
    const ignored=new Set(snapshot===null?active.keys():JSON.parse(snapshot));
    const before=data.entries.length;
    let changed=0;
    function append(row){
      data.entries.push({...row,id:randomUUID(),created:Date.now()});
    }
    if(action==='add'){
      for(const row of parseReceipts(raw.replace(/^\uFEFF/,''))){
        if(!data.entries.some(e=>e.todo===row.todo&&e.tag===row.tag&&e.text===row.text&&e.url===row.url)) append(row);
      }
    }
    if(action==='sync'){
      for(const entry of data.entries){
        if(!entry.keys) continue;
        const checked=new Set(entry.checked);
        entry.keys.forEach((key,i)=>{
          ignored.add(key);
          const item=active.get(key);
          if(!item||item.done===checked.has(i)) return;
          if(item.done) checked.add(i);
          else checked.delete(i);
          changed++;
        });
        entry.checked=[...checked];
      }
      const groups=new Map();
      for(const [key,item] of active){
        if(ignored.has(key)) continue;
        let row=groups.get(item.group);
        if(!row||row.keys.length>=12||row.text.length+1+item.text.length>4000){
          append({tag:'待办',todo:true,text:'# '+item.title,keys:[],checked:[]});
          row=data.entries.at(-1);
          groups.set(item.group,row);
        }
        if(item.done) row.checked.push(row.keys.length);
        row.keys.push(key);
        row.text+='\n'+item.text;
      }
    }
    const added=data.entries.length-before;
    if(stored===null||added||changed){
      const output=JSON.stringify(data,null,2)+'\n';
      readInbox(output);
      if(Buffer.byteLength(output)>8*1024*1024) throw Error('收件箱已满，请先归档');
      const tmp=resolve(lock,'inbox.json');
      await writeFile(tmp,output);
      await rename(tmp,file);
    }
    return {added,changed,total:data.entries.length};
  }finally{await rm(lock,{recursive:true,force:true});}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  try{
    const action=process.argv[2];
    let raw='';
    if(action==='add'){
      process.stdin.setEncoding('utf8');
      for await(const chunk of process.stdin) raw+=chunk;
    }
    console.log(await collect(process.cwd(),action,raw));
  }catch(e){console.error('未能写入小票收件箱，请检查输入和文件状态。',e.code||'');process.exitCode=1;}
}
