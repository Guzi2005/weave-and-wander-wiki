import {loadNational,nations,nationalHref} from './national.js';
import {loadChinaCatalog} from './china-catalog-loader.js';
import {catalogMap,regionTotals,calendarAreas} from './inventory-map.js';
import {CALENDAR_ENTRIES,calendarEntryHref} from '../calendar-data.js';
import {resolveFestivalDates,formatRuleSummary} from '../calendar-rules.js';
import {languageText} from '../web-reference.js';
import {breadcrumb} from '../breadcrumb.js';

// Keep dated selections separate from craft and textile indexes.
const registers=[
  ['亚洲','156','china-festivals','国家非遗节期'],['亚洲','392','japan-festivals','重要无形民俗文化财节期'],
  ['亚洲','410','korea','国家无形遗产'],['亚洲','050','bangladesh','文化遗产调查清单'],
  ['亚洲','764','thailand','国家非遗清单'],['亚洲','702','singapore','非遗清单'],['亚洲','704','vietnam','国家非遗名录'],
  ['欧洲','372','ireland','国家非遗清单'],['欧洲','233','estonia','非遗目录'],['欧洲','040','austria','国家非遗名录'],
  ['欧洲','100','bulgaria','国家非遗清单'],['欧洲','616','poland','国家非遗名录'],['欧洲','276','germany','全国非遗名录'],
  ['欧洲','250','france','国家非遗目录'],['欧洲','246','finland','活态遗产国家名录'],['欧洲','528','netherlands','非遗名录'],
  ['欧洲','203','czechia','传统民俗文化国家名录'],['欧洲','191','croatia','文化财登记册'],
  ['欧洲','440','lithuania','非遗名录'],['欧洲','442','luxembourg','国家非遗清单'],['欧洲','620','portugal','国家非遗清单'],
  ['欧洲','756','switzerland','活态传统名录'],['欧洲','705','slovenia','非遗登记册'],
  ['欧洲','724','spain','国家级非遗认定'],['欧洲','348','hungary','国家非遗名录'],
  ['美洲','076','brazil','国家非遗登记'],['美洲','068','bolivia','国家文化遗产认定'],
  ['美洲','218','ecuador','国家非遗代表性名录'],['美洲','170','colombia','国家非遗代表性名录'],
  ['美洲','604','peru','国家文化遗产认定'],['美洲','484','mexico','非遗清单'],['美洲','320','guatemala','国家文化遗产认定'],
  ['美洲','388','jamaica','记忆库非遗目录']
];
const secondSource=new Set(['seollal','virpominen','yeondeunghoe','paucartambo','ganggangsullae','cirio','mardijooksmine','szopka']);
const registeredAs={
  laba:'腊八节习俗',zhongyuan:'中元节（资源河灯节）',
  'seollal':'韩服生活','paucartambo':'保卡坦博节庆面具制作知识与技艺','barriletes':'巨型风筝制作技艺',
  'pahela-baishakh':'孟加拉新年曼加尔游行','vlcnov':'斯洛瓦茨科地区国王骑行','paixtles':'帕伊斯特莱舞',
  'ponagar':'婆那加塔节','laufarija':'采尔克诺木面具习俗','busojaras':'莫哈奇布绍面具节',
  'wren-day':'鹪鹩日','verba':'维尔纽斯地区干花圣枝扎制','chingay':'妆艺大游行',
  'logrono':'圣周习俗','yeondeunghoe':'燃灯会',
  'szopka':'克拉科夫圣诞景屋制作','alasita':'拉巴斯阿拉西塔节'
};
export const festivalCatalogs=registers.map(([continent,code,slug,name])=>{
  const region='world-'+code;
  const rows=CALENDAR_ENTRIES.filter(e=>e.regionId===region&&e.tags.includes('国家非遗')).map(entry=>{
    const key=entry.id.slice('festival-'.length);
    const source=entry.registerSource||entry.sources[secondSource.has(key)?1:0];
    const project=entry.tags.includes('二十四节气')&&entry.id!=='festival-qingming'?
      '农历二十四节气 · '+entry.title:registeredAs[key]||entry.title;
    return {entry,source,project,span:resolveFestivalDates(entry,2027)};
  }).sort((a,b)=>a.span.start.localeCompare(b.span.start));
  const country=rows[0].entry.country;
  return {slug,continent,region,country,name,title:country+name+'选录',rows,href:'#/research/techniques/catalog/'+slug};
});

export function festivalCatalog(entry){
  return festivalCatalogs.find(c=>c.rows.some(row=>row.entry.id===entry.id));
}

export function directoryByCountry(el){
  const section=el('section',{class:'ich-inventory-index','aria-label':'按国家查阅节庆与工艺'});
  const totals=new Map(festivalCatalogs.map(c=>[c.region,c.rows.length]));
  const byId=new Map(festivalCatalogs.map(c=>[c.region,c]));
  const routes=new Map([['world-156',nationalHref('china')],...Object.entries(nations).map(([k,v])=>[v.region,nationalHref(k)])]);
  let textiles=false,craftStats;
  const atlas=catalogMap(el,{key:'world',title:'各国名录（站内选录）',
    names:new Map(festivalCatalogs.map(c=>[c.region,c.country])),
    description:'节庆按日历记录计数。服饰专题按目录记录计数，中国按申报子项计数，日本含手册另载。两组分别统计。',
    select:id=>{location.hash=textiles?routes.get(id):byId.get(id).href;}});
  const tabs=el('div',{class:'inventory-tabs',role:'group','aria-label':'选择名录范围'});
  const festivals=el('button',{type:'button','aria-pressed':'true',text:'节庆与工艺'});
  const crafts=el('button',{type:'button','aria-pressed':'false',text:'服饰与纺织'});
  tabs.append(festivals,crafts);
  function show(showCrafts){
    textiles=showCrafts;
    festivals.setAttribute('aria-pressed',String(!textiles));
    crafts.setAttribute('aria-pressed',String(textiles));
    atlas.update({counts:textiles?craftStats:totals,unplaced:0});
    for(const band of section.querySelectorAll('.ich-country-band'))band.hidden=textiles;
    links.hidden=!textiles;
  }
  festivals.onclick=()=>show(false);
  crafts.onclick=async()=>{
    if(!craftStats){
      crafts.disabled=true;
      try{
        const [cn,jp,by]=await Promise.all([loadChinaCatalog(),loadNational('japan'),loadNational('belarus')]);
        craftStats=new Map([['world-156',cn.entries.length],['world-392',jp.length],['world-112',by.length]]);
        for(const [code,n] of craftStats)links.append(el('a',{href:routes.get(code)},[
          {'world-156':'中国','world-392':'日本','world-112':'白俄罗斯'}[code],el('small',{text:n+' 条'})
        ]));
      }catch{crafts.textContent='重新加载服饰名录';return;}
      finally{crafts.disabled=false;}
    }
    crafts.textContent='服饰与纺织';show(true);
  };
  const links=el('nav',{class:'inventory-craft-links',hidden:true,'aria-label':'服饰与纺织目录'});
  atlas.panel.querySelector('.inventory-heading strong').after(tabs);
  atlas.update({counts:totals,unplaced:0});
  section.append(atlas.panel,links);
  for(const continent of new Set(festivalCatalogs.map(c=>c.continent))){
    const catalogs=festivalCatalogs.filter(c=>c.continent===continent);
    section.append(el('div',{class:'ich-country-band'},[
      el('h4',{text:continent}),
      el('nav',{'aria-label':continent+'非遗选录'},catalogs.map(c=>el('a',{href:c.href,title:c.title},[
        c.country,el('small',{text:c.rows.length+' 项'})
      ])))
    ]));
  }
  return section;
}

// One citation per group, even where one schedule covers many provinces.
export function placeEvidence(el,entry,active=''){
  const groups=new Map();
  for(const place of entry.places){
    if(!place.url||active&&place.locator!==active)continue;
    if(!groups.has(place.url))groups.set(place.url,[]);
    groups.get(place.url).push(place);
  }
  return [...groups.values()].map(sites=>{
    const {role,url,author}=sites[0];
    const source=el('a',{href:url,target:'_blank',rel:'noopener noreferrer',text:author+' ↗'});
    const locations=el('p',{text:sites.map(p=>p.label).join('、')});
    const heading=sites.length>5?'summary':'strong';
    const block=el(sites.length>5?'details':'div',{class:'festival-evidence'},[
      el(heading,{text:role+(sites.length>5?'　'+sites.length+' 个地区':'')}),locations,el('small',{},[source])
    ]);
    return block;
  });
}

export function renderFestivalCatalog({view,el,params},catalog){
  const {country,title,region,rows}=catalog;
  const page=el('article',{class:'research-page ich-page ich-dated'});
  document.title=title+' · W&W Wiki';
  page.append(breadcrumb(el,['研究资料','#/research'],['技艺与目录','#/research/techniques'],title),
    el('h1',{class:'page-title',text:title}),
    el('p',{class:'ich-intro'},[
      el('a',{href:'#/region/'+region,text:country}),'　选录 '+rows.length+' 项，按 2027 年节期排列。点击日期查看月历，点击节令名称查看习俗和取日依据。'
    ]));
  const list=el('ol',{class:'ich-dated-list'});
  if(catalog.slug.endsWith('-festivals')){
    page.append(el('a',{class:'ap-bookmark-tag',href:'#/research/techniques/catalog/'+catalog.slug.split('-')[0],text:country+'服饰与工艺'}));
  }
  const stats=regionTotals(rows,r=>calendarAreas(r.entry));
  const regional=stats.counts.size>0;
  const key=regional?({'world-156':'china','world-392':'japan'}[region]||region.slice(6)):region;
  const area=params?.get('area');
  const active=stats.counts.has(area)?area:'';
  const layers={
    luxembourg:'按本站旧三区底图定位，区名为历史区划。市镇及场所见各项来源。',
    singapore:'主巡游与 2026 年社区巡游按场地分别定位，社区发展理事会分区仅作定位参考。',
    thailand:'按泰国国家旅游局 2026 年活动表定位，不能据此判断活动起源或 2027 年安排。',
    korea:'韩服拜年教学、燃灯游行和圆舞传承分别按所引资料定位。'
  };
  const atlas=catalogMap(el,{key,title:regional?(catalog.slug==='luxembourg'?'活动地点（卢森堡旧三区）':'节庆地域（'+country+'名录）'):'所在国家（'+country+'名录）',
    description:layers[catalog.slug]|| (regional?'按条目明确记载的地域归并至一级区划，未定位的记录只计入全国。':'名录仅提供国家层级的关联。'),
    select:code=>{location.hash=catalog.href+(code?'?area='+encodeURIComponent(code):'');}});
  atlas.update(regional?stats:{counts:new Map([[region,rows.length]]),unplaced:0},active);
  for(const {entry,span,source,project} of rows){
    if(active&&!calendarAreas(entry).includes(active))continue;
    const month=Number(span.start.slice(5,7));
    const date=span.start+(span.end===span.start?'':' 至 '+span.end);
    const href=calendarEntryHref(entry.id)+'?year=2027&month='+month;
    const info=el('div',{},[el('h2',{},[el('a',{href,text:project})])]);
    const native=entry.names?.[0];
    if(native?.text){
      const original=el('p',{class:'ich-dated-name'});
      original.innerHTML=languageText(native.text,native.lang);
      info.append(original);
    }
    if(!project.includes(entry.title))info.append(el('p',{text:'日历所列 · '+entry.title}));
    info.append(el('a',{class:'ich-dated-source',href:source[1],target:'_blank',rel:'noopener noreferrer',text:source[0]+' ↗'}));
    info.append(...placeEvidence(el,entry,active));
    list.append(el('li',{},[
      el('div',{class:'ich-dated-when'},[
        ...(entry.dateRule.type==='gregorian'&&!entry.dateRule.label?[]:[el('small',{text:formatRuleSummary(entry.dateRule)})]),
        el('a',{href:'#/research/calendar?year=2027&month='+month+'&filter=国家非遗',text:date})]),info
    ]));
  }
  page.append(el('div',{class:'inventory-layout'},[list,el('div',{class:'inventory-rail'},[atlas.panel])]));
  view.replaceChildren(page);
  window.scrollTo({top:0,behavior:'instant'});
}
