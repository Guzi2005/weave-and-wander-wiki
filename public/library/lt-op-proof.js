import {languageText} from './web-reference.js';
import {bookId,pdf,regions,types,nativeRegions,regionLink,printInkFilter,references,mountNotes} from './lt-xix.js';
import alternates from './lt-alternates.json' with {type:'json'};
import {patternTool} from './pattern-heading.js';
import {names,commentary} from './tumenas-motifs.js';
import rows from './lt-op-grid.json' with {type:'json'};
import {cataloguedLT,regionalTypes,op17Sheet,op17Layout,op18Sheet,op18Layout,op19Sheet,op19Layout,op20Sheet,op20Layout,ltSheet,opSheet,opLayout,op08Sheet,op08Layout,op10Sheet,op10Layout,op12Sheet,op12Layout,op14Sheet,op14Layout,op16Sheet,op16Layout,plateDir,labels,plateNames} from './lt-op-sources.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {lineIcon} from './line-icons.js?v=download-types';

export const proofId=key=>'WW-PAT-PROOF-'+key.toUpperCase();
const href=key=>'#/asset/'+proofId(key);
const svg=key=>plateDir+key+'.svg';
const lt=key=>key.startsWith('lt-');
const code=key=>key.split('-').at(-1).toUpperCase();
const approved=new Set(rows.map(([key])=>key).filter(k=>lt(k)?cataloguedLT.includes(code(k)):/^op-(06|08|10|12|14|16|17|18|19|20)-/.test(k)));
const groupFor=k=>lt(k)?(approved.has(k)?'已收录':'待审'):k.slice(3,5);
const opPlates=new Map([['06',[opSheet,opLayout]],['08',[op08Sheet,op08Layout]],['10',[op10Sheet,op10Layout]],
  ['12',[op12Sheet,op12Layout]],['14',[op14Sheet,op14Layout]],['16',[op16Sheet,op16Layout]],
  ['17',[op17Sheet,op17Layout]],['18',[op18Sheet,op18Layout]],['19',[op19Sheet,op19Layout]],['20',[op20Sheet,op20Layout]]]);
const sheetFor=key=>lt(key)?ltSheet:opPlates.get(key.slice(3,5))[0];
// The bounding box for 19-C intersects a petal from the row above.
function sourceImage(key,file,slot){
  const crop=key==='op-19-c';
  const id='lop-isolate-'+slot;
  return (crop?`<defs><clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="M532 1880H840V2020H1636V2748H532Z"/></clipPath></defs>`:'')+
    `<image width="${file.width}" height="${file.height}" href="${file.path}"${crop?' clip-path="url(#'+id+')"':''}/>`;
}
function thumb(row,selected){
  const [key,box]=row;
  const file=sheetFor(key).media[0];
  return `<a href="${href(key)}" ${key===selected?'aria-current="page"':''} title="${labels[key]}"><span class="lop-thumb">
    <img src="${svg(key)}" alt="${labels[key]}">
    <svg viewBox="${box.join(' ')}" aria-hidden="true">${sourceImage(key,file,'thumb')}</svg>
    </span><span>${code(key)}</span></a>`;
}
function reviewNav(key){
  const active=groupFor(key);
  const groups=['待审','已收录',...opPlates.keys()].map(group=>{
    const list=rows.filter(([k])=>groupFor(k)===group).sort(([a],[b])=>a.localeCompare(b));
    return {group,list};
  }).filter(({group,list})=>list.length&&(group===active||lt(list[0][0])||!approved.has(list[0][0])));
  const selected=groups.find(g=>g.group===active);
  return `<nav aria-label="审核样本"><div class="lop-tabs">${groups.map(({group,list})=>
    `<a href="${href(group===active?key:list[0][0])}" ${group===active?'aria-current="true"':''}>${opPlates.has(group)?'奥波莱 '+group:'表 10 · '+group}<small>${list.length}</small></a>`).join('')}</div>
    <div class="lop-samples">${selected.list.map(row=>thumb(row,key)).join('')}</div></nav>`;
}
const positions={"lt-10-04":"下","lt-10-05":"上","lt-10-06":"下","lt-10-08":"横向","lt-10-09":"左","lt-10-11":"上","lt-10-18":"右","lt-10-20":"上","lt-10-33":"上","lt-10-37":"上","lt-10-29":"上"};
export const albums=[
  {id:'WW-PAT-LT-10',title:'立陶宛挑织带',foreign:'Lietuvių rinktinės juostos',lang:'lt',sheet:ltSheet},
  {id:'WW-PAT-PL-OPOLE',title:'奥波莱刺绣',foreign:'Hafty opolskie',lang:'pl',sheet:opSheet}
];
function motifData(key,unit){
  const number=code(key),type=types[regionalTypes[number]-1];
  const cells=unit.lines?alternates[key][0]:unit;
  const distribution=(type?.values||[]).map((share,i)=>({
    name:regions[i],native:nativeRegions[i],href:regionLink(i),share
  }));
  const regionHrefs=distribution.filter(d=>typeof d.share==='number').map(d=>d.href);
  return {tagIds:['world-440',...regionHrefs.map(href=>'lt-'+href.split('/').at(-1))],nameZh:plateNames[key][0],language:'lt',country:'world-440',table:10,number,
    source:ltSheet.source,related_ids:[ltSheet.id,ltSheet.source.record_id,bookId],
    regionalType:type,distribution,regionHrefs,
    variants:['grid','line'].map(kind=>{
      const primary=Boolean(unit.lines)===(kind==='line');
      return {kind,primary,file:primary?key:key+'-'+kind,
        label:kind==='grid'?'方格 · '+cells[0].length+' × '+cells.length:'折线'};
    })};
}

function distributionPanel(entry,refs){
  const t=entry.regionalType;
  if(!t)return `<section class="lop-distribution" data-ai-section="${entry.id}:distribution"><h2>区域分布${refs.cite('distribution')}</h2><p>表 XIX 没有单列这枚斜线。第 10 类图中有方格，对应论文第 11 号。</p></section>`;
  return `<section class="lop-distribution" data-ai-section="${entry.id}:distribution"><h2>区域分布${refs.cite('distribution')}</h2>
    <p>表 XIX · ${t.no}　${t.zh}　${languageText(t.lt,'lt')}</p>
    ${t.folk?'<p>民间称谓　'+names(t)+refs.cite('distribution')+'</p>':''}
    ${commentary(t.no,refs.page)}
    <dl>${entry.distribution.map(({name,native,href,share})=>{
      const present=typeof share==='number';
      const label=name+'<small lang="lt">'+native+'</small>';
      return '<div><dt>'+(present?'<a href="'+href+'">'+label+'</a>':label)+'</dt><dd>'+(present?share+'%':share??'空白')+'</dd></div>';
    }).join('')}</dl>
    <small>按专著中的对应图形列出各区纹样变体占比。横杠照录原表。</small>
  </section>`;
}

function repeatFigure(entry,review){
  if(entry.number!=='36')return '';
  const file=ltSheet.media[0],unit='lt-10-36-repeat';
  const stack=draw=>[0,200,400].map(draw).join('');
  return `<figure class="lop-repeat"><div class="lop-frame" data-mode="${review?'mix':'vec'}" tabindex="0" aria-label="纵向三连拼，按空格对照原图局部的重复">
    <div class="lop-art">
      <svg class="lop-original" viewBox="0 0 122 600" aria-label="原图单循环重复三次">
        ${stack(y=>`<svg y="${y}" width="122" height="200" viewBox="2346 1376 122 200" overflow="hidden"><image width="${file.width}" height="${file.height}" href="${file.path}"/></svg>`)}
      </svg>
      <svg class="lop-vector" viewBox="0 0 122 600" aria-label="折线单循环重复三次">
        ${stack(y=>`<image y="${y}" width="122" height="200" href="${svg(unit)}"/>`)}
      </svg>
    </div></div>
    <figcaption>纵向 × 3 <a class="ap-download-icon" href="${svg(unit)}" download="${unit}.svg" aria-label="下载单循环 SVG" title="下载单循环 SVG">${lineIcon('download')}</a></figcaption>
  </figure>`;
}
function pair(entry,original,w,h,marks,review){
  return printInkFilter+'<div class="lop-pair">'+entry.variants.map(({kind,file,label})=>
    `<figure data-variant="${kind}" data-file="${file}"><div class="lop-frame" data-mode="${review?'mix':'vec'}" tabindex="0" aria-label="${label}，按空格查看原图">
      <div class="lop-art">${original}<div class="lop-vector"><img src="${svg(file)}" alt="${entry.nameZh} · ${label}"></div>
        ${kind==='grid'?`<svg class="lop-marks" viewBox="0 0 ${w} ${h}" hidden>${marks}</svg>`:''}
      </div></div><figcaption>${label}
        <a class="ap-download-icon" href="${svg(file)}" download="${file}.svg" aria-label="下载${label} SVG" title="下载${label} SVG">${lineIcon('download')}</a>
      </figcaption></figure>`).join('')+repeatFigure(entry,review)+'</div>'+proofTools();
}

export const accepted=rows.filter(([key])=>approved.has(key)).map(([key,,unit])=>{
  const album=albums[lt(key)?0:1];
  const [zh,native]=plateNames[key];
  const shortTitle=(lt(key)?code(key):key.slice(3,5)+' '+code(key))+'　'+zh;
  return {id:album.id+'-'+(!lt(key)&&!key.startsWith('op-06-')?key.slice(3,6):'')+code(key),parent:album.id,title:shortTitle+' · '+native,shortTitle,native,
    cover:svg(key),stamp:key,plateKey:key,...(lt(key)?motifData(key,unit):{tagIds:album.sheet.tagIds})};
});
function reference(sheet){
  return `<template data-source-site><div class="rm-toc-site by-scan lop-reference"><small>参考图</small><a href="#/asset/${sheet.id}"><img src="${sheet.media[0].path}" alt="${sheet.title}"></a></div></template>`;
}
export function plateReferences(sheet,sourceFooter){
  const layout=[...opPlates.values()].find(([page])=>page===sheet)?.[1];
  return reference(sheet)+(layout?reference(layout):'')+(sourceFooter?.({...sheet.source,hidePageLabel:true})||'');
}
export function proofPage(slug,sourceFooter,entry){
  const row=rows.find(([k])=>proofId(k)===slug);
  if(!row)return null;
  const [key,[x,y,w,h],unit,uncertain=[],bounds]=row;
  const group=key.slice(3,5);
  const grid=lt(key),sheet=sheetFor(key),file=sheet.media[0];
  const title=grid?'立陶宛挑织带':'奥波莱刺绣';
  const number=grid?'表 10　'+code(key):'wzór_'+group+'　'+code(key);
  const name=number+' · '+labels[key];
  const [zh,native]=plateNames[key];
  const motif=grid?(entry||{...motifData(key,unit),id:slug}):null;
  const original=`<svg class="lop-original" viewBox="${x} ${y} ${w} ${h}" aria-label="原图局部">${sourceImage(key,file,'proof')}</svg>`;
  const t=motif?.regionalType;
  const check=grid&&!entry ? ({
    '06':'左侧两处回折和右侧两处斜枝分别按同一竖线削平，上下保留方端。',
    '08':'菱形和斜枝之间留短平肩，高度较前稿缩小约 10%，保留 45° 斜线。',
    '09':'四层折线中最上层保留方端，以下三层左右对齐竖切。',
    '10':'中央斜带上下水平削平，与两侧各九枚方点齐边。',
    '11':'四个菱孔等距排列，外框及两端斜枝在上下两条水平线上截平。',
    '15':'左右四枝在纵向边界截平，保留上下两处折线孔和中心小孔。',
    '20':'四齿中左下齿竖切，右上转角削平，斜柄底端对齐水平截口。',
    '21':'左右外缘沿两条竖线截平，保留中间斜向细缝及内侧的直角钩。',
    '36':'折线按 200 像素纵向循环。右栏重复同一段原图与折线各三次，可下载单循环。'
  })[code(key)] : '';

  const citations=grid&&{
    plate:[29,'第 28–29 页，表 10，第 '+motif.number+' 号',true],
    distribution:!t?[82,'第 82–84 页，表 XIX，第 10 类']:[t.page+1,'第 '+(t.page+1)+' 页，表 XIX，第 '+t.no+' 类']
  };
  const refs=grid&&references(citations);
  if(refs)refs.page=(a,b=a)=>{
    const label=a===b?a:a+'–'+b;
    citations[label]=[a,'第 '+label+' 页'];
    return refs.cite(label);
  };
  const caption=grid?motif.number+'　'+zh+' <span class="lop-native">'+languageText(native,'lt')+'</span>':`${number} · ${zh} <span lang="${grid?'lt':'pl'}">${native}</span>`;
  const info=grid?'':'原生矢量 · '+unit+' 个绘制对象';
  const [other,corrections=[],area]=alternates[key]||[];
  const cells=unit.lines?other:unit;
  const marks=[...uncertain,...corrections].map(([col,r])=>{
    const [left,top,width,height]=bounds||area;
    const cw=width/cells[0].length,ch=height/cells.length;
    return `<rect x="${left+col*cw}" y="${top+r*ch}" width="${cw}" height="${ch}"><title>第 ${r+1} 行，第 ${col+1} 列</title></rect>`;
  }).join('');
  return (entry?'':breadcrumbHTML(['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],'叠合审核'))+
    `<link rel="stylesheet" href="/library/lt-op-proof.css">
    <article class="lop" data-pattern-browser data-plate="${grid?'lt':'op'}">
      <header><h1>${entry?caption:title+'<small>叠合审核</small>'}</h1><div class="by-actions">${entry?patternTool('pattern',key):''}${grid?'':`<a class="ap-download-icon" href="${svg(key)}" download="${key}.svg" aria-label="下载 SVG" title="下载 SVG">${lineIcon('download')}</a>`}</div></header>
      ${entry?'':`${reviewNav(key)}
      <div class="lop-caption"><strong>${caption}</strong>${grid?'':'<span>'+info+'</span>'}</div>`}
      ${grid?`<link rel="stylesheet" href="/library/lt-xix.css">
        <div class="lop-meta"><a href="#/region/world-440">立陶宛</a> · <a href="#/asset/WW-PAT-LT-10">挑织带</a>　Vytautas Tumėnas · 2003 · 表 10${positions[key]?' · '+positions[key]+'图':''}${refs.cite('plate')}</div>`:''}
      ${grid?pair(motif,original,w,h,marks,!entry):proofFrame({original,cover:svg(key),name,w,h,marks,vectorOnly:entry})}
      <div class="lop-hint"><span>悬停看原图 · 放大后可拖动 · 差异模式下相同处为白色</span>
      ${!grid&&!entry?'<span>构件名为中波双语描述，原书按图号著录。</span>':''}
      ${marks?`<label><input type="checkbox">标出 ${uncertain.length+corrections.length} 处对称校正</label>`:''}</div>
      ${check?`<small class="lop-check">${check}${refs.cite('plate')}${t?refs.cite('distribution'):''}</small>`:''}
      ${grid?distributionPanel(motif,refs)+refs.end()+(sourceFooter?.({record_id:bookId,url:pdf+'#page='+(t?.page||81),pages:t?'表 XIX，第 '+t.no+' 类':'表 XIX'})||''):''}
      ${plateReferences(sheet,sourceFooter)}
    </article>`;
}
export function proofFrame({original,cover,name,w,h,marks='',vectorOnly=false}){
  return `<div class="lop-frame" data-mode="${vectorOnly?'vec':'mix'}" tabindex="0" aria-label="悬停查看原图，按住空格或触摸查看原图">
        <div class="lop-art">
          ${original}
          <div class="lop-vector"><img src="${cover}" alt="${name}"></div>
          <svg class="lop-marks" viewBox="0 0 ${w} ${h}" hidden>${marks}</svg>
        </div>
      </div>
      ${proofTools()}`;
}
function proofTools(){
  return `<div class="lop-tools"><div>${[['src','原图'],['mix','叠合'],['vec','矢量'],['diff','差异']].map(([id,t])=>`<button type="button" data-mode="${id}" aria-pressed="${id==='mix'}">${t}</button>`).join('')}</div>
      <label>矢量<input type="range" min="0" max="100" value="50"><output>50%</output></label>
      <select aria-label="放大倍数">${[1,1.5,2,3,4,6].map(z=>`<option value="${z}">${z}×</option>`).join('')}</select></div>`;
}
export function mountProof(root,signal){
  if(root.querySelector('.lt-tip'))mountNotes(root,signal);
  const frames=root.querySelectorAll('.lop-frame');
  const frame=frames[0];
  const input=root.querySelector('input[type=range]'),zoom=root.querySelector('select');
  const buttons=root.querySelectorAll('button[data-mode]');
  function mode(id){
    if(id==='mix'&&frame.dataset.mode!=='mix'&&(+input.value===0||+input.value===100))input.value=50;
    frames.forEach(f=>f.dataset.mode=id);
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.mode===id));
    const t=id==='src'?0:id==='vec'?100:input.value;
    if(id!=='diff')input.value=t;
    root.querySelector('output').value=id==='diff'?'—':t+'%';
    frames.forEach(f=>f.style.setProperty('--alpha',t/100));
  }
  buttons.forEach(b=>b.onclick=()=>mode(b.dataset.mode));
  input.oninput=()=>{frame.dataset.mode='mix';mode('mix')};
  const marks=root.querySelector('input[type=checkbox]');
  if(marks)marks.onchange=()=>root.querySelector('.lop-marks').toggleAttribute('hidden',!marks.checked);
  const moves=Array.from(frames,bindFrame);
  zoom.onchange=()=>moves.forEach(move=>move(Number(zoom.value)));
  mode(frame.dataset.mode);
}
function bindFrame(frame){
  const art=frame.firstElementChild,box=art.querySelector('svg').viewBox.baseVal;
  art.style.aspectRatio=box.width+'/'+box.height;
  art.style.setProperty('--ratio',box.width/box.height);
  let scale=1,x=0,y=0,drag;
  function move(){
    const clamp=(v,a)=>Math.sign(v)*Math.min(Math.abs(v),Math.max(0,a/2));
    x=clamp(x,art.offsetWidth*scale-frame.clientWidth);
    y=clamp(y,art.offsetHeight*scale-frame.clientHeight);
    art.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    frame.classList.toggle('zoomed',scale>1);
  }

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
  return z=>{scale=z;move()};
}
