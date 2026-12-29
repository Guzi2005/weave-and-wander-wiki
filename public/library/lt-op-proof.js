import rows from './lt-op-grid.json' with {type:'json'};
import {ltSheet,opSheet,opLayout,plateDir} from './lt-op-sources.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {lineIcon} from './line-icons.js?v=download-types';

const labels={
  'lt-10-17':'penkialangis kryžiukas','lt-10-19':'grėbliukinis kryžius','lt-10-25':'žvaigždinis vėžlelis',
  'op-06-a':'主花','op-06-b':'小花枝','op-06-c':'中叶','op-06-d':'三瓣叶'
};
export const proofId=key=>'WW-PAT-PROOF-'+key.toUpperCase();
const href=key=>'#/asset/'+proofId(key);
const svg=key=>plateDir+key+'.svg';
const lt=key=>key.startsWith('lt-');
const code=key=>key.split('-').at(-1).toUpperCase();
function thumb(row,selected){
  const [key,box]=row;
  const file=(lt(key)?ltSheet:opSheet).media[0];
  return `<a href="${href(key)}" ${key===selected?'aria-current="page"':''} title="${labels[key]}"><span class="lop-thumb">
    <img src="${svg(key)}" alt="${labels[key]}">
    <svg viewBox="${box.join(' ')}" aria-hidden="true"><image width="${file.width}" height="${file.height}" href="${file.path}"/></svg>
    </span><span>${code(key)}</span></a>`;
}
function reference(sheet){
  return `<template data-source-site><div class="rm-toc-site by-scan"><small>参考图</small><a href="#/asset/${sheet.id}"><img src="${sheet.media[0].path}" alt=""><span>${sheet.source.pages}</span></a></div></template>`;
}
export function proofPage(slug,sourceFooter){
  const row=rows.find(([k])=>proofId(k)===slug);
  if(!row)return null;
  const [key,[x,y,w,h],unit,uncertain=[],bounds]=row;
  const grid=lt(key),sheet=grid?ltSheet:opSheet,file=sheet.media[0];
  const title=grid?'立陶宛挑织带':'奥波莱刺绣';
  const name=(grid?'表 10　'+code(key):'wzór_06　'+code(key))+' · '+labels[key];
  const info=grid?unit[0].length+' 列 × '+unit.length+' 行':'原生矢量 · '+unit+' 个绘制对象';
  const marks=uncertain.map(([col,r])=>{
    const [left,top,width,height]=bounds;
    const cw=width/unit[0].length,ch=height/unit.length;
    return `<rect x="${left+col*cw}" y="${top+r*ch}" width="${cw}" height="${ch}"><title>第 ${r+1} 行，第 ${col+1} 列</title></rect>`;
  }).join('');
  return breadcrumbHTML(['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],'叠合审核')+
    `<link rel="stylesheet" href="/library/lt-op-proof.css">
    <article class="lop" data-pattern-browser>
      <header><h1>${title}<small>叠合审核</small></h1><a class="ap-download-icon" href="${svg(key)}" download="${key}.svg" aria-label="下载 SVG" title="下载 SVG">${lineIcon('download')}</a></header>
      <nav aria-label="审核样本">${[true,false].map(g=>`<div><b>${g?'立陶宛 · 表 10':'奥波莱 · 06'}</b>${rows.filter(([k])=>lt(k)===g).map(r=>thumb(r,key)).join('')}</div>`).join('')}</nav>
      <div class="lop-caption"><strong>${name}</strong><span>${info}</span></div>
      <div class="lop-frame" data-mode="mix" tabindex="0" aria-label="悬停查看原图，按住空格或触摸查看原图">
        <div class="lop-art">
          <svg class="lop-original" viewBox="${x} ${y} ${w} ${h}" aria-label="原图局部"><image width="${file.width}" height="${file.height}" href="${file.path}"/></svg>
          <div class="lop-vector"><img src="${svg(key)}" alt="${name}"></div>
          <svg class="lop-marks" viewBox="0 0 ${w} ${h}" hidden>${marks}</svg>
        </div>
      </div>
      <div class="lop-tools"><div>${[['src','原图'],['mix','叠合'],['vec','矢量'],['diff','差异']].map(([id,t])=>`<button type="button" data-mode="${id}" aria-pressed="${id==='mix'}">${t}</button>`).join('')}</div>
      <label>矢量<input type="range" min="0" max="100" value="50"><output>50%</output></label>
      <select aria-label="放大倍数">${[1,1.5,2,3,4,6].map(z=>`<option value="${z}">${z}×</option>`).join('')}</select></div>
      <div class="lop-hint"><span>悬停看原图 · 放大后可拖动 · 差异模式下相同处为白色</span>
      ${marks?`<label><input type="checkbox">标出 ${uncertain.length} 处对称校正</label>`:''}</div>
      ${reference(sheet)}${grid?'':reference(opLayout)}${sourceFooter?.(sheet.source)||''}
    </article>`;
}
export function mountProof(root){
  const frame=root.querySelector('.lop-frame'),art=frame.firstElementChild;
  const box=art.querySelector('svg').viewBox.baseVal;
  art.style.aspectRatio=box.width+'/'+box.height;
  art.style.setProperty('--ratio',box.width/box.height);
  const input=root.querySelector('input[type=range]'),zoom=root.querySelector('select');
  const buttons=root.querySelectorAll('button[data-mode]');
  function mode(id){
    frame.dataset.mode=id;
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.mode===id));
    const t=id==='src'?0:id==='vec'?100:input.value;
    root.querySelector('output').value=id==='diff'?'—':t+'%';
    frame.style.setProperty('--alpha',t/100);
  }
  buttons.forEach(b=>b.onclick=()=>mode(b.dataset.mode));
  input.oninput=()=>mode('mix');
  const marks=root.querySelector('input[type=checkbox]');
  if(marks)marks.onchange=()=>root.querySelector('.lop-marks').toggleAttribute('hidden',!marks.checked);
  let scale=1,x=0,y=0,drag;
  function move(){
    const clamp=(v,a)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,a/2));
    x=clamp(x,art.offsetWidth*scale-frame.clientWidth);
    y=clamp(y,art.offsetHeight*scale-frame.clientHeight);
    art.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    frame.classList.toggle('zoomed',scale>1);
  }
  zoom.onchange=()=>{scale=Number(zoom.value);move()};
  frame.onpointerdown=e=>{
    frame.setPointerCapture(e.pointerId);
    drag=[e.clientX-x,e.clientY-y];
    frame.classList.add('held');
  };
  frame.onpointermove=e=>{
    if(!drag||scale===1)return;
    x=e.clientX-drag[0];y=e.clientY-drag[1];move();
    frame.classList.add('moving');
  };
  frame.onlostpointercapture=frame.onblur=()=>{drag=null;frame.classList.remove('held','moving')};
  frame.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();frame.classList.add('held')}};
  frame.onkeyup=()=>frame.classList.remove('held');
  mode('mix');
}
