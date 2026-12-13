import additions from './atlas-countries.json' with {type:'json'};
import {costumeLocalities} from './costume-localities.js';
import {mapBooks,mapInstitutions} from './map-sources.js';
import {institutionReference} from './institution-reference.js';

const editions={
  poland:{
    ethnic:['Zylik','PL-DPG-2016','据 2016 年版第 31 页附图概绘，按连续色区合并展示，图中列出的地方群体可能共享一个色区。'],
    costume:['PTL','PL-APSL','从波兰民族学会分册目录中选取可定位的地名。']
  },
  belarus:{
    ethnic:['Цітоў','BY-SUTD-2026','据 2026 年会议论文集第 176 页图 1 概绘。原图署名 В. С. Цітоў，以过渡带表示十九世纪至二十世纪初的六个历史民族志区域。本站沿过渡带中部概绘分界。'],
    costume:['1981','BY-BNA-1981','米哈西·拉马纽克编著，明斯克 1981 年版。']
  },
  russia:{
    ethnic:['Манаков','RU-MANAKOV-14','据 А. Г. Манаков 2012 年论文第 27 页图 2 概绘，展示十一个主区，原图的 IIIа、Vа 两个次区分别并入 III、V。未标明归属的范围留空。'],
    costume:['1967','RU-IEA-1967','据苏联科学院民族志研究所 1967 年版图集，主题为十九世纪中叶至二十世纪初的俄罗斯族农民服饰。']
  }
};
const gregNote='GREG（2010）依据苏联《世界民族图集》整理历史族群分布。混居区并列显示族名，原图分类沿用当时的称谓。留白表示图源未覆盖，不代表无人居住。';
for(const {key} of Object.values(additions))editions[key]={ethnic:['GREG','GREG-2010',gregNote]};
export const japanMap={key:'japan',type:'都道府县'};
editions.japan={ethnic:['GREG','GREG-2010',gregNote+' 日本部分只列日本人和阿伊努人两类。北海道的五处阿伊努人图斑不代表其全部传统活动范围，原图也未单列琉球人。']};
export function mapEditions(country){
  const views={};
  for(const [key,[suffix,id,note]] of Object.entries(editions[country]||{})){
    const points=key==='costume'?costumeLocalities[country]:null;
    if(points&&!points.length)continue;
    const book=mapBooks.find(b=>b.id==='WW-BIB-'+id);
    views[key]={label:(points?'服饰':'民族志区域')+'（'+suffix+'）',book,note,points};
  }
  if(country==='ireland')views.provinces={label:'传统省份（爱尔兰旅游局）',file:'ireland-provinces',
    url:'https://www.ireland.com/en-us/help-and-advice/practical-information/irelands-counties-and-provinces/',
    note:'按爱尔兰旅游局列出的郡与传统省份对应关系合并。阿尔斯特只显示共和国境内的卡文、多尼戈尔和莫纳亨三郡。'};
  return views;
}

export function mapVersionSection(country,code,esc){
  const admin=country.key==='japan'?'<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html">日本国土交通省 · 国土数值信息 N03</a> · 2025 年 1 月 1 日':country.key==='latvia'?'<a href="https://www.geoboundaries.org/api/current/gbOpen/LVA/ADM1/">Geoportal of Latvia / geoBoundaries 2021</a> · CC BY 4.0。按 2025 年 7 月调整，将瓦拉克利亚尼并入马多纳。':country.key==='russia'?
    '<a href="https://www.geoboundaries.org/">geoBoundaries</a> · OpenStreetMap 贡献者 / Wambacher，ODbL 1.0':
    '<a href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/">Natural Earth 1∶1000 万一级行政区</a>';

  const scope={uk:'按四个构成国合并。',ireland:'按共和国 26 个传统郡合并，地方政府辖区另有划分。',france:'含本土 13 个大区和 5 个海外大区。',finland:'含奥兰自治区。',usa:'含 50 州及华盛顿哥伦比亚特区。',ukraine:'含克里米亚自治共和国、基辅市和塞瓦斯托波尔市。'}[country.key]||'';
  const layers=[],books=new Map(),orgs=new Map();
  const countryUrl='#/atlas?country='+country.key;
  const layer=(href,label,note)=>'<div class="edition-layer"><a href="'+href+'">'+esc(label)+'</a><p>'+note+'</p></div>';
  layers.push(layer(countryUrl,country.type+' · 行政区划',admin+(additions[code]&&country.key!=='latvia'?' 5.1.1。':'')+scope));
  let index='';
  for(const [key,{label,book,note,points,url}] of Object.entries(mapEditions(country.key))){
    if(!book){
      layers.push(layer(countryUrl+'&amp;layer='+key,label,esc(note)+' <a href="'+url+'">分区出处</a>'));
      continue;
    }
    const org=mapInstitutions.find(row=>row.id===book.org);
    if(org)orgs.set(org.id,org);
    books.set(book.id,book.chinese);
    layers.push(layer(countryUrl+'&amp;layer='+key,label,esc(note)+(points?'标记仅指示文献中的地点，不代表服饰流行范围。':'图面按本站底图裁切，界线仅供比较。')));
    if(points)index='<details class="edition-index"><summary>服饰地点（'+points.length+'）</summary><ul>'+points.map(p=>
      '<li><a href="'+esc(p.url)+'"><strong>'+esc(p.name)+'</strong><span>'+esc(p.nativeName)+'</span><small>'+esc(p.ref)+'</small></a></li>').join('')+
      '</ul>地点坐标来自 <a href="https://www.geonames.org/">GeoNames</a>（CC BY 4.0）。</details>';
  }
  if(country.key==='poland')books.set('WW-BIB-FDCAP-1991','波兰民间舞蹈与服饰图集');
  const refs=[...books].map(([id,title])=>'<a href="#/asset/'+id+'">《'+esc(title)+'》</a>').join('');
  return '<section class="region-entry-section edition-panel" data-ai-section="world-'+code+':map-editions"><h2>地图版本</h2><div class="edition-layers">'+layers.join('')+'</div>'+index+
    '<div class="edition-books"><strong>参考书目</strong>'+refs+'</div>'+[...orgs.values()].map(org=>institutionReference(org,'地图来源机构')).join('')+'</section>';
}
