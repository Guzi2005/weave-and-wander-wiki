import {readingHistory} from './reading-history.js';
import {lineIcon} from './line-icons.js';
import {tabSections} from './navigation-sections.js';

const sectionPaths=new Set([...Object.values(tabSections).flat().map(section=>section.href.split('?')[0]),'#/archive']);

const crumbIcons = {
  '知识图谱':'affiliate','资料库':'files','资料文件':'files','研究资料':'recipes','图书与文献':'recipes','参考资料':'recipes',
  '人文机构':'building-arch','博物馆':'map','专题图书馆':'recipes','复原工作室':'nodes','协会与学会':'users-group','技艺与目录':'motifs','纹样':'motifs','民族色':'color-swatch','模型':'models','节点样式':'nodes','民族挂件':'nodes','盘辫':'nodes','发辫':'nodes','单麻花':'nodes','双麻花':'nodes','阵列细辫':'nodes','贴头编辫':'nodes','盘髻':'nodes',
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
  const saved=history.state?.wwWikiHistory;let index=saved?.index??0,max=saved?.max??index,travelling=false;
  const reading=readingHistory(container);
  const bar = document.createElement('nav');
  bar.className = 'rm-page-history';
  bar.setAttribute('aria-label', '浏览历史');
  bar.innerHTML = `
    <button type="button" data-history-back aria-label="返回上一页" title="返回上一页">${lineIcon('chevron-left')}</button>
    <button type="button" data-history-forward aria-label="前进到下一页" title="前进到下一页">${lineIcon('chevron-right')}</button>`;
  const back = bar.querySelector('[data-history-back]');
  const forward = bar.querySelector('[data-history-forward]');

  document.body.append(bar);
  function syncBreadcrumb() {
    const breadcrumb = container.querySelector('.rm-breadcrumb, .ich-crumbs[aria-label="当前位置"]');
    if (!breadcrumb) return;
    decorateBreadcrumb(breadcrumb);
    breadcrumb.hidden=!breadcrumb.closest('.stamp-album,.ap-image-library,.relation-map,.magazine-directory')&&sectionPaths.has((location.hash||'#/').split('?')[0]);
    let row = breadcrumb.parentElement;
    if (!row.classList.contains('rm-history-row')) {
      row = document.createElement('div');
      row.className = 'rm-history-row';
      breadcrumb.before(row);
      row.append(breadcrumb);
    }
  }

  syncBreadcrumb();
  new MutationObserver(syncBreadcrumb).observe(container, {childList: true, subtree: true});
  const paint=()=>{back.disabled=index<=0;forward.disabled=index>=max;};
  const stamp=()=>history.replaceState({...history.state,wwWikiHistory:{index,max}},'',location.href);
  stamp();paint();back.onclick=()=>history.back();forward.onclick=()=>history.forward();
  window.addEventListener('wiki-route-ready',()=>reading.enter(index));
  window.addEventListener('popstate',()=>{
    reading.leave(index);
    const state=history.state?.wwWikiHistory;
    travelling=!!state;
    if(state){
      index=state.index;
      max=Math.max(max,index);
      paint();
    }
  });
  window.addEventListener('hashchange',()=>{
    if(!travelling){
      reading.leave(index);
      reading.branch(index);
      index++;
      max=index;
    }
    travelling=false;
    stamp();
    paint();
  });
}
