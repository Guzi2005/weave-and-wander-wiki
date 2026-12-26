import {adminByKey} from './adm1.js';
import {lineIcon} from './line-icons.js';
export function installMapInfo(figure){
  const credit=figure.querySelector('figcaption');
  if(!credit||credit.closest('.map-information'))return;
  const info=document.createElement('div');
  info.className='map-information';
  info.innerHTML='<button type="button" aria-label="地图来源与更新日期" aria-expanded="false">'+lineIcon('info-circle')+'</button>';
  const button=info.firstElementChild;
  figure.append(info);
  info.append(credit);
  let pinned=false;
  const show=visible=>{
    credit.hidden=!visible;
    button.setAttribute('aria-expanded',String(visible));
  };
  show(false);
  info.onpointerenter=e=>{if(e.pointerType==='mouse')show(true);};
  info.onpointerleave=()=>{if(!pinned)show(false);};
  button.onclick=()=>{pinned=!pinned;show(pinned);};
  info.onfocusout=e=>{if(!info.contains(e.relatedTarget)){pinned=false;show(false);}};
  info.onkeydown=e=>{if(e.key==='Escape'){pinned=false;show(false);button.focus();}};
}


const natural=['Natural Earth','https://www.naturalearthdata.com/downloads/10m-cultural-vectors/'];
const boundaries=['geoBoundaries','https://www.geoboundaries.org/'];
const baseSources={
  china:['DataV','https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json'],
  latvia:boundaries,russia:['OSM','https://www.openstreetmap.org/copyright','© OpenStreetMap contributors, Wambacher / geoBoundaries · ODbL 1.0'],
  japan:['国土交通省','https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-v3_1.html','N03 · 2025-01-01'],
  lithuania:['Registrų centras','https://www.arcgis.com/home/item.html?id=130d0bc3cf144fa5a09ea800b64bcc6d','Adresų registras · 2026-03 · CC BY 4.0']
};
export function layerSource(country,key,view,outline=false){
  if(view?.book)return [view.label,'#/asset/'+view.book.id,view.book.title+' · '+view.book.year];
  if(view?.url)return [view.label,view.url,view.note];
  if(country==='lithuania'&&key==='ethnic')return ['EKGT','https://www.ekgt.lt/etnografiniai-regionai/zemelapis/','核准更新 2025-05-13'];
  if(country==='china'&&key==='ethnic')return ['本站整理','#/regions','按地域条目归并行政单元'];
  const row=adminByKey[country];
  if(row?.source)return [row.credit.split(' · ')[0],row.source,row.credit];
  if(row?.key.startsWith('adm'))return [...natural,'Natural Earth 5.1.1 · 按图源版本展示'];
  return outline?natural:baseSources[country]||natural;
}
export function distributionInfo(ethnic,branch){
  if(branch?.cities&&branch.projects)return {
    title:'市级非遗记录（国家级非遗名录）',
    sources:branch.projects.map(([id,county])=>['花瑶挑花（'+county+'）','#/research/techniques/china/'+id])
  };
  if(!ethnic)return;
  const shortNames=new Map([
    ['国家民族事务委员会','国家民委'],
    ['国家民委中国民族语言文字应用研究院','国家民委'],
    ['黑龙江省人民政府（来源：省民宗委）','黑龙江省民宗委']
  ]);
  const refs=ethnic.fieldSources.distribution.map(id=>ethnic.sources.find(s=>s.id===id)).filter(Boolean);
  const names=[...new Set(refs.map(s=>shortNames.get(s.publisher)||s.publisher||s.title))];
  return {
    title:names.length?'主要分布（'+names.join('、')+'）':'主要分布',
    note:ethnic.distributionNote,
    localities:ethnic.distribution.flatMap(edge=>edge.localities||[]),
    sources:refs.map(s=>[s.title,s.url,s.published])
  };
}
export function updateMapInfo(host,[name,url,note],distribution){
  host.querySelector(':scope > .map-information')?.remove();
  const caption=document.createElement('figcaption');
  const a=document.createElement('a');
  a.href=url;a.textContent=name;
  if(url.startsWith('https:')){a.target='_blank';a.rel='noreferrer';}
  if(distribution?.sources.length){
    caption.append(distribution.title,' ');
    for(const [title,href,date] of distribution.sources){
      const link=document.createElement('a');
      link.href=href;link.textContent=title;
      if(href.startsWith('https:')){link.target='_blank';link.rel='noreferrer';}
      caption.append(link,date?' '+date:'',document.createElement('br'));
    }
    if(distribution.note)caption.append(distribution.note,document.createElement('br'));
    caption.append('行政区划底图 ');
  }
  caption.append(a);
  if(note)caption.append(' · '+note);
  host.append(caption);
  installMapInfo(host);
}
