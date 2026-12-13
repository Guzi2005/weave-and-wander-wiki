import {apply,call,read,tables,dir} from './lark-client.mjs';
import {websiteCode} from '../public/library/website-code.js';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';

// 仅迁移旧表。按字段 ID 识别原索引列，保留记录 ID 和所有关联。
for(const [name,primary] of [['站点','fldXXz4Ljj'],['展品','fldn7d3HY7']]){
  const table=tables[name],title=name+'名';
  const fields=call('field-list',table).fields;
  const field=fields.find(x=>x.id===primary);
  if(!field)throw Error('非预期表结构 '+name);
  const file=dir+'/'+table+'-key.json';
  if(field.name==='编号'&&!existsSync(file))continue;
  if(!existsSync(file)){
    if(field.name!==title)throw Error('需检查主字段');
    const rows=read(name).map(x=>({
      id:x.record_id,key:name==='站点'?websiteCode(x.编号):x.编号,
      label:Array.isArray(x[title])?x[title][0]:x[title],old:x.编号
    }));
    if(rows.some(x=>!x.label||!x.key)||new Set(rows.map(x=>x.key)).size!==rows.length)throw Error('编号或名称异常');
    console.log(name,rows.length);
    if(!apply)continue;
    writeFileSync(file,JSON.stringify({rows,secondary:fields.find(x=>x.name==='编号').id}),{flag:'wx'});
  }
  const {rows,secondary}=JSON.parse(readFileSync(file));
  if(!apply)continue;
  const rename=(id,label)=>call('field-update',table,{name:label,type:'text'},'--field-id',id,'--yes');
  if(field.name===title)rename(primary,'迁移编号');
  if(fields.find(x=>x.id===secondary).name==='编号')rename(secondary,title);
  if(field.name!=='编号')rename(primary,'编号');
  const current=new Map(read(name).map(x=>[x.record_id,x]));
  const changes=rows.filter(x=>{
    const r=current.get(x.id);
    if(![x.label,x.key].includes(r.编号)||![x.old,x.label].includes(r[title]))throw Error('请检查 '+x.id);
    return r.编号!==x.key||r[title]!==x.label;
  });
  for(let i=0;i<changes.length;i+=100){
    call('record-batch-update',table,{update_records:Object.fromEntries(changes.slice(i,i+100).map(x=>[x.id,{编号:x.key,[title]:x.label}]))});
  }
  const saved=new Map(read(name).map(x=>[x.record_id,x]));
  for(const x of rows)if(saved.get(x.id).编号!==x.key||saved.get(x.id)[title]!==x.label)throw Error(x.id);
  console.log(name,'已核对',rows.length);
}
