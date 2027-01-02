import countries from '../public/library/world-m49.json' with {type:'json'};
import japan from '../public/library/japan-boundaries.json' with {type:'json'};
import russia from '../public/library/russia-directory.json' with {type:'json'};
import {adminCountries,divisionHref} from '../public/library/adm1.js';
import {dollTags} from '../public/library/doll-tags.js';

import {knkGeography} from '../public/library/knk-geography.js';

const codes=new Map(countries.countries.map(row=>[row.name,row.m49Code]));
codes.set('中国','156');
const republics={摩尔达维亚:'摩尔多瓦',乌兹别克:'乌兹别克斯坦',哈萨克:'哈萨克斯坦',吉尔吉斯:'吉尔吉斯斯坦',塔吉克:'塔吉克斯坦',土库曼:'土库曼斯坦'};
const communities={阿塞拜疆人:'阿塞拜疆',格鲁吉亚人:'格鲁吉亚',巴什基尔人:'俄罗斯',布里亚特人:'西伯利亚',车臣人:'北高加索',卡巴尔达人:'北高加索',卡尔梅克人:'俄罗斯',奥塞梯人:'高加索',巴伐利亚:'德国','施普雷森林（Spreewald）':'德国',诺曼底:'法国','萨米地区（Sápmi，北欧）':'北欧'};
const refs={巴什基尔人:'BA',巴什基尔族:'BA',布里亚特人:'BU',车臣人:'CE',车臣族:'CE',卡巴尔达人:'KB',卡尔梅克人:'KL',马里族:'ME',乌德穆尔特:'UD',南乌德穆尔特:'UD',北乌德穆尔特:'UD'};
function locator(locator,label,path){
  return {locator,label,href:'#/region/'+path};
}
function russian(code){
  const id='RU-'+code;
  return locator(id,russia.find(row=>row.id===id).name,'world-643/adm1/'+id.toLowerCase());
}
function country(name){
  const code=codes.get(name);
  return code&&locator('world-'+code,name,'world-'+code);
}
// 现代参照用于导航，不能据此反推产地或文化边界。跨地区人偶另标语境。
// 015 https://www.culture.ru/objects/2811/svadebnyi-obryad-severnykh-osetin
// 047 https://www.culture.ru/institutes/10352/evenkiiskii-kraevedcheskii-muzei
// 064 https://www.culture.ru/institutes/2942/engelsskii-kraevedcheskii-muzei
// 067 原刊第 3、12 页明确为俄罗斯，未限定具体州。
// 073 分期目录与正文明确为东欧。096 分期正文介绍 Galičnik 的婚礼。
// 080 https://artmuseum26.ru/news/620/
// 097 https://e-history.kz/ru/historical-education/show/12915
// S3 https://www.culture.ru/objects/2908/tradiciya-muzhskogo-mnogogolosnogo-peniya-s-burdonom-u-adygov
// S6 分期正文介绍顿河哥萨克。https://www.culture.ru/objects/2866/sovremennye-voinskie-ritualy-i-chinoposledovaniya-donskikh-kazakov
const contexts=new Set(['015','047','064','080','096','097','S3','S6']);
const adminCodes={UA:'804',GE:'268',BY:'112',KZ:'398'};
function mapReference(code){
  if(code==='area-151')return {locator:code,label:'东欧',href:'#/atlas',caption:'服饰区域参照'};
  const m49=adminCodes[code.split('-')[0]];
  if(!m49)return country(code)||russian(code);
  const row=adminCountries[m49].rows.find(r=>r.id===code);
  return {locator:code,label:row.name,href:divisionHref(m49,row),adminCountry:m49};
}
function locate(regions,leaf,reference){
  if(leaf==='苏格兰')return [locator('GB-SCT','苏格兰','world-826/adm1/gb-sct')];
  if(reference)return reference.split(',').map(mapReference);
  if(regions[0]==='苏联')return [country(republics[leaf]||leaf)];
  if(regions.includes('贵州'))return [locator('520000','贵州省','520000')];
  if(regions[0]==='日本'){
    const name=leaf.replace(/^四国·/,'').split('·')[0];
    const row=japan.find(r=>r.name===name||r.name.replace(/[府县都]$/,'')===name||r.name.startsWith(regions[1]||'—'));
    if(row)return [locator('JP-'+row.code,row.name,'world-392-'+row.code)];
  }
  return regions.map(country);
}

export function prepareDoll(record){
  const o=record.museumObject,c=o.catalog;
  let leaf=record.culture?.text,regions=c?.regions||[],reference;
  if(c?.id==='knk'){
    const geo=knkGeography.get(record.id.split('-').at(-1));
    regions=c.regions=[...geo.regions];
    c.ethnicities=[...geo.ethnicities];
    record.tagIds.push(...geo.placeIds);
    c.culturePath=[...geo.culturePath];
    leaf=c.culturePath.at(-1);
    record.culture={text:leaf};
    reference=geo.reference;
  }else if(!regions.length&&leaf){
    const parent=communities[leaf]||(codes.has(leaf)&&leaf);
    if(parent)regions=(c||o).regions=[parent];
  }
  if(c?.id==='neprajz'&&!country(regions[0])){
    const made=country(record.place);
    if(made)record.source.places=[{...made,caption:'制作地参照'}];
  }
  if(!leaf)return record;
  if(c&&regions[0]==='日本'&&leaf==='德岛')c.regions=regions=['日本','德岛'];
  if(c&&regions[0]==='俄罗斯'&&leaf==='乌德穆尔特')c.regions=regions=['俄罗斯','乌德穆尔特'];
  // A catalogue may name both a province and a more specific locality.
  if(c&&!c.culturePath&&!o.cultures&&regions.length===1){
    const parent=leaf.split('·')[0].trim();
    if(leaf.includes('·')&&parent!==regions[0]&&!['冲绳','纪伊'].includes(parent))c.culturePath=[parent,leaf];
    if(leaf.startsWith('爱沙尼亚 · Hiiumaa'))c.culturePath=['希乌马岛',leaf];
  }
  const places=locate(regions,leaf,reference||refs[leaf]).filter(Boolean);
  if(c?.id==='knk'&&contexts.has(record.id.split('-').at(-1))){
    for(const place of places)place.caption='相关地区参照';
  }
  if(places.length&&!record.source.regionHref){
    record.source.places=[...(record.source.places||[]),...places];
  }
  record.tagIds=[...new Set([...record.tagIds.filter(id=>!id.startsWith('doll-culture-')),...dollTags(record).map(t=>t.id)])];
  return record;
}
