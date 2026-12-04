import {breadcrumb} from '../breadcrumb.js';
import {additionalNames} from '../web-reference.js';

const base = '#/research/metadata';
const sampleHref = key => base + '/examples/' + key;
const file = name => new URL(name, import.meta.url);

async function read(name) {
  const response = await fetch(file(name));
  if (!response.ok) throw new Error('著录规范加载失败，请刷新重试。');
  return name.endsWith('.json') ? response.json() : response.text();
}

function directory(el, rows) {
  const section = el('section', {id:'templates', 'data-ai-section':'metadata-guide:templates'}, [
    el('h2', {text:'按模板查虚构示例'}),
    el('p', {text:'选一项可阅读示范正文，展开著录数据可查看字段值和附表。样例之间的链接仅在示例集内跳转。'})
  ]);
  for (const group of new Set(rows.map(row => row.group))) {
    section.append(el('h3', {text:group}), el('ul', {class:'metadata-directory'}, rows.filter(row => row.group === group).map(row =>
      el('li', {}, [el('a', {href:sampleHref(row.key)}, [el('strong', {text:row.template}), el('span', {text:row.title})])])
    )));
  }
  return section;
}

function section(el, row, key, title, children) {
  return el('section', {'data-ai-section':'metadata-example-' + row.key + ':' + key}, [el('h2', {text:title}), ...children]);
}

function example(el, row, rows) {
  const link = entry => el('a', {href:sampleHref(entry.key), text:entry.title});
  const data = row.data;
  const page = el('article', {class:'metadata-guide metadata-example'}, [
    breadcrumb(el, ['研究资料','#/research'], ['元数据著录规范',base], row.template),
    el('p', {class:'metadata-kind',text:'虚构示例 · ' + row.template}),
    el('h1', {text:row.title})
  ]);
  if (data.names?.length) page.insertAdjacentHTML('beforeend', additionalNames(row.title,data.names));
  const fields = [['编号',data.id],['类别',data.category],
    ['年代',data.date_text],['地点',data.place || data.area],['主办者',data.host],['展期',[data.startDate,data.endDate].filter(Boolean).join(' 至 ')],
    ['公布批次',data.batch],['保护单位',data.protectionUnit],['目录年份',data.year],['整理状态',data.status]];
  const facts = el('dl',{class:'metadata-facts'});
  for (const [label,value] of fields) if (value) facts.append(el('dt',{text:label}), el('dd',{text:value}));
  if (facts.children.length) page.append(facts);
  const related = el('div', {class:'metadata-example-body'}, row.sections.map(part =>
    section(el,row,part.key,part.heading,[el('p',{text:part.text})])));
  const layout = el('div', {class:'metadata-example-layout'}, [related]);
  page.append(layout);
  const used = new Set();
  const references = (key, title, entries) => {
    const selected = entries.filter(entry => entry && !used.has(entry.key));
    if (!selected.length) return;
    selected.forEach(entry => used.add(entry.key));
    related.append(section(el,row,key,title,[el('ul',{},selected.map(entry => el('li',{},[link(entry)])))]));
  };
  if (data.category === '地区') {
    references('children','下一级地区示例',rows.filter(entry => entry.data.region_parent_id === data.id));
    references('local','本地区收录的示例',rows.filter(entry => data.local_entry_ids?.includes(entry.data.id)));
  }
  const ids = row.illustrations || data.illustration_ids || [];
  const illustrated = data.media?.length ? [row] : ids.map(id => rows.find(entry => entry.data.id === id)).filter(Boolean);
  const paths = new Set();
  const figures = [];
  for (const entry of illustrated) {
    for (const media of entry.data.media || []) {
      if (media.role !== 'generated_concept' || !media.path.startsWith('/assets/research/metadata-examples/') || paths.has(media.path)) continue;
      paths.add(media.path);
      used.add(entry.key);
      const image = el('img', {src:media.path,alt:media.title,width:media.width,height:media.height,decoding:'async'});
      const content = entry === row ? image : el('a', {href:sampleHref(entry.key),'aria-label':'查看图版 · ' + entry.title}, [image]);
      figures.push(el('figure', {}, [content,el('figcaption',{text:media.label})]));
    }
  }
  if (figures.length) related.prepend(section(el,row,'figures',row.data.category === '图像' ? '插画' : '正文引用的影像',figures));
  else references('figures','正文引用的影像',illustrated.filter(entry => entry !== row));
  const source = data.source;
  if (source?.title) {
    const reference = rows.find(entry => entry.data.id === (source.record_id || source.site_id));
    if (reference) used.add(reference.key);
    const note = [source.author, source.title, source.site, source.year || source.date,
      source.chapter, source.pages && '第 ' + source.pages + ' 页', source.figure].filter(Boolean).join('．');
    layout.append(el('aside',{'aria-label':'示例引文'},[section(el,row,'source','资料来源',[el('p',{text:note + '。'}), ...(reference ? [link(reference)] : [])])]));
  }
  references('related','相关示例',row.links.map(key => rows.find(entry => entry.key === key)));
  const json = value => el('pre',{},[el('code',{text:JSON.stringify(value,null,2)})]);
  page.append(el('details',{'data-ai-section':'metadata-example-' + row.key + ':fields'},[
    el('summary',{text:'展开著录数据'}),el('p',{text:'插画文件及其像素尺寸可核对；其余示例网址与附件路径用于演示著录格式。'}),json(data),
    ...(row.supplement ? [el('h3',{text:'配套附表'}),json(row.supplement)] : [])
  ]));
  return page;
}

export async function renderMetadata({view,el,pathPart,params,isStale,token}) {
  const index = pathPart === '/research/metadata';
  const [rows,html] = await Promise.all([read('examples.json'), index ? read('handbook.html') : null]);
  if (isStale(token)) return;
  let page;
  if (index) {
    page = document.importNode(new DOMParser().parseFromString(html,'text/html').querySelector('article'),true);
    page.querySelector('.metadata-offline')?.remove();
    page.prepend(breadcrumb(el,['研究资料','#/research'],'元数据著录规范'));
    page.querySelector('#scope').after(directory(el,rows));
    const toc = el('nav',{class:'metadata-toc','aria-label':'规范目录'},[...page.querySelectorAll('section[id]')].map(item =>
      el('a',{href:base+'?section='+item.id,text:item.querySelector('h2').textContent})));
    page.querySelector('h1').nextElementSibling.after(toc);
  } else {
    const key = /^\/research\/metadata\/examples\/([a-z-]+)$/.exec(pathPart)?.[1];
    const row = rows.find(entry => entry.key === key);
    page = row ? example(el,row,rows) : el('article',{class:'metadata-guide'},[
      el('h1',{text:'示例不存在'}),el('a',{href:base,text:'返回元数据著录规范'})
    ]);
  }
  view.replaceChildren(page);
  document.title = page.querySelector('h1').textContent + ' · W&W Wiki';
  const target = index && [...page.querySelectorAll('section[id]')].find(item => item.id === params.get('section'));
  if (target) requestAnimationFrame(() => { if (target.isConnected) target.scrollIntoView(); });
}
