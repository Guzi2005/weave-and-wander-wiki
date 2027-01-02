import {painting} from './ocha.js';
import {referencePhotos,referenceHref} from './reference-photos.js';
import {limisImages} from './limis-images.js';
import {cover2015,coverHref,postalIssues,coverForNumber} from './lt-postal.js';
import {props,propsHref,propFilter,modelsForImage} from './prop-catalog.js';
import {tagRows} from './entry-tags.js';
import {applyMediaOrder} from './record-media.js';
import {museumBooks,repositoryId} from './museum-credits.js';
import {applyBookCovers} from './book-cover-edits.js';
import {applyDollPictures} from './doll-pictures.js';
import {normalizeBookTitle} from './book-titles.js';
import {nationalHref,nationalTitle,nations,nationalRegion,japanDirectories,japanDirectory,japanLists} from './ich/national.js';
import {registerStyles} from './style-catalog.js';
import {expansionPair,branches,distribution as byRegion,bridge} from './relation-expansion.js';
import {culturalGroups} from './cultural-groups.js';
import {topic as stampTopic,series,stamps,clothing} from './stamps/catalog.js';
import {isSampler,samplerTopic,isDoll} from './image-navigation.js';
import {dollGroups,dollHref,dollKind,dollTopic} from './doll-directory.js';
import {dressPaths} from './dress-paths.js';
import {catalogFacets,filterHref} from './doll-filters.js';
import {adminCountries,divisionHref} from './adm1.js';
import {sourceStyles} from './source-styles.js';
import {stampLinksFor} from './stamps/heritage.js';
import {ethnicBranches,branchWearables} from './ethnic-branches.js';
import {sichuanDivision} from './sichuan-divisions.js';
import {projectCover} from './ich/project-covers.js';
import {guizhouDivision,guizhouTown} from './guizhou-divisions.js';
import {recordHref,geography,geographicId} from './geography.js';
import {peopleById} from './world-peoples.js';
import {bookSubjects, isBookRecord} from './book-subjects.js';
import {atlasNodes, atlasRecords} from '../atlas.js';
import {activeTopics,INITIAL_TOPICS, recordsForTopic, retiredTopicRoutes} from './library-management.js';
import {topicRoute} from './library-store.js';
import {tagHref} from './knowledge-base.js';
import {withResearchPresets} from './research-presets.js';
import {CALENDAR_ENTRIES, calendarEntryHref} from './calendar-data.js';
import {festivalCatalogs} from './ich/festival-catalogs.js';
import {ethnoTagHref} from './ethno-regions.js';

const assetPage=recordHref;
const researchPage = id => '#/research/item/' + encodeURIComponent(id);
const dimensions = {ethnic:'民族', region:'地域', category:'服饰类别'};
const resourceKindLabels = {books:'图书与文献', institutions:'人文机构', exhibitions:'展览', websites:'站点'};
const resourceKindLabel = kind => resourceKindLabels[kind] || '研究资料';

function recordKind(record) {
  if(geography(record.id))return 'region';
  if (record.record_type === 'ensemble' || record.record_type === 'component') return record.record_type;
  if (isBookRecord(record)) return 'book';
  if (record.category === '纹样') return 'pattern';
  return 'record';
}

// Resolve editable fields and covers once for both the semantic graph and the gallery.
export function relationRecords(bootstrap,sections){
  const records=atlasRecords(bootstrap,tagRows(sections)).map(normalizeBookTitle);
  for(const record of records){
    record.media=[...(record.media||[])];
    applyMediaOrder(record,bootstrap.data.assets?.[record.id]);
  }
  applyBookCovers(records,sections);
  applyDollPictures(records,sections);
  return records;
}

export function buildRelations(bootstrap, resources = [], knowledge, relations = [], heritage, china, ethnoRegions,decorate,records=atlasRecords(bootstrap)) {
  resources = withResearchPresets(resources);
  const nodes = new Map();
  const edits = bootstrap.state?.records || {};
  const topics = [...new Map([...INITIAL_TOPICS, ...activeTopics(bootstrap.state?.topics || [])].map(t => [t.id,t])).values()];
  const facets = atlasNodes(records, topics, knowledge, resources);

  function add(href,label,kind) {
    if (!nodes.has(href)) nodes.set(href,{href,label,kind,edges:[]});
  }
  // Reference -> source is automatic. Only the reverse listing needs a click.
  const aggregation={mode:'one-way',direction:'down',opposite:'manual'};
  const reference=(from,to,label,inverse,directed=false)=>
    connect(from,to,label,inverse,undefined,directed,aggregation);
  function connect(from,to,label,inverse,relation,directed=false,policy=relation?.expansion) {
    if (from === to || !nodes.has(from) || !nodes.has(to)) return;
    const metadata = relation ? {relation} : {};
    const [forward,back]=policy?expansionPair(policy):[];
    if(policy===aggregation)back.collection=true;
    nodes.get(from).edges.push({href:to,label,...metadata,...forward});
    nodes.get(to).edges.push({href:from,label:inverse,...metadata,...back,...(relation||directed ? {reverse:true} : {})});
  }

  const hierarchy=(parent,child,down,up,policy=bridge)=>
    connect(parent,child,down,up,undefined,false,policy);

  for (const record of records) add(assetPage(record.id), record.title, recordKind(record));
  for(const photo of referencePhotos({...bootstrap.data,records})){
    const href=referenceHref(photo.id);
    add(href,photo.title+' 参考影像','image');
    for(const id of [photo.id,...Object.keys(photo.parts)])reference(assetPage(id),href,'参考实物','被引用于');
  }
  // The legacy book topic shares its URL with the real books directory below.
  const graphTopics=topics.filter(t=>t.id!=='topic-costume-books');
  for (const topic of graphTopics) add(topicRoute(topic.id),topic.name,'topic');
  // 词表里预留的空分类没有任何记录，也没有任何研究资料引用，
  // 加进图里只会变成永远连不上边的孤岛；但被研究资料引用的分面必须保留，
  // 否则资料指向的地域分面会连不上，资料自己也少一条边。
  const referencedFacets = new Set(resources.flatMap(resource => resource.nodeRefs || []));
  for (const facet of facets) if (facet.recordIds.length || referencedFacets.has(facet.href)) add(facet.href,facet.label,facet.dimension);
  for (const resource of resources) add(researchPage(resource.id),resource.title,resource.kind);
  for (const region of knowledge?.provinces || []) add(tagHref(region.id),region.name,'region');
  for (const ethnic of knowledge?.ethnicities || []) {
    add(tagHref(ethnic.id),ethnic.name,'ethnic');
    for (const distribution of ethnic.distribution || [])
      hierarchy(tagHref(ethnic.id),tagHref(distribution.region),'分布地域','相关民族',byRegion);
  }
  for(const {id,name,parent,collection} of ethnicBranches){
    if(!nodes.has(tagHref(parent)))continue;
    add(tagHref(id),name,'ethnic');
    hierarchy(tagHref(parent),tagHref(id),'地方支系','所属民族',branches);
    if(!collection)continue;
    for(const r of records)if(r.collection_id===collection)connect(tagHref(id),assetPage(r.id),'相关影像','相关支系');
    for(const card of branchWearables(bootstrap.data,collection)){
      add(card.href,card.title,card.kind==='looks'?'ensemble':'component');
      // 上级民族经“所属民族”可达，支系穿戴只生成直接归属边。
      connect(tagHref(id),card.href,card.kind==='looks'?'相关套装':'相关节点样式','相关民族');
    }
  }
  for (const facet of facets) {
    if (facet.dimension === 'region' || facet.dimension === 'ethnic')
      connect(facet.href,tagHref(facet.value),'背景条目','服饰图鉴');
  }
  // 民族志区域标签：把 19 个地域标签与所辖行政单元连起来。
  // 香港、澳门等没有民族分布也没有收录条目的省级地域，靠这层关系才不至于成为孤岛。
  // 地市与县级单元不在 34 个省级词表里，按需补进图，标签才能连到具体地方。
  const unitNames = new Map((ethnoRegions?.units || []).map(unit => [String(unit.adcode), unit.name]));
  for (const tag of ethnoRegions?.tags || []) {
    const href = ethnoTagHref(tag.id);
    add(href, tag.name, 'ethnoRegion');
    nodes.get(href).regionLevel=tag.level;
    for (const adcode of tag.members || []) {
      const code = String(adcode);
      const target = tagHref(code);
      if (!nodes.has(target)) {
        const name = unitNames.get(code);
        if (!name) continue;
        add(target, name, 'division');
      }
      connect(href, target, '所辖行政单元', '所属地域标签');
    }
  }

  const motifFamilies=new Map(records.filter(r=>r.blackSilk&&r.collection_id==='jp_sakura')
    .map(r=>[r.collection_id,r]));
  for (const record of records) {
    const href = assetPage(record.id);
    const family=!record.blackSilk&&motifFamilies.get(record.collection_id);
    for(const id of record.ethnicities||[]){
      const people=peopleById.get(id);
      if(!people)continue;
      if(!nodes.has(tagHref(id))){
        add(tagHref(id),people.name,'ethnic');
        add(tagHref(people.region),people.country,'region');
        hierarchy(tagHref(id),tagHref(people.region),'关联地区','相关民族',byRegion);
      }
      reference(href,tagHref(id),'民族','相关馆藏');
    }
    for(const subject of bookSubjects(record)){
      if(subject.kind==='民族')reference(href,subject.href,'涉及民族','相关图书');
    }
    if (record.parent_id) connect(href,assetPage(record.parent_id),'所属条目',record.record_type === 'component' ? '套装部件' : '附属资料');
    // 详情页渲染过的关联：地区条目的下辖条目、插图、关联条目与来源地域。
    // 没有这些边，object 类型的资料条目在图里会完全没有连接。
    for (const id of record.local_entry_ids || []) connect(href,assetPage(id),'本地区收录条目','所属地区');
    for (const id of record.illustration_ids || []) connect(href,assetPage(id),'插图','所属条目');
    for(const id of record.related_ids||[]){
      // The Mosuo waistband's cross-reference points to another piece of
      // the same ensemble. It does not describe a separate pairing.
      if(record.parent_id==='WW-MOS-001'&&id.startsWith('WW-MOS-001-'))continue;
      if(id===record.parent_id)continue;
      connect(href,assetPage(id),'关联条目','关联条目');
    }
    for(const {id,title,part} of record.patternReferences||[]){
      add(assetPage(id),title,'pattern');
      connect(href,assetPage(id),part,'参考实物');
    }
    for(const style of sourceStyles(bootstrap.data.nodes,record.id)){
      add(style.href,style.title,'component');
      connect(href,style.href,style.objectType,record.collection_id==='costume_books'?'参考图书':'参考影像');
      if(style.href==='#/asset/node-tsubaki-bag'){
        const japan='#/region/world-392';
        if(!nodes.has(japan))add(japan,'日本','region');
        connect(style.href,japan,'所属地区','节点样式');
      }
    }
    const {site_id:provider,website_id:portal,institution_id:brand}=record.source||{};
    if(bootstrap.data.assets?.[record.id]?.model&&(record.museumObject?.limis||record.museumObject?.dimu)){
      const photo=assetPage('images-'+record.id);
      add(photo,record.title+' 馆藏影像','image');
      reference(href,photo,'参考实物','三维复刻');
      for(const id of new Set([provider,portal,brand].filter(Boolean)))reference(photo,researchPage(id),id===portal?'来源站点':'收藏机构','馆藏影像');
      if(record.source.regionHref)reference(photo,record.source.regionHref,'来源地区','馆藏影像');
    }
    if(record.photoId)reference(href,assetPage(record.photoId),'参考实物','三维复刻');
    if(brand&&resources.some(r=>r.id===brand&&r.institutionType==='文创品牌')){
      reference(href,researchPage(brand),'品牌','品牌作品',true);
    }
    const owner=repositoryId(record);
    if(owner&&owner!==provider)reference(href,researchPage(owner),'收藏机构','馆藏展品',true);
    for(const [id,roles] of museumBooks(record)){
      if(id!==provider)reference(href,researchPage(id),[...roles].join('、'),'相关文献',true);
    }
    if(record.collection_id==='latgale'&&record.museumObject?.nmkk)connect(href,researchPage('nmkk'),'馆藏目录','馆藏展品',undefined,true);
    if(portal)connect(href,researchPage(portal),'来源站点','来源站点',undefined,true);
    if(provider&&provider!==portal&&(!family||provider!==family.source?.site_id)){
      const label=owner===provider?'收藏机构':(record.collection_id==='latgale'||record.collection_id==='fu-clothing')?'收藏机构':isDoll(record)?(resources.find(site=>site.id===provider)?.kind==='institutions'?'馆藏机构':'图像来源'):'来源机构';
      if(record.collection_id==='fu-clothing'&&record.museumObject.venue)reference(href,researchPage(provider),'拍摄场馆','场馆影像',true);
      else reference(href,researchPage(provider),label,label==='收藏机构'?'馆藏展品':label,true);
    }
    if (record.region_parent_id) connect(href,assetPage(record.region_parent_id),'所属地区','下辖条目');
    for (const place of record.source?.places || (record.source?.regionHref ? [{href:record.source.regionHref,label:record.source.regionLabel}] : [])) {
      if (!place?.href||family&&place.href===family.source?.regionHref) continue;
      const sourceId=place.href.startsWith('#/asset/')&&place.href.slice(8);
      const location=sourceId&&geography(sourceId)?.href||place.href;
      if(!nodes.has(location))add(location,place.label||location.split('/').pop(),'region');
      if(!nodes.get(href).edges.some(e=>e.href===location&&e.label==='所属地区'))
        reference(href,location,'来源地域','相关资料');
    }
    if(family){
      connect(href,assetPage(family.id),'题材','题材');
      nodes.get(href).motifOf=assetPage(family.id);
    }
    // 纹样按题材标签聚合，标签是字符串而非标签树节点，需要单独建节点。
    for (const tag of record.category === '纹样' ? record._tagIds || [] : []) {
      if (!tag || tag.startsWith('entry:') || tag === 'tree-entries') continue;
      const target = '#/atlas/category/' + encodeURIComponent(tag);
      if (!nodes.has(target)) add(target, tag, 'category');
      if(family?._tagIds?.includes(tag))continue;
      if(record.blackSilk)connect(href,target,'所属类别','下级纹样');
      else connect(href,target,'题材','题材');
    }
  }
  // A library edit can change the author and URL while retaining the original source record.
  for (const record of bootstrap.data.records) {
    const source = edits[record.id]?.source?.record_id || record.source?.record_id;
    if (source) reference(assetPage(record.id),assetPage(source),'资料来源','被引用于');
  }

  for (const topic of graphTopics) {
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
    // 机构、展览、站点等专题已退休，topicRoute 生成的是不存在的旧地址；
    // 改用退休后实际落地的目录页，并把它补进图里。
    const retired = retiredTopicRoutes.get('topic-' + resource.kind);
    const directoryHref = retired || topicRoute('topic-' + resource.kind);
    // The institution directory is a navigation index, not a provenance link.
    if(resource.kind!=='institutions'){
      if (!nodes.has(directoryHref)) add(directoryHref, resourceKindLabel(resource.kind), 'directory');
      connect(href,directoryHref,'所属栏目',resourceKindLabel(resource.kind));
    }
    for(const ref of resource.institutionLinks||[]){
      const period=ref.period?'（'+ref.period+'）':'';
      connect(href,researchPage(ref.id),ref.label+period,ref.inverse+period);
    }
    if(resource.parentInstitutionId){
      connect(href,researchPage(resource.parentInstitutionId),'上级机构','下属机构');
    }
    // relatedResources 常在两端同时著录。connect 已生成反向链接，每对资料只连一次。
    for (const id of resource.relatedResources || []) {
      const target = researchPage(id);
      if (!nodes.get(href).edges.some(edge => edge.href === target)) {
        connect(href,target,resourceKindLabel(nodes.get(target)?.kind),resourceKindLabel(resource.kind));
      }
    }
    if(['lnvm','textilebase'].includes(resource.id))for(const source of resource.sources||[]){
      if(source.bookId)reference(href,assetPage(source.bookId),'引用文献','引用条目');
    }
    if(resource.kind==='exhibitions')for(const source of resource.sources||[]){
      if(source.bookId)reference(href,assetPage(source.bookId),'展览引书','引用展览');
    }
    for(const {recordId} of resource.exhibits||[])reference(href,assetPage(recordId),'展出藏品','参展记录');
    for (const id of resource.ensembleIds || []) reference(href,assetPage(id),'关联套装','研究资料');
    // 资料引用的地域若还没进图，按 placeParts 里的名称补节点，
    // 否则 connect 会静默丢边，资料只剩「所属栏目」一条边。
    const partNames = new Map((resource.placeParts || []).map(part => [part.id, part.name]));
    for(const link of resource.relatedLinks||[]){
      if(link.href?.startsWith('#/asset/')&&nodes.has(link.href))reference(href,link.href,'关联图鉴条目','研究资料');
    }
    for (const target of resource.nodeRefs || []) {
      if (!nodes.has(target) && target.startsWith('#/region/')) {
        const name = partNames.get(target.slice('#/region/'.length));
        if (name) add(target, name, 'region');
      }
      reference(href,target,'关联图鉴条目','研究资料');
    }
  }

  // Direct links can build the graph before the geographic records have loaded.
  add('#/region/world-440','立陶宛','region');
  for(const row of limisImages){
    const county=geography(geographicId(row.place?.href))?.county;
    if(county&&(row.slide||row.tool))add(row.place.href,county.name,'region');
  }
  add(propsHref,'模型资产','directory');
  for(const p of props){
    add(p.href,p.displayTitle,'record');
    nodes.get(p.href).cover=p.cover;
    reference(p.href,propsHref,'所属栏目','模型资产');
    if(p.exhibition)reference(p.href,researchPage(p.exhibition),'原型参展','展品复刻');
    if(p.museum)reference(p.href,researchPage(p.museum),'馆藏机构','模型资产');
    if(p.site)reference(p.href,researchPage(p.site),'来源站点','模型资产');
    for(const href of [p.countryHref,p.areaHref])if(href)reference(p.href,href,p.placeRole||'制作地','模型资产');
    for(const tag of p.tags){
      add(propFilter(tag),tag,'topic');
      reference(p.href,propFilter(tag),'标签','模型资产');
    }
  }

  // Views of a museum object share its accession and a single graph node.
  for(const record of records){
    if(!isSampler(record)&&!isDoll(record))continue;
    const kind=dollKind(record);
    const topic=kind?dollTopic(kind):samplerTopic(record);
    add(topic.href,topic.name,'topic');
    const href=assetPage(record.id);
    if(record.media?.[0])nodes.get(href).cover=record.media[0].thumb||record.media[0].path;
    reference(href,topic.href,'所属专题',record.museumObject.type);
    if(kind&&!kind.paper){
      const shelf=dollHref(kind);
      if(!nodes.has(shelf)){
        add(shelf,kind.name,'topic');
        reference(shelf,topic.href,'所属专题',topic.name+'分类');
      }
      reference(href,shelf,'所属分类',record.museumObject.type);
      for(const path of dressPaths(record)){
        for(const [i,p] of path.entries()){
          if(!nodes.has(p.href))add(p.href,p.label,'region');
          if(!nodes.get(href).edges.some(e=>e.href===p.href))reference(href,p.href,'服饰地域','相关人偶');
          if(i&&(p.href.includes('-place-')||p.href.includes('-teryt-'))&&!nodes.get(p.href).edges.some(e=>e.href===path[i-1].href))
            reference(p.href,path[i-1].href,'关联地域','相关地名');
        }
      }
      const facets=catalogFacets(record);
      for(const key of ['catalog','ip']){
        if(!facets[key])continue;
        const [id,name]=facets[key],url=filterHref({[key]:id});
        if(!nodes.has(url)){
          add(url,name,'topic');
          reference(url,topic.href,'所属专题',topic.name);
        }
        reference(href,url,key==='ip'?'所属 IP':'所属目录',record.museumObject.type);
      }
    }
  }
  for(const group of dollGroups){
    const sheets=group.paper?records.filter(r=>r.museumObject?.paperIp===group.id).map(r=>r.id):[];
    const members=[...(group.sheets?.map(s=>s.recordId)??group.books),...sheets].filter(id=>nodes.has(assetPage(id)));
    if(!members.length)continue;
    const topic=dollTopic(group);
    add(topic.href,topic.name,'topic');
    const ip=dollHref(group);
    add(ip,group.name,'topic');
    reference(ip,topic.href,'所属专题',topic.name+' IP');
    for(const id of members)reference(assetPage(id),ip,'所属 IP',group.sheets?'馆藏图像':group.books.includes(id)?'相关图书':'纸偶图版');
  }

  // 邮票的编目关系独立于非遗名录，发行地和描绘地区分别连边。
  for(const row of limisImages){
    add(row.href,row.title,row.topic?'image':row.postcard?'postcard':'photo');
    for(const {model,role} of modelsForImage(row.href)){
      reference(model.href,row.href,role,model.imageEntry===row.href?'三维复刻':'部件参考模型');
    }
    if(row.show)reference(row.href,researchPage(row.show),'参展记录','展出图版');
    if(row.slide)reference(row.href,researchPage('limis-spinning'),'参展记录','展出工具');
    if(row.record.id===542492690)reference(row.href,researchPage('limis-weddings'),'参展记录','展出照片');
    if(row.institution)reference(row.href,researchPage(row.institution),'收藏机构',(row.slide||row.tool?row.type:row.topic?.label)||(row.postcard?'馆藏明信片':'馆藏照片'));
    if(row.place)reference(row.href,row.place.href,row.place.role,'相关影像');
    nodes.get(row.href).cover=row.cover;
    reference(row.href,researchPage('limis'),'来源站点',(row.slide||row.tool?row.type:row.topic?.label)||(row.postcard?'馆藏明信片':'馆藏照片'));
  }
  add(painting.href,painting.title,'image');
  nodes.get(painting.href).cover=painting.cover;
  for(const [key,role] of [['university','收藏机构'],['library','校图书馆'],['archive','数字档案']])
    reference(painting.href,researchPage('ocha-'+key),role,'日本画');
  add(painting.index,'矢絣','motif');
  reference(painting.href,painting.index,'服饰纹样','画作例证');
  reference(painting.index,'#/asset/WW-PAT-JP','所属索引','纹样');
  add(coverHref,cover2015.title,'first-day-cover');
  nodes.get(coverHref).cover=cover2015.scansByFace[0].original;
  reference(coverHref,researchPage('vdkm'),'收藏机构','馆藏首日封');
  reference(coverHref,researchPage('limis'),'来源站点','馆藏首日封');
  for(const issue of postalIssues){
    add(issue.href,issue.title,'first-day-cover');
    nodes.get(issue.href).cover=issue.scansByFace[0].original;
    reference(issue.href,tagHref('world-440'),'发行地','首日封');
    if(issue.numbers.includes('LT016.2014'))reference(issue.href,'#/research/techniques/element/00087','世界非遗名录','相关首日封');
    for(const district of issue.districts)reference(issue.href,district.href,'民族志区域','相关首日封');
  }
  add(stampTopic,'民族服饰邮票','topic');
  for(const group of series){
    if(!group.onCover)add(group.href,group.title,'stampSeries');
    reference(group.href,stampTopic,'所属专题',group.setKey?'套票':'邮票系列');
    const place=tagHref(group.region);
    add(place,group.country,'region');
    reference(group.href,place,'发行地',group.setKey?'发行套票':'发行系列');
  }
  for(const stamp of stamps){
    add(stamp.href,stamp.title,'stamp');
    nodes.get(stamp.href).cover=stamp.cover;
    const g=stamp.group;
    if(g.single){
      reference(stamp.href,stampTopic,'所属专题','邮票');
      const issuer=g.issuerHref||tagHref(g.region);
      add(issuer,g.country,g.issuerHref?'directory':'region');
      reference(stamp.href,issuer,'发行地','发行邮票');
    }else{
      nodes.get(g.href).cover??=stamp.cover;
      connect(stamp.href,g.href,g.setKey?'所属套票':'所属系列',g.setKey?'同套邮票':'系列邮票');
    }
    const issue=coverForNumber.get(stamp.number);
    if(issue)reference(issue.href,stamp.href,'贴用邮票','关联首日封');
    if(stamp.district){
      reference(stamp.href,assetPage(stamp.district.record),'民族志区域','相关邮票');
      reference(coverHref,stamp.href,'贴用邮票','关联首日封');
    }
    if(stamp.museum)reference(stamp.href,researchPage(stamp.museum.id),'收藏机构','馆藏邮票');
    if(stamp.portal)reference(stamp.href,researchPage(stamp.portal),'来源站点','馆藏邮票');
    if(stamp.ethnic){
      const people=tagHref(stamp.ethnic);
      add(people,stamp.ethnicName||stamp.title,'ethnic');
      reference(stamp.href,people,'描绘民族','相关邮票');
    }
    for(const [region,name] of stamp.places||[]){
      const place=tagHref(region);
      add(place,name,'region');
      reference(stamp.href,place,'描绘地区','相关邮票');
    }
    if(stamp.depicts){
      const place=tagHref(stamp.depicts);
      add(place,stamp.place,'region');
      reference(stamp.href,place,'描绘地区','相关邮票');
    }
    for(const code of stamp.area||[]){
      const country=code.startsWith('by')?'112':'643';
      const row=adminCountries[country].rows.find(r=>r.id.toLowerCase()===code);
      const href=divisionHref(country,row);
      if(!nodes.has(href)){
        add(href,row.name,'region');
        hierarchy(tagHref('world-'+country),href,'下辖地区','所属国家');
      }
      reference(stamp.href,href,'现代地域索引','相关邮票');
    }
  }
  const garments=new Map(clothing.map(d=>[d.id,d]));
  for(const dress of clothing)add(dress.href,dress.title,'category');
  const sarafan=garments.get('sarafan').href;
  add('#/asset/node-sarafan','萨拉凡','component');
  connect(sarafan,assetPage('WW-LOC-03954'),'参考影像','服饰类别');
  connect(sarafan,assetPage('WW-BIB-TKZ-2018'),'裁制图册','服饰类别');
  reference('#/asset/node-sarafan',assetPage('WW-BIB-TKZ-2018'),'裁制图册','相关版型');
  connect(sarafan,assetPage('WW-BIB-HORC'),'参考图书','服饰类别');
  connect(sarafan,'#/asset/node-sarafan','复原版型','服饰类别');
  connect(sarafan,tagHref('world-643'),'关联地区','服饰类别');
  for(const source of ['rem-spb','rem-collections','state-russian-museum','virtual-russian-museum','kizhi-museum','kizhi-library']){
    reference(sarafan,researchPage(source),'馆藏资料','服饰类别');
    reference('#/asset/node-sarafan',researchPage(source),'参考资料','相关版型');
  }
  reference(garments.get('povoynik').href,assetPage('WW-GRM-V-2990'),'馆藏图像','服饰类别');
  for(const id of ['sarafan','rubakha'])reference(garments.get(id).href,assetPage('WW-GRM-V-2823-TK-557'),'展陈图像','服饰类别');
  for(const id of ['sarafan','povoynik','rubakha']){
    const node='#/asset/node-'+id,dress=garments.get(id);
    add(node,dress.title,'component');
    connect(node,tagHref('world-643'),'关联地区','节点样式');
    if(id==='sarafan')continue;
    connect(dress.href,node,'复原样式','服饰类别');
    connect(dress.href,tagHref('world-643'),'关联地区','服饰类别');
    connect(sarafan,dress.href,'相关服饰','相关服饰');
    connect('#/asset/node-sarafan',node,id==='rubakha'?'内衫':'搭配头饰','整套搭配');
    for(const site of ['virtual-russian-museum','state-russian-museum',...(id==='rubakha'?['kizhi-library','kizhi-museum']:['rem-collections','rem-spb'])]){
      reference(node,researchPage(site),'参考资料','相关样式');
      reference(dress.href,researchPage(site),'馆藏资料','服饰类别');
    }
    if(id==='rubakha')for(const href of [node,dress.href])reference(href,assetPage('WW-BIB-TKZ-2018'),'裁制图册','相关版型');
  }
  for(const dress of clothing){
    if(dress.parent)connect(dress.href,garments.get(dress.parent).href,'上级服饰','下级服饰');
    else if(dress.examples.length&&dress.examples.every(s=>s.group.href&&s.group===dress.examples[0].group))connect(dress.href,dress.examples[0].group.href,dress.examples[0].group.setKey?'相关套票':'相关系列','服饰类别');
    for(const stamp of dress.examples)reference(stamp.href,dress.href,'服饰类别','相关邮票');
  }
  if(heritage){
    const page=(type,id)=>'#/research/techniques/'+type+'/'+encodeURIComponent(id);
    for(const country of heritage.countries) add(page('country',country.id),country.labelZh||country.label,'ichCountry');
    const sdgs=new Set(heritage.concepts.filter(c=>c.type==='sdg').map(c=>c.id));
    for(const concept of heritage.concepts) add(page('concept',concept.id),concept.labelZh||concept.label,'ichConcept');
    for(const entry of heritage.entries){
      const href=page('element',entry.id);
      add(href,entry.titleZh||entry.title,'ichElement');
      nodes.get(href).cover=projectCover(href);
      const match=stampLinksFor(entry.id);
      if(match)for(const row of match.rows){
        const type=match.groups.includes(row)?'邮票系列':match.plates.includes(row)?'邮票':'服饰';
        connect(href,row.href,(match.project.context?'对照':'相关')+type,match.project.context?'对照非遗项目':'相关非遗项目');
      }
      for(const id of entry.countryIds)reference(href,page('country',id),'列入国家','非遗名录项目');
      for(const id of entry.conceptIds)(sdgs.has(id)?connect:reference)(href,page('concept',id),'UNESCO 关联概念','非遗名录项目');
    }
  }
  for(const [key,rows] of heritage?.national||[]){
    const country=nations[key],directory=nationalHref(key);
    add(directory,country.title,'nationalIch');
    if(key==='japan')for(const {group,href} of japanDirectories(rows)){
      add(href,japanLists[group][0],'nationalIch');
      reference(href,directory,'所属目录','子目录');
    }
    if(country.site)reference(directory,country.site,'来源站点','名录');
    for(const r of rows)add(nationalHref(key,r.id),nationalTitle(key,r),'nationalIch');
    for(const r of rows){
      const href=nationalHref(key,r.id);
      if(country.site)reference(href,country.site,'来源站点','收录项目');
      reference(href,r.parent?nationalHref(key,r.parent):key==='japan'?japanDirectory(r.group):directory,r.parent?'所属项目':'名录',r.parent?'地方分项':'项目');
      reference(href,'#/region/'+country.region,'国家或地区','国家名录记录');
      for(const region of r.regions||[]){
        for(const place of [region,...region.sites.filter(p=>p.code)]){
          const url=nationalRegion(key,place.code);
          add(url,place.name||place.label,'region');
          reference(href,url,'相关地域','国家名录记录');
        }
      }
      if(r.related)reference(href,nationalHref(key,r.related),'记录保存对象','重要无形民俗文化财');
      if(r.world)reference(href,'#/research/techniques/element/'+r.world,'世界非遗','国家名录记录');
    }
  }
  if(china){
    // 国家级名录子项：关联传承群体和申报地域，按官方类别、公布年份与服饰相关领域建分组节点。
    const page=id=>'#/research/techniques/china/'+encodeURIComponent(id);
    const groupHref=(key,value)=>'#/research/techniques/catalog/china?'+new URLSearchParams({[key]:value});
    const groups=new Map();
    function groupNode(key,value,label,kind){
      if(!value)return null;
      const href=groupHref(key,String(value));
      if(!groups.has(href))groups.set(href,{href,label:label+' · '+value,kind});
      return href;
    }
    for(const entry of china.entries||[]){
      const href=page(entry.id);
      add(href,entry.title,'chinaIch');
      nodes.get(href).cover=projectCover(href);
      for(const group of culturalGroups)if(group.project===entry.id)reference(href,group.href,'族群','国家级非遗项目');
      for(const id of [...(entry.regionIds||entry.provinceIds||[]),...(entry.ethnicIds||[])]){
        const target=tagHref(id);
        const ethnic=id.startsWith('ethnic-');
        if(china.tagNames?.[id])add(target,china.tagNames[id],ethnic?'ethnic':'region');
        reference(href,target,ethnic?'相关民族':'申报地区','国家级非遗项目');
      }
      for(const [key,value,label,kind] of [['category',entry.category,'官方类别','chinaCategory'],['group',entry.group,'服饰相关领域','chinaGroup'],['year',entry.year,'公布年份','chinaYear']]){
        const target=groupNode(key,value,label,kind);
        if(target){add(target,groups.get(target).label,kind);reference(href,target,label,'国家级非遗项目');}
      }
      // 同一项目编号下的不同申报地区子项互相关联，避免扩展项目成为孤岛。
      if(entry.projectCode){
        const target=groupHref('q',entry.projectCode);
        if(!groups.has(target))groups.set(target,{href:target,label:'项目编号 · '+entry.projectCode,kind:'chinaProject'});
        add(target,groups.get(target).label,'chinaProject');
        reference(href,target,'项目编号','国家级非遗项目');
      }
    }
  }
  for (const cal of CALENDAR_ENTRIES) {
    const href = calendarEntryHref(cal.id);
    add(href, cal.title, 'calendar');
    for (const target of cal.nodeRefs || []) {
      const place=cal.places?.find(p=>p.href===target);
      if(!nodes.has(target)&&target.startsWith('#/region/')){
        // A venue label may name a village or a street inside the linked division.
        const [,country,code]=target.match(/^#\/region\/world-(\d{3})\/adm1\/([^/]+)$/)||[];
        const division=adminCountries[country]?.rows.find(r=>r.id.toLowerCase()===code);
        add(target,division?.name||place?.label||cal.country||target.slice(9),'region');
        if(division)hierarchy(tagHref('world-'+country),target,'下辖地区','所属国家');
      }
      reference(href,target,target.startsWith('#/region/')?place?.role||'关联地域':'世界非遗','相关节日');
    }
  }
  for(const catalog of festivalCatalogs){
    add(catalog.href,catalog.title,'nationalIch');
    reference(catalog.href,'#/region/'+catalog.region,'国家或地区','国家名录选录');
    for(const {entry} of catalog.rows)reference(calendarEntryHref(entry.id),catalog.href,'国家名录','相关节日');
  }
  // ── 结构补边：让每个节点都能沿关系走到主图 ─────────────────────────────
  // 行政区划（地市与县级单元）挂回所属省级地域。民族志区域标签只连到行政单元，
  // 单元自己若不连省份，就会连同标签一起脱网成簇。
  const provinceIds = new Set((knowledge?.provinces || []).map(region => region.id));
  // Preserve the country endpoint for records with only an administrative URL.
  for(const node of nodes.values()){
    const match=/^#\/region\/(world-\d{3})\//.exec(node.href);
    if(!match)continue;
    const country=tagHref(match[1]);
    if(nodes.has(country)&&!node.edges.some(e=>e.href===country||e.label==='所属地区'))
      hierarchy(country,node.href,'下辖地区','所属国家');
  }
  // Map iteration also visits newly inserted prefectures and counties.
  const lookup=id=>sichuanDivision(id)||guizhouDivision(id)||guizhouTown(id);
  for (const node of nodes.values()) {
    const division = /^#\/region\/(\d{6}|\d{9})$/.exec(node.href);
    if (!division || provinceIds.has(division[1])) continue;
    const code=division[1],province=code.slice(0,2)+'0000';
    if(code===province){provinceIds.add(code);continue;}
    const city=code.slice(0,4)+'00';
    const parent=lookup(code)?.parent||
      (city!==code&&city!==province&&(unitNames.has(city)||nodes.has(tagHref(city)))?city:province);
    const href=tagHref(parent),name=lookup(parent)?.name||unitNames.get(parent);
    if(name)add(href,name,parent===province?'region':'division');
    if(nodes.has(href))hierarchy(href,node.href,'下辖行政区',parent===province?'所属省份':'所属地区');
  }
  // 世界地图上的国家与地区统一挂到世界地图页，中国再连到 34 个省级地域，
  // 否则海外资料与节日条目各自成簇，谁也走不到谁。
  const chinaHref = '#/region/world-156';
  if(bootstrap.data.nodes?.some(n=>n.id==='shibazi')){
    add(chinaHref,'中国','region');
    add('#/asset/node-shibazi','十八籽','component');
    connect('#/asset/node-shibazi',chinaHref,'所属地区','节点样式');
  }
  if(provinceIds.size&&!nodes.has(chinaHref))add(chinaHref,'中国','region');
  const worldMapHref = '#/region/abroad';
  for (const node of [...nodes.values()]) {
    if (!/^#\/region\/world-\d{3}$/.test(node.href)) continue;
    if (!nodes.has(worldMapHref)) add(worldMapHref, '世界地图', 'worldMap');
    connect(node.href, worldMapHref, '收录于世界地图', '收录国家与地区');
  }
  if (nodes.has(chinaHref)) {
    for (const id of provinceIds) hierarchy(chinaHref,tagHref(id),'下辖省级地域','所属国家');
  }
  // 图书条目统一挂到图书栏目，没有民族主题的图书（如纹样图鉴）才不会脱网。
  const booksHref = '#/research/books';
  for (const record of records) {
    if (!isBookRecord(record)) continue;
    const href = assetPage(record.id);
    if (!nodes.has(booksHref)) add(booksHref, '图书与文献', 'directory');
    if (!nodes.get(href).edges.some(edge => edge.href === booksHref)) reference(href, booksHref, '所属栏目', '收录图书');
  }

  // 部分资料只记了来源国家、没有 places（如 4DC 的舞蹈与标注条目），
  // 按国家名匹配图里已收录的世界地域节点补一条来源地域边。
  const worldRegionByLabel = new Map();
  for (const node of nodes.values()) if (node.href.startsWith('#/region/world-')) worldRegionByLabel.set(node.label, node.href);
  for (const record of records) {
    const country = record.source?.country;
    if(country&&motifFamilies.get(record.collection_id)?.source?.country===country&&!record.blackSilk)continue;
    const target = worldRegionByLabel.get(country);
    if (!target) continue;
    const href = assetPage(record.id);
    if (nodes.get(href).edges.some(edge => edge.href === target)) continue;
    reference(href, target, '来源地域', '相关资料');
  }

  const people=new Map(peopleById);
  for(const row of [...(knowledge?.ethnicities||[]),...ethnicBranches])people.set(row.id,row);
  for(const node of nodes.values()){
    if(node.kind!=='ethnic')continue;
    const row=people.get(node.href.split('/').pop());
    if(!row)continue;
    const english=row.english||row.englishName||row.names?.en;
    const native=row.native||row.nativeName||row.names?.native;
    const names=[english,native].filter(value=>typeof value==='string'&&value.trim()&&value!==node.label);
    if(names.length)node.alternateNames=[...new Set(names)];
  }

  registerStyles(nodes,bootstrap.data.nodes);
  for (const relation of relations)
    connect(relation.from,relation.to,relation.label,'被关联 · ' + relation.label,relation);

  return decorate?decorate(nodes,{...bootstrap.data,records},resources):nodes;
}
