import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,unlinkSync} from 'node:fs';
const apply=process.argv.includes('--apply');
const base=process.env.LARK_BASE_TOKEN, profile=process.env.LARK_PROFILE;
if(!base || !profile)throw Error('请指定 LARK_BASE_TOKEN 和 LARK_PROFILE');
const root='https://ww-wiki.fluorescentmice.fun/';
const dir='.local-development/lark';
mkdirSync(dir,{recursive:true});
function call(action,table,body,...flags){
  const file=dir+'/payload-'+process.pid+'.json';
  const args=['--profile',profile,'--as','user','base','+'+action,'--base-token',base,'--format','json'];
  if(table)args.push('--table-id',table);
  if(body){
    writeFileSync(file,JSON.stringify(body));
    args.push('--json','@'+file);
  }
  try{for(let attempt=0;;attempt++)try{
    const win=process.platform==='win32';
    const stdout=execFileSync(win?process.execPath:'lark-cli',[
      ...(win?[process.env.APPDATA+'/npm/node_modules/@larksuite/cli/scripts/run.js']:[]),...args,...flags
    ],{encoding:'utf8',maxBuffer:32000000,stdio:['ignore','pipe','pipe']});
    const result=JSON.parse(stdout);
    if(!result.ok)throw Error(result.error?.message);
    return result.data;
  }catch(e){
    if(attempt<3&&/800050609/.test(String(e.stdout)+e.stderr)){
      console.log('附件限流，61 秒后继续');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,61000);
      writeFileSync(file,JSON.stringify(body));
      continue;
    }
    throw Error(action+' '+table+' '+(e.stderr||e.stdout||e.message).slice(0,500));
  }}finally{if(body)unlinkSync(file)}
}
const tables=Object.fromEntries(call('table-list').tables.map(t=>[t.name,t.id]));
for(const name of ['站点','展览','展品','机构','图书'])if(!tables[name])throw Error('缺少表 '+name);
function read(name){
  const rows=[];
  for(;;){
    const result=call('record-list',tables[name],null,'--limit','200','--offset',String(rows.length));
    rows.push(...result.record_id_list.map((id,i)=>({record_id:id,...Object.fromEntries(result.fields.map((f,j)=>[f,result.data[i][j]]))})));
    if(!result.has_more){
      for(const row of rows)for(const [key,v] of Object.entries(row)){
        if(typeof v==='string')row[key]=v.replace(/^\[(https?:.+)\]\(\1\)$/,'$1');
        if(key===name+'名'&&Array.isArray(v)&&v.length===1)row[key]=v[0];
      }
      return rows;
    }
    if(!result.data.length)throw Error('分页读取中断');
  }
}
export {apply,base,profile,dir,call,read,tables,root};
