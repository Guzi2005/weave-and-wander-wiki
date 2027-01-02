import {lineIcon} from './line-icons.js';
import {painting} from './ocha.js';
import {plates} from './nomura-plates.js';
import {termById,ancestors,names} from './motif-vocabulary.js';
import {newBackground} from '../experience/sansheng/background.js';
import {patternSvg} from '../experience/sansheng/render.js';

export const indexId='WW-PAT-JP';
const refs=[
  ['KIMONO-2005','明治、大正、昭和的和服纹样图鉴','分类目录'],
  ['MONYO-2024-1','日本纹样事典（上卷）','割付文様'],
  ['MONYO-2024-2','日本纹样事典（下卷）','器物文様'],
  ['MONYO-PIE-2013','日本的纹样','历博论文文献 36'],
  ['IROHA-2010','和服纹样事典伊吕波','书目'],
  ['KAMO-2015','型纸收藏中的纹样倾向与比较','54–55',5],
  ['KOSODE-DB-2020','小袖屏风数据库的构建与叙事展示','166–167',30],
  ['REKIHAKU-CATALOG-9','野村收藏 · 服饰（一）','图 16–154 选例'],
  ['REKIHAKU-CATALOG-10','野村收藏 · 服饰（二）','图 165–320 选例']
];
export const indexSources=refs.map(([k])=>'WW-BIB-'+k);
const studies=[
  ['asanoha','1076','六向骨架与格内填花'],['ichimatsu','927','大小方格嵌套'],
  ['sayagata','1465','斜向折带与勾连'],['seigaiha','1401','竖条与重叠弧列'],
  ['shippo','1095','圆环与非正圆交叠'],['fundo','1699','相邻弧线换向'],
  ['yagasuri','2087','错列箭羽'],['yagasuri','M.2021.232.185','大正单衣袖部 · 经絣']
];
const groups=[['waritsuke','割付纹样'],['kasuriPattern','絣纹样'],['diamond','菱纹'],['plants','植物纹'],['waves','水波纹']];
const keys=[...new Set([...studies.map(r=>r[0]),'hanabishi','nanten','tsubaki','karakusa','plum','kagome'])];
const termsFor=k=>keys.filter(x=>ancestors(x).includes(k));
const opt=(k,t)=>'<option value="'+k+'">'+t+'</option>';
const escape=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const asset=i=>'#/asset/'+indexSources[i];
const cite=(i,label)=>'<sup><a href="'+asset(i)+'" title="'+refs[i][1]+'">'+label+'</a></sup>';
const tag=(t,url)=>'<a class="ap-bookmark-tag" data-primary-tag href="'+url+'">'+t+'</a>';
function section(key,title,body){
  return '<section class="ap-detail-section" data-ai-section="'+indexId+':'+key+'"><h2>'+title+'</h2>'+body+'</section>';
}
function known(k){
  const t=termById.get(k);
  return t.zh+(t.zh!==t.ja?' · '+t.ja:'');
}
function recipe([k,id,variant]){
  const href='#/experience/sansheng?study='+id;
  const svg=patternSvg(newBackground(id),2).replaceAll('tile','jp'+id.replaceAll('.','')+'tile');
  return '<a class="mi-example" data-study="'+k+'" href="'+href+'"><div>'+svg+'</div><span>'+termById.get(k).zh+'</span><small>'+variant+'</small></a>';
}
const origin='https://khirin.rekihaku.ac.jp/pid/nmjh_collection/';
function plate(r){
  const views=r.photos.map((_,i)=>{
    const label='在国立历史民俗博物馆查看 '+r.id+' 馆照 '+(i+1);
    return '<button type="button" class="ap-bookmark-tag" data-photo="'+i+'" aria-label="'+label+'" title="'+label+'">'+lineIcon('images')+' 馆照 '+(i+1)+'</button>';
  }).join('');
  return '<details data-plate="'+r.id+'"><summary><code>'+r.id+'</code>　<span lang="ja">'+escape(r.label)+'</span>　<small>卷 '+r.volume+' · 图 '+r.figure+'</small></summary>'+
    '<p>图录题名　<span lang="ja">'+escape(r.caption)+'</span>　'+cite(6+r.volume,'第 '+r.pages+' 页，图 '+r.figure)+'</p>'+
    '<p>'+escape(r.note)+' '+cite(6+r.volume,'图 '+r.figure)+'</p><small>馆照 '+r.count+' 幅（含重复视图）　'+
    (r.terms.length?r.terms.map(k=>termById.get(k).zh).join(' · '):'暂不归类')+'</small><div class="mp-asset-links">'+views+'</div></details>';
}
export function japaneseIndex(reference,download){
  const sidebar=refs.map(([k,title,pages,pdfPage])=>reference({record_id:'WW-BIB-'+k,title,pages,pdfPage})).join('');
  const sourceCards='<template data-source-site><div class="rm-toc-site node-object"><small>国立历史民俗博物馆 · 馆号与图录备注</small>'+
    '<a href="https://www.rekihaku.ac.jp/up-cgi/login.pl?p=param/syuz/db_param" target="_blank" rel="noreferrer">带图检索 · 输入馆号</a>'+
    plates.map(r=>'<a href="'+origin+r.id+'.html" target="_blank" rel="noreferrer">'+r.id+' · 图 '+r.figure+'</a>').join('')+
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">khirin 题录选编 · CC BY-SA 4.0</a></div></template>';
  const tree=groups.map(([k,title])=>'<p><b>'+title+'</b>　'+termsFor(k).map(x=>known(x)).join('　')+'</p>').join('');
  return '<article class="mi-page" data-pattern-browser data-jp-index><header class="ap-detail-heading"><div class="ap-heading-copy"><h1>日本服装纹样索引</h1><div class="mp-asset-links mi-tags">'+
    tag('纹样','#/assets?type=motifs')+tag('日本','#/region/world-392')+tag('梅纹 × 日本','#/asset/WW-PAT-PLUM-JP')+tag('籠目','#/asset/WW-PAT-KAGOME')+'</div></div></header>'+
    section('scheme','从纹样到意匠','<p>按分类、种类、纹样、意匠查找。历博整理和服图鉴时分别记录纹样与意匠的读音和页码，又把小袖照片上的纹样区域与资料编号相连。'+cite(6,'附录 A-3、A-4')+'</p>'+
    '<p>同一种纹样可以出现在几条路径上。麻之叶兼有几何形与植物题材。吉冈收藏的统计把 2,203 件资料和 3,483 次分类分开计算。'+cite(5,'第 54–55 页，表 1、图 6')+'</p>'+
    '<details><summary>查看分类路径与词表</summary>'+tree+'<p>本站综合服装图鉴与割付目录整理。青海波可按自然现象或割付查找。'+cite(0,'自然現象の文様')+cite(1,'割付文様')+'</p><div class="mi-actions">'+download(false)+download(true)+'</div></details>')+
    section('browse','按层查找','<div class="mi-filter" data-jp-filter><select aria-label="分类"><option value="">全部分类</option>'+['geometric','plants','nature'].map(k=>opt(k,termById.get(k).zh)).join('')+'</select>'+
    '<select aria-label="种类"></select><select aria-label="纹样"></select><input type="search" aria-label="查馆号、日文、图号" placeholder="H-35-273、麻葉、图 314"><button type="button">重置</button><span aria-live="polite"></span></div>'+
    '<p>点选纹样，换色、调节大小和细节，下载平铺背景或无缝单元。</p><div class="mi-gallery" data-jp-studies>'+studies.map(recipe).join('')+'</div>'+
    '<div data-jp-painting><h3>画作中的矢絣</h3><a class="ap-bookmark-tag" href="'+painting.href+'">'+painting.title+'</a></div>')+
    section('nomura','野村收藏 · 意匠与图号','<p>两册选取 28 条，依馆方备注定位卷页和图号，并核对馆藏照片。尚未核对印刷原页。六条涉及纱绫地料，一条南天题名有异，均只在未归类记录中保留。'+cite(7,'卷一')+cite(8,'卷二')+'</p>'+
    '<div data-jp-rows>'+plates.map(plate).join('')+'</div><p data-jp-empty hidden>所选范围没有可确认的馆藏图号。</p>')+sidebar+sourceCards+'</article>';
}
export function mountJapaneseIndex(root,signal){
  const bar=root.querySelector('[data-jp-filter]');
  if(!bar)return;
  root.querySelector('[data-jp-rows]').addEventListener('click',event=>{
    const button=event.target.closest('button[data-photo]');
    if(!button)return;
    const row=plates.find(p=>p.id===button.closest('[data-plate]').dataset.plate);
    const path=row?.photos[Number(button.dataset.photo)];
    if(path)window.open('https://www.rekihaku.ac.jp/GAZO/data7/'+path,'_blank','noopener,noreferrer');
  },{signal});
  const [category,group,motif]=bar.querySelectorAll('select'),field=bar.querySelector('input');
  const fold=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'');
  function refresh(){
    const candidates=category.value?termsFor(category.value):keys;
    const keep=group.value,word=motif.value;
    group.innerHTML=opt('','全部种类')+groups.filter(([k])=>!category.value||ancestors(k).includes(category.value)).map(([k,t])=>opt(k,t)).join('');
    if([...group.options].some(o=>o.value===keep))group.value=keep;
    const subset=candidates.filter(k=>!group.value||ancestors(k).includes(group.value));
    motif.innerHTML=opt('','全部纹样')+subset.map(k=>opt(k,known(k))).join('');
    if(subset.includes(word))motif.value=word;
    const allowed=motif.value?[motif.value]:subset;
    const q=fold(field.value),match=k=>allowed.includes(k);
    let n=0;
    for(const row of root.querySelectorAll('[data-plate]')){
      const r=plates.find(p=>p.id===row.dataset.plate);
      const eligible=category.value||group.value||motif.value?r.terms.some(match):true;
      row.hidden=!eligible||!fold([r.id,r.label,r.caption,r.kana,'图'+r.figure,...r.terms.flatMap(names)].join(' ')).includes(q);
      if(!row.hidden)n++;
    }
    for(const item of root.querySelectorAll('[data-study]')){
      const key=item.dataset.study;
      item.hidden=!match(key)||!fold(names(key).join(' ')+item.textContent).includes(q);
    }
    const example=root.querySelector('[data-jp-painting]');
    example.hidden=!match(painting.motif)||!fold([example.textContent,painting.ja,painting.id,...names(painting.motif)].join(' ')).includes(q);
    bar.querySelector('span').textContent=n+' 条题录';
    root.querySelector('[data-jp-empty]').hidden=!!n;
  }
  bar.addEventListener('input',refresh,{signal});
  bar.querySelector('button').addEventListener('click',()=>{category.value=group.value=motif.value=field.value='';refresh()},{signal});
  const initial=new URLSearchParams(location.hash.split('?')[1]).get('motif');
  refresh();
  if(keys.includes(initial)){motif.value=initial;refresh();bar.scrollIntoView({block:'start'})}
}
