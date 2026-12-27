// Read-only. node tools/authority-candidates.mjs Q18281 Q652122
// node tools/authority-candidates.mjs --search 瑶族
// Run with --refresh for the current Wikidata list. Review before editing the register.
import {execFileSync} from 'node:child_process';
import {setTimeout as pause} from 'node:timers/promises';
import {wikiNames,terms} from '../public/library/authority-data.js';
import {externalURL,systems} from '../public/library/authority-systems.js';

const argv=process.argv.slice(2);
function get(url){
  return execFileSync(process.platform==='win32'?'curl.exe':'curl',['-fsSL','--max-time','25','--retry','1',
    '-A','WWWikiCatalog/1.0 (https://ww-wiki.fluorescentmice.fun/; authority cross-reference)',url],{encoding:'utf8',maxBuffer:32e6});
}
function inspect(q){
  if(!systems.Wikidata.pattern.test(q))throw Error('无效的 Q 号');
  const source='https://www.wikidata.org/wiki/Special:EntityData/'+q+'.json';
  const entity=JSON.parse(get(source)).entities[q];
  if(!entity||entity.id!==q)throw Error('数据项不存在或已重定向');
  const values=k=>(entity.claims[k]||[]).filter(s=>s.rank!=='deprecated').map(s=>s.mainsnak.datavalue?.value).filter(Boolean);
  if(values('P31').some(v=>v.id==='Q4167410'))throw Error('消歧页');
  const langs=['en','zh-hans','zh','ja','ko','fr','de','ru','mn','lt','pl'];
  const names=Object.fromEntries(langs.filter(l=>entity.labels[l]).map(l=>[l,entity.labels[l].value]));
  const aliases=[...new Set(['zh','zh-hans','en'].flatMap(l=>(entity.aliases[l]||[]).map(a=>a.value)))];
  const ids=Object.fromEntries(['P214','P227','P244','P213'].map(k=>[k,values(k)]).filter(([,v])=>v.length));
  const aat=values('P1014').filter(code=>systems.AAT.pattern.test(code)).map(value=>{
    const url=externalURL('AAT',value);
    const title=get(url).match(/<title>([^|<]+)/i)?.[1].trim();
    if(!title)throw Error('Getty 原页无标题 '+value);
    return {value,title,url};
  });
  const last=wikiNames[q],before=terms.find(t=>t.q===q)?.aat;
  return {q,source,version:String(entity.lastrevid),description:entity.descriptions.en?.value,names,aliases,ids,aat,
    changed:last?last.version!==String(entity.lastrevid):null,missingAat:before&&!aat.some(a=>a.value===before),status:'pending'};
}
if(argv[0]==='--search'){
  const search=argv.slice(1).join(' ').trim();
  if(!search)throw Error('需要检索词');
  const args=new URLSearchParams({action:'wbsearchentities',language:/[\u3400-\u9fff]/.test(search)?'zh':'en',search,format:'json'});
  for(const {id,label,description} of JSON.parse(get('https://www.wikidata.org/w/api.php?'+args)).search){
    console.log(JSON.stringify({id,label,description,status:'pending'}));
  }
}else{
  for(const q of argv[0]==='--refresh'?Object.keys(wikiNames):argv){
    try{console.log(JSON.stringify(inspect(q)));}
    catch(err){console.error(q,err.message);process.exitCode=1;}
    await pause(300);
  }
}
