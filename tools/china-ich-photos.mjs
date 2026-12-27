// node tools/china-ich-photos.mjs [--missing report.md] [--import reviewed.json --cache folder]
// Only import reviewed photos. Keep the original bytes in <sha256>.img inside the cache.
// Use action "replace" for a new lead or "append" for another view of the same project.
// A review row carries the four catalog keys plus site, title, url, image, caption,
// sha256, and optionally credit and publication date. Never match on name alone.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root=fileURLToPath(new URL('../public/',import.meta.url));
const catalog=join(root,'library/ich/china-catalog.json');
const manifest=join(root,'library/ich/project-images.json');
const digest=b=>createHash('sha256').update(b).digest('hex');

export function checkIdentity(row,photo) {
  if(!row || row.id!==photo.id || row.projectCode!==photo.projectCode ||
    row.title!==photo.projectTitle || row.area!==photo.area)
    throw Error('子项编号、项目编号、项目名或申报地区（单位）不匹配 '+photo.id);
}

function extension(bytes) {
  if(bytes.subarray(0,3).toString('hex')==='ffd8ff')return 'jpg';
  if(bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return 'png';
  if(bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP')return 'webp';
  throw Error('无法识别原图类型');
}

async function main(){
  const {values:args}=parseArgs({options:{missing:{type:'string'},import:{type:'string'},cache:{type:'string'}}});
  const {entries}=JSON.parse(await readFile(catalog));
  const photos=JSON.parse(await readFile(manifest));
  const rows=new Map(entries.map(r=>[r.id,r]));
  const hashes=new Map(),urls=new Set(),pending=[];
  function register(id,meta,bytes){
    const hash=digest(bytes);
    if(bytes.length<2000 || (meta.sha256 && hash!==meta.sha256))throw Error('图片内容异常 '+id);
    if(hashes.has(hash)||urls.has(meta.image))throw Error('图片重复 '+id+' '+(hashes.get(hash)||meta.image));
    hashes.set(hash,id);
    urls.add(meta.image);
  }
  for(const [id,p] of Object.entries(photos)){
    if(!rows.has(id))throw Error('未知子项 '+id);
    for(const item of [p,...(p.gallery||[])]){
      if(item.sha256)checkIdentity(rows.get(id),{...item,id});
      register(id,item,await readFile(join(root,item.src)));
    }
  }
  if(args.import){
    if(!args.cache)throw Error('需要 --cache 指定已复核的原图目录');
    for(const {action,id,projectCode,projectTitle,area,site,title,url,image,caption,credit,date,sha256} of JSON.parse(await readFile(args.import))){
      checkIdentity(rows.get(id),{id,projectCode,projectTitle,area});
      if(!/^\d+$/.test(id) || (action===undefined ? !!photos[id] : !photos[id] || !['replace','append'].includes(action)))throw Error('无效或已收录 '+id);
      if(!/^[a-f0-9]{64}$/.test(sha256)||![site,title,caption].every(s=>typeof s==='string' && s.trim())||
        ![url,image].every(s=>/^https?:$/.test(new URL(s).protocol)))throw Error('著录不完整 '+id);
      const bytes=await readFile(join(args.cache,sha256+'.img'));
      const src='/assets/research/china-ich/'+id+(action?'-'+sha256.slice(0,12):'')+'.'+extension(bytes);
      const meta={area,caption,credit,date,image,projectCode,projectTitle,sha256,site,src,title,url};
      register(id,meta,bytes);
      if(action==='append')(photos[id].gallery??=[]).push(meta);
      else{
        if(photos[id]?.gallery)meta.gallery=photos[id].gallery;
        photos[id]=meta;
      }
      pending.push([join(root,src),bytes]);
    }
    for(const [path,bytes] of pending)await writeFile(path,bytes,{flag:'wx'});
    await writeFile(manifest,JSON.stringify(photos,null,2)+'\n');
  }
  const missing=entries.filter(r=>!photos[r.id]);
  if(args.missing){
    const lines=['# 国家级非遗缺图子项（'+missing.length+'）','','|子项|编号|名称|申报地区或单位|保护单位|检索|','|---|---|---|---|---|---|'];
    for(const r of missing){
      const q=encodeURIComponent([r.area,r.title,r.protectionUnit,'非遗网'].join(' '));
      lines.push('|['+r.id+']('+r.url+')|'+r.projectCode+'|'+r.title+'|'+r.area+'|'+r.protectionUnit+'|[查找](https://www.bing.com/search?q='+q+')|');
    }
    await writeFile(args.missing,lines.join('\n')+'\n');
  }
  console.log('新增',pending.length,'已配图',Object.keys(photos).length,'总图数',Object.values(photos).reduce((n,p)=>n+1+(p.gallery?.length||0),0),'缺图',missing.length);
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
