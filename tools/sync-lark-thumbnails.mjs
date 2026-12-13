import {apply,profile,base,read,tables,dir,root} from './lark-client.mjs';
import sharp from 'sharp';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {rmSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
const lock=dir+'/thumbnails.lock';
if(apply){
  writeFileSync(lock,String(process.pid),{flag:'wx'});
  process.on('exit',()=>rmSync(lock,{force:true}));
}
const sources=['展品','纹样','影像资料'];
const load=()=>sources.flatMap(name=>read(name).map(row=>({...row,table:tables[name],field:name==='展品'?'展品图':'缩略图'})));
const rows=load();
for(const row of rows)row.图片链接=row.图片链接?.replace(/^\[(.+)\]\(\1\)$/,'$1');
const tasks=rows.filter(r=>!r[r.field]?.length && r.图片链接?.startsWith(root+'assets/'));
console.log('待上传',tasks.length,'无图片链接',rows.filter(r=>!r.图片链接).length);
let done=0;
async function worker(){
  while(tasks.length){
    const r=tasks.shift();
    const path=resolve('public',decodeURIComponent(r.图片链接.slice(root.length)));
    if(!path.startsWith(resolve('public/assets')+sep))throw Error('图片路径越界');
    const file=dir+'/'+process.pid+'-'+r.record_id+'.jpg';
    try{
      const image=sharp(path).rotate().resize(160,160,{fit:'inside',withoutEnlargement:true}).flatten({background:'#faf9f4'}).jpeg({quality:38});
      if(!apply)await image.toBuffer();
      if(apply){
        await image.toFile(file);
        const win=process.platform==='win32';
        const {stdout}=await promisify(execFile)(win?process.execPath:'lark-cli',[
          ...(win?[process.env.APPDATA+'/npm/node_modules/@larksuite/cli/scripts/run.js']:[]),
          '--profile',profile,'--as','user','base','+record-upload-attachment','--base-token',base,
          '--table-id',r.table,'--record-id',r.record_id,'--field-id',r.field,'--file',file,'--format','json']);
        if(!JSON.parse(stdout).ok)throw Error('附件写入失败');
      }
      if(++done%50===0||done===1)console.log('完成',done);
    }catch(e){
      console.error(r.record_id,(e.stderr||e.stdout||e.message).slice(0,240));
      process.exitCode=1;
      return;
    }finally{if(apply)rmSync(file,{force:true})}
  }
}
await Promise.all(Array.from({length:6},worker));
console.log('处理完成',done);
const result=apply&&done?load():rows;
const counts=result.map(x=>x[x.field]?.length||0);
console.log('单图',counts.filter(n=>n===1).length,'多图',counts.filter(n=>n>1).length,'无图',counts.filter(n=>!n).length);
if(apply&&result.some(x=>x.图片链接?.startsWith(root+'assets/')&&!x[x.field]?.length))throw Error('有缩略图尚未写入，请复跑补齐');
