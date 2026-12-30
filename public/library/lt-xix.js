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
const cite=page=>`<sup><a href="${pdf}#page=${page-1}" target="_blank" rel="noopener" aria-label="原书第 ${page} 页">[${page}]</a></sup>`;
export function tableXIX(reference){
  const source={record_id:bookId,url:pdf+'#page=81',pages:'第 82–84 页 · 表 XIX',title:'立陶宛传统挑织带纹样：类型学与语义学'};
  return (reference?.(source)||'')+`<link rel="stylesheet" href="/library/lt-xix.css">
  <section class="lt19" data-ai-section="WW-PAT-LT-10:regional-xix">
    <h2>五地织带上的纹样</h2>
    <p>图梅纳斯比较了 444 条织带。他把研究中采用或拟定的名称与民间叫法并列，按五个民族志区域统计纹样。表中第 6 类的民间叫法之一是 <i lang="lt">žirgelių</i>，这个词又是第 7 类的类名。${cite(81)}${cite(82)}</p>
    <p>在小立陶宛，蛇纹占 16%，双顶伸枝菱形占 14%。在苏瓦尔基亚，同两类纹样分别占 5% 和 4%。作者将蛇纹在西部的集中分布与西波罗的海文化联系起来。${cite(82)}${cite(84)}${cite(85)}</p>
    <details><summary>织带的构图与民间命名</summary>
      <p>从织带的长边看，顺着带长是纵向，横跨带宽是横向。图梅纳斯把单线的点、三线的十字视作基本单元。十字可以沿斜向、横向或纵向延伸。五地都用斜线，祖基亚和苏瓦尔基亚还常把横线与斜线或纵线组合。${cite(256)}</p>
      <p>同一条带上可以并排织出几列纹样。用字母表示各列的纹样，两列可排成 AB，三列可排成 ABA 或 ABC。作者举出的五列实例来自苏瓦尔基亚，中央一列两侧按相反次序排列，形成 ABCBA。${cite(257)}</p>
      <p>祖基亚织带常把纹样交错排成棋盘格，也会将折线织成网，或把花形放进菱形之中。${cite(258)} 作者另将搜集到的 381 个民间称呼归为 99 类。十字、山羊蹄、耙、玫瑰或野蔷薇、蟹和马的叫法尤其丰富。这个分类统计的是名称，表 XIX 的 37 类则用于比较图形分布。${cite(258)}${cite(259)}</p>
    </details>
    <details><summary>表 XIX　37 类纹样的地区分布</summary>
      <div class="lt19-tools"><input type="search" placeholder="编号、中文名、立陶宛语或民间名" aria-label="检索表 XIX">
      <select aria-label="排列方式"><option value="">按原表顺序</option>${regions.map((r,i)=>`<option value="${i}">${r}占比从高到低</option>`).join('')}</select></div>
      <p>中文为译名，斜体保留民间叫法。编号沿用 2002 年原表，点击编号查看原页。</p>
      <div class="lt19-scroll" tabindex="0"><table><thead><tr><th scope="col">类型</th>${regions.map((r,i)=>`<th scope="col" data-region="${i}"><a href="#/region/world-440/ethno/${slugs[i]}">${r}</a></th>`).join('')}</tr></thead><tbody></tbody></table></div>
      <p>横杠与空白照录。第 33 类的萨莫吉希亚栏为空。第 34 类在该栏为 3%，正文却称当地未见，表内保留原数。${cite(84)}${cite(85)}</p>
    </details>
  </section>`;
}
export function mountXIX(root,signal){
  const box=root.querySelector('.lt19');
  if(!box)return;
  const input=box.querySelector('input'),order=box.querySelector('select');
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  function draw(){
    const q=norm(input.value.trim()),k=order.value;
    const list=types.filter(t=>/^\d+$/.test(q)?t.no===Number(q):norm([t.zh,t.lt,t.folk].join(' ')).includes(q));
    const score=t=>typeof t.values[k]==='number'?t.values[k]:-1;
    const columns=regions.map((_,i)=>i);
    if(k!=='')columns.unshift(...columns.splice(Number(k),1));
    const head=box.querySelector("thead tr");
    const cells=[...head.querySelectorAll("[data-region]")];
    for(const i of columns)head.append(cells.find(c=>Number(c.dataset.region)===i));
    if(k!=='')list.sort((a,b)=>score(b)-score(a));
    box.querySelector('tbody').innerHTML=list.map(t=>`<tr><th scope="row"><a href="${pdf}#page=${t.page}" target="_blank" rel="noopener">${String(t.no).padStart(2,'0')}</a> ${t.zh}
      <span lang="lt">${t.lt}${t.folk?`<i>${t.folk}</i>`:''}</span></th>
      ${columns.map(i=>t.values[i]).map(v=>typeof v==='number'?`<td style="--ink:${v*100/16}%">${v}%</td>`:`<td aria-label="${v?'原表横杠':'原表空白'}">${v??''}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="6">没有匹配的纹样</td></tr>';
  }
  input.addEventListener('input',draw,{signal});
  order.addEventListener('change',draw,{signal});
  draw();
}
