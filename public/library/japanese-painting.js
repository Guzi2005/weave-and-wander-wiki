import {lineIcon} from './line-icons.js';
import {refreshFootnotes} from './section-sources.js';
import {painting as p,ochaResources} from './ocha.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref} from './image-navigation.js';
import {additionalNames,paragraphNote} from './web-reference.js';
import {institutionReference} from './institution-reference.js';
import {mountRelationEntry} from './relation-entry.js';
import {researchEntryHref} from './research-routes.js';
import {titleTags} from './title-tags.js';

export function japanesePainting(){
  const [university,library,archive]=ochaResources;
  const path=[['画作',imageLibraryHref+'&topic=paintings'],['日本画',p.category]];
  const note=(key,fragment,ref=p.plate)=>paragraphNote('ocha-'+p.id+'-'+key,ref,fragment);
  const dress='画中学生穿矢絣和服，配虾茶色袴和黑皮鞋。';
  const model='坂内青岚以在这所附属高等女学校就读的女儿房江为模特。';
  const license='校方要求，超出法定使用范围须申请许可。';
  const facts=[['系列',p.series],['作者',p.creator],['创作时间',p.date],['画中服装年代',p.depicted],['作品尺寸',p.size],['收藏',p.uni]];
  const source=p.plate.url;
  return {html:`<link rel="stylesheet" href="/library/stamps/pages.css">
    <article class="ich-page stamp-album" data-ocha-painting data-inline-citations>
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],...path,p.title)}
    <header class="ap-detail-heading"><div class="ap-heading-copy">
      <h1 class="page-title"><span data-entry-title><bdi class="ap-accession" aria-label="数字档案编号 ${p.id}">${p.id}</bdi> ${p.title}</span>${additionalNames(p.title,[{lang:'ja',text:p.ja}],{inline:true})}</h1>
      <div class="mp-asset-links">${titleTags(path)}${titleTags([['日本','#/region/world-392']])}${titleTags([['絣纹样','#/asset/WW-PAT-JP'],['矢絣',p.index]])}</div>
    </div></header>
    <section data-ai-section="ocha-${p.id}:catalog" data-content-origin="original-edited" data-origin-url="${source}">
      <h2>作品著录</h2>
      <dl class="ich-facts">${facts.map(([k,v],i)=>'<dt>'+k+'</dt><dd'+(i<2?' lang="ja"':'')+'>'+v+(i===facts.length-1?note('catalog',p.title):'')+'</dd>').join('')}</dl>
      <p><small>${license}${note('license',license,p.rights)}</small></p>
    </section>
    <section data-ai-section="ocha-${p.id}:dress" data-content-origin="original-edited" data-origin-url="${source}">
      <h2>画中的矢絣</h2>
      <blockquote class="entry-original" lang="ja" cite="${source}">矢絣の着物にえび茶色の袴を着用し、黒の革靴を履いた装い。</blockquote>
      <p>${dress}${note('dress',dress)}</p>
      <p>${model}${note('model',model,{...p.plate,section:p.id+' · 作者説明，末句'})}</p>
      <div class="mp-asset-links">${titleTags([['矢絣纹样索引',p.index]])}${titleTags([['三生万物 · 矢絣试样',p.study]])}</div>
    </section>
    ${institutionReference(university,'收藏机构')}${institutionReference(library,'校图书馆')}
    <template data-source-site><div class="rm-toc-site"><small>数字档案</small><a class="rm-site-brand" href="${researchEntryHref(archive)}"><span>${p.archive}</span></a>
      <a class="ap-bookmark-tag" href="${p.image}" target="_blank" rel="noopener noreferrer">${lineIcon('images')} 查看校方原图</a>
      <a href="${source}" target="_blank" rel="noopener noreferrer">校方图录 · ${p.id}</a>
    </div></template>
    </article>`,mount(root){mountRelationEntry(root,p.href);refreshFootnotes(root.querySelector('[data-ocha-painting]')||root)}};
}
