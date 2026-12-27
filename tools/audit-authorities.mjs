import {execFileSync} from 'node:child_process';
import {mappedRows,authorities,authority,applyRevisions} from '../public/library/authority.js';
import {systems,externalURL} from '../public/library/authority-systems.js';
import {register} from '../public/library/authority-register.js';
const errors=[],exact=new Map();
function download(url){
  return execFileSync(process.platform==='win32'?'curl.exe':'curl',['-fsSL','--retry','1','--max-time','20','-A','WWWikiCatalog/1.0 (https://ww-wiki.fluorescentmice.fun/; authority cross-reference)',url],{encoding:'utf8',maxBuffer:32e6});
}
if(process.argv.includes('--live'))errors.push(...applyRevisions(JSON.parse(download('https://ww-wiki.fluorescentmice.fun/api/section-edits'))));
for(const row of mappedRows){
  if(row.legacy&&(authority(row.code)!==row||authority(row.href)!==row))errors.push(row.name+' 档案号不可逆');
  for(const r of row.refs){
    const k=r.system+':'+r.value;
    if(!r.source||!r.original||!r.edition)errors.push(k+' 来源缺失');
    if(r.relation==='exact'&&r.status==='verified'){
      if(exact.has(k))errors.push(k+' 重复等同 '+exact.get(k)+' '+row.name);
      exact.set(k,row.name);
    }
    if(row.code?.includes('-WD-')&&!row.refs.some(ref=>ref.system==='Wikidata'&&row.code.endsWith('-WD-'+ref.value)&&ref.status==='verified'&&ref.relation==='exact'))errors.push(row.name+' 编号与来源不一致');
  }
}
console.log('条目',authorities.length,'国标',authorities.filter(a=>a.refs.some(r=>r.system==='GB')).length);
for(const key of Object.keys(systems)){
  const items=register(key);
  console.log(key,items.length);
  if(!process.argv.includes('--links'))continue;
  for(const {value,original} of items)try{
    const html=download(externalURL(key,value));
    if(!html.toLowerCase().includes((key==='ISO'?value:original).toLowerCase()))errors.push(key+' '+value+' 原名或编码需复查');
  }catch{errors.push(key+' '+value+' 原页无法访问');}
}
if(errors.length){console.error(errors);process.exitCode=1;}
