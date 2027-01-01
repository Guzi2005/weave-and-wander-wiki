import {createAssetItems,itemHeading,detailTag,assetHref} from './asset-preview.js';
import {dollFields,dollNodeLabel,dollLabel} from './doll-tags.js';
import {bookSubjects} from './book-subjects.js';
import {ethnicBranches} from './ethnic-branches.js';
import {tagRules,writeRule} from './tag-rules.js';
import {buildPageCatalog,mergePageRows} from './admin-page-model.js';
import {recordsForTopic} from './library-management.js';
import {deriveLibrary,LIBRARY_KEYS} from './library-store.js';
import {LIBRARY_TAGS} from './tag-vocabulary.js';
import {tagRows} from './entry-tags.js';
import {loadKnowledgeBase} from './knowledge-base.js';
import {cardSets} from './card-catalog.js';
import {stamps,clothing} from './stamps/catalog.js';
import {patternTree} from './pattern-tree.js';
import {stampTitle,displayTitle} from './title-tags.js';
import {resolveIpTags} from './ip-tags.js';
import {hasSourceImages,imageTag} from './image-library.js';
import {garmentTags,isLatgale} from './latgale-tags.js';
const dimensions={country:'国家与地区',region:'地域',city:'城市',ethnic:'民族',culture:'文化',feature:'外观与结构',structure:'组合形式',representation:'资料形式','book-format':'图书形式','book-subject':'图书主题词','object-kind':'物件类别','object-type':'物件类型','record-type':'资料类型',ip:'作品与角色',doll:'人偶'};
export function registry({bootstrap,sections,knowledge,relations,workspace},api){
  const state=tagRules(sections),extra=tagRows(sections);
  const catalog=buildPageCatalog(bootstrap,bootstrap.data.researchResources,relations.relations,sections);
  const pages=mergePageRows(catalog,workspace.items);
  const snapshot=deriveLibrary(bootstrap.data,LIBRARY_TAGS,(key,fallback)=>bootstrap.state?.[Object.keys(LIBRARY_KEYS).find(k=>LIBRARY_KEYS[k]===key)]??fallback);
  resolveIpTags(snapshot.records,snapshot.nodes);
  const tags=new Map(),entries=new Map(),names=new Map(),groups=new Map(snapshot.nodes.map(n=>[n.id,n]));
  function define(id,label,category){
    if(!label||!id)return;
    if(!tags.has(id))tags.set(id,{id,label,category});
    if(!names.has(label))names.set(label,id);
    return id;
  }
  for(const n of [...snapshot.nodes,...LIBRARY_TAGS]){
    if(n.dimension==='group'||n.recordId)continue;
    const category=n.dimension==='doll'?'人偶 · '+(dollFields[n.filter]||'主题'):dimensions[n.dimension]||groups.get(n.parentId)?.label||'其他主题';
    define(n.id,dollNodeLabel(n),category);
    if(n.dimension==='doll'&&!names.has(n.label))names.set(n.label,n.id);
    if(n.dimension==='country')names.set(n.label,n.id);
    if(n.scope){
      const branch=groups.get('ip-'+n.scope.ip)?.label||n.scope.ip;
      tags.get(n.id).scope=[branch,n.scope.region,dollLabel("style",n.scope.style)].filter(Boolean).join(' / ');
    }
  }
  for(const [id,label] of [['world-826/adm1/gb-sct','苏格兰'],['522630','台江县'],['530114','呈贡区'],['522630101','施洞镇'],['world-392-01','北海道']])define(id,label,'地域');
  for(const label of ['植物纹','器物纹','建筑纹','动物纹','几何纹','自然纹','文字纹'])define(label,label,'家纹题材');
  for(const e of ethnicBranches)define(e.id,e.name,'民族支系');
  for(const e of knowledge.ethnicities)define(e.id,e.name,'民族');
  for(const e of knowledge.provinces)define(e.id,e.name,'省级行政区');
  for(const [id,rule] of state.rules)if(rule.label)tags.set(id,{...tags.get(id),id,label:rule.label,category:rule.category});
  function name(label,category='条目主题'){
    return names.get(label)||define('label:'+label,label,category);
  }
  function add(href,title,ids=[]){
    if(!href?.startsWith('#/'))return;
    if(!entries.has(href))entries.set(href,{id:href,href:'/'+href,title:title||href,ids:new Set()});
    const e=entries.get(href);
    for(const id of ids)if(typeof id==='string'&&id&&!id.startsWith('tree-')&&groups.get(id)?.dimension!=='group'){
      if(!tags.has(id)&&!state.rules.has(id))define(id,id,'待规范');
      e.ids.add(id);
    }
  }
  const pathIds=path=>path.map(value=>Array.isArray(value)?value[2]||name(value[0]):name(value));
  function assets(items){
    for(const item of items){
      const label=detailTag(item),ids=pathIds(itemHeading(item).path);
      if(label&&item.kind!=='books')ids.push(name(label,'资料类型'));
      if(item.entry?.tagIds)ids.push(...item.entry.tagIds);
      add(item.href||assetHref(item.id),item.title,ids);
      if(item.children)assets(item.children);
    }
  }
  assets(createAssetItems({...bootstrap.data,records:snapshot.records}));
  for(const r of snapshot.records){
    const ids=[...r._tagIds,...(!r._explicitTags?r.tagIds||[]:[])];
    for(const subject of bookSubjects(r))ids.push(name(subject.name,subject.kind));
    for(const id of r.ethnicities||[])if(tags.has(id))ids.push(id);
    for(const e of ethnicBranches)if((e.collection&&e.collection===r.collection_id)||r.source?.branchHref==='#/ethnic/'+e.id||ids.includes(e.id))ids.push(e.id,e.parent);
    const paired=bootstrap.data.assets?.[r.id]?.model&&(r.museumObject?.limis||r.museumObject?.dimu);
    if(!paired&&hasSourceImages(r))ids.push(imageTag);
    if(r.source?.regionHref?.startsWith('#/region/'))ids.push(r.source.regionHref.slice(9));
    if(isLatgale(r))ids.push(...garmentTags(r).map(t=>name(t.label,'服饰类别')));
    ids.push(...pathIds(displayTitle(r.title,r).path));
    for(const label of r.blackSilk?.tags||[])ids.push(name(label,'家纹题材'));
    if(paired)add(assetHref('images-'+r.id),r.title,[...ids,imageTag]);
    add(assetHref(r.id),r.title,paired?[...ids.filter(id=>id!==imageTag),'representation-1']:ids);
  }
  for(const topic of snapshot.topics){
    if(topic.id==='topic-unassigned')continue;
    const id=name(topic.name,'专题');
    for(const r of recordsForTopic({...bootstrap.data,records:snapshot.records},snapshot.topics,topic.id,snapshot.edits))add(assetHref(r.id),r.title,[id]);
  }
  for(const p of pages)add(p.href,p.title,(p.tags||[]).map(t=>name(t,'页面标签')));
  for(const p of patternTree([]).nodes.values()){
    const ids=(p.regions||[]).map(r=>r.id);
    if(p.kindPL)ids.push('world-616');
    if(p.id?.startsWith('by-ornament-1953'))ids.push('world-112');
    add('#/asset/'+encodeURIComponent(p.id),p.title,ids);
  }
  for(const set of cardSets){
    const places=[...set.locations||[]];
    const common=[imageTag,name('卡片','影像分类')];
    if(set.category?.name)common.push(name(set.category.name,'卡片类别'));
    if(set.continent)common.push(set.continent);
    if(!places.length&&set.place)places.push(name(Array.isArray(set.place)?set.place[0]:set.place,'主题地域'));
    if(set.subject)common.push(name(set.subject,'卡片主题'));
    add(set.href,set.title,[...places,...set.subjectPlaces||[],...common,...(set.topics||[]).map(t=>name(t.label,t.role||'卡片主题'))]);
    for(const p of set.images){
      const people=(p.people||[]).map(label=>name(label,'民族'));
      const group=p.group&&!set.postcardSeries?[name(p.group,'牌面分组')]:[];
      add(p.href,set.postcardSeries?p.title:set.title+' · '+p.title,[...p.depicted||[],...common,...people,...group]);
    }
  }
  for(const s of stamps){
    const g=s.group;
    const places=s.places||(s.depicts?[[s.depicts,s.place]]:[[g.region==='china'?'world-156':g.region,g.country]]);
    const ids=[imageTag,name('民族服饰邮票','影像分类'),...pathIds(stampTitle(s).path)];
    if(!g.single)ids.push(name(g.title,'邮票系列'));
    for(const [id,label] of places)ids.push(define(id,label,'地域'));
    if(s.ethnic)ids.push(define(s.ethnic,s.ethnicName||s.title,'民族'));
    add(s.href,s.title,[...ids,...clothing.filter(c=>c.examples.includes(s)).map(c=>name(c.title,'服饰类别'))]);
  }
  for(const [id,row] of extra)add('#/asset/'+encodeURIComponent(id),id,row.ids);
  const all=[...entries.values()].map(({ids,...e})=>({...e,tagIds:state.assigned(e.id,[...ids])}));
  const active=[...tags.values()].filter(t=>state.resolve(t.id)===t.id);
  return {tags:active,entries:all,save:action=>writeRule(state,action,active,all,api)};
}
export async function loadTagRegistry(api){
  const production=document.querySelector('meta[name="ww-public"]')?.content==='true';
  const [bootstrap,sections,knowledge,relations,workspace]=await Promise.all([
    api('/api/library/bootstrap'),api('/api/section-edits'),loadKnowledgeBase(),api('/api/relations'),
    production?{items:[]}:api('/api/admin/page-workspace')
  ]);
  return registry({bootstrap,sections,knowledge,relations,workspace},api);
}
