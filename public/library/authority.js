import {nationalSubjects} from './authority-national.js';
import {ichSubjects} from './authority-ich.js';
import {subjectGroups} from './authority-links.js';
import {wikiNames,wikiLinks,institutionLinks,terms} from './authority-data.js';
import {systemHref} from './authority-systems.js';
import {systems,refPrefix,parseMappings} from './authority-systems.js';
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
const gbRef=(system,value)=>({system,value,label:system==='GB'?'GB/T 3304-1991':'国标字母代码',
  relation:'exact',source:gbSource,status:'verified',edition:'1991',url:gbEntry(value)});
const snapshot='2026-12-27';
function wikiRef(value,relation='exact'){
  const data=wikiNames[value];
  return {system:'Wikidata',value,relation,original:data.names.en||Object.values(data.names)[0],edition:data.version,date:snapshot,status:'verified'};
}
function fixedRef(system,value,relation,original){
  return {system,value,relation,original,edition:systems[system].edition,date:snapshot,status:'verified'};
}
const references={
  'ethnic-buryat':[fixedRef('DPLACE','Eb6','sample','Buryat')],
  'lang-buriat-cn':[fixedRef('Glottolog','chin1476','exact','China Buriat'),fixedRef('ISO','bxu','exact','China Buriat')],
  knotting:[fixedRef('AAT','300053635','exact','knotting'),fixedRef('OCM','283','related','cordage')],
  'hat-knots':[wikiRef('Q17586681','related'),fixedRef('AAT','300053635','related','knotting')],
  ribbons:[wikiRef('Q6918773','related'),fixedRef('AAT','300014668','related','ribbon (material)')],
  'belarus-ribbons':[wikiRef('Q192296','related'),fixedRef('AAT','300053642','related','weaving')],
  'yanchuan-buduihua':[wikiRef('Q540684','related'),fixedRef('AAT','300249330','related','patchwork'),fixedRef('AAT','300053658','related','sewing (needleworking technique)')]
};
for(const [id,q] of Object.entries(wikiLinks)){
  // National administrative categories may be narrower than cross-border communities.
  const relation=/^ethnic-(02|04|05|12|16|18|20|21|23|24|28|37|39|45|46|53|54)$/.test(id)?'related':'exact';
  (references[id]??=[]).unshift(wikiRef(q,relation));
}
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
  const value=system=>refs.find(r=>r.system===system&&r.relation==='exact'&&r.status==='verified')?.value;
  if(value('GB'))return 'WW-ETH-GBT3304-'+value('GB')+'-'+value('GBalpha');
  if(id==='lang-buriat-cn')return !value('ISO')||!value('Glottolog')?'WW-LNG-BURIAT-CN': 'WW-LNG-ISO6393-'+value('ISO').toUpperCase()+'-GLOT-'+value('Glottolog').toUpperCase();
  if(id==='knotting')return !value('AAT')?'WW-TEC-KNOTTING': 'WW-TEC-AAT-'+value('AAT');
  if(/^ck-\d+$/.test(id))return 'WW-TEC-'+id.toUpperCase();
  const branch=/^ethnic-07-liangshan-branch-([a-z]+)$/.exec(id);
  const stem=branch?'BR-YI-LIANGSHAN-'+branch[1].toUpperCase():stems[id];
  if(!stem)throw Error('缺少档案助记名 '+id);
  return 'WW-'+stem+(value('Wikidata')?'-WD-'+value('Wikidata'):'');
}
const people=(row,legacy,kind)=>({...row,legacy,kind,href:'#/ethnic/'+row.id});
export const authorities=[
  ...GB_ETHNIC.map(([num,alpha,name])=>{
    return people({id:'ethnic-'+num,name,refs:[gbRef('GB',num),gbRef('GBalpha',alpha)]},legacyCode('ETH',Number(num)),'民族');
  }),
  ...worldPeoples.map(r=>people(r,legacyCode('ETH',worldNumbers[r.id]),'民族')),
  ...[...ethnicBranches,...localBranches.map(r=>({...r,parent:liangshanId}))].map(r=>
    people(r,legacyCode('BR',branchNumbers[r.id]),'支系')),
  ...culturalGroups.map(r=>({...r,id:'culture-'+r.id,kind:'族群',legacy:legacyCode('GRP',groupNumbers[r.id])})),
  ...techniques.map(r=>({...r,name:r.title,kind:'技艺',legacy:legacyCode('TEC',r.parent==='chinese-knotting'?100+r.number:craftNumbers[r.id])})),
  {id:'lang-buriat-cn',name:'布里亚特语（中国）',native:'China Buriat',kind:'语言',legacy:legacyCode('LNG',1),
    href:'#/language/lang-buriat-cn',related:['ethnic-buryat']}
].map(row=>{
  const base=parseMappings(row.kind,references[row.id]||[]);
  const entry={...row,refs:[...(row.refs||[]).map(r=>({...r,original:row.name})),...base]};
  return {...entry,code:semanticCode(entry)};
});

// External terms use their public source address. Institutions retain their existing routes.
export const catalogTerms=terms.map(({kind,name,q,aat,original,relation='exact'})=>{
  const refs=[wikiRef(q,relation==='exact'?'exact':'close')];
  if(aat)refs.unshift(fixedRef('AAT',aat,relation,original));
  return {kind,name,href:aat?systemHref('AAT',aat):systemHref('Wikidata',q),refs:parseMappings(kind,refs)};
});
const institutions=Object.entries(institutionLinks).map(([key,[name,q]])=>({
  id:'institutions/'+key,href:'#/research/institutions/entries/'+key,name,kind:'机构',refs:parseMappings('机构',[wikiRef(q)])
}));
// Local examples retain their own archive identifiers. Link the subject, never infer identity.
const subjects=new Map(catalogTerms.map(term=>[term.refs.find(r=>r.system==='Wikidata').value,term]));
subjects.set('knotting',authorities.find(r=>r.id==='knotting'));
function subjectRefs(key,role){
  const q=typeof key==='number'?'Q'+key:key;
  const term=subjects.get(q);
  if(!term){
    if(role&&wikiNames[q])return [{...wikiRef(q,'related'),role}];
    throw Error('缺少规范主题 '+key);
  }
  return term.refs.filter(r=>r.system==='AAT'||r.system==='Wikidata')
    .map(r=>({...r,relation:'related',role}));
}
function subjectEntry(path,name,groups,evidence,sourceLabel){
  const id='research/techniques/'+path,subjectEvidence={};
  const refs=Object.entries(groups).flatMap(([role,keys])=>keys.flatMap(key=>{
    const links=subjectRefs(key,role);
    for(const r of links){
      const source=evidence?.[key];
      subjectEvidence[systemHref(r.system,r.value)]=sourceLabel||(source?.includes('/')&&r.system==='AAT'?'Q'+key:source||'text');
    }
    return links;
  }));
  return {id,href:'#/'+id,name,kind:'非遗项目',subject:true,subjectEvidence,refs:parseMappings('非遗项目',refs)};
}
const worldEntries=ichSubjects.map(([code,name,groups,evidence])=>subjectEntry('element/'+code,name,groups,evidence));
const nationalEntries=nationalSubjects.map(([country,code,name,groups,source])=>{
  const path=country+'/'+code;
  if(typeof groups==='string'){
    const [, ,roles,evidence]=ichSubjects.find(([world])=>world===groups);
    return subjectEntry(path,name,roles,evidence);
  }
  return subjectEntry(path,name,groups,null,'national:'+source);
});
export const linkedEntries=subjectGroups.flatMap(([kind,prefix,entries])=>
  entries.map(([suffix,name,...keys])=>{
    const href=prefix+suffix;
    const refs=keys.flatMap(key=>subjectRefs(key));
    const id=prefix.endsWith('&dress=')?'dress/'+suffix:href.slice(2);
    return {id,href,name,kind,subject:true,refs:parseMappings(kind,refs)};
  })).concat(worldEntries,nationalEntries);
const editable=[...authorities,...institutions,...linkedEntries];
export const mappedRows=[...editable,...catalogTerms];
const linkedIndex=new Map([...institutions,...linkedEntries].flatMap(r=>[[r.href,r],[r.id,r]]));
export const mappedEntry=key=>index.get(key)||linkedIndex.get(key);
export function routeMapping(hash){
  const [path,query]=hash.split('?');
  if(path==='#/assets'){
    const params=new URLSearchParams(query);
    if(params.get('topic')==='stamps'&&params.has('dress')&&!params.has('stamp'))return mappedEntry('dress/'+params.get('dress'));
  }
  return mappedEntry(path);
}
export function alternateNames(ref){
  const data=ref.system==='Wikidata'&&ref.status==='verified'&&wikiNames[ref.value];
  return data&&data.version===ref.edition?[...Object.values(data.names),...data.aliases,...Object.values(data.ids).flat()]:[];
}
const index=new Map();
const defaults=new Map(editable.map(row=>[row.id,{refs:row.refs,code:row.code}]));
function reindex(){
  index.clear();
  for(const row of authorities){
    for(const key of new Set([row.id,row.href,row.code,row.legacy,defaults.get(row.id).code])){
      if(index.has(key))throw Error('规范档案重复 '+key);
      index.set(key,row);
    }
  }
}
reindex();
export function parseRevision(id,changes){
  const row=mappedEntry(id.slice(refPrefix.length));
  if(!row||id!==refPrefix+row.id||!Array.isArray(changes)||changes.length!==1||
     changes[0][0]!==0||changes[0][1]!=='references')throw Error('无效的规范记录');
  return parseMappings(row.kind,JSON.parse(changes[0][2]));
}
export function applyRevisions(rows){
  const warnings=[];
  for(const row of editable)Object.assign(row,defaults.get(row.id),{revision:0});
  for(const {id,changes,revision} of rows){
    if(!id?.startsWith(refPrefix))continue;
    try{
      const refs=parseRevision(id,JSON.parse(changes)),row=mappedEntry(id.slice(refPrefix.length));
      row.refs=[...row.refs.filter(r=>r.system==='GB'||r.system==='GBalpha'),...refs];
      row.revision=revision;
      if(row.legacy)row.code=semanticCode(row);
    }catch(err){warnings.push(id+' '+err.message);}
  }
  reindex();
  return warnings;
}
export const authority=key=>index.get(key);
export const ethnicIdentifier={test:id=>id.startsWith('ethnic-')&&index.has(id)};
export const groupIdentifier={test:id=>id.startsWith('culture-')&&index.has(id)};
export function authorityTerms(row){
  return [row.name,row.id,row.code,row.legacy,row.native,row.country,row.kind,row.kind==='支系'?'民族':'',...(row.aliases||[]),
    ...row.refs.filter(r=>r.status==='verified').flatMap(r=>[r.label+' '+r.value,r.system+':'+r.value,r.original,...alternateNames(r)])].filter(Boolean).join(' ');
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
