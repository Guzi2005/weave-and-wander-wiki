import {sheetRegions,postalSidebar,postalIssues} from './lt-postal.js';
import {mountRegionalEmblem} from './regional-emblems.js';
import {projectThumbnail} from './ich/project-covers.js';
import {workReference,citedWork} from './cited-works.js';
import {loadHeritageCatalog} from './ich/catalog-loader.js';
import {institutionReference} from './institution-reference.js';
import {flowCollage} from './collage-layout.js';
import {institutionScene,compositionKey} from './institution-composition.js';
import {withResearchPresets} from './research-presets.js';
import {researchEntryHref} from './research-routes.js';
import {lithuaniaEntryLayer,mountLithuaniaLocation,mountLithuaniaCover} from './lithuania-map.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mountSettSources(rail,wikiActions,wikiCitations){
  const pages=rail.querySelector('[data-sett-pages]');
  if(pages){
    const book=rail.querySelector('.rm-toc-book');
    const original=pages.parentElement.querySelector('a.rm-site-original');
    rail.querySelector('.rm-toc-folio')?.remove();
    const update=()=>{
      const url=new URL(original.href);
      const hash=new URLSearchParams(url.hash.slice(1));
      hash.set('page',pages.value);
      url.hash=hash;
      original.href=url.href;
      if(book){
        book.href=book.getAttribute('href').replace(/([?&]pdfPage=)\d+/,'$1'+pages.value);
        book.setAttribute('aria-label',book.querySelector('.toc-reference-name').textContent+'，'+pages.selectedOptions[0].text);
      }
    };
    pages.addEventListener('change',update);
    update();
  }
  if(!wikiActions)return;
  const links=[...wikiActions.querySelectorAll('a.rm-site-original')];
  if(links.length<2)return;
  const select=document.createElement('select');
  select.setAttribute('aria-label','选择维基百科原文');
  for(const [url,label] of new Map(links.map(a=>[a.href,a.previousElementSibling.textContent]))){
    select.add(new Option(label,url));
  }
  const original=links[0];
  const update=()=>{
    original.href=select.value;
    const citation=wikiCitations.get(select.value);
    if(citation)wikiActions.parentElement.querySelector('.rm-site-citations')?.replaceWith(citation);
    original.title=select.title=select.selectedOptions[0].text;
  };
  select.addEventListener('change',update);
  update();
  wikiActions.replaceChildren(select,original);
}

export function heritageReference(projects){
  if(!projects.length)return '';
  return '<template data-source-site><div class="rm-toc-site"><small>世界非遗名录</small>'+
    projects.map(p=>`<a class="ich-reference" data-ich="${esc(p.id)}" href="#/research/techniques/element/${esc(p.id)}">
      ${projectThumbnail('#/research/techniques/element/'+p.id)}<strong>${esc(p.title)}</strong><small>${p.context?'延伸对照 · ':''}UNESCO ${esc(p.id)}</small></a>`).join('')+
    '</div></template>';
}

async function illustrateHeritage(card){
  const id=card.dataset.ich;
  const catalog=await loadHeritageCatalog().catch(()=>null);
  const entry=catalog?.entries.find(e=>e.id===id);
  if(entry){
    card.querySelector('strong').textContent=entry.titleZh||entry.title;
    card.querySelector('small').append(' · '+entry.year);
  }
}
export function regionSitesHTML(id,sites,countryName){
  const href=regionPath(id);
  const matches=sites.filter(site=>site.regionId===id || site.cityRegionId===id ||
    site.nodeRefs?.includes(href) || site.nodeRefs?.includes('#/atlas/region/'+id) ||
    site.placeParts?.some(part=>part.id===id) ||
    (/^world-\d{3}$/.test(id) && (site.country===countryName && !!countryName ||
      [site.cityRegionId,site.regionId].some(region=>region?.startsWith(id+'-')))));
  if(!matches.length)return '';
  const links=matches.map(site=>{
    const cover=site.cover||site.logo||site.siteImages?.[0]?.src;
    const brand=cover?`<img class="region-site-wordmark" src="${esc(cover)}" alt="" loading="lazy">`:'';
    return `<li><a href="${esc(researchEntryHref(site))}">${brand}<span>${esc(site.title)}</span></a></li>`;
  });
  return `<section class="rm-region-sites" aria-label="本地区站点"><h2>本地区站点</h2><ul>${links.join('')}</ul></section>`;
}
function regionPath(id){
  return '#/region/'+id.replace(/^(world-\d{3})-([a-z]{2}-[a-z0-9]+)$/,'$1/adm1/$2');
}
export function createArticleToc(resources,compositions){
  const all=withResearchPresets(resources);
  const websites=all.filter(site=>site.kind==='websites');
  let dispose=()=>{};
  function mount(id,article){
    dispose();
    if(id==='contribute')return;
    mountRegionalEmblem(article);
    const shell=article.closest('.rm-shell,.research-article-layout'),h1=article.querySelector('h1');if(!shell||!h1)return;
    const entries=[],groups=[];
    function collect(){
      entries.length=groups.length=0;
      const sections=new Map();
      let current;
      for(const element of article.querySelectorAll('[data-toc-title],h2,h3,.rm-reference-footer')){
        if(element.closest('aside,nav,button,a,[hidden]'))continue;
        const parent=element.parentElement.closest('[data-toc-title]');
        const owner=sections.get(parent);
        const title=element.matches('.rm-reference-footer')?element.querySelector('summary'):element;
        const clean=element.dataset.tocTitle?null:title?.cloneNode(true);
        clean?.querySelectorAll('[data-section-tools],.origin-marks-host,.ai-review-pill').forEach(node=>node.remove());
        const label=(element.dataset.tocTitle||clean?.textContent||(element.matches('.rm-reference-footer')?'参考资料':'')).trim();
        if(!label || (owner && owner.label===label))continue;
        const child=current && (owner===current || owner?.group===current || element.matches('h3'));
        const entry={element,label,index:entries.length,children:[]};
        entries.push(entry);
        if(child){
          const group=current;
          entry.group=group;
          group.children.push(entry);
        }else{groups.push(entry);current=entry;}
        if(element.hasAttribute('data-toc-title'))sections.set(element,entry);
      }
    }
    collect();
    const recordId=id.replace(/^asset:(?:images-|drawing-)?/,'');
    const ltLayer=lithuaniaEntryLayer(recordId);
    const regionSites=regionSitesHTML(id,websites,h1.textContent.trim());
    const division=shell.classList.contains('division-entry');
    const parentMap=article.querySelector(':scope > .national-location')||division&&shell.querySelector(shell.classList.contains('province-entry')?'.rm-map-wrap':'.rm-sidebar > .parent-location');
    if(!parentMap&&!regionSites&&!groups.length&&!ltLayer&&!article.querySelector('template[data-asset-metadata],template[data-source-site],template[data-source-book]'))return;
    function item(entry,number){
      return `<li><button type="button" data-section="${entry.index}"><small>${number}</small><span>${esc(entry.label)}</span></button>${entry.children?.length?`<ol>${entry.children.map((child,i)=>item(child,number+'.'+(i+1))).join('')}</ol>`:''}</li>`;
    }
    const toc=document.createElement('aside');toc.className='rm-article-toc';toc.setAttribute('aria-label','本页目录');
    toc.innerHTML=`<details open><summary><span>本页目录</span><small>收起</small></summary><div class="rm-toc-body"><nav aria-label="文章章节"><ol>${groups.map((entry,i)=>item(entry,String(i+1))).join('')}</ol></nav></div></details>`;
    if(!groups.length){
      toc.querySelector('nav').remove();
      if(article.querySelector('template[data-source-site]'))toc.querySelector('summary span').textContent='参考资料';
    }
    if(regionSites)toc.querySelector('.rm-toc-body').insertAdjacentHTML('beforeend',regionSites);
    if(ltLayer)mountLithuaniaLocation(toc.querySelector('.rm-toc-body'),recordId,ltLayer);
    for(const template of article.querySelectorAll('template[data-source-book]')){
      const book=template.content.firstElementChild?.cloneNode(true);
      if(!book)continue;
      const image=book.querySelector('img');
      if(image){
        const cover=document.createElement('span');
        cover.className='rm-toc-cover';
        image.replaceWith(cover);
        cover.append(image);
      }
      toc.querySelector('.rm-toc-body').append(book);
    }
    const groupsByLabel=new Map();
    const rail=toc.querySelector('.rm-toc-body');
    if(parentMap){
      rail.prepend(parentMap);
      if(!groups.length)toc.querySelector('summary span').textContent=division?'上级地图':article.querySelector('template[data-source-site]')?'地图与来源':'地图';
    }
    const templates=[...article.querySelectorAll('template[data-source-site]')];
    const district=sheetRegions.find(r=>r.record===recordId);
    if(district){
      const holder=document.createElement('div');
      for(const c of postalIssues.filter(c=>c.districts.includes(district))){
        holder.innerHTML=postalSidebar('相关首日封',c.href,c.title,c.scansByFace[0].original);
        templates.push(holder.firstElementChild);
      }
      holder.innerHTML=postalSidebar('相关邮票',district.stamp,'民族志区域年 · '+district.name,district.image);
      templates.push(holder.firstElementChild);
    }
    let paperHeading=false;
    const seenWorks=new Set();
    function addReference(url){
      const ref=citedWork(url);
      if(!ref||ref.record.id===recordId||location.hash.split('?')[0]==='#/asset/'+ref.record.id)return;
      const holder=document.createElement('div');
      holder.innerHTML=workReference(url);
      templates.push(holder.firstElementChild);
    }
    for(const el of article.querySelectorAll('[data-section-cite]')){
      try{addReference(JSON.parse(el.dataset.sectionCite).url)}catch{}
    }
    for(const link of article.querySelectorAll('a[href]')){
      // SVG 地图的 href 是 SVGAnimatedString，取属性值才能与书目网址比对。
      addReference(typeof link.href==='string'?link.href:link.getAttribute('href'));
    }
    for(const org of all.filter(r=>r.kind==='institutions'&&r.nodeRefs?.includes(regionPath(id)))){
      const holder=document.createElement('div');
      holder.innerHTML=institutionReference(org,'关联机构');
      templates.push(holder.firstElementChild);
    }
    let wikiActions;
    const wikiCitations=new Map();
    for(const template of templates){
      const fragment=template.content.cloneNode(true);
      const group=fragment.querySelector('.rm-toc-site');
      if(group?.dataset.work){
        const workKey=group.dataset.work+':'+group.querySelector('.ref-location')?.textContent;
        if(seenWorks.has(workKey))continue;
        seenWorks.add(workKey);
      }
      if(template.dataset.wikiLabel&&group){
        const actions=group.querySelector('.rm-source-actions');
        const link=actions.querySelector('a.rm-site-original');
        if(link){
          wikiCitations.set(link.href,group.querySelector('.rm-site-citations'));
          const text=document.createElement('span');
          text.textContent=template.dataset.wikiLabel;
          actions.prepend(text);
          if(wikiActions){
            wikiActions.append(text,link);
            continue;
          }
          actions.classList.add('sett-wiki-actions');
          group.classList.add('sett-wiki-site');
          wikiActions=actions;
        }
      }
      const label=group?.querySelector(':scope > small')?.textContent.trim();
      if(label==='参考论文'&&group.querySelector('.ap-paper')){
        if(paperHeading)group.querySelector(':scope > small').remove();
        paperHeading=true;
      }
      const card=group?.querySelector(':scope > a.org-reference');
      if(card&&label){
        const existing=groupsByLabel.get(label);
        if(existing){
          if(![...existing.querySelectorAll('a')].some(a=>a.href===card.href))existing.append(card);
          continue;
        }
        groupsByLabel.set(label,group);
      }
      rail.append(fragment);
    }
    for(const board of rail.querySelectorAll('.toc-collage[data-mode="auto"]')){
      const arrange=()=>flowCollage(board,Number(board.dataset.variant),true);
      board.addEventListener('load',arrange,true);
      arrange();
    }
    for(const map of rail.querySelectorAll('[data-distribution-map]')){
      import('./source-map.js').then(m=>m.mountSourceMaps(map.parentElement));
    }
    for(const locator of rail.querySelectorAll('[data-weave-locator]')){
      import('./weave-locator.js').then(m=>m.drawWeaveLocator(locator));
    }
    rail.querySelectorAll('.ich-reference > img').forEach(img=>{
      img.addEventListener('error',()=>img.remove(),{once:true});
    });
    rail.querySelectorAll('.ich-reference[data-ich]').forEach(illustrateHeritage);
    const photos=rail.querySelector('[data-photo-label]');
    if(photos&&rail.querySelector('.rm-toc-site:not(.node-photos),.rm-toc-book,.rm-region-sites')){
      const label=document.createElement('small');
      label.textContent=photos.dataset.photoLabel;
      photos.prepend(label);
    }
    let savedCompositions;
    // Only decorate references in the rail. Inline credits and citation controls stay unchanged.
    function decorateReference(card){
      if(card.matches('.ap-paper'))return;
      const name=card.querySelector(':scope > span:last-child');
      if(!name)return;
      const org=card.dataset.orgId&&all.find(r=>r.id===card.dataset.orgId);
      if(org&&card.querySelector('.org-building')&&card.querySelector('.org-mark')){
        const key=compositionKey(org.id);
        card.replaceChildren(institutionScene(org,compositions?.get(key)),name);
        if(!compositions){
          savedCompositions??=fetch('/api/section-edits',{cache:'no-store'})
            .then(res=>res.ok?res.json():[]).catch(()=>[]);
          savedCompositions.then(rows=>{
            const row=rows.find(item=>item.id===key);
            if(row&&card.isConnected)card.replaceChildren(institutionScene(org,row),name);
          });
        }
      }
      card.classList.add('toc-reference');
      name.classList.add('toc-reference-name');
      const locator=card.querySelector(':scope > small');
      card.setAttribute('aria-label',[name.textContent,locator?.textContent].filter(Boolean).join('，'));
      if(card.matches('.rm-toc-book')&&locator){
        card.after(locator);
        locator.classList.add('rm-toc-folio');
      }
      const fallback=()=>card.classList.toggle('is-unillustrated',!card.querySelector('img,svg.institution-composite'));
      for(const img of card.querySelectorAll('img')){
        if(img.dataset.coverOriginal){
          const show=()=>img.classList.add('is-loaded');
          img.addEventListener('load',show,{once:true});
          img.addEventListener('error',()=>{
            img.addEventListener('error',()=>img.remove(),{once:true});
            img.src=img.dataset.coverOriginal;
          },{once:true});
          if(img.complete&&img.naturalWidth)show();
          continue;
        }
        img.addEventListener('error',()=>{img.remove();fallback();},{once:true});
      }
      fallback();
    }
    toc.querySelectorAll('.rm-toc-site > a,.rm-region-sites li > a,.rm-toc-book').forEach(decorateReference);
    if(article.querySelector('[data-pattern-browser]'))mountSettSources(rail,wikiActions,wikiCitations);
    const metadata=article.querySelector('template[data-asset-metadata]')?.content.firstElementChild;
    if(metadata)toc.querySelector('.rm-toc-body').append(metadata.cloneNode(true));
    const media=matchMedia('(orientation:landscape) and (min-width:721px)'),abort=new AbortController();let raf=0;const opts={signal:abort.signal},details=toc.querySelector('details');
    if(division)import('./entry-palette.js').then(({mountEntryPalette})=>{
      if(!abort.signal.aborted)mountEntryPalette(shell,abort.signal);
    });
    if(ltLayer&&mountLithuaniaCover(article,recordId,ltLayer))toc.classList.add('lt-region-toc');
    const cover=article.querySelector('.region-cover-map');
    if(cover){
      const related=groupsByLabel.get('关联机构');
      const slot=document.createComment('地图来源机构');
      rail.insertBefore(slot,related||null);
      const cards=[...related?.querySelectorAll('a[data-org-id]')||[]];
      let source;
      const syncMapSource=()=>{
        source?.remove();
        const org=all.find(r=>r.kind==='institutions'&&r.id===cover.dataset.mapSource);
        const shared=org&&cards.find(card=>card.dataset.orgId===org.id);
        // Preserve the original card order and any custom logo composition.
        if(related){
          for(const card of cards)if(card!==shared)related.append(card);
          if(shared&&cards.length===1)related.remove();
          else if(!related.parentNode)slot.after(related);
        }
        if(!org)return;
        const holder=document.createElement('div');
        holder.innerHTML=institutionReference(org,'地图来源机构');
        source=holder.firstElementChild.content.firstElementChild;
        source.dataset.mapSource=org.id;
        const card=source.querySelector('a');
        if(shared)card.replaceWith(shared);
        else decorateReference(card);
        slot.after(source);
      };
      cover.addEventListener('region-map-layer',syncMapSource,opts);
      syncMapSource();
    }
    // Sticky columns initially sit below the masthead. Reserve that space
    // until scrolling brings them up to their sticky inset.
    const sidebar=shell.querySelector(':scope > .rm-sidebar');
    function fitColumn(column,active){
      if(!column)return;
      if(!active){column.style.removeProperty('--available-column-height');return;}
      const top=Math.max(column.getBoundingClientRect().top,parseFloat(getComputedStyle(column).top)||0);
      const height='max(8rem, calc(100dvh - '+Math.ceil(top)+'px - 1rem))';
      if(column.style.getPropertyValue('--available-column-height')!==height){
        column.style.setProperty('--available-column-height',height);
      }
    }
    function fitColumns(){
      fitColumn(toc,media.matches);
      fitColumn(sidebar,innerWidth>720);
    }
    // Keep the original map nodes and their listeners across orientation changes.
    const maps=[...rail.children].filter(node=>node===parentMap||
      node.matches('.lt-map-location,[data-weave-locator],.ap-source-map')||node.querySelector('[data-distribution-map]'));
    const mapHead=document.createElement('div');
    mapHead.className='rm-toc-body rm-toc-maps';
    const place=()=>{
      shell.classList.toggle('has-article-toc',media.matches);
      toc.classList.toggle('is-floating',!media.matches);
      if(maps.length){
        if(media.matches){
          mapHead.append(...maps);
          details.before(mapHead);
        }else{
          rail.prepend(...maps);
          mapHead.remove();
        }
        details.hidden=media.matches&&!rail.childElementCount;
      }
      shell.append(toc);
      details.open=media.matches;
      fitColumns();
    };
    document.addEventListener('keydown',event=>{if(!event.defaultPrevented&&event.key==='Escape'&&!media.matches&&details.open){details.open=false;toc.querySelector('summary').focus();}},opts);
    document.addEventListener('pointerdown',event=>{if(!media.matches&&details.open&&!toc.contains(event.target)&&!event.target.closest('.catalog-options'))details.open=false;},opts);
    let buttons=[...toc.querySelectorAll('[data-section]')];
    // 脚注和局部图谱可能在文章之后加载。只更新目录，保留正在阅读的侧栏和编辑器。
    function sync(){
      const nav=toc.querySelector('nav');
      if(!nav)return;
      collect();
      nav.querySelector('ol').innerHTML=groups.map((entry,i)=>item(entry,String(i+1))).join('');
      buttons=[...nav.querySelectorAll('[data-section]')];
      schedule();
    }
    const observer=new MutationObserver(rows=>{
      if(rows.some(row=>[...row.addedNodes,...row.removedNodes].some(el=>el.nodeType===1&&el.matches('.wiki-related,[data-generated-notes]'))))sync();
    });
    observer.observe(article,{childList:true,subtree:true});
    article.addEventListener('section-saved',sync,opts);
    const update=()=>{raf=0;fitColumns();let active=0;const atBottom=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2;const threshold=atBottom?innerHeight*.6:160;for(let i=1;i<entries.length;i++)if(entries[i].element.getClientRects().length&&entries[i].element.getBoundingClientRect().top<=threshold)active=i;for(let i=0;i<buttons.length;i++){if(Number(buttons[i].dataset.section)===active)buttons[i].setAttribute('aria-current','location');else buttons[i].removeAttribute('aria-current');}};
    const schedule=()=>{if(!raf)raf=requestAnimationFrame(update);};
    toc.addEventListener('click',event=>{const button=event.target.closest('[data-section]');if(!button)return;const entry=entries[Number(button.dataset.section)];if(entry.element.matches('details'))entry.element.open=true;if(entry.element.matches('.rm-reference-footer')){const source=entry.element.querySelector('details');if(source)source.open=true;}if(!media.matches)details.open=false;entry.element.style.scrollMarginTop='28px';entry.element.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});},opts);
    details.addEventListener('toggle',()=>{toc.querySelector('summary small').textContent=details.open?'收起':'展开';},opts);
    window.addEventListener('scroll',schedule,{...opts,passive:true});window.addEventListener('resize',schedule,opts);media.addEventListener('change',place,opts);place();update();
    // Fit after the rail has its final width, including when the mobile drawer opens.
    const titleFit=new ResizeObserver(entries=>{
      for(const {target:sheet,contentRect} of entries){
        if(!contentRect.width)continue;
        const title=sheet.querySelector('strong');
        let px=Math.min(15,contentRect.width*.112);
        title.style.fontSize=px+'px';
        const room=contentRect.height-sheet.firstElementChild.offsetHeight-sheet.lastElementChild.offsetHeight;
        while(px>6 && (title.scrollHeight+px*1.4>room||title.scrollWidth>title.clientWidth+1)){
          px-=.5;
          title.style.fontSize=px+'px';
        }
      }
    });
    rail.querySelectorAll('.ap-paper-sheet').forEach(sheet=>titleFit.observe(sheet));
    dispose=()=>{titleFit.disconnect();observer.disconnect();abort.abort();cancelAnimationFrame(raf);fitColumn(sidebar,false);
      if(parentMap&&parentMap.matches('.rm-map-wrap'))sidebar.querySelector('#rm-panel-china').prepend(parentMap);
      toc.remove();shell.classList.remove('has-article-toc');};
  }
  return {mount,cleanup:()=>dispose()};
}
