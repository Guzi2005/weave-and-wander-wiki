import {chinaChildren,chinaDivision,loadChinaChildren} from './china-prefectures.js';
import {sichuanDivision,fitDivisionProjection,mountDivisionMap} from './sichuan-divisions.js';
import {guizhouDivision,guizhouTown,mountGuizhouDivisionMap} from './guizhou-divisions.js';
import {installMapInfo} from './map-information.js';
import {divisionCredit} from './archive-date.js';

const rowFor=id=>sichuanDivision(id)||guizhouDivision(id)||chinaDivision(id);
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
  installMapInfo(fig);
  if(!focus&&['511100','513400'].includes(group))return mountDivisionMap(fig,pathFor);
  if(!focus&&['520000','522700'].includes(group))return mountGuizhouDivisionMap(fig,pathFor);
  try{
    const {features}=await loadChinaChildren(group);
    const areas=focus?features.filter(f=>String(f.properties.adcode)===focus):features;
    if(!areas.length)throw Error('no geometry');
    const project=fitDivisionProjection(areas);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 480 360');
    svg.setAttribute('aria-label',focus?'本区范围':'行政区划');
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
      if((label||center||centroid)&&(selected||(!fig.dataset.scSelected&&!town))){
        const [x,y]=project(label||centroid||center);
        const text=document.createElementNS(svg.namespaceURI,'text');
        text.setAttribute('text-anchor','middle');text.setAttribute('x',x);text.setAttribute('y',y);
        text.textContent=name;a.append(text);
      }
      svg.append(a);
    }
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
export function divisionLayout(host,id,knowledge,pathFor){
  const root=host.querySelector('.rm-article'),shell=host.querySelector('.rm-shell');
  const sidebar=host.querySelector('.rm-sidebar');
  sidebar.querySelector('.parent-location')?.remove();
  const province=knowledge?.provinceMap.has(id);
  const town=guizhouTown(id),row=town||rowFor(id);
  const active=!!(province||row);
  shell.classList.toggle('division-entry',active);
  shell.classList.toggle('province-entry',!!province);
  if(!active)return;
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
  const focus=childMap||hasChildren?'':id;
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
  root.prepend(cover);
  paint(main,pathFor,focus);
}
