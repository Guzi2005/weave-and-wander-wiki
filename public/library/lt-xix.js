import rows from './lt-op-grid.json' with {type:'json'};
import {styleIndex} from './lt-line-styles.js';
import {loadLithuaniaLayer,renderLithuaniaFeatures} from './lithuania-map.js';
import {layerSource,updateMapInfo} from './map-information.js';
// Printed pp. 82–84. A dash is a printed dash, an empty cell is blank.
export const bookId='WW-BIB-LT-TUMENAS-2002';
export const pdf='https://etalpykla.lituanistika.lt/object/LT-LDB-0001%3AB.03~2002~1566473172507/B.03~2002~1566473172507.pdf';
export const regions=['祖基亚','奥克施泰蒂亚','苏瓦尔基亚','萨莫吉希亚','小立陶宛'];
// Preserve the case forms and order printed in table XIX. Uncertain local names are transliterated.
const folkZh={
  1:['小眼','乌鸦眼','小铃铛'],2:['小十字','小十字','小十字'],3:['小玫瑰','小野蔷薇','小荆棘'],
  4:['十字窗格','小窗格'],5:['小蛙','小蟹','凯图尔凯拉（音译）'],6:['小马','半荆棘'],
  7:['小马','小马'],9:['小云杉','小云杉','小扫帚'],11:['小星星','小玫瑰'],13:['帕涅瓦拉（音译）'],
  14:['宽足'],15:['小马头'],19:['小耙','小耙'],20:['折齿小耙'],21:['小弯','小弧'],
  22:['石竹花'],23:['小烛台'],25:['猫足','迪穆奇（音译）','小松果'],
  28:['山羊蹄','山羊脚印','蔓越莓'],29:['小苹果','鹅肠草'],31:['克里普奇（音译）'],
  33:['小蛇'],35:['鹅肠草']
};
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
 ['帕涅瓦拉','Panevala','panevalos','3.7 - 3 - -'],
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
  no:i+1,zh,lt,folk,folkZh:folkZh[i+1],page:i<13?81:i<25?82:83,
  values:data.split(' ').map(x=>x==='-'?'—':x==='_'?null:Number(x))
}));

const slugs=['dzukija','aukstaitija','suvalkija','zemaitija','minor'];
const notes={
  counts:[81,'第 31、81–84 页，表 XIX，样本与地区比例'],
  folk:[113,'第 113–115 页，民间纹名及其变体，另见第 259 页英文摘要'],
  snake:[84,'第 84–85 页，小蛇纹及西部地区的分布'],
  bands:[256,'第 256–257 页，织带的方向和构图'],
  names:[258,'第 115、224、258–259 页，纹样组合及民间命名'],
  style:[74,'第 74–75 页，纹样表现方式与分布，第 1–9 项'],
  paper:[29,'第 29–33 页，表 10–14 及正文',true],
  ex75:[75,'第 75–76 页，表 X、XI，单线与压缩单线'],
  ex76:[76,'第 76 页，表 XII、XIII，底色勾边与细线随形'],
  ex77:[77,'第 77 页，表 XIV，复线'],
  ex78:[78,'第 78 页，表 XV 续、XVI，宽线开格与耙齿线'],
  ex79:[79,'第 79 页，表 XVII、XVIII，点饰面与锯齿轮廓']
};
export function references(entries=notes){
  const refs=new Map();
  const cite=key=>{
    if(!refs.has(key))refs.set(key,{n:refs.size+1,uses:0});
    const ref=refs.get(key);
    return `<sup><a href="#lt-note-${ref.n}" id="lt-ref-${ref.n}-${++ref.uses}" data-lt-note="${ref.n}" aria-describedby="lt-note-${ref.n}">[${ref.n}]</a></sup>`;
  };
  function end(){
    return `<section class="lt-notes"><h2>注释</h2><ol>${[...refs].map(([key,{n}])=>{
      const [page,text,paper]=entries[key];
      const title=paper?'探寻波罗的海织带的符号体系：从学术解释到传统民间分类':'立陶宛传统挑织带纹样：类型学与语义学';
      const imprint=paper?'Acta Academiae Artium Vilnensis，31，2003':'Vilnius，Diemedis，2002';
      return `<li tabindex="-1" id="lt-note-${n}"><span>Vytautas Tumėnas，《<a href="#/asset/${paper?'WW-BIB-LT-TUMENAS-2003':bookId}?pdfPage=${page-(paper?20:1)}">${title}</a>》，${imprint}，${text}。</span> <a href="#lt-ref-${n}-1" data-lt-return aria-label="回到注释 ${n} 的引用处">↩</a></li>`;
    }).join('')}</ol><div role="tooltip" class="lt-tip" hidden></div></section>`;
  }
  return {cite,end};
}
// Only the monochrome book facsimiles use paper white as transparency.
export const printInkFilter=`<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
  <filter id="lt-print-ink" color-interpolation-filters="sRGB">
    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 1 0"/>
  </filter></defs></svg>`;
// 2003 table 10 → comparable drawings in 2002 table XIX, not identical numbering.
export const regionalTypes={
  '01':1,'02':2,'03':3,'04':4,'05':5,'06':6,'07':7,'08':8,'09':9,
  '11':10,'12':11,'13':12,'14':13,'15':14,'16':15,'17':16,'18':17,'19':18,
  '20':19,'21':20,'22':21,'23':22,'24':23,'25':24,'26':25,'27':27,
  '28':26,'29':28,'30':29,'31':30,'32':31,'33':32,'34':33,'35':34,'36':35,'37':36,'38':37
};
const primaryLines=new Set(rows.filter(([, ,unit])=>unit.lines).map(([key])=>key));
const byRegionType=new Map(Object.entries(regionalTypes).map(([no,id])=>[id,'lt-10-'+no]));
export function ltThumb(key,title){
  const base='/assets/patterns/lt-op/'+key;
  const line=primaryLines.has(key);
  return '<img class="lt-line" src="'+base+(line?'':'-line')+'.svg" alt="'+title+'" loading="lazy">'+
    '<img class="lt-grid" src="'+base+(line?'-grid':'')+'.svg" alt="" loading="lazy">';
}
const pic=t=>'<span class="lt-thumb">'+ltThumb(byRegionType.get(t.no),t.zh)+'</span>';
export const regionLink=i=>'#/region/world-440/ethno/'+slugs[i];
export function tableXIX(reference){
  const source={record_id:bookId,url:pdf+'#page=81',pages:'第 82–84 页 · 表 XIX',title:'立陶宛传统挑织带纹样：类型学与语义学'};
  const {cite,end}=references();
  return (reference?.(source)||'')+`<link rel="stylesheet" href="/library/lt-xix.css">
  <div class="lt-study">${printInkFilter}<section class="lt19" data-ai-section="WW-PAT-LT-10:regional-xix">
    <h2>五地织带上的纹样</h2>
    <p>方法章列 491 条织带，地区比较章记为 444 条。图梅纳斯把研究中采用或拟定的名称与民间叫法并列，按五个民族志区域统计纹样。表 XIX 第 6 类的民间叫法之一是 “小马”（<i lang="lt">žirgelių</i>），这个词又是第 7 类的类名。${cite('counts')}</p>
    <div class="lt-atlas"><div class="lt-region-picker"></div>
    <div class="lt-rank" aria-live="polite"></div></div>
    <p>在小立陶宛，小蛇纹（<i lang="lt">žalčiukas</i>）占 16%，双顶伸枝菱形（<i lang="lt">rombas su ataugėlėmis dviejose viršūnėse</i>）占 14%。在苏瓦尔基亚，同两类纹样分别占 5% 和 4%。作者将蛇纹在西部的集中分布与西波罗的海文化联系起来。${cite('snake')}</p>
    <h3>表 XIX　37 类纹样的地区分布</h3>
    <small>点地区名排列纹样，点纹样名排列地区，再点一次逆序。编号沿用专著表 XIX，斜体为民间叫法，按原表词形附中文试译或音译。${cite('folk')}</small>
    <div class="lt19-scroll" tabindex="0"><table><thead></thead><tbody></tbody></table></div>
    <p>横杠与空白照录。第 33 类的萨莫吉希亚栏为空。第 34 类在该栏为 3%，正文却称当地未见，表内保留原数。${cite('snake')}</p>
    <h3>织带的构图与民间命名</h3>
    <p>从织带的长边看，顺着带长是纵向，横跨带宽是横向。图梅纳斯把单线的点、三线的十字视作基本单元。五地都用斜线，祖基亚和苏瓦尔基亚还常把横线与斜线或纵线组合。${cite('bands')}</p>
    <p>同一条带上可以并排织出几列纹样。用字母表示各列的纹样，两列可排成 AB，三列可排成 ABA 或 ABC。作者举出的五列实例来自苏瓦尔基亚，中央一列两侧按相反次序排列，形成 ABCBA。${cite('bands')}</p>
    <p>祖基亚织带常把纹样交错排成棋盘格，也会将折线织成网，或把花形放进菱形之中。作者另将搜集到的 381 个民间称呼归为 231 组，所指图形在称名录和英文摘要记为 99 种，结论第 21 条记为 116 种。这个分类统计的是名称，表 XIX 的 37 类则用于比较图形分布。${cite('names')}</p>
  </section>${styleIndex(cite)}${end()}</div>`;
}
export const nativeRegions=['Dzūkija','Aukštaitija','Suvalkija','Žemaitija','Mažoji Lietuva'];
function mapRegions(map,features){
  map.innerHTML=renderLithuaniaFeatures(features,'ethnic');
  const svg=map.querySelector('.lt-map-svg'),legend=map.querySelector('.lt-map-legend');
  const figure=document.createElement('figure');
  figure.className='lt-map-location';
  figure.append(svg);
  map.replaceChildren(figure,legend);
  updateMapInfo(figure,layerSource('lithuania','ethnic'));
  const areas=features.filter(f=>f.properties.id);
  for(const selector of ['.lt-map-area','.lt-map-legend a']){
    map.querySelectorAll(selector).forEach((link,index)=>{
      link.dataset.area=regions.indexOf(areas[index].properties.name);
      link.setAttribute('role','button');
    });
  }
}
export function mountXIX(root,signal){
  const box=root.querySelector('.lt-study');
  if(!box)return;
  const map=box.querySelector('.lt-region-picker'),scroll=box.querySelector('.lt19-scroll');
  const order=[0,1,2,3,4];
  let area=4,col=null,row=null,vertical=-1,horizontal=-1;
  const attr=direction=>direction?` aria-sort="${direction>0?'ascending':'descending'}"`:'';
  const arrow=d=>d?(d>0?' ↑':' ↓'):'';
  const compare=(a,b,dir)=>typeof a==='number'?(typeof b==='number'?dir*(a-b):-1):Number(typeof b==='number');
  function highlight(){
    map.querySelectorAll('[data-area]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.area)===area));
  }
  function draw(){
    highlight();
    const byArea=(a,b,dir)=>compare(a.values[area],b.values[area],dir);
    const top=types.slice().sort((a,b)=>byArea(a,b,-1)).slice(0,4);
    box.querySelector('.lt-rank').innerHTML=`<h3><a href="${regionLink(area)}">${regions[area]} <small lang="lt">${nativeRegions[area]}</small></a></h3>`+top.map(t=>`<button data-find="${t.no}">${pic(t)}<span>${t.zh}<small lang="lt">${t.lt}</small></span><b>${t.values[area]}%</b></button>`).join('');
    const list=types.slice(),cols=order.slice();
    if(col===-1)list.sort((a,b)=>vertical*(a.no-b.no));
    else if(col!==null)list.sort((a,b)=>byArea(a,b,vertical));
    if(row)cols.sort((a,b)=>compare(row.values[a],row.values[b],horizontal));
    box.querySelector('thead').innerHTML='<tr>'+[-1,...cols].map(i=>`<th scope="col"${i===area?' class="lt-area-active"':''}${attr(col===i&&vertical)}><button data-col="${i}">${regions[i]||'原表编号'}${arrow(col===i&&vertical)}${i<0?'':`<small lang="lt">${nativeRegions[i]}</small>`}</button></th>`).join('')+'</tr>';
    box.querySelector('tbody').innerHTML=list.map(t=>`<tr${t===row?' class="lt-row-active"':''}><th scope="row"${attr(t===row&&horizontal)}><button data-row="${t.no}">${pic(t)}<span>${String(t.no).padStart(2,'0')}　${t.zh}${arrow(t===row&&horizontal)}<small lang="lt">${t.lt}</small>${t.folk?t.folk.split(', ').map((word,j)=>`<small>${t.folkZh[j]} <i lang="lt">${word}</i></small>`).join(''):''}</span></button></th>
      ${cols.map(i=>{
        const v=t.values[i],active=i===area?' class="lt-area-active"':'';
        return typeof v==='number'?`<td${active} style="--ink:${v*100/16}%">${v}%</td>`:`<td${active} aria-label="${v?'原表横杠':'原表空白'}">${v??''}</td>`;
      }).join('')}</tr>`).join('');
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
  mountNotes(box,signal);
  box.addEventListener('click',e=>{
    const control=e.target.closest('[data-area],[data-row],[data-col],[data-find]');
    if(control){
      if(control.hasAttribute('data-area')){
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
        e.preventDefault();e.stopPropagation();
      }
      sort(control);
    }
  },{signal});
  box.addEventListener('keydown',e=>{
    if(e.target.matches('[data-area]')&&e.key===' '){e.preventDefault();sort(e.target)}
  },{signal});
  draw();
  loadLithuaniaLayer('ethnic').then(geo=>{
    if(signal?.aborted)return;
    mapRegions(map,geo.features);
    highlight();
  }).catch(()=>{map.innerHTML='<a href="#/region/world-440">立陶宛 · Lietuva</a>'});
}

export function mountNotes(box,signal){
  const tip=box.querySelector('.lt-tip');
  function show(a){
    const note=box.querySelector(a.hash);
    tip.textContent=note.dataset.ltSource
      ?note.dataset.ltSource+'，第 '+a.dataset.ltPages+' 页。'
      :note.querySelector('span').textContent;
    tip.hidden=false;
    const rect=a.getBoundingClientRect();
    const gap=10,space=innerWidth-rect.right-gap-8;
    tip.style.maxWidth=(space>=350?space:innerWidth-16)+'px';
    const w=tip.offsetWidth,h=tip.offsetHeight;
    const side=rect.right+w+gap<=innerWidth-8?'right':rect.left>=w+gap+8?'left':rect.top>=h+gap+8?'above':'below';
    const horizontal=side==='right'||side==='left';
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const left=side==='right'?rect.right+gap:side==='left'?rect.left-w-gap:Math.max(8,Math.min(cx-w/2,innerWidth-w-8));
    const top=horizontal?Math.max(8,Math.min(cy-h/2,innerHeight-h-8)):side==='above'?rect.top-h-gap:rect.bottom+gap;
    tip.dataset.side=side;
    tip.style.left=left+'px';
    tip.style.top=top+'px';
    tip.style.setProperty('--tip-at',(horizontal?cy-top:cx-left)+'px');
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
      if(jump.dataset.ltNote){
        const back=dest.querySelector('[data-lt-return]');
        back.href='#'+jump.id;
        back.hidden=false;
        if(jump.dataset.ltPdf){
          const scan=dest.querySelector('[data-lt-scan]');
          scan.hash='page='+jump.dataset.ltPdf;
          scan.textContent='第 '+jump.dataset.ltPages+' 页';
        }
      }
      dest.focus({preventScroll:true});dest.scrollIntoView({block:'center'});tip.hidden=true;return;
    }
  },{signal});
  box.addEventListener('keydown',e=>{if(e.key==='Escape')tip.hidden=true},{signal});
}
