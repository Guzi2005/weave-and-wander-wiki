import {proofFrame} from './lt-op-proof.js';
import {tracePair} from './trace-pair.js';
import {symbolGroups,symbols as drawings} from '../experience/sansheng/by-symbols.js';
import {lineTemplates} from '../experience/pattern/templates.js';
import {patternHeading,patternTool} from './pattern-heading.js';
import {icon} from '../experience/app-icons.js';
import {lineIcon} from './line-icons.js?v=download-types';

// Each locator is a visual match, never a country inherited from a folder.
// Entries without sufficient evidence stay untagged. Column numbers are
// one-based within a row of slide 29, independent of the review numbers.
const lesson='https://nsportal.ru/shkola/izobrazitelnoe-iskusstvo/library/2020/10/21/formirovanie-duhovno-nravstvennogo-vospitaniya';
const belarusText='https://polpred.com/news?page=10&ss%5B401%5D=on#:~:text=%D1%80%D0%BE%D0%BC%D0%B1%20%D1%81%20%D1%82%D0%BE%D1%87%D0%BA%D0%BE%D0%B9%20%D0%B2%D0%BD%D1%83%D1%82%D1%80%D0%B8';
export const lessonFile='https://nsportal.ru/sites/default/files/2020/10/24/rus_narod_kostyum1.pptx';
const lessonName='Е. Н. Каблукова · Воспитание этнокультурной компетенции посредством изучения символики русского костюма';
const ru=(row,column,feature)=>({id:'world-643',title:'俄罗斯',url:lesson,
  source:'Каблукова · 俄罗斯服饰符号教学 · 第 29 页',locator:row+'第 '+column+' 图',feature});
const matches={
  sun_01:[ru('夜太阳',1,'外圆内八齿、单圆心')],
  sun_02:[ru('夜太阳',2,'内外两圈旋芒，尖端向左')],
  sun_03:[ru('夜太阳',3,'五条辐线，外圈短划')],
  sun_04:[ru('夜太阳',4,'内外两圈旋芒，尖端向右')],
  sun_05:[ru('夜太阳',5,'八向各两条短划')],
  sun_06:[ru('夜太阳',6,'圆周八向三叉')],
  sun_07:[ru('夜太阳',7,'斜十字外四组排线')],
  tree_01:[ru('生命之树',1,'四线交菱，下接直干')],
  tree_02:[ru('生命之树',2,'四枝交替向内卷曲')],
  tree_03:[ru('生命之树',3,'直干贯穿两层折枝')],
  tree_04:[ru('生命之树',4,'三菱纵连，两端开叉')],
  tree_05:[ru('生命之树',5,'五菱十字排列，上方两长斜枝')],
  tree_06:[ru('生命之树',6,'三层上举，末端三角实填')],
  tree_07:[ru('生命之树',7,'沿直干分三层向下斜出')],
  fertility_01:[ru('丰饶',1,'等臂空心十字')],
  fertility_02:[ru('丰饶',2,'正方形内单实心圆')],
  fertility_03:[ru('丰饶',3,'中央大菱形四角各接小菱形')],
  fertility_06:[ru('丰饶',5,'菱形四边接钩，外有四短划')],
  fertility_07:[ru('丰饶',6,'四道交弧内套空心十字')],
  fertility_08:[ru('丰饶',7,'直干贯穿横框，上及左右三处折笔')],
  field_01:[ru('土地上排',1,'外圆内接空菱')],
  field_02:[ru('土地上排',2,'圆内斜十字，四向弧形分隔')],
  field_03:[ru('土地上排',3,'外圆内菱再套方框')],
  field_05:[ru('土地上排',5,'菱形正中单点'),
    {id:'world-112',title:'白俄罗斯',url:belarusText,source:'白俄罗斯织巾纹样报道（转载摘要）',
      locator:'ромб с точкой внутри',feature:'菱形内单点，按构形对应'}],
  field_06:[ru('土地上排',6,'四格菱形，每格内一圆环')],
  field_07:[ru('土地上排',7,'菱内四环，四边各有五短划')],
  field_08:[ru('土地下排',1,'共底线四枚正三角')],
  field_09:[ru('土地下排',2,'竖长菱形中央套圆环')],
  field_11:[ru('土地下排',4,'四菱横连，两端开叉')],
  field_12:[ru('土地下排',5,'五根平行斜划')]
};
export {symbolGroups};
export const symbols=drawings.map(p=>({...p,regions:matches[p.stamp.slice(4)]??[]}));
export function regionalSymbols(id){
  return symbols.filter(p=>p.regions.some(r=>r.id===id));
}
function regionTags(p){
  if(!p.regions.length)return '';
  return '<div class="mp-asset-links">'+p.regions.map(r=>
    `<a class="ap-bookmark-tag" href="#/region/${r.id}" title="${r.feature}">${r.title}</a>`).join('')+'</div>';
}
export const belarusRoot={id:'by-ornament-library',title:'白俄罗斯纹样',cover:symbols[0].cover};
export const symbolAlbum={id:'by-ornament-symbols',title:'白俄罗斯符号及其含义',cover:symbols[5].cover};
export const symbolSheet={
  id:'WW-IMG-BY-SYMBOLS',record_type:'object',category:'图像',status:'已整理',revision:1,
  title:symbolAlbum.title,collection_id:'by-symbols-sheet',tagIds:['world-112','world-643'],
  citations:[{title:lessonName+' · 29',url:lesson},{title:'PPTX · 29',url:lessonFile}],
  source:{title:symbolAlbum.title,site:'用户提供的图表',places:[{href:'#/region/world-112',label:'白俄罗斯'},{href:'#/region/world-643',label:'俄罗斯'}]},
  media:[{role:'source',path:'/assets/patterns/belarus/symbols.webp',width:1812,height:2560,label:symbolAlbum.title}]
};

export function symbolProvenance(){
  const cite=(pages)=>`<sup><a href="${lessonFile}" title="${lessonName}">Каблукова，幻灯片 ${pages}</a></sup>`;
  return `<details data-ai-section="by-ornament-symbols:teaching-source"><summary>图表来源与对照</summary>
  <p>供图题名指向白俄罗斯。俄罗斯美术教师 Е. Н. Каблукова 的教学演示中，夜太阳、生命之树、丰饶和土地四组图形与供图对应。俄罗斯标签记录这一教学用例，单个纹样的地域依据另列。${cite('2、29')}</p>
  <p>第 29 页的生命之树图链接经 LiveInternet 转向 Rodniki 的 <code>s_drevo_3.gif</code>。原站图片尚未核实，图表最初的编绘者和年代待考。${cite('29')}</p>
  <p>第 23 页展示三条腰带纹样，第 24 页介绍用织板、带孔槽的织筘和手指编织的方法。第 25 页的符号释义缺少逐图出处。${cite('23–25')}</p>
  <a href="${lesson}" target="_blank" rel="noopener noreferrer">教学文章与原附件</a></details>`;
}
export function sheetReference(p){
  const references=p?p.regions:[{source:'Каблукова · 俄罗斯服饰符号教学',url:lesson,locator:'第 29 页'}];
  return `<template data-source-site><div class="rm-toc-site by-scan"><small>参考图</small>
    <a href="#/asset/${symbolSheet.id}"><img src="${symbolSheet.media[0].path}" alt=""><span>${symbolSheet.title}</span></a>
    ${references.some(r=>r.url===lesson)?`<a href="${lessonFile}" title="${lessonName}"><span>课件原件 · PPTX</span></a>`:''}
    ${references.map(r=>`<a href="${r.url}" target="_blank" rel="noopener noreferrer"><span>${r.source}<br>${r.locator}</span></a>`).join('')}
  </div></template>`;
}
// Pixel bounds in the uncropped 1812 × 2560 source sheet. 18 and 19 share one frame.
const boxes=[
  [106,374,182,182],[309,373,191,190],[522,380,181,178],[727,374,190,192],[945,389,170,166],[1128,365,222,215],[1351,378,193,192],
  [113,966,156,224],[321,973,144,221],[510,966,219,229],[779,975,81,216],[910,975,226,217],[1183,972,158,222],[1389,975,161,220],
  [109,1571,102,103],[262,1564,124,125],[438,1510,212,213],[702,1498,197,255],null,[951,1534,200,196],[1201,1540,178,183],[1432,1535,236,195],
  [112,2092,175,178],[317,2096,174,174],[526,2101,167,169],[738,2107,154,158],[918,2084,203,206],[1124,2086,206,204],[1338,2093,190,190],
  [109,2348,302,92],[439,2293,156,205],[624,2317,177,158],[833,2353,320,91],[1182,2353,339,91]
];
export function symbolPair(p){
  return tracePair({...p,rect:boxes[p.number-1]},symbolSheet.media[0]);
}
export const treeProofId='WW-PAT-PROOF-BY-TREE-06';
export function treeProof(){
  const p=symbols.find(item=>item.stamp==='bys_tree_06');
  const [x,y,w,h]=boxes[p.number-1],size=Math.max(w,h);
  const file=symbolSheet.media[0];
  const original=`<svg class="lop-original" viewBox="${x+(w-size)/2} ${y+(h-size)/2} ${size} ${size}" aria-label="原图局部"><image href="${file.path}" width="${file.width}" height="${file.height}"/></svg>`;
  return `<link rel="stylesheet" href="/library/lt-op-proof.css">
    <article class="lop" data-pattern-browser>
      <header><h1><a href="#/asset/${p.id}">${p.title}</a><small>叠合审核</small></h1>
        <a class="ap-download-icon" href="${p.cover}" download="${p.id}.svg" aria-label="下载 SVG">${lineIcon('download')}</a></header>
      ${proofFrame({original,cover:p.cover,name:p.title,w:size,h:size})}
      ${sheetReference(p)}
    </article>`;
}
export function symbolPage(p){
  const tools=Object.hasOwn(lineTemplates,p.stamp)?patternTool('pattern',p.stamp)+patternTool('ribbon',p.stamp):'';
  const proof=p.stamp==='bys_tree_06'?`<a class="by-tool" href="#/asset/${treeProofId}" title="叠合检验" aria-label="叠合检验">${lineIcon('layers')}</a>`:'';
  const actions=`${tools}${proof}<a class="by-tool" href="#/experience/sansheng?stamp=${p.stamp}" aria-label="在三生万物中使用" title="三生万物">${icon('sansheng')}</a>
    <a class="ap-download-icon" href="${p.cover}" download="${p.id}.svg" aria-label="下载 SVG" title="下载 SVG">${lineIcon('download')}</a>`;
  return `<article class="by-plate">${patternHeading('<h1>'+p.title+'</h1>',actions)}
    ${regionTags(p)}
    ${symbolPair(p).replace('<span class="trace-pair"','<span tabindex="0" aria-label="原图局部" class="trace-pair"')}
    <p class="ap-directory-source">原图分组　${p.group} · <span lang="ru">${p.native}</span></p>
    ${p.number===18?'<small>上部菱格细节待核</small>':''}
    ${sheetReference(p)}</article>`;
}
