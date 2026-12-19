import {branchFacts} from './ethnic-branches.js';
import {regionCardGrid,regionSection} from './region-entry-cards.js';
import {formatBookPages} from './book-pagination.js';
import {localityMapHref} from './sichuan-divisions.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {liangshanBookId,liangshanId,bookTitle,localBranches,localityEntries} from './liangshan-regions.js';
import plates from './research/liangshan-plates.json' with {type:'json'};

const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href = id => '#/ethnic/'+id;
const catalog = (items,suffix='') => regionCardGrid(items.map(({id,name})=>({href:href(id),title:name+suffix})));
const book = regionCardGrid([{href:'#/asset/'+liangshanBookId,title:'《'+bookTitle+'》',cover:'/assets/books/liangshan-yi/cover.webp'}]);
const section = (title,body) => '<section class="rm-knowledge-section"><h2>'+title+'</h2>'+body+'</section>';
const reference = '<p><a href="https://xbsk.xcc.edu.cn/xcxyxbsk/article/pdf/20251028002" target="_blank" rel="noreferrer">曲木铁西、叶康杰《彝语漫水湾话音系及词汇语法特点研究》，《西昌学院学报（社会科学版）》2026 年第 1 期，p78。</a></p>';
export function renderLiangshanBranch(id) {
  if (id !== liangshanId && !id.startsWith(liangshanId+'-')) return null;
  const place = localityEntries.find(row=>row.id===id);
  const branch = localBranches.find(row=>row.id===id);
  if (!place && !branch && id!==liangshanId) return null;
  const name = place ? place.name+'地区' : branch ? branch.name : '凉山彝族';
  const trail = [['服饰图鉴','#/atlas'],['彝族',href('ethnic-07')]];
  if (id!==liangshanId) trail.push(['凉山彝族',href(liangshanId)]);
  let html = breadcrumbHTML(...trail,name)+'<h1>'+name+'</h1>';
  if (id===liangshanId) html += branchFacts(id);
  const maps=[{href:'#/region/513400',title:'凉山彝族自治州',category:'服饰三式与七支系'}];
  if(place)maps.unshift({href:localityMapHref(place.name),title:place.name,category:'行政区划'});
  html+='<div class="sc-related">'+regionCardGrid(maps)+'</div>';
  if(id===liangshanId||['布拖','普格'].includes(place?.name)||['阿都','所地'].includes(branch?.name)){
    html+=section('相关帽饰',regionCardGrid([{href:'#/asset/node-yi-adu-hat',title:'圆盘八方帽',category:'布拖、普格',cover:'/assets/node-styles/yi-adu-hat.webp'}]));
  }
  if (branch) {
    const locals=branch.places.map(n=>localityEntries.find(p=>p.name===n)).filter(Boolean);
    html += section('地方支系','<p>曲木铁西、叶康杰在彝语北部方言区的研究中记述了'+branch.name+'支系。</p>');
    const qualifier=branch.name==='田坝'?'甘洛县田坝一带':branch.places.filter(n=>!locals.some(p=>p.name===n)).join('、');
    html+=section('文献所见分布',catalog(locals)+(qualifier?'<p>'+qualifier+'</p>':''));
    return html+reference;
  }
  const relevant = localBranches.filter(b=>!place || b.places.includes(place.name));
  if(relevant.length)html+=section('地方支系',catalog(relevant)+reference);
  if (!place) {
    html+=section('按地区查图版',catalog(localityEntries,'地区'));
  } else {
    const rows = plates.filter(p=>p.regions.includes(id));
    const cards=rows.map(p=>({title:p.title,href:'#/asset/'+encodeURIComponent(p.id),category:formatBookPages(p.page),
      cover:p.images?.length?'/assets/books/liangshan-yi/'+p.id.toLowerCase()+'-1.webp':null}));
    html+=regionSection(id,'subregions','下一级地区','')+regionSection(id,'local-entries','本地区收录条目',regionCardGrid(cards));
  }
  return html+section('相关图书',book);
}
