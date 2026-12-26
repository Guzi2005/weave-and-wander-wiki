import {plates} from '../experience/plaid/vestiarium.js';
import {wikiIndex,wikiGerman,wikiAmerican} from '../experience/plaid/wiki-setts.js';
import {tartanId,patternCard,accessibleTartans} from './tartan-sources.js';

const id=key=>tartanId+'-group-'+key;
const groups=[
  ['royal','王室与贵族'],['military','军队与政府'],['clan','苏格兰氏族'],
  ['highland','高地氏族','clan'],['lowland','低地氏族','clan'],['border','边境氏族','clan'],
  ['other','跨地区与未定','clan'],['regional','地区格纹'],['us','美国州格纹','regional'],
  ...Array.from(new Map(accessibleTartans.filter(t=>t.region).map(t=>[t.region,[t.region,t.zh+'州','us']])).values()),
  ['weave','基础织样']
];
const area=new Map(plates.map(([number,,name])=>[name,number<37?'highland':number<67?'lowland':'border']));
function category(t){
  if(t.region)return t.region;
  if(t.sampleId)return 'weave';
  if(t.category==='Military')return 'military';
  if([1,2,3].includes(t.plate)||t.name.includes('Stewart (Royal)'))return 'royal';
  if(t.area)return t.area;
  if(/^(MacLeod|MacInnes|Menzies|Macpherson|Davidson|Fletcher|Shaw|Stewart \(of Appin\))/.test(t.name))return 'highland';
  if(['Carnegie','Duncan','Kennedy','Skene'].includes(t.clan))return 'lowland';
  if(/^(Johnston|Elliot)/.test(t.name))return 'border';
  return area.get(t.clan)||'other';
}
export function addTartanTree(add,parentId=''){
  add({id:tartanId,title:'格纹 Tartan',settGroup:'all',cover:'/assets/patterns/tartan/black-watch-277.webp'},parentId,true);
  for(const [key,title,parent] of groups){
    add({id:id(key),title,settGroup:key,region:key.startsWith('US-')?key:key==='us'?'US':key==='regional'?'':'GB-SCT'},parent?id(parent):tartanId,true);
  }
  for(const entry of accessibleTartans){
    const {id:slug,cover}=patternCard(entry);
    add({id:slug,title:entry.name,region:entry.region||'GB-SCT',tartan:entry,cover},id(category(entry)));
  }
}
export function nestedSetts(node){
  return node.tartan?[node]:node.children.flatMap(nestedSetts);
}

const indexGroups={
  all:[
    ['苏格兰非氏族家族','Burnett、Cockburn、Drennan、Durie、Inchforth、Lauder、McCandlish、Oliver、Park、Rainey'],
    ['团体与品牌','Burberry、Clan McDuck、Clan DunBroch / Merida、Scouting movement']
  ],
  highland:[['复合色码，未拆分',plates.filter(row=>row[5].includes('/')).map(row=>row[2]+'（'+row[3]+'）').join('、')]],
  regional:[
    ['澳大利亚','Australian National、Canberra、New South Wales、Queensland、South Australia、Tasmania、Victoria、Western Australia'],
    ['加拿大','Maple Leaf、Alberta、Alberta Dress、British Columbia、Manitoba、New Brunswick、Newfoundland、Labrador、North West Territories、Nova Scotia、Cape Breton、Nunavut、Ontario、Northern Ontario、Prince Edward Island、Prince Edward Island Dress、Quebec、Saskatchewan、Yukon'],
    ['康沃尔','Cornish National、Cornish Hunting、Cornish Flag、St Piran’s Dress、Cornish National Day'],
    ['爱尔兰与威尔士','Ireland、Wales']
  ]
};
export function groupInfo(key,reference){
  const sources={
    all:[['List of tartans',wikiIndex],['Liste schottischer Tartans',wikiGerman,'de']],
    royal:[['British royal and noble tartans',wikiIndex+'#British_royal_and_noble_tartans']],
    military:[['UK military or government tartans',wikiIndex+'#UK_military_or_government_tartans']],
    clan:[['Scottish clan tartans',wikiIndex+'#Scottish_clan_tartans'],['Liste schottischer Tartans',wikiGerman,'de']],
    regional:[['Regional tartans',wikiIndex+'#Regional_tartans'],...['District tartans of Australia','Regional tartans of Canada','Cornish kilts and tartans'].map(s=>[s,'https://en.wikipedia.org/wiki/'+s.replaceAll(' ','_')])],
    us:[['List of U.S. state tartans',wikiAmerican]]
  };
  const refs=(sources[key]||(key.startsWith('US-')?sources.us:[])).map(([title,url,language='en'])=>reference?.({site_id:'wikipedia',title,url,language})).join('');
  const entries=indexGroups[key];
  return refs+(entries?`<details class="sett-register"><summary>名称索引（未录配方）</summary><dl>${entries.map(([name,list])=>`<dt>${name}</dt><dd>${list}</dd>`).join('')}</dl></details>`:'');
}
export function regionTags(t){
  return `<div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/region/world-840">美国</a><a class="ap-bookmark-tag" href="#/region/world-840/adm1/${t.region.toLowerCase()}">${t.zh}州</a></div>`;
}
