// 从本地公开目录单向同步。默认预演，--apply 写入。凭据由 lark-cli 管理。
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {buildPageCatalog} from '../public/library/admin-page-model.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {isBookRecord} from '../public/library/book-subjects.js';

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
  try{
    const win=process.platform==='win32';
    const stdout=execFileSync(win?process.execPath:'lark-cli',[
      ...(win?[process.env.APPDATA+'/npm/node_modules/@larksuite/cli/scripts/run.js']:[]),...args,...flags
    ],{encoding:'utf8',maxBuffer:32000000,stdio:['ignore','pipe','pipe']});
    const result=JSON.parse(stdout);
    if(!result.ok)throw Error(result.error?.message);
    return result.data;
  }catch(e){
    throw Error(action+' '+table+' '+(e.stderr||e.stdout||e.message).slice(0,500));
  }finally{if(body)unlinkSync(file)}
}
const tables=Object.fromEntries(call('table-list').tables.map(t=>[t.name,t.id]));
for(const name of ['站点','展览','展品','机构','图书'])if(!tables[name])throw Error('缺少表 '+name);
function read(name){
  const rows=[];
  for(;;){
    const result=call('record-list',tables[name],null,'--limit','200','--offset',String(rows.length));
    rows.push(...result.record_id_list.map((id,i)=>({record_id:id,...Object.fromEntries(result.fields.map((f,j)=>[f,result.data[i][j]]))})));
    if(!result.has_more)return rows;
    if(!result.data.length)throw Error('分页读取中断');
  }
}
const text=name=>({name,type:'text'});
const link=name=>({name:'关联'+name,type:'link',link_table:tables[name],multiple:true});
const schema={
  站点:['编号','网址','简介','标志链接','Wiki链接','运营机构',link('机构')],
  展览:['展览链接','主视觉链接','Wiki链接','主办机构','地点','简介',link('站点')],
  展品:['Wiki链接','图片链接','品类','出处','来源编号','地域','图版',link('站点')]
};
const titles={站点:'站点名',展览:'展览名',展品:'展品名'};
const bootstrap=await (await fetch('http://127.0.0.1:4327/api/library/bootstrap')).json();
const resources=withResearchPresets(bootstrap.data.researchResources);
const records=new Map(bootstrap.data.records.map(r=>[r.id,r]));
const catalog=buildPageCatalog(bootstrap,bootstrap.data.researchResources);
const entries=catalog.filter(r=>r.type==='展品').map(row=>({row,r:records.get(decodeURIComponent(row.href.slice(8)))}))
  .filter(({r})=>r&&!isBookRecord(r));
const shows=resources.filter(r=>r.kind==='exhibitions');
const sites=resources.filter(r=>r.kind==='websites');
const first=x=>Array.isArray(x)?x[0]:x;
const index=(rows,key)=>new Map(rows.map(x=>[first(x[key]),x.record_id]).filter(([k])=>k));
const orgs=read('机构'),books=read('图书');
const orgIds=index(orgs,'编号'),orgNames=index(orgs,'机构名'),bookNames=index(books,'图书名');
for(const r of resources.filter(x=>x.kind==='institutions')){
  if(orgNames.has(r.title))orgIds.set(r.id,orgNames.get(r.title));
}
const refs=ids=>[...new Set(ids.filter(Boolean))].map(id=>({id}));
const asset=path=>path?.startsWith('/')&&!path.startsWith('//')?root+path.slice(1):undefined;
const siteIds=new Map();
function sync(name,rows){
  const table=tables[name],title=titles[name];
  const current=read(name);
  const fields=call('field-list',table).fields;
  const find=k=>fields.find(f=>f.name===k);
  function update(field,body){
    console.log(name,'调整',body.name);
    if(apply)call('field-update',table,body,'--field-id',field.id,'--yes');
  }
  if(name==='站点'&&!find(title)){
    if(!find('文本')||current.some(x=>x.文本))throw Error('站点主列已有内容');
    update(find('文本'),text(title));
  }
  if(name==='展览'){
    if(find(title).type==='select'&&!find(title).options.length&&!current.some(x=>first(x[title])))update(find(title),text(title));
    const type=find('展览类型');
    if(!type.options.some(o=>o.name==='线上展'))update(type,{name:type.name,type:'select',multiple:type.multiple,options:[...type.options,{name:'线上展'}]});
  }
  const missing=schema[name].map(x=>typeof x==='string'?text(x):x).filter(x=>!find(x.name));
  if(missing.length&&apply)call('field-create',table,missing);
  const existing=new Map(),empty=[];
  for(const row of current){
    if(row.编号){
      if(existing.has(row.编号))throw Error('重复编号 '+row.编号);
      existing.set(row.编号,row);
    }else if(Object.entries(row).every(([k,v])=>k==='record_id'||v==null||v===''||Array.isArray(v)&&!v.length))empty.push(row);
    else if(first(row[title])&&rows.some(x=>x[title]===first(row[title])))throw Error('请先核对未编号同名记录 '+first(row[title]));
  }
  if(new Set(rows.map(x=>x.编号)).size!==rows.length)throw Error('本地编号重复');
  const create=[],updates={};
  for(const row of rows){
    const old=existing.get(row.编号)||empty.shift();
    const changed={};
    for(const [k,v] of Object.entries(row)){
      if(!v||Array.isArray(v)&&!v.length)continue;
      const prev=old?.[k];
      // 飞书网址字段回读为 Markdown 链接。
      if(find(k)?.style?.type==='url' && prev==='['+v+']('+v+')')continue;
      if(k.startsWith('关联')){
        const merged=refs([...(prev||[]),...v].map(x=>x.id));
        if(merged.length!==(prev||[]).length)changed[k]=merged;
      }else if(k==='开展'||k==='闭展'){
        if(!prev)changed[k]=v;
      }else if(JSON.stringify(v)!==JSON.stringify(prev))changed[k]=v;
    }
    if(!old)create.push(changed);
    else if(Object.keys(changed).length)updates[old.record_id]=changed;
  }
  console.log(name,rows.length,'新增',create.length,'更新',Object.keys(updates).length,'缺列',missing.map(x=>x.name));
  if(!apply){
    for(const key of new Set(Object.values(updates).flatMap(Object.keys))){
      const ids=Object.keys(updates).filter(id=>key in updates[id]);
      console.log(key,ids.length);
      if(process.env.LARK_DEBUG)console.log(JSON.stringify([current.find(x=>x.record_id===ids[0])[key],updates[ids[0]][key]]).slice(0,250));
    }
    const matched=rows.map(row=>existing.get(row.编号)).filter(Boolean);
    const keys=['关联机构','关联图书','关联站点','标志链接','主视觉链接','图片链接','开展','闭展'];
    console.log(name,'已匹配',matched.length,Object.fromEntries(keys.filter(find).map(k=>[k,matched.filter(x=>first(x[k])).length])));
    return current;
  }
  const edits=Object.entries(updates);
  for(let i=0;i<edits.length;i+=100)call('record-batch-update',table,{update_records:Object.fromEntries(edits.slice(i,i+100))});
  for(let i=0;i<create.length;i+=100)call('record-batch-create',table,{create_records:create.slice(i,i+100)});
  const after=read(name);
  for(const row of rows){
    const saved=after.filter(x=>x.编号===row.编号);
    if(saved.length!==1||first(saved[0][title])!==row[title]||saved[0].Wiki链接!==row.Wiki链接)throw Error('回读未通过 '+row.编号);
  }
  return after;
}
const wiki=r=>root+'#/research/'+r.kind+'/entries/'+encodeURIComponent(r.id);
const orgLinks=r=>refs([orgNames.get(r.host),...(r.relatedResources||[]).map(id=>orgIds.get(id))]);
const saved=sync('站点',sites.map(r=>({编号:r.id,站点名:r.title,网址:r.url,简介:r.summary,标志链接:asset(r.logo||r.cover),Wiki链接:wiki(r),运营机构:r.host,关联机构:orgLinks(r)})));
for(const x of saved)if(x.编号)siteIds.set(x.编号,x.record_id);
sync('展览',shows.map(r=>({编号:r.id,展览名:r.title,展览类型:[r.online?'线上展':'特展'],展览链接:r.url,主视觉链接:asset(r.cover),Wiki链接:wiki(r),
  主办机构:r.host,地点:r.place,开展:r.startDate,闭展:r.endDate,简介:r.summary||r.articleBlocks?.find(x=>x.text)?.text,
  关联机构:orgLinks(r),关联站点:refs((r.relatedResources||[]).map(id=>siteIds.get(id)))})));
sync('展品',entries.map(({r,row})=>{
  const s=r.source||{},book=records.get(s.record_id);
  return {编号:r.id,展品名:r.title,品类:r.category,Wiki链接:root+row.href,展品链接:s.url,图片链接:asset(row.cover),
    出处:book?.title||s.title||s.site,来源编号:s.record_id||s.site_id,地域:r.place||s.country,图版:s.figure,
    关联图书:refs([bookNames.get(book?.title)]),关联机构:refs([orgIds.get(s.site_id)]),关联站点:refs([siteIds.get(s.site_id),siteIds.get(s.website_id)])};
}));
