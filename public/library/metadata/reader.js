import {breadcrumb} from '../breadcrumb.js';

const base = '#/research/metadata';

export async function renderMetadata({view,el,params,isStale,token}) {
  const response = await fetch(new URL('./handbook.html',import.meta.url));
  if (!response.ok) throw new Error('元数据著录规范加载失败。');
  const documentText = await response.text();
  if (isStale(token)) return;
  const article = new DOMParser().parseFromString(documentText,'text/html').querySelector('article.metadata-guide');
  if (!article) throw new Error('未找到元数据字段表。');
  const page = document.importNode(article,true);
  page.prepend(breadcrumb(el,['研究资料','#/research'],'元数据著录规范'));
  const sections = [...page.querySelectorAll('details[id]')];
  const selected = sections.find(section => section.id === params.get('section'));
  if (selected) {
    sections.forEach(section => { section.open = section === selected; });
  }
  const menu = el('select', {'aria-label':'查找字段表'}, [
    el('option',{value:'',text:'选择资料类型'}),
    ...sections.map(section => el('option',{value:section.id,text:section.querySelector('summary').textContent}))
  ]);
  if (selected) menu.value = selected.id;
  menu.addEventListener('change',() => {
    if (menu.value) location.hash = base + '?section=' + encodeURIComponent(menu.value);
  });
  page.querySelector('p').after(menu);
  view.replaceChildren(page);
  document.title = '元数据著录规范 · W&W Wiki';
  if (selected) requestAnimationFrame(() => { if (selected.isConnected) selected.scrollIntoView(); });
}
