import {primaryCode} from '../public/library/archive-identity.js';
import {kamonChildren} from './kamon-children.mjs';
import {patternDirectories,patternDirectory} from '../public/library/pattern-directories.js';
// 从本地公开目录单向同步。默认预演，--apply 写入。凭据由 lark-cli 管理。
import {apply,call,read,tables,root} from './lark-client.mjs';
import {buildPageCatalog} from '../public/library/admin-page-model.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {isBookRecord} from '../public/library/book-subjects.js';

import {authorities,relatedAuthorities} from '../public/library/authority.js';
import {researchCode} from '../public/library/research-routes.js';
import {websiteCode} from '../public/library/website-code.js';

import {patternCode} from '../public/library/pattern-code.js';
export function ensureRelations(){
  for(const name of ['纹样','影像资料','站点','展品']){
    const fields=call('field-list',tables[name]).fields;
    const missing=[];
    for(const target of ['图书','展览','机构']){
      const spec={name:'关联'+target,type:'link',multiple:true,link_table:tables[target],bidirectional:true,bidirectional_link_field_name:'关联'+name};
      const f=fields.find(x=>x.name===spec.name);
      if(!f)missing.push(spec);
      else if(f.link_table!==spec.link_table)throw Error(name+spec.name+'目标表错误');
      else if(!f.bidirectional){
        throw Error(name+spec.name+'需迁移单向字段');
      }
    }
    if(missing.length){
      console.log(name,'补双向',missing.map(x=>x.name));
      if(apply)call('field-create',tables[name],missing);
    }
  }
}
ensureRelations();
const parentField=call('field-list',tables.纹样).fields.find(x=>x.id==='fldRMXWGsQ');
if(!parentField||parentField.multiple||parentField.bidirectional||parentField.link_table!==tables.纹样)throw Error('请核对纹样视图绑定的父记录字段');
const text=name=>({name,type:'text'});
const link=name=>({name:'关联'+name,type:'link',link_table:tables[name],multiple:true});
const schema={
  规范档案:[],纹样:[],影像资料:[],
  站点:['编号','网址','简介','标志链接','Wiki链接','运营机构'],
  展览:['展览链接','主视觉链接','Wiki链接','主办机构','地点','简介',link('站点')],
  展品:['Wiki链接','图片链接','品类','出处','来源编号','地域','图版',link('站点')]
};
const titles={规范档案:'名称',纹样:'纹样名',影像资料:'资料名',站点:'站点名',展览:'展览名',展品:'展品名'};
const bootstrap=await (await fetch(new URL('/api/library/bootstrap',process.env.WIKI_LOCAL_URL||'http://127.0.0.1:4327'))).json();
const resources=withResearchPresets(bootstrap.data.researchResources);
const records=new Map(bootstrap.data.records.map(r=>[r.id,r]));
const catalog=buildPageCatalog(bootstrap,bootstrap.data.researchResources);
const entries=catalog.filter(r=>r.type==='展品').map(row=>({row,r:records.get(decodeURIComponent(row.href.slice(8)))}))
  .filter(({r})=>r&&!isBookRecord(r));
const covers=new Map(entries.map(({r,row})=>[r.id,row.cover]));
const shows=resources.filter(r=>r.kind==='exhibitions');
const sites=resources.filter(r=>r.kind==='websites');
const first=x=>Array.isArray(x)?x[0]:x;
const index=(rows,key)=>new Map(rows.map(x=>[first(x[key]),x.record_id]).filter(([k])=>k));
const orgs=read('机构'),books=read('图书');
const orgIds=index(orgs,'编号'),orgNames=index(orgs,'机构名'),bookNames=index(books,'图书名');
const institutions=new Map(resources.filter(x=>x.kind==='institutions').map(r=>[r.id,r]));
for(const r of institutions.values()){
  const id=orgIds.get(primaryCode(researchCode(r)))||orgIds.get(researchCode(r))||orgNames.get(r.title);
  if(id)orgIds.set(r.id,id);
}
const refs=ids=>[...new Set(ids.filter(Boolean))].map(id=>({id}));
const asset=path=>path?.startsWith('/')&&!path.startsWith('//')?root+path.slice(1):undefined;
const siteIds=new Map();
function sync(name,rows,current=read(name)){
  const table=tables[name],title=titles[name];
  if(name!=='规范档案')rows=rows.map(row=>{
    const code=primaryCode(row.编号);
    const result={...row,编号:code,旧档案编号:row.编号,永久链接:root+'#/id/'+code};
    if(row.来源编号)result.来源编号=primaryCode(row.来源编号);
    return result;
  });

  const fields=call('field-list',table).fields;
  const find=k=>fields.find(f=>f.name===k);
  if(name!=='规范档案'&&(!find('旧档案编号')||!find('永久链接')))throw Error(name+' 需先迁移旧档案编号和永久链接');
  function update(field,body){
    console.log(name,'调整',body.name);
    if(apply)call('field-update',table,body,'--field-id',field.id,'--yes');
  }
  if(!find(title)||!find('编号')||find('迁移编号')||
    (name==='站点'&&current.some(x=>x.编号&&!/^WW-WEB-/.test(x.编号)))){
    throw Error(name+' 请先完成编号迁移');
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
      const currentCode=primaryCode(row.编号);
      if(existing.has(currentCode))throw Error('重复编号 '+row.编号);
      existing.set(currentCode,row);
    }else if(Object.entries(row).every(([k,v])=>k==='record_id'||v==null||v===''||Array.isArray(v)&&!v.length))empty.push(row);
    else if(first(row[title])&&rows.some(x=>x[title]===first(row[title])))throw Error('请先核对未编号同名记录 '+first(row[title]));
  }
  if(rows.some(x=>!x.编号))throw Error('缺少编号');
  if(new Set(rows.map(x=>x.编号)).size!==rows.length)throw Error('本地编号重复');
  const create=[],updates={};
  for(const row of rows){
    const legacy=name==='展览'&&shows.find(r=>primaryCode(researchCode(r))===row.编号)?.id;
    const old=existing.get(row.编号)||existing.get(row.旧档案编号)||(legacy&&existing.get(legacy))||empty.shift();
    const changed={};
    for(const [k,v] of Object.entries(row)){
      if(!v||Array.isArray(v)&&!v.length)continue;
      const prev=old?.[k];
      // 保留人工提供的站外原图地址。
      if(k==='标志链接'&&prev&&!prev.includes(root))continue;
      if(find(k)?.type==='select'){
        const values=[v].flat(),prior=prev?[prev].flat():[];
        if(values.every(x=>prior.includes(x)))continue;
        changed[k]=find(k).multiple?[...new Set([...prior,...values])]:values;
        continue;
      }
      // 飞书网址字段回读为 Markdown 链接。
      if(prev==='['+v+']('+v+')')continue;
      if(k==='缩略图'){if(!prev?.length)changed[k]=v;continue}
      if(k===parentField.name){
        if(!prev?.length)changed[k]=v;
        else if(prev[0].id!==v[0].id)throw Error('已有不同父记录 '+row.编号);
      }else if(k.startsWith('关联')&&find(k)?.type==='link'){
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
  const after=edits.length||create.length?read(name):current;
  const result=new Map(after.filter(x=>x.编号).map(x=>[x.编号,x]));
  if(result.size!==after.filter(x=>x.编号).length)throw Error(name+'回读编号重复');
  for(const row of rows){
    const saved=result.get(row.编号);
    if(!saved||first(saved[title])!==row[title]||saved.Wiki链接!==row.Wiki链接||row[parentField.name]?.length&&saved[parentField.name]?.[0]?.id!==row[parentField.name][0].id)throw Error('回读未通过 '+row.编号);
  }
  return after;
}
if(tables.规范档案)sync('规范档案',authorities.map(a=>({
  编号:a.code,名称:a.name,类别:a.kind,原编号:a.legacy,Wiki链接:root+a.href,永久链接:root+'#/id/'+a.code,
  上级:authorities.find(p=>p.id===a.parent)?.code,关联:relatedAuthorities(a).map(r=>r.code).join('；'),
  外部标识:a.refs.map(r=>r.label+' '+r.value+'（'+r.relation+'）').join('\n'),依据:a.refs.map(r=>r.url).join('\n')
})));
const wiki=r=>root+'#/research/'+r.kind+'/entries/'+encodeURIComponent(r.id);
const orgLinks=r=>refs([orgNames.get(r.host),...(r.relatedResources||[]).map(id=>orgIds.get(id))]);
const saved=sync('站点',sites.map(r=>({编号:websiteCode(r.id),站点名:r.title,网址:r.url,简介:r.summary,标志链接:asset(r.logo||r.cover),Wiki链接:wiki(r),运营机构:r.host,关联机构:orgLinks(r)})));
for(const site of sites){
  const x=saved.find(row=>row.编号===primaryCode(websiteCode(site.id)));
  if(x)siteIds.set(site.id,x.record_id);
}
sync('展览',shows.map(r=>({编号:researchCode(r),展览名:r.title,展览类型:[r.online?'线上展':'特展'],展览链接:r.url,主视觉链接:asset(r.cover),Wiki链接:wiki(r),
  主办机构:r.host,地点:r.place,开展:r.startDate,闭展:r.endDate,简介:r.summary||r.articleBlocks?.find(x=>x.text)?.text,
  关联机构:orgLinks(r),关联站点:refs((r.relatedResources||[]).map(id=>siteIds.get(id)))})));
const describe=({r,row})=>{
  const s=r.source||{},book=records.get(s.record_id);
  return {编号:r.id,展品名:r.title,品类:r.category,Wiki链接:root+row.href,展品链接:s.url,图片链接:asset(row.cover || r.illustration_ids?.map(id=>covers.get(id)).find(Boolean)),
    出处:book?.title||s.title||s.site,来源编号:s.record_id||(sites.some(x=>x.id===s.site_id)?websiteCode(s.site_id):institutions.has(s.site_id)?researchCode(institutions.get(s.site_id)):s.site_id),地域:r.place||s.country,图版:s.figure,
    关联图书:refs([bookNames.get(book?.title)]),关联机构:refs([orgIds.get(s.site_id)]),关联站点:refs([siteIds.get(s.site_id),siteIds.get(s.website_id)])};
};
const originals=read('展品');
const byCode=new Map(originals.map(x=>[x.旧档案编号||x.编号,x]));
const patterns=[],pictures=[],objects=[],parents=new Map();
const rootJP='WW-PAT-JP-KAMON';
patterns.push({编号:rootJP,纹样名:'日本家纹',层级:'总目',Wiki链接:root+'#/asset/jp-kamon'});
for(const d of patternDirectories){
  patterns.push({编号:d.id,纹样名:d.title,层级:'总目',来源编号:d.bookId,Wiki链接:root+'#/asset/'+d.id});
}
for(const entry of entries){
  const {r}=entry, item=describe(entry),old=byCode.get(r.id);
  if((r.museumObject&&r.source?.author&&r.source?.url)||r.id==='WW-LIMIS-ZM-E-1819'){
    const org=institutions.get(r.source.site_id);
    objects.push({...item,来源编号:org?researchCode(org):item.来源编号,收藏机构:old?.收藏机构||org?.title,
      馆藏号:r.museumObject?.accession||r.source.section});
    continue;
  }
  const {展品名,展品链接,关联图书,关联机构,...common}=item;
  const data={...common,原编号:r.id,来源链接:展品链接,采集日期:old?.采集日期,
    缩略图:old?.展品图?.map(({file_token})=>({file_token}))};
  if(r.category!=='纹样'&&!r.blackSilk&&!r.id.startsWith('WW-PAT-')){
    pictures.push({...data,资料名:展品名});
    continue;
  }
  const code=patternCode(r.id,r.category);
  const parent=patternDirectory(r)?.id||(r.blackSilk?rootJP:r.collection_id==='jp_sakura'?rootJP+'-SAKURA':null);
  if(parent)parents.set(code,parent);
  patterns.push({...data,编号:code,纹样名:展品名,层级:r.blackSilk?'纹系':'单纹',
    分类:r.blackSilk?.tags.join('、')||r.tagIds?.join('、'),书页:Array.isArray(r.source?.pages)?r.source.pages.join('–'):r.source?.pages,原站序号:r.blackSilkNumber});
}
console.log('分流',objects.length,patterns.length,pictures.length);
sync('展品',objects);
const bookIds=index(books.map(row=>({...row,编号:primaryCode(first(row.编号))})),'编号');
for(const row of [...pictures,...patterns]){
  const id=bookIds.get(primaryCode(row.来源编号));
  if(id)row.关联图书=refs([id]);
}
sync('影像资料',pictures);
const savedPatterns=sync('纹样',patterns);
const ids=index(savedPatterns,'旧档案编号');
if(apply&&[...parents.values()].some(key=>!ids.has(key)))throw Error('纹样缺少父记录');
const links=patterns.filter(x=>parents.has(x.编号)).map(x=>({
  编号:x.编号,纹样名:x.纹样名,Wiki链接:x.Wiki链接,
  [parentField.name]:refs([ids.get(parents.get(x.编号))])
}));
if([...parents.values()].every(key=>ids.has(key))){
  const children=kamonChildren(entries.map(x=>x.r),savedPatterns.map(r=>({...r,编号:r.旧档案编号||r.编号})),root);
  sync('纹样',[...links,...children],savedPatterns);
}
if(process.argv.includes('--thumbnails'))await import('./sync-lark-thumbnails.mjs');
