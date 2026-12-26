import {plaidsBook,plaidsAlbum,plaidsPDF,yarns,plaids} from '../experience/plaid/hickman.js';

import {swatches} from '../experience/plaid/hickman-alignment.js';
import {comparisonImage} from './sett-comparison.js';

const scan=p=>'/assets/patterns/hickman/scan-'+p.key+'.jpg';
function swatch(p,detail=false){
  return comparisonImage(p.preset,`<img ${detail?'':'loading="lazy"'} width="600" height="600" src="${p.cover}" alt="${detail?p.name+' 色序模拟':''}">`,detail,
    {scan:scan(p),crop:swatches[p.key].slice(0,3)});
}
const weaveNames={plain:'平纹',twill:'2/2 斜纹',oxford:'四综混合踏序',dundee:'双经双纬局部并线'};
export function plaidGallery(nodes){
  return `<div class="sett-gallery">${nodes.map(({plaid:p})=>`<a href="#/asset/${p.id}">
    ${swatch(p)}<strong lang="en">${p.key}　${p.name}</strong>
    <small>${p.number===22?'色序示意':weaveNames[p.weave]} · PDF 第 ${p.page} 页</small></a>`).join('')}</div>`;
}
function sequence(title,code,unit){
  const bands=code.split(' ').map(token=>{
    const [,key,value]=/^([A-Z]+)(\d+)$/.exec(token);
    const [name,color]=yarns[key];
    return {name,color,n:Number(value)};
  });
  return `<h3>${title}　${bands.reduce((s,b)=>s+b.n,0)} ${unit}</h3>
    <div class="sett-strip" aria-hidden="true">${bands.map(b=>`<i style="flex:${b.n};background:${b.color}"></i>`).join('')}</div>
    <div class="sett-tokens">${bands.map(b=>`<span><i style="background:${b.color}"></i>${b.name} ${b.n}</span>`).join('')}</div>`;
}
export function plaidPlate(p,reference){
  const source={record_id:plaidsBook,site_id:'arizona-weaving',title:'Plaids',author:'Elmer Wallace Hickman',url:p.url,pages:'PDF 第 '+p.page+' 页'};
  const previous=plaids[p.number-2],next=plaids[p.number];
  return `<article class="folio-plate" data-pattern-browser><h1 lang="en">${p.key}　${p.name}</h1>
    <p><a href="#/asset/${plaidsBook}"><i>Plaids</i></a>　<a href="${p.url}" target="_blank" rel="noopener noreferrer">PDF 第 ${p.page} 页 · ${p.number%2?'上':'下'}图 ↗</a></p>
    <div class="sett-sheet">
      <div class="folio-comparison">${swatch(p,true)}
      <details><summary>完整贴样</summary><a href="${p.url}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${scan(p)}" alt="${p.name} 原书织样"></a></details></div>
      <section data-ai-section="${p.id}:draft"><h2>经纬配方</h2>
      <p>${p.material}　经密 ${p.epi} 根／英寸　${p.number===22?'六踏板，平纹占位':weaveNames[p.weave]}</p>
      <p>预览依贴样的色带位置和扫描色调整。${p.number===10?'图中藏蓝各五组，下列配方各四组。':p.number===4?'预览按贴样收窄白带。':''}</p>
      ${p.note?`<p>${p.note}</p>`:''}
      <a class="btn" href="#/experience/plaid?preset=${p.preset}">在格纹生成器中打开</a>
      ${sequence('经线',p.warp,'根')}${sequence('纬线',p.weft,'梭')}
      <p><a href="${plaidsPDF}#page=14" target="_blank" rel="noopener noreferrer">Tabby Talk　原书织造说明 ↗</a></p>
      ${reference?.(source)||''}</section>
    </div><nav aria-label="翻阅织样">${previous?`<a href="#/asset/${previous.id}">← ${previous.name}</a>`:''}
    <a href="#/asset/${plaidsAlbum}">全部织样</a>
    ${next?`<a href="#/asset/${next.id}">${next.name} →</a>`:''}</nav></article>`;
}
