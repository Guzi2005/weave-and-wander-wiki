import {tagChinaCatalog} from './china-ich-tags.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const SOURCE='https://www.ihchina.cn/project.html';
export const ENDPOINT='https://www.ihchina.cn/getProject.html?category_id=16&limit=5000&p=1';
const categories=new Set(['传统美术','传统技艺','民俗']);
const rules=[
  ['服饰与鞋帽',/服饰|服装|衣|裙|鞋|靴|帽|裁缝|盘扣/],
  ['刺绣与花边',/绣|挑花|花边/],
  ['纺织与染整',/织造|织锦|织布|织毯|织带|印染|蜡染|扎染|织染|染整|防染|染缬|染织|缂丝|纺|丝绸|蚕丝|毡|制革|鞣制/],
  ['饰物制作',/银饰|金饰|首饰|簪|钗|绒花|花丝镶嵌/]
];
export function selectionFor(row){
  if(!categories.has(row.type)||/灯彩|纸织画|剪纸|唐卡|毡房|书画毡/.test(row.title))return null;
  for(const [group,pattern] of rules){
    const match=pattern.exec(row.title);
    if(match)return {group,reason:'项目名含“'+match[0]+'”，归入'+group};
  }
  return null;
}
const text=value=>String(value??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|\u00a0/g,' ').replace(/\s+/g,' ').trim();
export function introduction(value){
  const decoded=String(value??'').replace(/&(lt|gt|quot|apos|nbsp|amp);|&#(x[\da-f]+|\d+);/gi,(entity,name,code)=>{
    if(code){const n=code[0].toLowerCase()==='x'?parseInt(code.slice(1),16):Number(code);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}
    return {lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',amp:'&'}[name.toLowerCase()];
  });
  return decoded.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
    .replace(/<br\s*\/?\s*>|<\/p\s*>|<\/div\s*>/gi,'\n').split(/\r?\n/).map(text)
    .filter(line=>line&&!/^申报地区或单位[：:]/.test(line));
}
export function normalizeProject(row,provinces){
  const selection=selectionFor(row);
  if(!selection)return null;
  const provinceIds=provinces.filter(p=>p.id===String(row.address)||text(row.province).startsWith(p.name)).map(p=>p.id);
  const published=text(row.rx_time);
  const year=Number(/\b(20\d{2})\b/.exec(published)?.[1])||null;
  const batch=/第[一二三四五六七八九十]+批/.exec(published)?.[0]||'';
  const title=text(row.title),area=text(row.province),category=text(row.type);
  return {
    id:String(row.id),title,url:'https://www.ihchina.cn/project_details/'+row.id+'.html',
    projectCode:text(row.num),nationalProjectId:String(row.auto_id||''),category,
    year,batch,designation:text(row.cate),area,provinceIds,
    protectionUnit:text(row.protect_unit),group:selection.group,selectionReason:selection.reason,
    introduction:introduction(row.content),
    summary:[title+'是国家级非物质文化遗产代表性项目名录中的'+category+'项目。',year?'本子项公布于'+year+'年（'+batch+'）。':'',area?'申报地区或单位为'+area+'。':''].join('')
  };
}
async function main(){
  const args=process.argv.slice(2),input=args[args.indexOf('--input')+1];
  let data;
  if(args.includes('--input'))data=JSON.parse(await fs.readFile(path.resolve(input),'utf8'));
  else{
    const response=await fetch(ENDPOINT,{signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error('官方名录请求失败：'+response.status);
    data=await response.json();
  }
  if(!Array.isArray(data.list)||data.list.length!==Number(data.count))throw new Error('仅取得部分名录，不覆盖既有目录；请先完整分页采集。');
  const provinces=JSON.parse(await fs.readFile(path.join(root,'public/library/research/provinces.json'),'utf8'));
  const entries=data.list.map(row=>normalizeProject(row,provinces)).filter(Boolean);
  if(new Set(entries.map(row=>row.id)).size!==entries.length)throw new Error('官方详情ID重复');
  const output={
    source:SOURCE,endpoint:ENDPOINT,retrieved:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai'}).format(new Date()),
    scope:'国家级名录中按项目名称筛选的服饰、鞋帽、刺绣花边、纺织染整和饰物制作相关子项。',
    selection:{method:'完整扫描官方名录子项的项目名称；保留不同申报地区的独立详情ID；不将戏剧舞蹈的服饰使用泛化为服饰项目。',scanned:data.list.length,selected:entries.length,failed:0,excluded:'灯彩、纸织画、剪纸、唐卡、毡房、书画毡等非服用对象。'},entries
  };
  await fs.writeFile(path.join(root,'public/library/ich/china-catalog.json'),JSON.stringify(tagChinaCatalog(output),null,2)+'\n');
  console.log(JSON.stringify({scanned:data.list.length,selected:entries.length,projects:new Set(entries.map(e=>e.projectCode)).size,provinces:new Set(entries.flatMap(e=>e.provinceIds)).size}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(error=>{console.error(error.message);process.exitCode=1;});
