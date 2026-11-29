import {lineIcon} from './line-icons.js';
import {tabSections} from './navigation-sections.js';

const sectionPaths=new Set([...Object.values(tabSections).flat().map(section=>section.href.split('?')[0]),'#/archive']);

const crumbIcons = {
  '资料库':'files','资料文件':'files','研究资料':'recipes','图书画册':'recipes','参考资料':'recipes',
  '人文机构':'map','博物馆':'map','专题图书馆':'recipes','复原工作室':'nodes','技艺与目录':'motifs','纹样':'motifs','配方':'recipes','模型':'models','节点样式':'nodes','盘辫':'nodes','发辫':'nodes','单麻花':'nodes','双麻花':'nodes','阵列细辫':'nodes','贴头编辫':'nodes','盘髻':'nodes',
  '影像':'images','中国地域索引':'map','民族索引':'globe','参与共创':'nodes','资料库管理':'files','UV 图纸':'drawings'
};
function decorateBreadcrumb(nav){
  nav.setAttribute('aria-label','当前位置');
  for(const field of nav.children){
    if(field.classList.contains('wiki-crumb-separator')||/^[›/]+$/.test(field.textContent.trim())){
      field.setAttribute('aria-hidden','true');
      field.classList.add('wiki-crumb-separator');
      if(!field.querySelector('.wiki-crumb-chevron'))field.innerHTML='<svg class="wiki-crumb-chevron" viewBox="0 0 12 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m2 2 6 6-6 6"/></svg>';
      continue;
    }
    if(field.hasAttribute('aria-hidden') || field.firstElementChild?.matches('.ui-line-icon'))continue;
    const icon=crumbIcons[field.textContent.trim()] || (field.hash?.startsWith('#/asset/')?'models':'drawings');
    field.insertAdjacentHTML('afterbegin',lineIcon(icon));
  }
}

export function mountPageHistory(container){
  const saved=history.state?.wwWikiHistory;let index=saved?.index??0,max=saved?.max??index,lastURL=location.href,travelling=false;
  const bar = document.createElement('nav');
  bar.className = 'rm-page-history';
  bar.setAttribute('aria-label', '浏览历史');
  bar.innerHTML = `
    <button type="button" data-history-back aria-label="返回上一页" title="返回上一页">${lineIcon('chevron-left')}</button>
    <button type="button" data-history-forward aria-label="前进到下一页" title="前进到下一页">${lineIcon('chevron-right')}</button>`;
  const back = bar.querySelector('[data-history-back]');
  const forward = bar.querySelector('[data-history-forward]');

  const portrait = matchMedia('(orientation: portrait)');
  const headerNav = document.querySelector('.header-row > .site-nav');
  function place() {
    const inHeader = portrait.matches && headerNav;
    if (inHeader && bar.nextElementSibling !== headerNav) headerNav.before(bar);
    const breadcrumb = container.querySelector('.rm-breadcrumb, .ich-crumbs[aria-label="当前位置"]');
    if (!breadcrumb) {
      if (!inHeader && bar.nextElementSibling !== container) container.before(bar);
      return;
    }
    decorateBreadcrumb(breadcrumb);
    breadcrumb.hidden=sectionPaths.has((location.hash||'#/').split('?')[0]);
    let row = breadcrumb.parentElement;
    if (!row.classList.contains('rm-history-row')) {
      row = document.createElement('div');
      row.className = 'rm-history-row';
      breadcrumb.before(row);
      row.append(breadcrumb);
    }
    if (!inHeader && bar.parentElement !== row) row.append(bar);
  }

  portrait.addEventListener('change', place);
  place();
  new MutationObserver(place).observe(container, {childList: true, subtree: true});
  const paint=()=>{back.disabled=index<=0;forward.disabled=index>=max;};
  const stamp=()=>history.replaceState({...history.state,wwWikiHistory:{index,max}},'',location.href);
  stamp();paint();back.onclick=()=>history.back();forward.onclick=()=>history.forward();
  window.addEventListener('popstate',()=>{const state=history.state?.wwWikiHistory;if(state){index=state.index;max=Math.max(max,index);travelling=true;paint();}});
  window.addEventListener('hashchange',()=>{if(lastURL===location.href)return;lastURL=location.href;if(travelling){travelling=false;stamp();paint();return;}const state=history.state?.wwWikiHistory;if(state&&state.index!==index){index=state.index;max=Math.max(max,index);}else{index++;max=index;}stamp();paint();});
}
