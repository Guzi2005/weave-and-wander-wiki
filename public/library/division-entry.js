import {locality,mappedCounty,mapSource} from './localities.js';
import {chinaChildren,chinaDivision,loadChinaChildren} from './china-prefectures.js';
import {sichuanDivision,fitDivisionProjection,mountDivisionMap} from './sichuan-divisions.js';
import {guizhouDivision,guizhouTown,mountGuizhouDivisionMap} from './guizhou-divisions.js';
import {installMapInfo} from './map-information.js';
import {divisionCredit} from './archive-date.js';

const rowFor=id=>sichuanDivision(id)||guizhouDivision(id)||chinaDivision(id);
// Offsets in the 480 × 360 county view only. Leave the geographic anchors intact.
const yuyaoOffsets={
  '330281002':[0,-2],'330281004':[1,-8],'330281005':[8,-5],'330281006':[-6,4],
  '330281101':[-4,3],'330281106':[6,5],'330281108':[-12,1],
  '330281109':[-4,1],'330281110':[4,0],'330281113':[-3,7]
};
function figureFor(group,selected){
  const fig=document.createElement('figure');
  fig.className='sc-division-map';
  fig.dataset.scGroup=group;fig.dataset.scSelected=selected;
  fig.innerHTML='<div data-sc-shapes role="status">正在读取边界…</div>'+divisionCredit(group);
  return fig;
}

async function paint(fig,pathFor,focus='',town=null){
  const group=fig.dataset.scGroup;
  const slot=fig.querySelector('[data-sc-shapes]');
  const local=mappedCounty(group);
  if(local)fig.querySelector('figcaption').innerHTML=(group==='330281'?'乡镇街道':'相关乡镇街道')+
    '（示意） · <a href="'+mapSource+'">china_geo_data</a>，<a href="https://github.com/modood/Administrative-divisions-of-China">统计区划代码（2023）</a>';
  installMapInfo(fig);
  if(!focus&&['511100','513400'].includes(group))return mountDivisionMap(fig,pathFor);
  if(!focus&&['520000','522700'].includes(group))return mountGuizhouDivisionMap(fig,pathFor);
  try{
    const {features}=await loadChinaChildren(group);
    const areas=focus?features.filter(f=>String(f.properties.adcode)===focus):features;
    // A partial township index needs the county outline for context.
    if(local&&!focus&&group!=='330281'){
      const county=await loadChinaChildren(rowFor(group).parent);
      const outline=county.features.find(f=>String(f.properties.adcode)===group);
      if(outline)areas.unshift(outline);
    }
    if(!areas.length)throw Error('no geometry');
    const project=fitDivisionProjection(areas);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 480 360');
    svg.setAttribute('aria-label',focus?'本区范围':'行政区划');
    const labels=[];
    for(const feature of areas){
      const {name,adcode,label,center,centroid}=feature.properties;
      const id=String(adcode);
      const a=document.createElementNS(svg.namespaceURI,'a');
      a.setAttribute('href','#/region/'+id);
      a.setAttribute('aria-label',name);
      const selected=id===fig.dataset.scSelected;
      if(selected)a.setAttribute('aria-current','page');
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('fill-rule','evenodd');
      path.setAttribute('d',pathFor(feature.geometry,project));
      const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=name;
      a.append(title,path);
      if((!local||id!==group)&&(label||center||centroid)&&(selected||(!fig.dataset.scSelected&&!town))){
        const [x,y]=project(label||centroid||center);
        const text=document.createElementNS(svg.namespaceURI,'text');
        const [dx,dy]=group==='330281'&&!focus&&!selected&&yuyaoOffsets[id]||[0,0];
        text.setAttribute('text-anchor','middle');text.setAttribute('x',x+dx);text.setAttribute('y',y+dy);
        text.textContent=name;
        // Labels may be offset onto a neighbouring polygon. Keep the name's own destination.
        text.style.pointerEvents='auto';
        if(local){
          const link=a.cloneNode(false);
          link.setAttribute('tabindex','-1');
          link.append(text);
          labels.push(link);
        }else a.append(text);
      }
      svg.append(a);
    }
    svg.append(...labels);
    if(town){
      const [x,y]=project(town.coordinates);
      const mark=document.createElementNS(svg.namespaceURI,'circle');
      mark.setAttribute('class','sc-town-dot');mark.setAttribute('cx',x);mark.setAttribute('cy',y);mark.setAttribute('r',6);
      svg.append(mark);
    }
    slot.replaceChildren(svg);
  }catch{slot.textContent='暂时无法加载区划边界。';}
}

// Keep the full directory for the index. Entry pages reuse the national
// projection (including the inset) or render just their parent's divisions.
function interactiveCover(root,id){
  const slot=document.createElement('div');
  slot.className='region-cover-map division-cover';
  slot.dataset.coverCountry='china';
  slot.dataset.coverDivision=id;
  slot.setAttribute('aria-label','行政区划');
  const header=document.createElement('header');
  header.className='region-cover local-division-cover';
  header.innerHTML='<div class="region-cover-legend" aria-label="图例"></div><div class="region-cover-switch"></div>';
  header.prepend(slot);
  root.prepend(header);
  const unit=locality(id)?.parent||id;
  slot.insertAdjacentHTML('beforeend',divisionCredit(chinaChildren(unit).length?unit:rowFor(unit)?.parent||unit));
  const caption=slot.querySelector('figcaption');
  caption.insertAdjacentHTML('beforeend','<br>乡镇街道（示意） · <a href="'+mapSource+'">china_geo_data</a>');
  slot.classList.add('division-atlas');
  installMapInfo(slot);
}

export function divisionLayout(host,id,knowledge,pathFor){
  const root=host.querySelector('.rm-article'),shell=host.querySelector('.rm-shell');
  const sidebar=host.querySelector('.rm-sidebar');
  sidebar.querySelector('.parent-location')?.remove();
  const province=knowledge?.provinceMap.has(id);
  const place=locality(id);
  const town=guizhouTown(id),row=place||town||rowFor(id);
  const active=!!(province||row);
  shell.classList.toggle('division-entry',active);
  shell.classList.toggle('province-entry',!!province);
  if(!active)return;
  if(place){
    const unit=locality(place.parent)||place;
    const county=rowFor(unit.parent);
    const group=unit.mapped?county.id:county.parent;
    const selected=unit.mapped?unit.id:county.id;
    const parent=figureFor(group,selected);
    parent.classList.add('parent-location');
    sidebar.append(parent);
    paint(parent,pathFor);
    if(unit.mapped)interactiveCover(root,selected);
    return;
  }
  if(province){
    const slot=shell.querySelector('.rm-map-wrap');
    if(!slot.querySelector('.map-information')){
      slot.insertAdjacentHTML('beforeend',divisionCredit('100000'));
      installMapInfo(slot);
    }
  }else{
    const county=town&&rowFor(town.parent);
    const parent=figureFor(county?county.parent:row.parent,town?'':id);
    parent.classList.add('parent-location');
    sidebar.append(parent);
    paint(parent,pathFor,county?.id,town);
  }
  const old=root.querySelector('.sc-schemes,.sc-division-section');
  const existing=old?.querySelector('figure');
  const childMap=existing&&!existing.dataset.scSelected;
  const hasChildren=chinaChildren(id).length>0;
  if(!childMap)old?.remove();
  if(town){
    const located=figureFor(rowFor(town.parent).parent,'');
    located.classList.add('division-cover');
    located.querySelector('figcaption').insertAdjacentHTML('beforeend','<br>镇政府驻地 · <a href="'+town.source.url+'">'+town.source.publisher+'</a>');
    root.prepend(located);
    paint(located,pathFor,town.parent,town);
    return;
  }
  const focus=childMap||hasChildren||mappedCounty(id)?'':id;
  if(focus&&!row?.parent)return;
  const main=childMap?existing:figureFor(focus?row.parent:id,'');
  const cover=old?.matches('.sc-schemes')?old:main;
  if(cover===main)old?.remove();
  cover.classList.add('division-cover');
  const source=root.querySelector('p.sc-division-source');
  if(source&&chinaDivision(id)&&!guizhouDivision(id)){
    if(row.parent==='710000')main.querySelector('figcaption').innerHTML=source.innerHTML;
    source.remove();
  }
  if(cover!==main){
    // Keep Liangshan's source-specific schemes and their overlapping county
    // markers available alongside the national map layers.
    const details=document.createElement('details');
    details.innerHTML='<summary>凉山服饰三式与地方七支</summary>';
    cover.replaceWith(details);
    details.append(cover);
    paint(main,pathFor);
  }else main.remove();
  interactiveCover(root,id);
}
