import {nations} from './national.js';

// Match the N03 SVG grid. Belarus uses the same local equirectangular grid
// for both the administrative outlines and the locality markers.
const jpPoint=(x,y)=>[(x-120)*100*Math.cos(Math.PI/5),(47-y)*100];
const byPoint=(x,y)=>[59*x,-100*y];
const cache=new Map();
async function boundaries(key){
  const japan=key==='japan';
  const res=await fetch(japan?'/library/japan-boundaries.svg':'/library/ich/belarus-admin.json');
  if(!res.ok)throw Error('地图加载失败');
  if(japan){
    const doc=new DOMParser().parseFromString(await res.text(),'image/svg+xml');
    return [...doc.querySelectorAll('path[id^="jp-"]')].map(p=>[p.id.slice(3),p.getAttribute('d')]);
  }
  return (await res.json()).features.map(({properties,geometry:g})=>{
    const rings=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    return [properties.id,rings.map(r=>'M'+r.map(([x,y])=>byPoint(x,y).join(',')).join(' ')+'Z').join('')];
  });
}

export function svgNode(tag,attrs,parent){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  parent.append(n);
  return n;
}

export function regionShapes(key){
  if(!cache.has(key))cache.set(key,boundaries(key).catch(e=>{cache.delete(key);throw e;}));
  return cache.get(key);
}

export function locationPanel(el,key,row){
  const jp=key==='japan',country=nations[key],regions=row.regions;
  const panel=el('aside',{class:'national-location','aria-label':'相关地域'});
  const frame=el('div',{class:'national-frame'});
  const title=regions.map(r=>r.name).join('、')||country.country;
  const src=(url,text)=>el('a',{href:url,text,target:'_blank',rel:'noopener noreferrer'});
  const info=el('details',{},[el('summary',{'aria-label':'地图来源',text:'ⓘ'}),
    jp?src('https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html','国土交通省 N03（2025-01-01）'):
       src('https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/BLR/ADM1/geoBoundaries-BLR-ADM1.geojson','geoBoundaries, CIESIN（2005）')]);
  if(!jp)info.append('　',src('https://creativecommons.org/licenses/by/3.0/','CC BY 3.0'),'　坐标取整至五位小数');
  const points=regions.flatMap(r=>r.sites.filter(s=>s.geo));
  if(points.length){
    info.append(el('p',{},[src('https://www.geonames.org/','GeoNames'), '　',src('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')]));
  }
  panel.append(frame);
  if(row.locality&&regions.length)panel.append(el('small',{text:row.locality.role}));
  if(!regions.length)panel.append(el('small',{text:row.locality?.role||'未限定具体地域'}));
  async function draw(){
    const shapes=await regionShapes(key);
    if(!shapes.length)throw Error('地图数据缺失');
    const svg=svgNode('svg',{role:'group','aria-label':title+'定位图'},frame);
    frame.append(info);
    const base=svgNode('g',{},svg),selected=svgNode('g',{class:'national-selected'},svg);
    const codes=new Set(regions.map(r=>r.code));
    for(const [code,d] of shapes){
      if(jp&&code.length>2){
        if(points.some(p=>p.code===code))svgNode('path',{d,class:'national-city'},selected);
        continue;
      }
      svgNode('path',{d,'data-region':code,'fill-rule':'evenodd'},codes.has(code)||!regions.length?selected:base);
    }
    // Tokyo includes remote Pacific islands. Fit the mainland and any
    // explicitly named islands without dropping them from the base layer.
    const fit=svgNode('g',{visibility:'hidden'},svg);
    // Frame a cluster of documented sites together, not the whole prefectures.
    const sitesOnly=row.locality&&points.length>1&&regions.every(r=>r.sites.some(p=>p.geo));
    for(const path of sitesOnly?[]:selected.children){
      const code=path.dataset.region;
      const d=path.getAttribute('d');
      if(!jp||!regions.length||code!=='13')svgNode('path',{d},fit);
      else if(!regions.find(r=>r.code===code).sites.length)svgNode('path',{d:d.split(/(?=M)/)[0]},fit);
    }
    const pos=points.map(p=>(jp?jpPoint:byPoint)(p.lon,p.lat));
    for(const [cx,cy] of pos)svgNode('circle',{cx,cy,r:1},fit);
    const dots=pos.map(([cx,cy])=>svgNode('circle',{cx,cy},svg));
    const focus=place=>{
      const {x,y,width,height}=fit.getBBox();
      const idx=points.indexOf(place);
      const island=jp&&regions.length===1&&['13','46','47'].includes(regions[0].code)&&pos.length===1;
      const [cx,cy]=pos[idx]||(island?pos[0]:[x+width/2,y+height/2]);
      const w=place?(sitesOnly?18:jp?36:22):island?110:Math.max(width,height*1.4,36)*1.14;
      svg.setAttribute('viewBox',[cx-w/2,cy-w/2.8,w,w/1.4].join(' '));

      dots.forEach((dot,i)=>{
        dot.setAttribute('r',w*(i===idx ? .023 : .016));
        dot.classList.toggle('current',i===idx);
        dot.setAttribute('aria-pressed',String(i===idx));
      });
      // Keep the active marker in place so keyboard focus survives zoom.
    };
    dots.forEach((dot,i)=>{
      const place=points[i],label=place.pointLabel||place.label;
      dot.setAttribute('tabindex','0');
      dot.setAttribute('role','button');
      dot.setAttribute('aria-label',label);
      svgNode('title',{},dot).textContent=label;
      dot.onclick=()=>focus(dot.classList.contains('current')?null:place);
      dot.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();dot.onclick();}
      };
    });
    svg.onclick=e=>{if(!e.target.closest('circle'))focus(null);};
    // The narrow-screen article rail starts collapsed.
    const disclosure=panel.closest('details');
    if(disclosure&&!disclosure.open)disclosure.addEventListener('toggle',()=>focus(null),{once:true});
    requestAnimationFrame(()=>{if(svg.isConnected)focus(null);});
  }
  function load(){
    frame.replaceChildren();
    draw().catch(()=>{
      const retry=el('button',{type:'button',text:'重新加载地图'});
      retry.onclick=load;
      frame.replaceChildren(retry);
    });
  }
  load();
  return panel;
}
