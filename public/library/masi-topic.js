import {workReference,citedWork} from './cited-works.js';
import {cloths,vocabulary,swatch,clothSvg,clothRecipe} from '../experience/sansheng/masi.js';
import {breadcrumbHTML} from './breadcrumb.js';

export function masiTopic(){
 const section=(k,h,b)=>'<section class="ap-detail-section" data-ai-section="WW-PAT-MASI:'+k+'"><h2>'+h+'</h2>'+b+'</section>';
 const link=(url,name)=>'<a href="'+url+'">'+name+'</a>';
 const grid=(width,body)=>'<div class="nmp-grid nmp-grid-'+width+'">'+body+'</div>';
 return breadcrumbHTML(['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],'斐济树皮布')+
 '<article class="mi-page" data-pattern-browser><header class="ap-detail-heading"><h1>斐济树皮布 Masi</h1><div class="mp-asset-links mi-tags"><a class="ap-bookmark-tag" data-primary-tag href="#/region/world-242">斐济</a></div></header>'+
 section('motifs','从边缘读到布心','<p>先看围边的走向，再找每一行反复出现的形状。首尾被截去的部分，参照同一行相邻印迹补足。以下为几何重构，图下编号是史前馆登录号后缀。未标原名的标题只描述形状。</p>'+
 grid(115,Object.entries(vocabulary).map(([key,[label,n,term]])=>'<div>'+link('#/asset/images-WW-NMP-20110800'+n,swatch(key)+'<br>'+label+' · '+n)+(term?'<br><small>'+term+'</small>':'')+'</div>').join('')))+
 section('terms','四种有著录的纹名','<p>史前馆在 20110800388 的外圈辨认出斐济传统扇子 <i>iri</i>，将次圈交结的 X 形纹记作 <i>civeyadra</i>，指半睁开的眼睛。</p><p>在 20110800408 上，外圈成排的齿形是 <i>ceru</i>，取形于梳子。《Fijian Masi》教学资料 写作 <i>iseru</i>，将梳妆与筹备庆典、迎候客人相联。这一解释的适用范围限于该资料。</p><p>两块花窗之间的交叉纹，馆方称 <i>vua ni vono</i>，释为「念珠藤果實」。另外几件也有线条交叉，仅凭外形还无法确认同名或同义。</p>')+
 section('cloth','二十件布幅 · 馆图与构成','<p>每组上方是馆图，下方是可编辑的布幅。长宽取馆方尺寸，重复次数、色值与边宽依图估计。拼接可用于另作组合，画面分区本身不能证明实物有接缝。</p>'+
 grid(275,cloths.map(c=>'<div>'+link('#/asset/images-WW-NMP-'+c.id,'<img src="/assets/research/nmp-oceania/'+c.id+'-1.jpg" alt="'+c.id+'">'+c.id+' · '+c.w+' × '+c.h+' cm')+
 link('#/experience/sansheng?preset='+c.id,clothSvg(clothRecipe(c.id),'n'+c.id)+'三生万物 · '+c.name)+'</div>').join('')))+
 section('sources','工艺与文献','<p>斐济以 <i>masi</i> 称树皮布。拍打内皮使纤维展宽，绘制与漏版印花可并用。教学资料把由外缘逐步印到中心的过程与中心花纹联系起来。</p><small>馆图与藏品描述来自國立臺灣史前文化博物館。图像 CC BY-NC，文字 CC BY。</small>')+'<template data-source-site><div class="rm-toc-site"><small>工艺与文献</small>'+
 [['https://anzaae.nz/wp-content/uploads/2024/01/Fiji-Masi-Teacher-Notes.pdf','Fijian Masi','教学资料 · 梳纹'],['https://maa.cam.ac.uk/masi','剑桥大学考古与人类学博物馆 · Masi','工艺与馆藏'],['https://doi.org/10.1177/1359183515610136','Jara Hulkenberg · Masi: House and cloth of the vanua','论文摘要讨论特定布式与房屋的关系，不能据此解释所有几何纹。'],['https://justpacific.com/fiji/newbook.html','Rod Ewins · Staying Fijian（2009）','作者书介，研究 Vatulele 岛上的制布与社会生活，未据书介推定藏品产地。'],['https://en.wikipedia.org/wiki/Tapa_cloth','Wikipedia · Tapa cloth','跨岛屿名称索引。']].map(([u,t,n])=>citedWork(u)?'':'<a rel="noreferrer" target="_blank" href="'+u+'"><span>'+t+' · '+n+'</span></a>').join('')+'</div></template>'+['https://anzaae.nz/wp-content/uploads/2024/01/Fiji-Masi-Teacher-Notes.pdf','https://doi.org/10.1177/1359183515610136','https://justpacific.com/fiji/newbook.html'].map(workReference).join('')+'</article>';
}
