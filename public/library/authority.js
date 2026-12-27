import {GB_ETHNIC} from '../tag-presets.js';
import {ethnicBranches} from './ethnic-branches.js';
import {localBranches,liangshanId} from './liangshan-regions.js';
import {worldPeoples} from './world-peoples.js';
import {culturalGroups} from './cultural-groups.js';
import {techniques} from './technique-catalog.js';

// 仅用于解析第一版永久链接，流水号不再作为新档案的主号。
const branchNumbers={
  'ethnic-seediq':12,'ethnic-atayal':11,'ethnic-huayao':1,'ethnic-07-liangshan':2,'ethnic-buryat':3,
  'ethnic-07-liangshan-branch-yinuo':4,'ethnic-07-liangshan-branch-shizha':5,
  'ethnic-07-liangshan-branch-adu':6,'ethnic-07-liangshan-branch-suodi':7,
  'ethnic-07-liangshan-branch-huosu':8,'ethnic-07-liangshan-branch-tianba':9,
  'ethnic-07-liangshan-branch-muheisu':10
};
const groupNumbers={gejia:1,mosuo:2,chuanqing:3};
const craftNumbers={ribbons:1,'belarus-ribbons':2,knotting:3,'chinese-knotting':4,'yanchuan-buduihua':5,'celtic-knotwork':6,mizuhiki:7,'hat-knots':8};
const worldNumbers={'ethnic-ainu':57};
export const gbSource='https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=E5C3271B62636C5DA6853A0DA23EBBA9';
export const wnsPath='/research/standards/wns';
export const gbPath='/research/standards/gbt3304-1991';
const gbEntry=value=>'#'+gbPath+'?code='+value;
function legacyCode(prefix,n){
  if(!['ETH','BR','GRP','TEC','LNG'].includes(prefix)||!Number.isInteger(n)||n<1||n>999999)
    throw Error('未分配规范档案号 '+prefix+' '+n);
  return 'WW-'+prefix+'-'+String(n).padStart(6,'0');
}
const systems={
  GB:['GB/T 3304-1991',/^\d{2}$/,gbEntry],
  GBalpha:['国标字母代码',/^[A-Z]{2}$/,gbEntry],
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
  'culture-mosuo':[ref('Wikidata','Q1929582','族群')],
  'culture-gejia':[ref('Wikidata','Q5530285','族群')],
  'culture-chuanqing':[ref('Wikidata','Q5115220','族群')],
  'ethnic-ainu':[ref('Wikidata','Q101828','民族')],
  'chinese-knotting':[ref('Wikidata','Q1623463','技艺')],
  'ethnic-buryat':[ref('Wikidata','Q207050','族群'),ref('DPLACE','Eb6','民族志样本（俄罗斯）')],
  'lang-buriat-cn':[ref('Glottolog','chin1476','语言'),ref('ISO','bxu','语言')],
  knotting:[ref('AAT','300053635','相关工艺'),ref('OCM','283','相关主题（绳线）')]
};
// 分配时固定上级代码与助记名。只使用明确指定的标识，不从相关样本、主题或语言猜测。
const stems={
  'ethnic-seediq':'BR-GS-SEEDIQ','ethnic-atayal':'BR-GS-ATAYAL','ethnic-huayao':'BR-YA-HUAYAO',
  'ethnic-buryat':'BR-MG-BURYAT',
  'ethnic-07-liangshan':'BR-YI-LIANGSHAN',
  'ethnic-ainu':'ETH-AINU',
  'culture-gejia':'GRP-GEJIA','culture-mosuo':'GRP-MOSUO','culture-chuanqing':'GRP-CHUANQING',
  ribbons:'TEC-RIBBONS','belarus-ribbons':'TEC-BELARUS-RIBBONS',
  'hat-knots':'TEC-HAT-KNOTS','celtic-knotwork':'TEC-CELTIC-KNOTWORK',mizuhiki:'TEC-MIZUHIKI','chinese-knotting':'TEC-CHINESE-KNOTTING','yanchuan-buduihua':'TEC-YANCHUAN-BUDUIHUA'
};
function semanticCode({id,refs}){
  const value=system=>refs.find(r=>r.system===system)?.value;
  if(value('GB'))return 'WW-ETH-GBT3304-'+value('GB')+'-'+value('GBalpha');
  if(id==='lang-buriat-cn')return 'WW-LNG-ISO6393-'+value('ISO').toUpperCase()+'-GLOT-'+value('Glottolog').toUpperCase();
  if(id==='knotting')return 'WW-TEC-AAT-'+value('AAT');
  const branch=/^ethnic-07-liangshan-branch-([a-z]+)$/.exec(id);
  const stem=branch?'BR-YI-LIANGSHAN-'+branch[1].toUpperCase():stems[id];
  if(!stem)throw Error('缺少档案助记名 '+id);
  return 'WW-'+stem+(value('Wikidata')?'-WD-'+value('Wikidata'):'');
}
const people=(row,legacy,kind)=>({...row,legacy,kind,href:'#/ethnic/'+row.id});
export const authorities=[
  ...GB_ETHNIC.map(([num,alpha,name])=>{
    return people({id:'ethnic-'+num,name,refs:[ref('GB',num,'民族代码'),ref('GBalpha',alpha,'民族代码')]},legacyCode('ETH',Number(num)),'民族');
  }),
  ...worldPeoples.map(r=>people(r,legacyCode('ETH',worldNumbers[r.id]),'民族')),
  ...[...ethnicBranches,...localBranches.map(r=>({...r,parent:liangshanId}))].map(r=>
    people(r,legacyCode('BR',branchNumbers[r.id]),'支系')),
  ...culturalGroups.map(r=>({...r,id:'culture-'+r.id,kind:'族群',legacy:legacyCode('GRP',groupNumbers[r.id])})),
  ...techniques.map(r=>({...r,name:r.title,kind:'技艺',legacy:legacyCode('TEC',craftNumbers[r.id])})),
  {id:'lang-buriat-cn',name:'布里亚特语（中国）',native:'China Buriat',kind:'语言',legacy:legacyCode('LNG',1),
    href:'#/language/lang-buriat-cn',related:['ethnic-buryat']}
].map(row=>{
  const entry={...row,refs:[...(row.refs||[]),...(references[row.id]||[])]};
  return {...entry,code:semanticCode(entry)};
});

const index=new Map();
for(const row of authorities){
  for(const key of [row.id,row.href,row.code,row.legacy]){
    if(index.has(key))throw Error('规范档案重复 '+key);
    index.set(key,row);
  }
}
export const authority=key=>index.get(key);
export const ethnicIdentifier={test:id=>id.startsWith('ethnic-')&&index.has(id)};
export const groupIdentifier={test:id=>id.startsWith('culture-')&&index.has(id)};
export function authorityTerms(row){
  return [row.name,row.id,row.code,row.legacy,row.native,row.country,row.kind,row.kind==='支系'?'民族':'',...(row.aliases||[]),
    ...row.refs.flatMap(r=>[r.label+' '+r.value,r.system+':'+r.value])].filter(Boolean).join(' ');
}
export function relatedAuthorities(row){
  return authorities.filter(r=>row.related?.includes(r.id)||r.related?.includes(row.id));
}
export function archiveRoute(hash,items=[]){
  const m=/^#\/id\/(WW-[A-Z0-9]+(?:-[A-Z0-9]+)*)\/?(\?.*)?$/i.exec(hash);
  if(!m)return hash;
  const code=m[1].toUpperCase(),direct=authority(code);
  const matches=new Set(items.filter(i=>i.code===code||i.aliases?.includes(code)).map(i=>i.href));
  if(direct)matches.add(direct.href);
  if(matches.size!==1)return hash;
  const [href]=matches;
  return href+(m[2]?(href.includes('?')?'&':'?')+m[2].slice(1):'');
}
