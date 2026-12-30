import {styleIndex} from './lt-line-styles.js';
// Printed pp. 82–84. A dash is a printed dash, an empty cell is blank.
export const bookId='WW-BIB-LT-TUMENAS-2002';
export const pdf='https://etalpykla.lituanistika.lt/object/LT-LDB-0001%3AB.03~2002~1566473172507/B.03~2002~1566473172507.pdf';
export const regions=['祖基亚','奥克施泰蒂亚','苏瓦尔基亚','萨莫吉希亚','小立陶宛'];
export const types=[
 ['菱形','Rombas','akučių, varnakio, dzvonkučių','12.5 12 2 16 5.6'],
 ['十字','Kryžiukas','krikštelių, kryželių, kryžiokėlių','11 15 10 13 5.2'],
 ['小玫瑰','Roželė','rožikės, erškėtrožiukės, erškėtukų','9.25 14 10 13 5.6'],
 ['十字点饰菱形','Rombas su kryžiuku bei taškučiais','kryžlangėlių, langučių','7 5 2 6 -'],
 ['蛙与蟹','Varlytė – vėžiukas','varliukės, vėžiukų, keturkėlos','7 5 5 7 5.2'],
 ['带钩屋顶','Stogelis su kabliukais','žirgelių, puserškėčio','7 5 8 3 2'],
 ['小马','Žirgelių','žirgelio, arkliuko','4.6 3 3 - -'],
 ['双顶伸枝菱形','Rombas su ataugėlėmis dviejose viršūnėse','','4.6 3 4 9 14'],
 ['小云杉','Eglutė','eglučių, eglalės, šluotelės','4 4 7 6 2.8'],
 ['带方格斜矩形','Įstrižas stačiakampis su langučiais','','2.3 - 1 - -'],
 ['星形玫瑰','Žvaigždinė roželė','žvaigždučių, roželės','2.3 2 1 - 4.7'],
 ['屋顶','Stogelis','','- 3 3 4 5.2'],
 ['Panevala','Panevala','panevalos','3.7 - 3 - -'],
 ['心形顶饰菱形','Rombas su širdelėmis viršūnėse','plačiakojo','- - 3 - 3.3'],
 ['马头','Arklio galvutė','arklio galvukės','0.5 - 3 - -'],
 ['五格十字','Penkių langelių kryžiukas','','0.5 - - - 3.3'],
 ['云杉形括纹间的基本纹','Elementarus raštas tarp eglutinių skliaustelių','','- - - 2 2.8'],
 ['耙齿十字','Grėbliukinis kryžius','','2.3 - 1 - -'],
 ['小耙','Grėbliukas','grėblėlio, grėblučio','1.8 7 3 2 1'],
 ['折齿耙','Grėbliukai su užlaužtais dantukais','sulaužtinio grėbliuko','1.8 - 2 - 2'],
 ['横向折线','Skersinis zigzagas','vingelio, lankučio','1.8 - 1 - 3.8'],
 ['四个 V 形组成的十字','Keturių V raidžių pavidalo kryžiukas','gvazdikėlių','1.8 5 4 8 3.3'],
 ['星形十字','Žvaigždinis kryžiukas','liktoriukų','1.5 2 3 - -'],
 ['蛙形与星形十字之间的过渡型','Tarpinio pavidalo tarp varlytės ir žvaigždinio kryžiuko tipo','','1.3 - 1 - -'],
 ['猫足','Katpėdėlė','katpėdėlės, dimučių, šiškučių','1.35 - 3 - -'],
 ['齿状回折纹','Danteliuotas meandras','','1.4 - 2 - -'],
 ['回折纹','Meandras','','- - - - 2.8'],
 ['心形与山羊蹄','Širdelė – ožkanagutis','ožkos nagučių, ožkos pėdukais, spalgenų','- - 1 4 6'],
 ['齿状菱形','Danteliuotas rombas','obuoliuko, žąsiažarnio','1.4 - 1 - -'],
 ['齿状十字','Danteliuotas kryžius','','1.4 - 1 - -'],
 ['纵向折线','Išilginis zigzagas','krypučių','1.4 3 1 4 -'],
 ['方形伸枝菱形','Rombas su kvadratinėmis ataugėlėmis','','1.25 - 2 - -'],
 ['小蛇','Žalčiukas','žaltinėlio','1.25 3 5 _ 16'],
 ['卍形','Svastika','','1 3 4 3 5.2'],
 ['齿形折线','Dantytas zigzagas','žąsiažarnio','1 - 2 - -'],
 ['卍形玫瑰','Svastikinė roželė','','- - 1 - -'],
 ['卍形小蟹','Svastikinis vėželis','','- - 2 - -']
].map(([zh,lt,folk,data],i)=>({
  no:i+1,zh,lt,folk,page:i<13?81:i<25?82:83,
  values:data.split(' ').map(x=>x==='-'?'—':x==='_'?null:Number(x))
}));

const slugs=['dzukija','aukstaitija','suvalkija','zemaitija','minor'];
const notes={
  counts:[81,'第 81–84 页，表 XIX，样本与地区比例'],
  snake:[84,'第 84–85 页，小蛇纹及西部地区的分布'],
  bands:[256,'第 256–257 页，织带的方向和构图'],
  names:[258,'第 258–259 页，纹样组合及民间命名'],
  style:[74,'第 74–75 页，纹样表现方式与分布，第 1–9 项'],
  paper:[29,'第 29–33 页，表 10–14 及正文',true],
  ex75:[75,'第 75–76 页，表 X、XI，单线与压缩单线'],
  ex76:[76,'第 76 页，表 XII、XIII，底色勾边与细线随形'],
  ex77:[77,'第 77 页，表 XIV，复线'],
  ex78:[78,'第 78 页，表 XV 续、XVI，宽线开格与耙齿线'],
  ex79:[79,'第 79 页，表 XVII、XVIII，点饰面与锯齿轮廓']
};
function references(){
  const refs=new Map();
  const cite=key=>{
    if(!refs.has(key))refs.set(key,{n:refs.size+1,uses:0});
    const ref=refs.get(key);
    return `<sup><a href="#lt-note-${ref.n}" id="lt-ref-${ref.n}-${++ref.uses}" data-lt-note="${ref.n}" aria-describedby="lt-note-${ref.n}">[${ref.n}]</a></sup>`;
  };
  function end(){
    return `<section class="lt-notes"><h2>注释</h2><ol>${[...refs].map(([key,{n}])=>{
      const [page,text,paper]=notes[key];
      const title=paper?'探寻波罗的海织带的符号体系：从学术解释到传统民间分类':'立陶宛传统挑织带纹样：类型学与语义学';
      const imprint=paper?'Acta Academiae Artium Vilnensis，31，2003':'Vilnius，Diemedis，2002';
      return `<li tabindex="-1" id="lt-note-${n}"><span>Vytautas Tumėnas，《<a href="#/asset/${paper?'WW-BIB-LT-TUMENAS-2003':bookId}?pdfPage=${page-(paper?20:1)}">${title}</a>》，${imprint}，${text}。</span> <a href="#lt-ref-${n}-1" data-lt-return aria-label="回到注释 ${n} 的引用处">↩</a></li>`;
    }).join('')}</ol><div role="tooltip" class="lt-tip" hidden></div></section>`;
  }
  return {cite,end};
}
const pic=t=>`<img src="/assets/patterns/lt-op/xix-${t.no}.webp" alt="${t.zh}" loading="lazy">`;
const regionLink=i=>'#/region/world-440/ethno/'+slugs[i];
export function tableXIX(reference){
  const source={record_id:bookId,url:pdf+'#page=81',pages:'第 82–84 页 · 表 XIX',title:'立陶宛传统挑织带纹样：类型学与语义学'};
  const {cite,end}=references();
  return (reference?.(source)||'')+`<link rel="stylesheet" href="/library/lt-xix.css">
  <div class="lt-study"><section class="lt19" data-ai-section="WW-PAT-LT-10:regional-xix">
    <h2>五地织带上的纹样</h2>
    <p>图梅纳斯比较了 444 条织带。他把研究中采用或拟定的名称与民间叫法并列，按五个民族志区域统计纹样。表 XIX 第 6 类的民间叫法之一是 <i lang="lt">žirgelių</i>，这个词又是第 7 类的类名。${cite('counts')}</p>
    <div class="lt-atlas"><figure><svg viewBox="0 0 440 333" aria-label="立陶宛民族志区域，点击地区按占比排序"></svg>
    <figcaption>民族志区域 · <a href="#/region/world-440">立陶宛</a> · <a href="https://www.geoportal.lt/" target="_blank" rel="noopener">Geoportal.lt</a></figcaption></figure>
    <div class="lt-rank" aria-live="polite"></div></div>
    <p>在小立陶宛，蛇纹占 16%，双顶伸枝菱形占 14%。在苏瓦尔基亚，同两类纹样分别占 5% 和 4%。作者将蛇纹在西部的集中分布与西波罗的海文化联系起来。${cite('snake')}</p>
    <h3>表 XIX　37 类纹样的地区分布</h3>
    <small>点地区名排列纹样，点纹样名排列地区，再点一次逆序。编号沿用专著表 XIX，斜体为民间叫法。</small>
    <div class="lt19-scroll" tabindex="0"><table><thead></thead><tbody></tbody></table></div>
    <p>横杠与空白照录。第 33 类的萨莫吉希亚栏为空。第 34 类在该栏为 3%，正文却称当地未见，表内保留原数。${cite('snake')}</p>
    <h3>织带的构图与民间命名</h3>
    <p>从织带的长边看，顺着带长是纵向，横跨带宽是横向。图梅纳斯把单线的点、三线的十字视作基本单元。五地都用斜线，祖基亚和苏瓦尔基亚还常把横线与斜线或纵线组合。${cite('bands')}</p>
    <p>同一条带上可以并排织出几列纹样。用字母表示各列的纹样，两列可排成 AB，三列可排成 ABA 或 ABC。作者举出的五列实例来自苏瓦尔基亚，中央一列两侧按相反次序排列，形成 ABCBA。${cite('bands')}</p>
    <p>祖基亚织带常把纹样交错排成棋盘格，也会将折线织成网，或把花形放进菱形之中。作者另将搜集到的 381 个民间称呼归为 99 类。这个分类统计的是名称，表 XIX 的 37 类则用于比较图形分布。${cite('names')}</p>
  </section>${styleIndex(cite)}${end()}</div>`;
}
function mapRegions(geo){
  const points=[[240,267],[306,112],[140,242],[111,96],[45,170]];
  return geo.features.map(({geometry,properties})=>{
    const i=regions.indexOf(properties.name);
    if(i<0)return '';
    const path=geometry.coordinates.flat().map(ring=>'M'+ring.map(([x,y])=>Math.round((x-20.8)*71)+','+Math.round((56.5-y)*123)).filter((v,j,a)=>v!==a[j-1]).join('L')+'Z').join('');
    return `<g tabindex="0" role="button" data-area="${i}" aria-label="${regions[i]}"><path fill-rule="evenodd" d="${path}"/><text x="${points[i][0]}" y="${points[i][1]}">${regions[i]}</text></g>`;
  }).join('');
}
export function mountXIX(root,signal){
  const box=root.querySelector('.lt-study');
  if(!box)return;
  const map=box.querySelector('.lt-atlas svg'),scroll=box.querySelector('.lt19-scroll');
  const order=[0,1,2,3,4];
  let area=4,col=null,row=null,vertical=-1,horizontal=-1;
  const attr=direction=>direction?` aria-sort="${direction>0?'ascending':'descending'}"`:'';
  const arrow=d=>d?(d>0?' ↑':' ↓'):'';
  const compare=(a,b,dir)=>typeof a==='number'?(typeof b==='number'?dir*(a-b):-1):Number(typeof b==='number');
  function draw(){
    map.querySelectorAll('[data-area]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.area)===area));
    const byArea=(a,b,dir)=>compare(a.values[area],b.values[area],dir);
    const top=types.slice().sort((a,b)=>byArea(a,b,-1)).slice(0,4);
    box.querySelector('.lt-rank').innerHTML=`<h3><a href="${regionLink(area)}">${regions[area]}</a></h3>`+top.map(t=>`<button data-find="${t.no}">${pic(t)}<span>${t.zh}</span><b>${t.values[area]}%</b></button>`).join('');
    const list=types.slice(),cols=order.slice();
    if(col===-1)list.sort((a,b)=>vertical*(a.no-b.no));
    else if(col!==null)list.sort((a,b)=>byArea(a,b,vertical));
    if(row)cols.sort((a,b)=>compare(row.values[a],row.values[b],horizontal));
    box.querySelector('thead').innerHTML='<tr>'+[-1,...cols].map(i=>`<th scope="col"${attr(col===i&&vertical)}><button data-col="${i}">${regions[i]||'原表编号'}${arrow(col===i&&vertical)}</button></th>`).join('')+'</tr>';
    box.querySelector('tbody').innerHTML=list.map(t=>`<tr><th scope="row"${attr(t===row&&horizontal)}><button data-row="${t.no}">${pic(t)}<span>${String(t.no).padStart(2,'0')}　${t.zh}${arrow(t===row&&horizontal)}<small lang="lt">${t.lt}${t.folk?`<i>${t.folk}</i>`:''}</small></span></button></th>
      ${cols.map(i=>t.values[i]).map(v=>typeof v==='number'?`<td style="--ink:${v*100/16}%">${v}%</td>`:`<td aria-label="${v?'原表横杠':'原表空白'}">${v??''}</td>`).join('')}</tr>`).join('');
  }
  function sort(target){
    const {area:i,col:c,row:r,find}=target.dataset;
    if(r||find){
      const next=types[Number(r||find)-1];
      horizontal=next===row?-horizontal:-1;
      row=next;
    }else{
      const next=Number(i??c);
      vertical=next===col?-vertical:next<0?1:-1;
      if(next>=0)area=next;
      col=next;
      scroll.scrollTop=0;
    }
    draw();
    const focus=box.querySelector(r||find?'[data-row="'+row.no+'"]':'[data-col="'+col+'"]');
    if(i===undefined)focus.focus({preventScroll:true});
    if(find)focus.scrollIntoView({block:'center'});
  }
  const tip=box.querySelector('.lt-tip');
  function show(a){
    tip.textContent=box.querySelector(a.hash+' span').textContent;
    tip.hidden=false;
    const rect=a.getBoundingClientRect();
    tip.classList.toggle("below",rect.top<=tip.offsetHeight+12);
    tip.style.left=Math.max(8,Math.min(rect.left-16,innerWidth-tip.offsetWidth-8))+'px';
    tip.style.top=(rect.top>tip.offsetHeight+12?rect.top-tip.offsetHeight-8:rect.bottom+8)+'px';
  }
  for(const a of box.querySelectorAll('[data-lt-note]')){
    for(const type of ['mouseenter','focus'])a.addEventListener(type,()=>show(a),{signal});
    for(const type of ['mouseleave','blur'])a.addEventListener(type,()=>tip.hidden=true,{signal});
  }
  window.addEventListener('scroll',()=>tip.hidden=true,{signal,capture:true});
  box.addEventListener('click',e=>{
    const jump=e.target.closest('[data-lt-note],[data-lt-return]');
    if(jump){
      e.preventDefault();e.stopPropagation();
      const dest=box.querySelector(jump.hash);
      if(jump.dataset.ltNote)dest.querySelector('[data-lt-return]').hash=jump.id;
      dest.focus({preventScroll:true});dest.scrollIntoView({block:'center'});tip.hidden=true;return;
    }
    const control=e.target.closest('[data-area],[data-row],[data-col],[data-find]');
    if(control)sort(control);
  },{signal});
  box.addEventListener('keydown',e=>{
    if(e.key==='Escape')tip.hidden=true;
    if(e.target.matches('[data-area]')&&['Enter',' '].includes(e.key)){e.preventDefault();sort(e.target)}
  },{signal});
  draw();
  fetch('/library/lithuania-ethnography.geo.json',{signal}).then(r=>r.json()).then(geo=>{
    map.innerHTML=mapRegions(geo);
    map.querySelector('[data-area="'+area+'"]')?.setAttribute('aria-pressed','true');
  }).catch(()=>{map.closest('figure').hidden=true});
}
