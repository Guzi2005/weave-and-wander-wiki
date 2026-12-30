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
  section.append(el('h3',{text:'各国名录中的节庆与工艺'}));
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

export function renderFestivalCatalog({view,el},catalog){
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
    page.append(el('a',{href:'#/research/techniques/catalog/'+catalog.slug.split('-')[0],text:'另查'+country+'服饰与工艺专题目录 →'}));
  }
  for(const {entry,span,source,project} of rows){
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
    list.append(el('li',{},[
      el('div',{class:'ich-dated-when'},[
        ...(entry.dateRule.type==='gregorian'&&!entry.dateRule.label?[]:[el('small',{text:formatRuleSummary(entry.dateRule)})]),
        el('a',{href:'#/research/calendar?year=2027&month='+month+'&filter=国家非遗',text:date})]),info
    ]));
  }
  page.append(list);
  view.replaceChildren(page);
  window.scrollTo({top:0,behavior:'instant'});
}
