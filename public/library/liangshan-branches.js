import {branchFacts} from './ethnic-branches.js';
import {regionCardGrid,regionSection} from './region-entry-cards.js';
import {formatBookPages} from './book-pagination.js';
import {localityMapHref} from './sichuan-divisions.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {liangshanBookId,liangshanId,bookTitle,localBranches,localityEntries} from './liangshan-regions.js';
import plates from './research/liangshan-plates.json' with {type:'json'};

const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href = id => '#/ethnic/'+id;
const link = (id,label) => '<a href="'+href(id)+'">'+escape(label)+'</a>';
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
  if(!place||['布拖','普格'].includes(place.name))html+='<p><a href="#/region/513400">地图 · 服饰三式与七支系</a></p>';
  if(id===liangshanId||['布拖','普格'].includes(place?.name)||['阿都','所地'].includes(branch?.name)){
    html+=section('相关帽饰',regionCardGrid([{href:'#/asset/node-yi-adu-hat',title:'圆盘八方帽',category:'布拖、普格',cover:'/assets/node-styles/yi-adu-hat.webp'}]));
  }
  if (branch) {
    const links = branch.places.map(n=>{
      const local = localityEntries.find(p=>p.name===n);
      return local ? link(local.id,n) : n;
    });
    html += section('地方支系','<p>曲木铁西、叶康杰在彝语北部方言区的研究中记述了'+branch.name+'支系。</p>');
    const qualifier = branch.name==='田坝'?'甘洛县田坝一带':links.join('、')+'等地';
    html += section('文献所见分布','<p>'+qualifier+'。'+(branch.name==='田坝'?link(localityEntries.find(p=>p.name==='甘洛').id,'甘洛地区资料'):'')+'</p>');
    return html+reference;
  }
  const relevant = localBranches.filter(b=>!place || b.places.includes(place.name));
  if (relevant.length) html += section('地方支系','<div class="rm-ethnic-catalog">'+relevant.map(b=>link(b.id,b.name)).join('')+'</div>'+reference);
  const mapHref = place ? localityMapHref(place.name) : '#/region/513400';
  if (mapHref) html += section('相关行政区划','<a href="'+escape(mapHref)+'">'+(place?place.name:'凉山彝族自治州')+'地图</a>');
  if (!place) {
    html += section('按地区查图版','<div class="rm-ethnic-catalog">'+localityEntries.map(p=>link(p.id,p.name+'地区')).join('')+'</div>');
  } else {
    const rows = plates.filter(p=>p.regions.includes(id));
    const cards=rows.map(p=>({title:p.title,href:'#/asset/'+encodeURIComponent(p.id),category:formatBookPages(p.page),
      cover:p.images?.length?'/assets/books/liangshan-yi/'+p.id.toLowerCase()+'-1.webp':null}));
    html+=regionSection(id,'subregions','下一级地区','')+regionSection(id,'local-entries','本地区收录条目',regionCardGrid(cards));
  }
  return html+section('相关图书',book);
}
