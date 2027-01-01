const root='#/research/techniques/';
export const nations={
  japan:{title:'日本国家级非遗选录',country:'日本',region:'world-392',unesco:'country_112',lang:'ja',source:'https://kunishitei.bunka.go.jp/bsys/index',agency:'日本文化厅'},
  belarus:{site:'#/research/websites/entries/heritage-by',title:'白俄罗斯国家级非遗选录',country:'白俄罗斯',region:'world-112',unesco:'country_23',lang:'be',source:'https://heritage.gov.by/catalog?forms=intangible',agency:'白俄罗斯历史文化遗产数据库'}
};
export const japanLists={
  302:['重要无形民俗文化财','重要無形民俗文化財'],
  303:['重要无形文化财','重要無形文化財'],
  322:['登录无形民俗文化财','登録無形民俗文化財'],
  323:['登录无形文化财','登録無形文化財'],
  312:['记录保存对象 · 民俗','記録作成等の措置を講ずべき無形の民俗文化財'],
  313:['记录保存对象 · 无形文化财','記録作成等の措置を講ずべき無形文化財'],
  304:['选定保存技术','選定保存技術']
};
const regions={Minsk:'明斯克市',MinskRegion:'明斯克州',GomelRegion:'戈梅利州',VitebskRegion:'维捷布斯克州',MogilevRegion:'莫吉廖夫州',BrestRegion:'布列斯特州',GrodnoRegion:'格罗德诺州'};
export const areaName=row=>regions[row.area]||row.area||'';
export const isSelectedTechnique=row=>row.group==='304'&&!row.supplement;
export const groupName=row=>japanLists[row.group]?.[0]||row.group;
export const nationalEntryPrefix=key=>root+key+'/';
export const nationalHref=(key,id)=>id?nationalEntryPrefix(key)+id:root+'catalog/'+key;
export const japanDirectory=group=>nationalHref('japan')+'/'+group;
export function japanDirectories(rows){
  return [...new Set(rows.map(r=>r.group))].map(group=>{
    const all=rows.filter(r=>r.group===group);
    const extra=all.filter(r=>r.supplement).length;
    return {group,href:japanDirectory(group),count:all.length-extra,extra};
  });
}
export const nationalRegion=(key,code)=>'#/region/'+nations[key].region+(key==='japan'?'-'+code:'/adm1/'+code.toLowerCase());
export const officialHref=row=>row.source?row.source:row.slug?'https://heritage.gov.by/catalog/'+row.slug:'https://kunishitei.bunka.go.jp/heritage/detail/'+row.group+'/'+row.code;
const variants='県县 広广 島岛 児儿 宮宫 縄绳 東东 長长 愛爱 楽乐 芸艺 伝传 録录 無无 財财 紙纸 織织 絵绘 団团 締缔 組组 繍绣 製制 競竞 漁渔 風风 遊游 馬马 騎骑 麺面 禮礼 針针 獅狮 竜龙 龍龙 鎧铠 岡冈 沢泽 鳥鸟 鳳凤 浜滨 緒绪 徳德 結结 絞绞 紐纽 藍蓝 絹绢 銀银 実实 帯带 紡纺 桜樱 郷乡 産产 頭头 紋纹 縮缩 鉄铁 語语 縫缝 華华 戸户 書书 繩绳 繭茧 覚觉 興兴 橋桥 亀龟 庁厅 沖冲 飛飞 復复 経经 銅铜'.split(' ');
const simplified=Object.fromEntries(variants.map(x=>[...x]));
export const normalizeNational=s=>[...s.normalize('NFKC').toLowerCase()].map(c=>simplified[c]||c).join('').replace(/[\s・、·“”「」]/g,'');
export const nationalTitle=(key,row)=>key==='belarus'?row.titleZh||row.zh||row.name:row.name;
export function nationalText(key,row){
  const terms=[nations[key].country,row.id,row.code,row.titleZh,row.zh,row.name,row.placeZh,groupName(row),japanLists[row.group]?.[1],row.kind,row.type,row.supplement,row.agency,row.locality?.role,
    ...(row.regions||[]).flatMap(r=>[r.name,...r.sites.map(p=>p.label)]),areaName(row),row.place,row.date,row.world,row.textile?'服饰 纺织 染织':'',...(row.decisions||[]).map(r=>r.date),
    ...(row.inventory||[]).flatMap(r=>[r.code,r.name,r.page])].filter(Boolean).join(' ');
  return terms+' '+normalizeNational(terms);
}
const pending=new Map();
export function loadNational(key){
  if(!Object.hasOwn(nations,key))throw Error('未知名录');
  if(!pending.has(key))pending.set(key,fetch('/library/ich/'+key+'.json').then(r=>{
    if(!r.ok)throw Error('名录加载失败');
    return r.json();
  }).catch(e=>{pending.delete(key);throw e;}));
  return pending.get(key);
}
export async function nationalCatalogs(onMissing=()=>[]){
  return Promise.all(Object.keys(nations).map(async key=>[key,await loadNational(key).catch(onMissing)]));
}
