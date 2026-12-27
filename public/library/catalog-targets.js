import {authorities,catalogTerms,authorityTerms,mappedEntry} from './authority.js';
import {adminCountries,divisionHref} from './adm1.js';
import {geography} from './geography.js';
import {researchEntryHref} from './research-routes.js';
import {chinaDivisions} from './china-prefectures.js';
import world from './world-m49.json' with {type:'json'};

export function catalogTargets(records,resources,knowledge){
  const groups=new Map();
  function add(group,kind,text,href,detail,aliases=[]){
    if(!text||!href)return;
    if(!groups.has(group))groups.set(group,new Map());
    groups.get(group).set(href,{kind,text,href,detail,aliases});
  }
  for(const r of resources){
    const type={institutions:'机构',websites:'站点',exhibitions:'展览',books:'文献'}[r.kind];
    if(!type||!r.id)continue;
    const href=researchEntryHref(r);
    add('来源',r.kind,r.title,href,type,[r.id,r.originalTitle]);
    const subject=mappedEntry(href);
    add(type,r.kind,r.title,href,type,[r.id,r.originalTitle,subject?authorityTerms(subject):'']);
  }
  for(const a of authorities){
    if(!['民族','支系','族群'].includes(a.kind))continue;
    add('民族',a.kind==='族群'?'topic':'ethnic',a.name,a.href,a.kind,authorityTerms(a));
  }
  for(const term of catalogTerms){
    const detail=term.kind+'　'+term.refs[0].label+' '+term.refs[0].value;
    const fields=['主题词',term.kind];
    if(['材料','织物'].includes(term.kind))fields.push('材质');
    if(term.kind==='技艺')fields.push('技法');
    if(['服装','部件','饰物'].includes(term.kind))fields.push('服饰类别');
    for(const group of new Set(fields))add(group,'authority',term.name,term.href,detail,authorityTerms(term));
  }
  const region=(id,text,detail,aliases)=>add('地区','region',text,'#/region/'+id,detail,aliases);
  for(const r of world.countries)region('world-'+r.m49Code,r.name,'国家与地区',[r.isoAlpha2,r.isoAlpha3]);
  for(const [code,country] of Object.entries(adminCountries)){
    for(const r of country.rows)add('地区','division',r.name,divisionHref(code,r),country.name,[r.id]);
  }
  const names=new Map();
  for(const r of [...(knowledge?.provinces||[]),...chinaDivisions]){
    names.set(r.id,r.name);
    region(r.id,r.name,names.get(r.parent)||'中国',[r.id]);
  }
  for(const r of records){
    if(!r.id)continue;
    const geo=geography(r.id);
    if(geo)add('地区','region',r.title,geo.href,'地域');
    else if(r.category==='图书'||r.bookFormat||String(r.collection_id).includes('book'))
      add('来源','book',r.title,'#/asset/'+encodeURIComponent(r.id),'文献',[r.id]);
  }
  return groups;
}
