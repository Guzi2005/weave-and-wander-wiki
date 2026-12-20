import {GB_ETHNIC} from '../tag-presets.js';
import {ethnicBranches} from './ethnic-branches.js';
import {localBranches,liangshanId} from './liangshan-regions.js';
import {worldPeoples} from './world-peoples.js';
import {culturalGroups} from './cultural-groups.js';
import {techniques} from './technique-catalog.js';

// 已分配的本地流水号只追加。名称、分类、上级及外部映射变动不重新编号。
const branchNumbers={
  'ethnic-huayao':1,'ethnic-07-liangshan':2,'ethnic-buryat':3,
  'ethnic-07-liangshan-branch-yinuo':4,'ethnic-07-liangshan-branch-shizha':5,
  'ethnic-07-liangshan-branch-adu':6,'ethnic-07-liangshan-branch-suodi':7,
  'ethnic-07-liangshan-branch-huosu':8,'ethnic-07-liangshan-branch-tianba':9,
  'ethnic-07-liangshan-branch-muheisu':10
};
const groupNumbers={gejia:1,mosuo:2,chuanqing:3};
const craftNumbers={ribbons:1,'belarus-ribbons':2,knotting:3,'chinese-knotting':4,'yanchuan-buduihua':5};
const worldNumbers={'ethnic-ainu':57};
const gbSource='https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=E5C3271B62636C5DA6853A0DA23EBBA9';
const gbTable='https://zfsg.gd.gov.cn/attachment/0/527/527670/4228806.pdf#page=82';
export function authorityCode(prefix,n){
  if(!['ETH','BR','GRP','TEC','LNG'].includes(prefix)||!Number.isInteger(n)||n<1||n>999999)
    throw Error('未分配规范档案号 '+prefix+' '+n);
  return 'WW-'+prefix+'-'+String(n).padStart(6,'0');
}
const systems={
  GB:['GB/T 3304-1991',/^\d{2}$/,()=>gbSource],
  GBalpha:['国标字母代码',/^[A-Z]{2}$/,()=>gbTable],
  Wikidata:['Wikidata',/^Q[1-9]\d*$/,id=>'https://www.wikidata.org/wiki/'+id],
  Glottolog:['Glottolog',/^[a-z0-9]{4}\d{4}$/,id=>'https://glottolog.org/resource/languoid/id/'+id],
  ISO:['ISO 639-3',/^[a-z]{3}$/,id=>'https://iso639-3.sil.org/code/'+id],
  AAT:['Getty AAT',/^3\d{8}$/,id=>'https://www.getty.edu/research/vocabularies/aat/'+id],
  OCM:['OCM',/^\d{3}$/,id=>'https://ehrafworldcultures.yale.edu/subjects/'+id+'/description'],
  DPLACE:['D-PLACE',/^[A-Za-z0-9_-]+$/,id=>'https://d-place.org/society/'+id]
};
function ref(system,value,relation){
  const [label,pattern,url]=systems[system];
  if(!pattern.test(value))throw Error('规范码格式错误 '+system+' '+value);
  return {system,label,value,relation,url:url(value)};
}
const references={
  'ethnic-02':[ref('Wikidata','Q41975','相关族群')],
  'ethnic-buryat':[ref('DPLACE','Eb6','民族志样本（俄罗斯）')],
  'lang-buriat-cn':[ref('Glottolog','chin1476','语言'),ref('ISO','bxu','语言')],
  knotting:[ref('AAT','300053635','相关工艺'),ref('OCM','283','相关主题（绳线）')]
};
const people=(row,code,kind)=>({...row,code,kind,href:'#/ethnic/'+row.id});
export const authorities=[
  ...GB_ETHNIC.map(([num,alpha,name])=>{
    return people({id:'ethnic-'+num,name,refs:[ref('GB',num,'民族代码'),ref('GBalpha',alpha,'民族代码')]},authorityCode('ETH',Number(num)),'民族');
  }),
  ...worldPeoples.map(r=>people(r,authorityCode('ETH',worldNumbers[r.id]),'民族')),
  ...[...ethnicBranches,...localBranches.map(r=>({...r,parent:liangshanId}))].map(r=>
    people(r,authorityCode('BR',branchNumbers[r.id]),'支系')),
  ...culturalGroups.map(r=>({...r,id:'culture-'+r.id,kind:'族群',code:authorityCode('GRP',groupNumbers[r.id])})),
  ...techniques.map(r=>({...r,name:r.title,kind:'技艺',code:authorityCode('TEC',craftNumbers[r.id])})),
  {id:'lang-buriat-cn',name:'布里亚特语（中国）',native:'China Buriat',kind:'语言',code:authorityCode('LNG',1),
    href:'#/language/lang-buriat-cn',related:['ethnic-buryat']}
].map(row=>({...row,refs:[...(row.refs||[]),...(references[row.id]||[])]}));

const index=new Map();
for(const row of authorities){
  for(const key of [row.id,row.href,row.code]){
    if(index.has(key))throw Error('规范档案重复 '+key);
    index.set(key,row);
  }
}
export const authority=key=>index.get(key);
export const ethnicIdentifier={test:id=>id.startsWith('ethnic-')&&index.has(id)};
export const groupIdentifier={test:id=>id.startsWith('culture-')&&index.has(id)};
export function authorityTerms(row){
  return [row.name,row.id,row.code,row.native,row.country,row.kind,row.kind==='支系'?'民族':'',...(row.aliases||[]),
    ...row.refs.flatMap(r=>[r.label+' '+r.value,r.system+':'+r.value])].filter(Boolean).join(' ');
}
export function relatedAuthorities(row){
  return authorities.filter(r=>row.related?.includes(r.id)||r.related?.includes(row.id));
}
export function archiveRoute(hash,items=[]){
  const m=/^#\/id\/(WW-[A-Z0-9]+(?:-[A-Z0-9]+)*)\/?(\?.*)?$/i.exec(hash);
  if(!m)return hash;
  const code=m[1].toUpperCase(),direct=authority(code);
  const matches=new Set(items.filter(i=>i.code===code).map(i=>i.href));
  if(direct)matches.add(direct.href);
  if(matches.size!==1)return hash;
  const [href]=matches;
  return href+(m[2]?(href.includes('?')?'&':'?')+m[2].slice(1):'');
}
