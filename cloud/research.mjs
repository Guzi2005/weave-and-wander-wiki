import {currentAccount,allowed,readBody,reply} from './accounts.mjs';
import {researchFields,assertNames,ValidationError} from '../lib/research-fields.mjs';
export {handleAccounts} from './accounts.mjs';

const failure=(status,error)=>reply(status,{error});
const mediaPath=/^\/media\/ww-research-[0-9a-f]{64}\.(png|jpg|webp)$/;
const formats={png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
const maxBytes=8*1024*1024;

async function upload(bucket,input){
  const encoded=input.data_base64;
  if(typeof encoded!=='string'||!encoded||encoded.length>4*Math.ceil(maxBytes/3))return failure(413,'图片为空或超过 8 MB');
  let raw;
  try{raw=atob(encoded)}catch{return failure(422,'图片编码无效')}
  if(raw.length>maxBytes)return failure(413,'图片超过 8 MB');
  const ext=raw.startsWith('\x89PNG\r\n\x1a\n')?'png':raw.startsWith('\xff\xd8\xff')?'jpg':
    raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP'?'webp':null;
  if(!ext||formats[ext]!==input.mime||raw.length<24)return failure(422,'图片格式不匹配');
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const key='ww-research-'+hash+'.'+ext;
  await bucket.put(key,bytes,{httpMetadata:{contentType:formats[ext]}});
  return reply(201,{path:'/media/'+key});
}

function merge(base,row){
  if(!row)return base;
  const patch=JSON.parse(row.payload);
  const result={...base,...patch,id:row.id,revision:row.revision};
  if(patch.summary!==undefined && patch.summary!==base?.summary){
    delete result.summaryTranslation;
    delete result.summaryOrigin;
  }
  if(base && patch.place!==undefined && patch.place!==base.place)delete result.placeParts;
  if(patch.cover!==undefined && base?.cover!==patch.cover){
    delete result.wallCover;
    delete result.backdropLogo;
  }
  return result;
}
async function rows(db){
  return (await db.prepare('SELECT id,payload,revision FROM research_entries ORDER BY updated_at DESC').all()).results;
}
function overlay(base,updates){
  const index=new Map(base.map(r=>[r.id,r]));
  for(const row of updates)index.set(row.id,merge(index.get(row.id),row));
  return [...index.values()];
}
export async function lookupResearch(db,id,base){
  const row=await db.prepare('SELECT id,payload,revision FROM research_entries WHERE id=?').bind(id).first();
  return merge(base.find(r=>r.id===id),row);
}
export async function liveBootstrap(response,db){
  const updates=await rows(db);
  if(!updates.length)return new Response(response.body,{status:response.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
  const value=await response.json();
  value.data.researchResources=overlay(value.data.researchResources,updates);
  return reply(200,value);
}

async function save(db,bucket,snapshot,actor,id,input){
  const base=id&&snapshot.researchBase.find(r=>r.id===id);
  const stored=id&&await db.prepare('SELECT id,payload,revision FROM research_entries WHERE id=?').bind(id).first();
  const previous=merge(base,stored);
  if(id&&!previous)return failure(404,'条目不存在');
  const revision=previous?.revision??0;
  if((input.revision??0)!==revision)return failure(409,'条目已被更新，请刷新后重试');
  const fields=researchFields(input,snapshot.records);
  fields.names=assertNames(input.names??previous?.names);
  if(fields.cover.startsWith('/media/ww-research-')&&(!mediaPath.test(fields.cover)||!await bucket.head(fields.cover.slice(7))))return failure(422,'封面尚未上传');
  const key=id||'WW-R-'+crypto.randomUUID();
  // Only override editable fields that differ from the shipped record.
  const patch=Object.fromEntries(Object.entries(fields).filter(([k,v])=>!base||JSON.stringify(v)!==JSON.stringify(base[k]??(Array.isArray(v)?[]:''))));
  const payload=JSON.stringify(patch);
  const args=[payload,revision+1,actor.id,Date.now(),key];
  const result=!stored
    ? await db.prepare('INSERT INTO research_entries(payload,revision,updated_by,updated_at,id) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(...args).run()
    : await db.prepare('UPDATE research_entries SET payload=?,revision=?,updated_by=?,updated_at=? WHERE id=? AND revision=?').bind(...args,revision).run();
  if(!result.meta.changes)return failure(409,'条目已被更新，请刷新后重试');
  return reply(id?200:201,{resource:merge(base,{id:key,payload,revision:revision+1})});
}

export async function handleResearch(request,env,load){
  const path=new URL(request.url).pathname,db=env.ACCOUNTS;
  try{
    if(['GET','HEAD'].includes(request.method)){
      if(path==='/api/research/version'){
        const {revision}=await db.prepare('SELECT COALESCE(SUM(revision),0) AS revision FROM research_entries').first();
        return reply(200,{revision});
      }
      if(path==='/api/research')return reply(200,{resources:overlay((await load()).researchBase,await rows(db))});
      const media=mediaPath.exec(path);
      if(!media)return failure(404,'资源不存在');
      const obj=await env.RESEARCH_MEDIA.get(path.slice(7));
      if(!obj)return failure(404,'图片不存在');
      return new Response(request.method==='HEAD'?null:obj.body,{headers:{'Content-Type':formats[media[1]],'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=31536000,immutable'}});
    }
    const actor=await currentAccount(request,db);
    if(!allowed(actor,'content'))return failure(actor?403:401,'需要管理员内容编辑权限');
    if(path==='/api/media'&&request.method==='POST')return await upload(env.RESEARCH_MEDIA,await readBody(request,12*1024*1024));
    const match=/^\/api\/research\/([\w.-]+)$/.exec(path);
    if((match&&request.method==='PUT')||(path==='/api/research'&&request.method==='POST')){
      const input=await readBody(request,512*1024);
      return await save(db,env.RESEARCH_MEDIA,await load(),actor,match?.[1],input);
    }
    return failure(405,'不支持此操作');
  }catch(e){
    if(e instanceof Response)return e;
    if(e instanceof ValidationError)return failure(422,e.message);
    console.error('Research API',e.message);
    return failure(500,'研究资料服务暂不可用');
  }
}
