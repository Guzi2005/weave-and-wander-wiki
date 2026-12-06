import {bookSubjects} from './book-subjects.js';
import {atlasNodes, atlasRecords} from '../atlas.js';
import {activeTopics,INITIAL_TOPICS, recordsForTopic} from './library-management.js';
import {topicRoute} from './library-store.js';
import {tagHref} from './knowledge-base.js';
import {withResearchPresets} from './research-presets.js';
import {CALENDAR_ENTRIES, calendarEntryHref} from './calendar-data.js';

const assetPage = id => '#/asset/' + encodeURIComponent(id);
const researchPage = id => '#/research/item/' + encodeURIComponent(id);
const dimensions = {ethnic:'民族', region:'地域', category:'服饰类别'};

function recordKind(record) {
  if (record.record_type === 'ensemble' || record.record_type === 'component') return record.record_type;
  if (record._bookFormatIds?.length) return 'book';
  if (record.category === '纹样') return 'pattern';
  return 'record';
}

export function buildRelations(bootstrap, resources = [], knowledge, relations = [], heritage) {
  resources = withResearchPresets(resources);
  const nodes = new Map();
  const records = atlasRecords(bootstrap);
  const edits = bootstrap.state?.records || {};
  const topics = [...new Map([...INITIAL_TOPICS, ...activeTopics(bootstrap.state?.topics || [])].map(t => [t.id,t])).values()];
  const facets = atlasNodes(records, topics, knowledge, resources);

  function add(href,label,kind) {
    if (!nodes.has(href)) nodes.set(href,{href,label,kind,edges:[]});
  }
  function connect(from,to,label,inverse,relation) {
    if (from === to || !nodes.has(from) || !nodes.has(to)) return;
    const metadata = relation ? {relation} : {};
    nodes.get(from).edges.push({href:to,label,...metadata});
    nodes.get(to).edges.push({href:from,label:inverse,...metadata,...(relation ? {reverse:true} : {})});
  }

  for (const record of records) add(assetPage(record.id), record.title, recordKind(record));
  for (const topic of topics) add(topicRoute(topic.id),topic.name,'topic');
  for (const facet of facets) add(facet.href,facet.label,facet.dimension);
  for (const resource of resources) add(researchPage(resource.id),resource.title,resource.kind);
  for (const region of knowledge?.provinces || []) add(tagHref(region.id),region.name,'region');
  for (const ethnic of knowledge?.ethnicities || []) {
    add(tagHref(ethnic.id),ethnic.name,'ethnic');
    for (const distribution of ethnic.distribution || [])
      connect(tagHref(ethnic.id),tagHref(distribution.region),'分布地域','相关民族');
  }
  for (const facet of facets) {
    if (facet.dimension === 'region' || facet.dimension === 'ethnic')
      connect(facet.href,tagHref(facet.value),'背景条目','服饰图鉴');
  }

  for (const record of records) {
    const href = assetPage(record.id);
    for(const subject of bookSubjects(record)){
      if(subject.kind==='民族')connect(href,subject.href,'涉及民族','相关图书');
    }
    if (record.parent_id) connect(href,assetPage(record.parent_id),'所属条目',record.record_type === 'component' ? '套装部件' : '附属资料');
  }
  // A library edit can change the author and URL while retaining the original source record.
  for (const record of bootstrap.data.records) {
    const source = edits[record.id]?.source?.record_id || record.source?.record_id;
    if (source) connect(assetPage(record.id),assetPage(source),'资料来源','被引用于');
  }

  for (const topic of topics) {
    const href = topicRoute(topic.id);
    for (const record of recordsForTopic(bootstrap.data,topics,topic.id,edits))
      connect(href,assetPage(record.id),'专题条目','所属专题');
    for (const [dimension,ids] of [['region',topic.regions],['ethnic',topic.ethnicities]]) {
      for (const id of ids || []) {
        let target = '#/atlas/' + dimension + '/' + encodeURIComponent(id);
        if (!nodes.has(target)) {
          const entry = dimension === 'region' ? knowledge?.provinceMap.get(id) : knowledge?.ethnicMap.get(id);
          if (!entry) continue;
          target = tagHref(id);
          add(target,entry.name,dimension);
        }
        connect(href,target,dimensions[dimension],'相关专题');
      }
    }
  }

  for (const facet of facets)
    for (const id of facet.recordIds) connect(assetPage(id),facet.href,dimensions[facet.dimension],'相关套装');

  for (const resource of resources) {
    const href = researchPage(resource.id);
    connect(href,topicRoute('topic-' + resource.kind),'所属专题','研究资料');
    for (const id of resource.ensembleIds || []) connect(href,assetPage(id),'关联套装','研究资料');
    for (const target of resource.nodeRefs || []) connect(href,target,'关联图鉴条目','研究资料');
  }

  if(heritage){
    const page=(type,id)=>'#/research/techniques/'+type+'/'+encodeURIComponent(id);
    for(const country of heritage.countries) add(page('country',country.id),country.labelZh||country.label,'ichCountry');
    for(const concept of heritage.concepts) add(page('concept',concept.id),concept.labelZh||concept.label,'ichConcept');
    for(const entry of heritage.entries){
      const href=page('element',entry.id);
      add(href,entry.titleZh||entry.title,'ichElement');
      for(const id of entry.countryIds)connect(href,page('country',id),'列入国家','非遗名录项目');
      for(const id of entry.conceptIds)connect(href,page('concept',id),'UNESCO 关联概念','非遗名录项目');
    }
  }
  for (const cal of CALENDAR_ENTRIES) {
    const href = calendarEntryHref(cal.id);
    add(href, cal.title, 'calendar');
    for (const target of cal.nodeRefs || []) {
      if (!nodes.has(target) && target.startsWith('#/region/')) add(target, cal.country || target.slice(9), 'region');
      connect(href, target, '关联地域', '相关节日');
    }
  }
  for (const relation of relations)
    connect(relation.from,relation.to,relation.label,'被关联 · ' + relation.label,relation);

  return nodes;
}
