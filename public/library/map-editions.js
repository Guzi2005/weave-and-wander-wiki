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
export function mapEditions(country){
  const views={};
  for(const [key,[suffix,id,note]] of Object.entries(editions[country]||{})){
    const points=key==='costume'?costumeLocalities[country]:null;
    if(points&&!points.length)continue;
    const book=mapBooks.find(b=>b.id==='WW-BIB-'+id);
    views[key]={label:(points?'服饰':'民族志区域')+'（'+suffix+'）',book,note,points};
  }
  return views;
}

export function mapVersionSection(country,code,esc){
  const admin=country.key==='russia'?
    '<a href="https://www.geoboundaries.org/">geoBoundaries</a> · OpenStreetMap 贡献者 / Wambacher，ODbL 1.0':
    '<a href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/">Natural Earth 1∶1000 万一级行政区</a>';

  const layers=[],books=new Map(),orgs=new Map();
  const countryUrl='#/atlas?country='+country.key;
  const layer=(href,label,note)=>'<div class="edition-layer"><a href="'+href+'">'+esc(label)+'</a><p>'+note+'</p></div>';
  layers.push(layer(countryUrl,country.type+' · 行政区划',admin));
  let index='';
  for(const [key,{label,book,note,points}] of Object.entries(mapEditions(country.key))){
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
