import {regionCardGrid} from './region-entry-cards.js';
import {culturalGroups} from './cultural-groups.js';
import {regionCover} from './region-cover.js';
import {ethnicBranches,branchFacts,localBranchesHTML} from './ethnic-branches.js';
import {buryatSources} from './buryat-presets.js';
import {readPageJSON} from './read-page-json.js';
import {locality,localityArticle} from './localities.js';
import {chinaDivision,chinaDivisionArticle} from './china-prefectures.js';
import {sichuanDivision,sichuanProvinceMap,renderSichuanDivision} from './sichuan-divisions.js';
import {guizhouProvinceMap,renderGuizhouDivision,guizhouDivision,guizhouTown} from './guizhou-divisions.js';
import {renderLiangshanBranch} from './liangshan-branches.js';
import {researchEntryHref} from './research-routes.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {chinaIchMuseum} from './research-presets.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const tagHref=id=>id==='china'?'#/regions':id==='ethnic-index'?'#/ethnic':id.startsWith('ethnic-')?`#/ethnic/${encodeURIComponent(id)}`:id.startsWith('ethno:')?`#/region/ethno/${encodeURIComponent(id.slice(6))}`:`#/region/${encodeURIComponent(id)}`;
export function readTagRoute(hash){
  if(/^#\/regions\/?$/.test(hash))return 'china';
  if(/^#\/ethnic\/?$/.test(hash))return 'ethnic-index';
  const ethno=/^#\/region\/ethno\/([a-z0-9-]+)$/.exec(hash);
  if(ethno)return 'ethno:'+ethno[1];
  return /^#\/(?:region|ethnic)\/([a-z0-9-]+)$/.exec(hash)?.[1]||'china';
}
function sourceUrl(url){const parsed=new URL(url);if(!['https:','http:'].includes(parsed.protocol))throw new Error('不支持的来源地址');return escape(parsed.href);}
export function validateKnowledge({ethnicities,provinces}){
  if(ethnicities.length!==56||new Set(ethnicities.map(row=>row.id)).size!==56||new Set(ethnicities.map(row=>row.name)).size!==56)throw new Error('民族词表应包含56个唯一条目');
  if(provinces.length!==34||new Set(provinces.map(row=>row.id)).size!==34)throw new Error('地域词表应包含34个省级条目');
  const regionIds=new Set(provinces.map(row=>row.id));
  for(const row of [...ethnicities,...provinces]){
    if(!row.name||!row.sources?.length)throw new Error(`${row.id} 缺少名称或来源`);
    const sourceIds=new Set(row.sources.map(source=>source.id));
    for(const source of row.sources){sourceUrl(source.url);if(!source.title||!source.publisher)throw new Error(`${row.id} 来源说明不完整`);}
    const fields=row.id.startsWith('ethnic-')?['summary','culture','clothing','distribution']:['geography','clothing'];
    for(const field of fields){
      if(field!=='distribution'&&!row[field])throw new Error(`${row.id} 缺少 ${field}`);
      if(!row.fieldSources?.[field]?.length||row.fieldSources[field].some(id=>!sourceIds.has(id)))throw new Error(`${row.id} ${field} 缺少有效来源引用`);
    }
    if(row.distribution){
      if(new Set(row.distribution.map(edge=>edge.region)).size!==row.distribution.length)throw new Error(`${row.id} 包含重复地域`);
      for(const edge of row.distribution)if(!regionIds.has(edge.region)||!edge.note)throw new Error(`${row.id} 分布关系缺少地域或依据`);
    }
    for(const excerpt of row.clothingExcerpts||[])if(excerpt.sourceUrl)sourceUrl(excerpt.sourceUrl);
  }
  return {ethnicities,provinces,ethnicMap:new Map(ethnicities.map(row=>[row.id,row])),provinceMap:new Map(provinces.map(row=>[row.id,row]))};
}
export async function loadKnowledgeBase(){
  const read=name=>readPageJSON(new URL(`./research/${name}`,import.meta.url));
  const [a,b,provinces]=await Promise.all([read('ethnic-a.json'),read('ethnic-b.json'),read('provinces.json')]);
  return validateKnowledge({ethnicities:[...a,...b].sort((x,y)=>x.id.localeCompare(y.id)),provinces});
}
export function regionEthnicities(knowledge,regionId){return knowledge.ethnicities.filter(row=>row.distribution.some(edge=>edge.region===regionId));}
const link=(id,name,className='rm-topic-link')=>`<a class="${className}" href="${tagHref(id)}" data-region="${escape(id)}">${escape(name)}</a>`;
const section=(title,body,aiId='')=>`<section class="rm-knowledge-section"${aiId?` data-ai-section="${escape(aiId)}"`:''}><h2>${title}</h2>${body}</section>`;
const renderExcerpts=excerpts=>Array.isArray(excerpts)&&excerpts.length
  ? excerpts.map(item=>`<blockquote class="rm-source-excerpt"><p>${escape(item.quote)}</p><footer>—— <cite>${item.sourceUrl?`<a href="${sourceUrl(item.sourceUrl)}" target="_blank" rel="noreferrer">${escape(item.sourceTitle)}</a>`:escape(item.sourceTitle)}</cite>${item.sourceOrg?`（${escape(item.sourceOrg)}）`:''}</footer></blockquote>`).join('')
  : '';
const fieldNames={geography:'地理简介',summary:'概况',culture:'文化与生活',clothing:'传统服饰',distribution:'地域分布'};
const regionalHeritageLinks={
  '110000':['北京','https://whlyj.beijing.gov.cn/'],'120000':['天津','http://www.ichtianjin.com/'],'130000':['河北','https://hebculture.cn/'],
  '140000':['山西','https://wlt.shanxi.gov.cn/'],'150000':['内蒙古','http://www.nmgfeiyi.cn/'],'210000':['辽宁','https://whly.ln.gov.cn/'],
  '220000':['吉林','https://whhlyt.jl.gov.cn/'],'230000':['黑龙江','https://wlt.hlj.gov.cn/'],'310000':['上海','http://www.ichshanghai.cn/'],
  '320000':['江苏','http://www.jsfybh.cn/'],'330000':['浙江','http://www.zjich.cn/'],'340000':['安徽','http://www.anhuify.net/'],
  '350000':['福建','http://www.fjysg.net/'],'360000':['江西','https://dct.jiangxi.gov.cn/'],'370000':['山东','http://www.sdfeiyi.org/'],
  '410000':['河南','https://hct.henan.gov.cn/'],'420000':['湖北','https://wlt.hubei.gov.cn/'],'430000':['湖南','https://whhlyt.hunan.gov.cn/'],
  '440000':['广东','http://www.gdsfyg.cn/'],'450000':['广西','http://www.gxfybhw.cn/'],'460000':['海南','https://lwt.hainan.gov.cn/'],
  '500000':['重庆','https://whlyw.cq.gov.cn/'],'510000':['四川','http://ichsc.tsichuan.com/'],'520000':['贵州','http://www.gzfwz.org.cn/'],
  '530000':['云南','http://www.ynich.cn/'],'540000':['西藏','http://www.chinatibetnews.com/'],'610000':['陕西','https://whhlyt.shaanxi.gov.cn/'],
  '620000':['甘肃','https://wlt.gansu.gov.cn/'],'630000':['青海','https://whlyt.qinghai.gov.cn/'],'640000':['宁夏','https://whhlyt.nx.gov.cn/'],
  '650000':['新疆','https://wlt.xinjiang.gov.cn/'],
};
export function recommendEthnicities(knowledge,id,regions,limit=5){
  if(!knowledge)return [];
  const current=knowledge.ethnicMap.get(id),province=knowledge.provinceMap.get(id);
  if(!current&&!province)return [];
  const memberships=new Map(knowledge.provinces.map(row=>[row.id,regionEthnicities(knowledge,row.id).length]));
  const centre=code=>{const r=regions.find(region=>region.id===code);return r?.feature.properties.centroid||r?.feature.properties.center;};
  const distance=(a,b)=>{const c=centre(a),d=centre(b);if(!c||!d)return Infinity;const rad=n=>n*Math.PI/180;return Math.sin(rad(d[1]-c[1])/2)**2+Math.cos(rad(c[1]))*Math.cos(rad(d[1]))*Math.sin(rad(d[0]-c[0])/2)**2;};
  const selected=new Set(current?.distribution.map(edge=>edge.region)||[id]);
  return knowledge.ethnicities.filter(row=>row.id!==id&&row.id!=='ethnic-01').map(row=>{
    const shared=row.distribution.filter(edge=>selected.has(edge.region)).map(edge=>edge.region);
    let score;
    if(current){
      const weight=code=>1/Math.log(2+(memberships.get(code)||0));
      const union=new Set([...selected,...row.distribution.map(edge=>edge.region)]);
      score=shared.reduce((sum,code)=>sum+weight(code),0)/[...union].reduce((sum,code)=>sum+weight(code),0);
    }else{
      const nearest=Math.min(...row.distribution.map(edge=>distance(id,edge.region)));
      score=shared.length?2+1/row.distribution.length:1/(1+nearest*300);
    }
    const reason=shared.length?`关联地域：${shared.map(code=>knowledge.provinceMap.get(code).name).join('、')}`:'邻近地域分布';
    return {row,score,reason};
  }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||a.row.id.localeCompare(b.row.id)).slice(0,limit);
}
// 共用的分布依据已由“地域分布”来源标注，仅给地域单列有区别的注释。
function distributionNote(ethnic,edge){
  return ethnic.distribution.some(other=>other!==edge&&other.note===edge.note)?'':edge.note;
}
function references(row,related=[],notes=[]){
  const sources=new Map();
  function add(source,label){
    if(!sources.has(source.url))sources.set(source.url,{source,labels:new Set()});
    if(label)sources.get(source.url).labels.add(label);
  }
  for(const source of row.sources){
    const labels=Object.entries(row.fieldSources||{}).filter(([,ids])=>ids.includes(source.id)).map(([field])=>fieldNames[field]);
    add(source,labels.filter(Boolean).join('、'));
  }
  for(const ethnic of related)for(const id of ethnic.fieldSources.distribution){
    const source=ethnic.sources.find(s=>s.id===id);if(source)add(source,`${ethnic.name}·地域分布`);
  }
  const annotations=notes.filter(note=>note.text&&!/不表示|不是|不能|不应|不宜|不代表|不等于|不构成|不意味着|不等同|不作为|并非|非逐省|非完整/.test(note.text));
  const regionalLink=row.id&&!row.id.startsWith('ethnic-')&&regionalHeritageLinks[row.id];
  const regionalNote=regionalLink?`<p class="rm-local-heritage-link">地方非遗网：<a href="${sourceUrl(regionalLink[1])}" target="_blank" rel="noopener noreferrer">${escape(regionalLink[0])}非遗网 ↗</a></p>`:'';
  return `<footer class="rm-reference-footer">${regionalNote}<details class="rm-sources"><summary>参考资料与注释</summary><ol>${[...sources.values()].map(({source,labels})=>`<li><a href="${sourceUrl(source.url)}" target="_blank" rel="noreferrer">${escape(source.title)}</a><span>${escape([...labels].join('；'))} · ${escape(source.publisher)} · 查阅于 ${escape(source.accessed||'2026-11-12')}${source.verification==='search-excerpt'?' · 官方检索正文核对':''}</span></li>`).join('')}</ol>${annotations.length?`<ul class="rm-reference-notes">${annotations.map(note=>`<li>${escape(note.label)}：${escape(note.text)}</li>`).join('')}</ul>`:''}</details></footer>`;
}
function catalogEntry(row){return `<a class="rm-ethnic-entry${row.id==='ethnic-01'?' rm-han-entry':''}" href="${tagHref(row.id)}" data-region="${row.id}" data-name="${escape(row.name)}">${escape(row.name)}<span aria-hidden="true">→</span></a>`;}
export function renderKnowledgeArticle(id,knowledge){
  if(!knowledge)return null;
  if(id==='china'){
    return `${breadcrumbHTML(['服饰图鉴','#/atlas'],'中国地域索引')}<h1>中国地域索引</h1><p class="rm-lead">从地图或地域名称出发，查阅地方文化与服饰。</p><div class="rm-actions">${link('ethnic-index','民族索引')}</div>`;
  }
  if(id==='ethnic-index'){
    const indexSource={sources:[{id:'index',title:'中华民族各民族',url:'https://www.neac.gov.cn/seac/ztzl/zgmzjs/index.shtml',publisher:'国家民族事务委员会',accessed:'2026-11-12'}],fieldSources:{}};
    return `${breadcrumbHTML(['服饰图鉴','#/atlas'],['中国地域索引',tagHref('china')],'民族索引')}<h1>民族索引</h1><p class="rm-lead">查阅民族文化与服饰，沿相关词条继续探索。</p><label class="rm-catalog-label">查找民族<input type="search" class="rm-ethnic-catalog-search rm-search" placeholder="例如：土家族、苗族、汉族"></label><div class="rm-han-overview">${catalogEntry(knowledge.ethnicMap.get('ethnic-01'))}</div><h2 class="rm-catalog-heading">少数民族</h2><div class="rm-ethnic-catalog">${knowledge.ethnicities.filter(row=>row.id!=='ethnic-01').map(catalogEntry).join('')}</div><h2 class="rm-catalog-heading">地方支系</h2><div class="rm-ethnic-catalog">${ethnicBranches.map(catalogEntry).join('')}</div><h2 class="rm-catalog-heading">族群</h2><div class="rm-ethnic-catalog">${culturalGroups.map(g=>`<a class="rm-ethnic-entry" data-name="${g.name} ${g.aliases.join(' ')}" href="${g.href}">${g.name}<span aria-hidden="true">→</span></a>`).join('')}</div>${references(indexSource)}`;
  }
  if(id==='ethnic-huayao'){
    return `${breadcrumbHTML(['服饰图鉴','#/atlas'],['瑶族','#/ethnic/ethnic-13'],'花瑶')}
      ${regionCover('china','花瑶')}${branchFacts(id)}
      ${section('地域与服饰',`<p>花瑶是瑶族的一个支系，聚居在湖南雪峰山东北麓。隆回县北部的虎形山瑶族乡、小沙江镇、大水田乡和麻塘山乡都有花瑶聚居，邻近的溆浦县也流传着花瑶挑花。</p>
      <p>花瑶女子在筒裙上挑绣纹样。她们沿着土布的经纬数纱下针，用一组组细小的纹样填出较大的图形。</p>
      <p>地图标出名录所载两县所属的市，市界不代表聚居边界。</p>`,'ethnic-huayao:clothing')}
      <section class="rm-knowledge-section"><h2>国家级非遗项目</h2>
      ${regionCardGrid([{href:'#/research/techniques/china/13995',title:'花瑶挑花 · 湖南省隆回县'},{href:'#/research/techniques/china/13997',title:'花瑶挑花 · 湖南省溆浦县'}])}</section>`;
  }
  if(id==='ethnic-seediq')return breadcrumbHTML(['服饰图鉴','#/atlas'],['高山族','#/ethnic/ethnic-23'],'赛德克族')+
    regionCover('710000','赛德克族')+'<section data-ai-section="ethnic-seediq:shirt"><h2>女子短上衣</h2><a href="#/asset/images-WW-NMP-20060300008">国立台湾史前文化博物馆 · 20060300008</a></section>';
  if(id==='ethnic-atayal')return breadcrumbHTML(['服饰图鉴','#/atlas'],['高山族','#/ethnic/ethnic-23'],'泰雅族')+
    regionCover('710000','泰雅族')+section('北势群女子礼服','<p>史前馆将野桐工坊重制的女子婚礼长衣列于「臺灣南島民族」类，所属族群记为泰雅族。</p><a href="#/asset/images-WW-NMP-20051700036">馆藏影像 · 20051700036</a>','ethnic-atayal:wedding');
  if(id==='ethnic-buryat'){
    return `${breadcrumbHTML(['服饰图鉴','#/atlas'],['蒙古族','#/ethnic/ethnic-02'],'布里亚特蒙古族')}
      ${regionCover('china','布里亚特蒙古族')}${branchFacts(id)}
      ${section('地域与服饰',`<p>中国境内的布里亚特蒙古族主要聚居在内蒙古呼伦贝尔市鄂温克族自治旗的锡尼河流域。春夏出牧时，毛呢尤登帽可按风雨、日晒和劳作需要卷放帽扇。与它搭配的宽大雨袍称作朝布，也写作朝巴。冬季的红缨角帽则以毛皮护住耳颈。</p>
      <a href="${buryatSources.paper}">耐日《布里亚特蒙古人的帽饰文化——以尤登帽为例》</a> · <a href="${buryatSources.hat}">内蒙古新闻网</a> · <a href="${buryatSources.rain}">内蒙古区情网</a>`,'ethnic-buryat:clothing')}`;
  }
  const regionalArticle=renderLiangshanBranch(id);
  if(regionalArticle)return regionalArticle;
  if(locality(id))return localityArticle(locality(id),key=>locality(key)||chinaDivision(key)||guizhouDivision(key)||sichuanDivision(key)||knowledge.provinceMap.get(key));
  const guizhouArticle=renderGuizhouDivision(id);
  if(guizhouArticle)return guizhouArticle;
  const ethnic=knowledge.ethnicMap.get(id);
  if(ethnic){
    const han=id==='ethnic-01';
    const distribution=han?`<p>广泛分布于全国各地。</p>${link('china','浏览中国地域索引')}`:`<div class="rm-distribution-links">${ethnic.distribution.map(edge=>`<div>${link(edge.region,knowledge.provinceMap.get(edge.region).name)}${edge.localities?.map(place=>escape(place.name)).join('、')||''}</div>`).join('')}</div>`;
    const notes=han?[]:ethnic.distribution.map(edge=>({label:knowledge.provinceMap.get(edge.region).name,text:distributionNote(ethnic,edge)}));
    return `${breadcrumbHTML(['服饰图鉴','#/atlas'],['中国地域索引',tagHref('china')],['民族索引',tagHref('ethnic-index')],ethnic.name)}${regionCover('china',escape(ethnic.name))}<p class="rm-lead">${escape(ethnic.summary)}</p>${section('文化与生活',`<p>${escape(ethnic.culture)}</p>`,ethnic.id+':culture')}${section('传统服饰',`<p>${escape(ethnic.clothing)}</p>${renderExcerpts(ethnic.clothingExcerpts)}`,ethnic.id+':clothing')}${ethnic.name==='苗族'?section('平塘海葩苗（卡罗式）',`<p><a href="#/region/522727106">甲茶镇</a> · <a href="#/asset/node-shell-band">海贝头圈</a></p>`):''}${localBranchesHTML(id)}${section('地域分布',distribution)}<div class="rm-actions">${link('ethnic-index','民族索引')}${link('china','中国地域索引')}</div>${references(ethnic,[],notes)}`;
  }
  const division = renderSichuanDivision(id);
  if (division) return division;
  const province=knowledge.provinceMap.get(id);if(!province)return chinaDivisionArticle(id,knowledge)||null;
  const ethnics=regionEthnicities(knowledge,id);
  const notes=ethnics.map(row=>({label:row.name,text:distributionNote(row,row.distribution.find(edge=>edge.region===id))}));
  const museums=chinaIchMuseum.regionId===id?section('博物馆',`<p><a href="${researchEntryHref(chinaIchMuseum)}">${escape(chinaIchMuseum.title)}</a></p>`):'';
  return `${breadcrumbHTML(['服饰图鉴','#/atlas'],['中国地域索引',tagHref('china')],province.name)}<h1>${escape(province.name)}</h1><p class="rm-lead">${escape(province.geography)}</p>${sichuanProvinceMap(id)}${guizhouProvinceMap(id)}${section('地域与服饰',`<p>${escape(province.clothing)}</p>${renderExcerpts(province.clothingExcerpts)}`,province.id+':clothing')}${section('民族与文化',`<div class="rm-ethnic-chips">${ethnics.map(row=>link(row.id,row.name)).join('')}</div>`)}<div class="rm-actions">${link('china','中国地域索引')}${link('ethnic-index','民族索引')}</div>${museums}${references(province,ethnics,notes)}`;
}
