import {languageText} from './web-reference.js';
import {bookId,pdf,regions,types,nativeRegions,regionLink,printInkFilter,references,mountNotes} from './lt-xix.js';
import alternates from './lt-alternates.json' with {type:'json'};
import {patternTool} from './pattern-heading.js';
import {bandNote,names,commentary,page as printPage} from './tumenas-motifs.js';
import rows from './lt-op-grid.json' with {type:'json'};
import {regionalTypes,ltSheet,opSheet,opLayout,op08Sheet,op08Layout,op10Sheet,op10Layout,op12Sheet,op12Layout,op14Sheet,op14Layout,op16Sheet,op16Layout,plateDir,labels,plateNames} from './lt-op-sources.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {lineIcon} from './line-icons.js?v=download-types';

export const proofId=key=>'WW-PAT-PROOF-'+key.toUpperCase();
const href=key=>'#/asset/'+proofId(key);
const svg=key=>plateDir+key+'.svg';
const lt=key=>key.startsWith('lt-');
const code=key=>key.split('-').at(-1).toUpperCase();
const firstBatch=new Set(['lt-10-17','lt-10-19','lt-10-25','op-06-a','op-06-b','op-06-c','op-06-d']);
const thirdBatch=new Set(['lt-10-01','lt-10-02','lt-10-22','op-10-a','op-10-b','op-10-c','op-10-d']);
const approved=new Set([...firstBatch,...thirdBatch,'op-12-a','op-12-b','op-12-c','op-12-d','op-08-a','op-08-b','op-08-c','op-08-d']);
const fourthBatch=new Set(['lt-10-03','lt-10-14','lt-10-23','op-12-a','op-12-b','op-12-c','op-12-d']);
const secondBatch=new Set(['lt-10-07','lt-10-24','lt-10-32','op-08-a','op-08-b','op-08-c','op-08-d']);
const batchNumber=k=>fourthBatch.has(k)?4:firstBatch.has(k)?1:thirdBatch.has(k)?3:secondBatch.has(k)?2:5;
const opPlates=new Map([['06',[opSheet,opLayout]],['08',[op08Sheet,op08Layout]],['10',[op10Sheet,op10Layout]],
  ['12',[op12Sheet,op12Layout]],['14',[op14Sheet,op14Layout]],['16',[op16Sheet,op16Layout]]]);
const sheetFor=key=>lt(key)?ltSheet:opPlates.get(key.slice(3,5))[0];
function thumb(row,selected){
  const [key,box]=row;
  const file=sheetFor(key).media[0];
  return `<a href="${href(key)}" ${key===selected?'aria-current="page"':''} title="${labels[key]}"><span class="lop-thumb">
    <img src="${svg(key)}" alt="${labels[key]}">
    <svg viewBox="${box.join(' ')}" aria-hidden="true"><image width="${file.width}" height="${file.height}" href="${file.path}"/></svg>
    </span><span>${code(key)}</span></a>`;
}
export const albums=[
  {id:'WW-PAT-LT-10',title:'立陶宛挑织带',foreign:'Lietuvių rinktinės juostos',lang:'lt',sheet:ltSheet},
  {id:'WW-PAT-PL-OPOLE',title:'奥波莱刺绣',foreign:'Hafty opolskie',lang:'pl',sheet:opSheet}
];
function motifData(key,unit){
  const number=code(key),type=types[regionalTypes[number]-1];
  const cells=unit.lines?alternates[key][0]:unit;
  const distribution=type.values.map((share,i)=>({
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
  return `<section class="lop-distribution" data-ai-section="${entry.id}:distribution"><h2>区域分布${refs.cite('distribution')}</h2>
    <p>表 XIX · ${t.no}　${t.zh}　${languageText(t.lt,'lt')}</p>
    ${t.folk?'<p>民间称谓　'+names(t)+printPage(t.page+1)+'</p>':''}
    ${commentary(t.no)}
    <dl>${entry.distribution.map(({name,native,href,share})=>{
      const present=typeof share==='number';
      const label=name+'<small lang="lt">'+native+'</small>';
      return '<div><dt>'+(present?'<a href="'+href+'">'+label+'</a>':label)+'</dt><dd>'+(present?share+'%':share??'空白')+'</dd></div>';
    }).join('')}</dl>
    <small>按专著中的对应图形列出各区纹样变体占比。横杠照录原表。</small>
  </section>`;
}

function pair(entry,original,w,h,marks){
  return printInkFilter+'<div class="lop-pair">'+entry.variants.map(({kind,primary,file,label})=>
    `<figure><div class="lop-frame" data-mode="vec" tabindex="0" aria-label="${label}，按空格查看原图">
      <div class="lop-art">${original}<div class="lop-vector"><img src="${svg(file)}" alt="${entry.nameZh} · ${label}"></div>
        ${kind==='grid'?`<svg class="lop-marks" viewBox="0 0 ${w} ${h}" hidden>${marks}</svg>`:''}
      </div></div><figcaption>${label}${primary?'':' · 试作'}
        <a class="ap-download-icon" href="${svg(file)}" download="${file}.svg" aria-label="下载${label} SVG" title="下载${label} SVG">${lineIcon('download')}</a>
      </figcaption></figure>`).join('')+'</div>'+proofTools();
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
  const batch=rows.filter(([k])=>batchNumber(k)===batchNumber(key));
  const group=key.slice(3,5);
  const sections=[...new Set(batch.map(([k])=>lt(k)?'lt':k.slice(3,5)))];
  const grid=lt(key),sheet=sheetFor(key),file=sheet.media[0];
  const title=grid?'立陶宛挑织带':'奥波莱刺绣';
  const number=grid?'表 10　'+code(key):'wzór_'+group+'　'+code(key);
  const name=number+' · '+labels[key];
  const [zh,native]=plateNames[key];
  const dual=entry?.variants;
  const original=`<svg class="lop-original" viewBox="${x} ${y} ${w} ${h}" aria-label="原图局部"><image width="${file.width}" height="${file.height}" href="${file.path}"/></svg>`;
  const t=entry?.regionalType;
  const refs=dual&&references({
    plate:[29,'第 29 页，表 10，第 '+entry.number+' 号',true],
    distribution:[t.page+1,'第 '+(t.page+1)+' 页，表 XIX，第 '+t.no+' 类']
  });
  const caption=dual?entry.number+'　'+zh+' <span class="lop-native">'+languageText(native,'lt')+'</span>':`${number} · ${zh} <span lang="${grid?'lt':'pl'}">${native}</span>`;
  const info=unit.lines?'折线':grid?unit[0].length+' 列 × '+unit.length+' 行':'原生矢量 · '+unit+' 个绘制对象';
  const [other,corrections=[],area]=alternates[key]||[];
  const cells=unit.lines?other:unit;
  const gridName=grid?'方格 '+cells[0].length+'×'+cells.length:'';
  const variations=grid?[false,true].map(line=>{
    const initial=line===Boolean(unit.lines);
    const variant=line?'line':'grid';
    return `<button type="button" data-variant="${variant}" data-file="${initial?key:key+'-'+variant}" data-original="${initial}" aria-pressed="${initial}">${line?(key==='lt-10-26'?'几何':'折线'):gridName}</button>`;
  }).join(''):'';
  const marks=[...uncertain,...corrections].map(([col,r])=>{
    const [left,top,width,height]=bounds||area;
    const cw=width/cells[0].length,ch=height/cells.length;
    return `<rect x="${left+col*cw}" y="${top+r*ch}" width="${cw}" height="${ch}"><title>第 ${r+1} 行，第 ${col+1} 列</title></rect>`;
  }).join('');
  return (entry?'':breadcrumbHTML(['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],'叠合审核'))+
    `<link rel="stylesheet" href="/library/lt-op-proof.css">
    <article class="lop" data-pattern-browser>
      <header><h1>${entry?caption:title+'<small>叠合审核</small>'}</h1><div class="by-actions">${entry?patternTool('pattern',key):''}${dual?'':`<a class="ap-download-icon" href="${svg(key)}" download="${key}.svg" aria-label="下载 SVG" title="下载 SVG">${lineIcon('download')}</a>`}</div></header>
      ${entry?'':`<nav aria-label="审核样本">${sections.map(g=>`<div><b>${g==='lt'?'立陶宛 · 表 10':'奥波莱 · '+g}</b>${batch.filter(([k])=>(lt(k)?'lt':k.slice(3,5))===g).map(r=>thumb(r,key)).join('')}</div>`).join('')}</nav>
      <div class="lop-caption"><strong>${caption}</strong>${grid?'':'<span>'+info+'</span>'}</div>`}
      ${dual?`<link rel="stylesheet" href="/library/lt-xix.css">
        <div class="lop-meta"><a href="#/region/world-440">立陶宛</a> · <a href="#/asset/WW-PAT-LT-10">挑织带</a>　Vytautas Tumėnas · 2003 · 表 10${refs.cite('plate')}</div>`:''}
      ${grid&&!dual?`<div class="lop-versions" role="group" aria-label="本站复原方式"><span>本站复原</span>${variations}<small data-trial hidden>试作</small></div>`:''}
      ${dual?pair(entry,original,w,h,marks):proofFrame({original,cover:svg(key),name,w,h,marks,vectorOnly:entry})}
      <div class="lop-hint"><span>悬停看原图 · 放大后可拖动 · 差异模式下相同处为白色</span>
      ${!grid&&!entry?'<span>构件名为中波双语描述，原书按图号著录。</span>':''}
      ${marks?`<label><input type="checkbox">标出 ${uncertain.length+corrections.length} 处对称校正</label>`:''}</div>
      ${dual?distributionPanel(entry,refs)+refs.end()+(sourceFooter?.({record_id:bookId,url:pdf+'#page='+t.page,pages:'表 XIX，第 '+t.no+' 类'})||''):''}
      ${plateReferences(sheet,sourceFooter)}
    </article>`+(dual?'':bandNote(key,entry?.id||slug,sourceFooter));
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
  const variants=root.querySelectorAll('[data-variant]');
  function choose(button){
    const {file,variant,original}=button.dataset;
    for(const b of variants)b.setAttribute('aria-pressed',String(b===button));
    const link=root.querySelector('.ap-download-icon');
    link.href=svg(file);link.download=file+'.svg';
    root.querySelector('.lop-vector img').src=svg(file);
    const tool=root.querySelector('.by-tool');
    if(tool)tool.hidden=original!=='true';
    root.querySelector('[data-trial]').hidden=original==='true';
    if(marks){
      marks.closest('label').hidden=variant!=='grid';
      root.querySelector('.lop-marks').toggleAttribute('hidden',variant!=='grid'||!marks.checked);
    }
  }
  for(const button of variants){
    button.onclick=()=>choose(button);
    if(button.dataset.original==='true')choose(button);
  }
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
