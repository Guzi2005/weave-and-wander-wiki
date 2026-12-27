import {catalog,knotFamily,knotMatches} from './routes.js';
import {catalogue,loadLibrary,escapeText,applyShape} from '../beads/library.js';
import {MATERIALS,SHAPES,parseBead} from '../beads/recipe.js';
import {drawMaterial} from '../beads/render.js';
import {beadWidth} from '../beads/mesh.js';

const title=p=>p.title.split(' · ')[0];
const sampleName=b=>MATERIALS[b.material]+' · '+SHAPES[b.shape];
const icon=id=>`<img src="/experience/knots/${id}.webp" alt="" loading="lazy">`;
export function componentIcon(node){
  if(node.state)return icon(node.state.id);
  if(node.bead)return '<canvas width="64" height="64"></canvas>';
  const path=node.kind==='bead'?'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M8 11q1-3 4-3':
    node.kind==='facet'?'M12 4l7 4v8l-7 4-7-4V8zM5 8l7 4 7-4m-7 4v8':
    'M12 1v4m-3 4a3 3 0 1 1 6 0zM9 11h6l3 11H6zM11 12l-1 10m3-10 1 10';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${node.color}" stroke-width="1.4" aria-hidden="true"><path d="${path}"/></svg>`;
}
export function thumb(canvas,b){
  drawMaterial(canvas,b,0,.24,'studio',72,Math.max(22,21*beadWidth(b),21*(b.form?.depth||1)),{preview:true});
}
export const nodeName=n=>n.bead?sampleName(n.bead):n.name.split(' · ')[0];
export function knotTiles(query='',active='',append=false,language=-1){
  const filtered=catalog.filter(p=>knotMatches(p,query));
  // A family occupies one cell until a specific name is requested.
  const seen=new Set();
  return filtered.map(p=>{
    const family=knotFamily(p.id);
    if(language!==-1&&!family)return '';
    if(!append&&!query&&family){
      if(seen.has(family))return '';
      seen.add(family);
      const example=language===0?family.ids[0]:language===1&&family.ids.includes('awaji')?'awaji':
        language===2&&family.ids.includes('gukhwa')?'gukhwa':family.ids.includes(active)?active:p.id;
      p=catalog.find(r=>r.id===example);
    }
    const name=!append&&!query&&family?family.names[Math.max(language,0)]:title(p);
    return `<button data-${append?'hang':'related'}="${p.id}" title="${family?.names.join(' · ')||p.title}" aria-pressed="${p.id===active}">${icon(p.id)}<span>${name}</span></button>`;
  }).join('')||'暂无匹配结式';
}
export function materialPicker($,shelf,signal){
  let library=catalogue(),rows=[],page=0,category='presets',query='',message='',loaded=false;
  const host=$('.kn-lab');
  function show(){
    if(host.hidden)return;
    const saved=(shelf?.list()||[]).filter(r=>r.payload?.schema==='ww-bead-material').map(r=>({name:r.name,bead:r.payload.bead}));
    const all={...library,saved};
    rows=all[category].flatMap(row=>{
      try{
        const bead=parseBead(row.bead||applyShape({shape:'round',material:'glass',color:'#308779',size:10},row));
        return (row.name+sampleName(bead)).toLowerCase().includes(query.toLowerCase())?[{name:row.name,bead}]:[];
      }catch{return [];}
    });
    page=Math.min(page,Math.max(0,Math.ceil(rows.length/9)-1));
    const offset=page*9;
    host.querySelector('.kn-grid').innerHTML=rows.slice(offset,offset+9).map(({name,bead},i)=>
      `<button data-sample="${offset+i}" title="${escapeText(name)} · ${sampleName(bead)} · ${bead.size} mm"><canvas></canvas><span>${escapeText(name)}</span></button>`).join('')||'暂无匹配珠样';
    host.querySelectorAll('canvas').forEach((c,i)=>thumb(c,rows[offset+i].bead));
    host.querySelector('.kn-page').innerHTML=rows.length>9?`<button data-page="-1" aria-label="上一页" ${!page?'disabled':''}>‹</button>${page+1} / ${Math.ceil(rows.length/9)}<button data-page="1" aria-label="下一页" ${offset+9>=rows.length?'disabled':''}>›</button>`:'';
    host.querySelector('output').textContent=message;
  }
  async function reload(){
    loaded=true;
    try{library=catalogue(await loadLibrary(signal));message='';}
    catch{message='未能加载在线珠库，仍可使用内置样本。';}
    if(!signal.aborted)show();
  }
  host.innerHTML=`<div class="kn-inline"><select aria-label="珠库分区"><option value="presets">实验室样本</option><option value="shapes">珠形</option><option value="samples">珠盘</option><option value="mine">我的预设</option><option value="saved">抽屉</option></select><a href="#/experience/material-lab" target="_blank" rel="noopener">材质实验室 ↗</a></div>
    <input aria-label="搜索珠样" type="search" placeholder="按名称、材质或珠形查找"><div class="kn-grid"></div><div class="kn-page"></div><output></output>`;
  host.querySelector('select').onchange=e=>{category=e.target.value;page=0;show();};
  host.querySelector('input').oninput=e=>{query=e.target.value.trim();page=0;show();};
  host.onclick=e=>{const b=e.target.closest('[data-page]');if(b){page+=+b.dataset.page;show();}};
  window.addEventListener('focus',()=>{if(loaded&&!host.hidden)reload();},{signal});
  return {open(){show();if(!loaded)reload();},get:i=>rows[i]};
}
